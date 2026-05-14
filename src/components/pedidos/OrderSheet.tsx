"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Loader2,
  Save,
  ShoppingCart,
  DollarSign,
  Package,
  Calendar,
  ChevronDown,
} from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

import { orderSchema, type OrderFormValues } from "@/lib/validations/order";
import { SEGMENT_LABELS } from "@/lib/restock";

// ─── Tipos ──────────────────────────────────────────────────────────────────
export interface CustomerOption {
  id: string;
  name: string;
  contactName: string;
  segment: string;
}

interface OrderSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customers: CustomerOption[];
  initialCustomerId?: string | null;
}

const SEGMENT_COLORS: Record<string, string> = {
  PIZZARIA:     "bg-red-100 text-red-700",
  HAMBURGUERIA: "bg-orange-100 text-orange-700",
  PADARIA:      "bg-amber-100 text-amber-700",
  RESTAURANTE:  "bg-green-100 text-green-700",
  DOCERIA:      "bg-pink-100 text-pink-700",
  LANCHONETE:   "bg-blue-100 text-blue-700",
  SORVETERIA:   "bg-cyan-100 text-cyan-700",
  OUTROS:       "bg-gray-100 text-gray-600",
};

function todayISO(): string {
  return new Date().toISOString().split("T")[0];
}

// ─── Select de Cliente customizado ──────────────────────────────────────────
interface CustomerSelectProps {
  customers: CustomerOption[];
  value: string;
  onChange: (value: string) => void;
}

function CustomerSelect({ customers, value, onChange }: CustomerSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = customers.find((c) => c.id === value);
  const filtered = customers.filter(
    (c) =>
      !search ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.contactName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      >
        {selected ? (
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                SEGMENT_COLORS[selected.segment] ?? ""
              }`}
            >
              {SEGMENT_LABELS[selected.segment] ?? selected.segment}
            </span>
            <span className="truncate font-medium">{selected.name}</span>
          </div>
        ) : (
          <span className="text-muted-foreground">Selecione o cliente...</span>
        )}
        <ChevronDown className="ml-2 h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-border bg-popover shadow-lg">
          {/* Search */}
          <div className="border-b border-border p-2">
            <Input
              autoFocus
              placeholder="Buscar cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
          {/* Lista */}
          <div className="max-h-48 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                Nenhum cliente encontrado
              </p>
            ) : (
              filtered.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onChange(c.id);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent ${
                    c.id === value ? "bg-primary/5" : ""
                  }`}
                >
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      SEGMENT_COLORS[c.segment] ?? ""
                    }`}
                  >
                    {SEGMENT_LABELS[c.segment] ?? c.segment}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{c.name}</p>
                    <p className="truncate text-[10px] text-muted-foreground">
                      {c.contactName}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── OrderSheet Principal ─────────────────────────────────────────────────────
export function OrderSheet({
  open,
  onOpenChange,
  customers,
  initialCustomerId,
}: OrderSheetProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      customerId: initialCustomerId ?? "",
      orderDate: todayISO(),
      totalValue: undefined,
      mainProducts: "",
    },
  });

  // Atualiza o cliente pré-selecionado ao abrir
  useEffect(() => {
    if (open) {
      form.reset({
        customerId: initialCustomerId ?? "",
        orderDate: todayISO(),
        totalValue: undefined,
        mainProducts: "",
      });
    }
  }, [open, initialCustomerId, form]);

  const selectedCustomer = customers.find(
    (c) => c.id === form.watch("customerId")
  );

  async function onSubmit(values: OrderFormValues) {
    setIsLoading(true);
    try {
      const res = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Erro ao registrar pedido");
      }

      const { order } = await res.json();

      toast.success("Pedido registrado com sucesso!", {
        description: `${order.customer?.name ?? "Cliente"} — ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(values.totalValue)}`,
      });

      onOpenChange(false);
      router.refresh();
    } catch (error: unknown) {
      toast.error("Erro ao registrar pedido", {
        description: error instanceof Error ? error.message : "Tente novamente.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
      >
        {/* Header */}
        <SheetHeader className="border-b border-border px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-100">
              <ShoppingCart className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <SheetTitle className="text-base font-bold">
                Registrar Pedido
              </SheetTitle>
              <SheetDescription className="text-xs">
                O ciclo de reposição do cliente será reiniciado automaticamente
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Cliente selecionado — preview */}
        {selectedCustomer && (
          <div className="border-b border-border bg-green-50/50 px-6 py-3">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className={`text-[10px] font-semibold ${SEGMENT_COLORS[selectedCustomer.segment] ?? ""} border-current`}
              >
                {SEGMENT_LABELS[selectedCustomer.segment] ?? selectedCustomer.segment}
              </Badge>
              <p className="text-sm font-semibold text-foreground">
                {selectedCustomer.name}
              </p>
              <span className="text-xs text-muted-foreground">
                · {selectedCustomer.contactName}
              </span>
            </div>
          </div>
        )}

        {/* Formulário */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <Form {...form}>
            <form
              id="order-form"
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col gap-5"
            >
              {/* ─── Cliente ──────────────────────────────────────────── */}
              <FormField
                control={form.control}
                name="customerId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cliente *</FormLabel>
                    <FormControl>
                      <CustomerSelect
                        customers={customers}
                        value={field.value}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Separator />

              {/* ─── Dados do Pedido ──────────────────────────────────── */}
              <div>
                <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Pedido
                </p>
                <div className="grid grid-cols-2 gap-4">
                  {/* Data do Pedido */}
                  <FormField
                    control={form.control}
                    name="orderDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data do Pedido *</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              type="date"
                              className="pl-9"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Valor Total */}
                  <FormField
                    control={form.control}
                    name="totalValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Valor Total (R$) *</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              type="number"
                              step="0.01"
                              min="0.01"
                              placeholder="0,00"
                              className="pl-9"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* ─── Produtos ─────────────────────────────────────────── */}
              <FormField
                control={form.control}
                name="mainProducts"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Package className="h-3.5 w-3.5" />
                      Principais Produtos *
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Ex: 2000 Caixas de Pizza G, 500 Sacos Kraft, 300 Caixas de Pizza P"
                        rows={4}
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className="text-[10px]">
                      Descreva os itens do pedido para histórico
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* ─── Info sobre o reinício do ciclo ──────────────────── */}
              <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                <p className="text-xs font-semibold text-green-700">
                  🔄 Ciclo de reposição reiniciado automaticamente
                </p>
                <p className="mt-0.5 text-[10px] text-green-600">
                  Após registrar este pedido, o alerta de reposição do cliente será recalculado a partir da data informada.
                </p>
              </div>
            </form>
          </Form>
        </div>

        {/* Footer */}
        <div className="border-t border-border bg-muted/30 px-6 py-4">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="order-form"
              className="flex-1 bg-green-600 text-white hover:bg-green-700"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Registrando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Registrar Pedido
                </>
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
