"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save, User, Phone, Store, RotateCcw, Calendar, StickyNote } from "lucide-react";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import {
  customerSchema,
  type CustomerFormValues,
  SEGMENT_OPTIONS,
} from "@/lib/validations/customer";

// ─── Tipo do Cliente para edição ────────────────────────────────────────────
export interface CustomerForEdit {
  id: string;
  name: string;
  contactName: string;
  whatsapp: string;
  segment: string;
  restockCycleDays: number;
  lastOrderDate: Date | string | null;
  isActive: boolean;
  notes: string | null;
}

interface CustomerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: CustomerForEdit | null; // null = modo criação
}

// Cor por segmento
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

export function CustomerSheet({ open, onOpenChange, customer }: CustomerSheetProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const isEditing = !!customer;

  // Formata Date para string "YYYY-MM-DD" para o input date
  function toDateInputValue(date: Date | string | null | undefined): string {
    if (!date) return "";
    const d = new Date(date);
    return d.toISOString().split("T")[0];
  }

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: "",
      contactName: "",
      whatsapp: "",
      segment: undefined,
      restockCycleDays: 15,
      lastOrderDate: null,
      isActive: true,
      notes: "",
    },
  });

  // Preenche o formulário ao abrir em modo edição
  useEffect(() => {
    if (open) {
      if (customer) {
        form.reset({
          name: customer.name,
          contactName: customer.contactName,
          whatsapp: customer.whatsapp,
          segment: customer.segment,
          restockCycleDays: customer.restockCycleDays,
          lastOrderDate: toDateInputValue(customer.lastOrderDate),
          isActive: customer.isActive,
          notes: customer.notes ?? "",
        });
      } else {
        form.reset({
          name: "",
          contactName: "",
          whatsapp: "",
          segment: undefined,
          restockCycleDays: 15,
          lastOrderDate: "",
          isActive: true,
          notes: "",
        });
      }
    }
  }, [open, customer, form]);

  async function onSubmit(values: CustomerFormValues) {
    setIsLoading(true);
    try {
      const url = isEditing ? `/api/clientes/${customer!.id}` : "/api/clientes";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Erro desconhecido");
      }

      toast.success(
        isEditing ? "Cliente atualizado com sucesso!" : "Cliente cadastrado com sucesso!",
        { description: isEditing ? values.name : `${values.name} foi adicionado à carteira.` }
      );

      onOpenChange(false);
      router.refresh(); // Atualiza a lista sem recarregar a página
    } catch (error: unknown) {
      toast.error("Ocorreu um erro", {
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
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <Store className="h-5 w-5 text-primary" />
            </div>
            <div>
              <SheetTitle className="text-base font-bold">
                {isEditing ? "Editar Cliente" : "Novo Cliente"}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {isEditing
                  ? `Editando: ${customer?.name}`
                  : "Preencha os dados para cadastrar na carteira"}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Formulário */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <Form {...form}>
            <form
              id="customer-form"
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col gap-5"
            >
              {/* ─── Dados do Estabelecimento ─────────────────────────── */}
              <div>
                <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  <Store className="h-3.5 w-3.5" />
                  Estabelecimento
                </p>
                <div className="flex flex-col gap-4">
                  {/* Nome Fantasia */}
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome Fantasia *</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ex: Pizzaria do Zé"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Segmento */}
                  <FormField
                    control={form.control}
                    name="segment"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Segmento *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione o tipo de estabelecimento" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {SEGMENT_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                <span
                                  className={`mr-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    SEGMENT_COLORS[opt.value] ?? ""
                                  }`}
                                >
                                  {opt.label}
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <Separator />

              {/* ─── Contato ──────────────────────────────────────────── */}
              <div>
                <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  <User className="h-3.5 w-3.5" />
                  Contato
                </p>
                <div className="flex flex-col gap-4">
                  {/* Nome do Contato */}
                  <FormField
                    control={form.control}
                    name="contactName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome do Dono / Comprador *</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: José Ferreira" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* WhatsApp */}
                  <FormField
                    control={form.control}
                    name="whatsapp"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>WhatsApp *</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              className="pl-9"
                              placeholder="11991234567"
                              inputMode="numeric"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormDescription className="text-[10px]">
                          Somente números, com DDD. Ex: 11991234567
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <Separator />

              {/* ─── Inteligência de Reposição ────────────────────────── */}
              <div>
                <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reposição
                </p>
                <div className="grid grid-cols-2 gap-4">
                  {/* Ciclo de Reposição */}
                  <FormField
                    control={form.control}
                    name="restockCycleDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Ciclo (dias) *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={365}
                            placeholder="15"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription className="text-[10px]">
                          Compra a cada X dias
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Data da Última Compra */}
                  <FormField
                    control={form.control}
                    name="lastOrderDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Última Compra</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              type="date"
                              className="pl-9"
                              {...field}
                              value={field.value ?? ""}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <Separator />

              {/* ─── Observações + Status ─────────────────────────────── */}
              <div>
                <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  <StickyNote className="h-3.5 w-3.5" />
                  Extras
                </p>
                <div className="flex flex-col gap-4">
                  {/* Observações */}
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Observações</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Preferências de produto, dias de entrega, observações gerais..."
                            rows={3}
                            className="resize-none"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Status Ativo/Inativo */}
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between rounded-lg border border-border p-4">
                        <div>
                          <FormLabel className="text-sm font-semibold">
                            Cliente Ativo
                          </FormLabel>
                          <FormDescription className="text-xs">
                            Clientes inativos não aparecem nos alertas de reposição
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </form>
          </Form>
        </div>

        {/* Footer fixo com botões */}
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
              form="customer-form"
              className="flex-1"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {isEditing ? "Salvar Alterações" : "Cadastrar Cliente"}
                </>
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
