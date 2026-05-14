"use client";

import { useState, useMemo } from "react";
import { Search, Plus, MessageCircle, PhoneCall, Pencil, Trash2, UserX } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CustomerSheet, type CustomerForEdit } from "./CustomerSheet";
import { DeleteDialog } from "./DeleteDialog";
import { getRestockInfo, SEGMENT_LABELS, formatDate, RESTOCK_STATUS_LABELS } from "@/lib/restock";
import type { RestockStatus } from "@/lib/restock";

// ─── Tipos ──────────────────────────────────────────────────────────────────
interface CustomerRow {
  id: string;
  name: string;
  contactName: string;
  whatsapp: string;
  segment: string;
  restockCycleDays: number;
  lastOrderDate: Date | string | null;
  isActive: boolean;
  notes: string | null;
  _count: { orders: number };
}

interface CustomerListClientProps {
  customers: CustomerRow[];
}

// ─── Cores por segmento ───────────────────────────────────────────────────────
const SEGMENT_COLORS: Record<string, string> = {
  PIZZARIA:     "bg-red-100 text-red-700 border-red-200",
  HAMBURGUERIA: "bg-orange-100 text-orange-700 border-orange-200",
  PADARIA:      "bg-amber-100 text-amber-700 border-amber-200",
  RESTAURANTE:  "bg-green-100 text-green-700 border-green-200",
  DOCERIA:      "bg-pink-100 text-pink-700 border-pink-200",
  LANCHONETE:   "bg-blue-100 text-blue-700 border-blue-200",
  SORVETERIA:   "bg-cyan-100 text-cyan-700 border-cyan-200",
  OUTROS:       "bg-gray-100 text-gray-600 border-gray-200",
};

// ─── Badge de Status de Reposição ────────────────────────────────────────────
function RestockStatusBadge({ status }: { status: RestockStatus }) {
  const styles: Record<RestockStatus, string> = {
    CRITICO:    "bg-red-100 text-red-700 border-red-200",
    URGENTE:    "bg-orange-100 text-orange-700 border-orange-200",
    PROXIMO:    "bg-blue-100 text-blue-700 border-blue-200",
    EM_DIA:     "bg-green-100 text-green-700 border-green-200",
    SEM_PEDIDO: "bg-gray-100 text-gray-600 border-gray-200",
  };
  return (
    <Badge variant="outline" className={`text-[10px] font-semibold ${styles[status]}`}>
      {RESTOCK_STATUS_LABELS[status]}
    </Badge>
  );
}

// ─── Tabs de filtro por segmento ─────────────────────────────────────────────
const FILTER_TABS = [
  { value: "TODOS", label: "Todos" },
  { value: "PIZZARIA",     label: "Pizzarias" },
  { value: "HAMBURGUERIA", label: "Hamburguerias" },
  { value: "PADARIA",      label: "Padarias" },
  { value: "RESTAURANTE",  label: "Restaurantes" },
  { value: "DOCERIA",      label: "Doçarias" },
  { value: "LANCHONETE",   label: "Lanchonetes" },
  { value: "SORVETERIA",   label: "Sorveterias" },
];

// ─── Componente Principal ─────────────────────────────────────────────────────
export function CustomerListClient({ customers }: CustomerListClientProps) {
  const [search, setSearch] = useState("");
  const [segmentFilter, setSegmentFilter] = useState("TODOS");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("active");

  // Sheet de criar/editar
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerForEdit | null>(null);

  // Dialog de exclusão
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingCustomer, setDeletingCustomer] = useState<{ id: string; name: string } | null>(null);

  // ── Filtragem no client (sem chamar API) ───────────────────────────────────
  const filtered = useMemo(() => {
    return customers.filter((c) => {
      const matchSearch =
        !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.contactName.toLowerCase().includes(search.toLowerCase()) ||
        c.whatsapp.includes(search);

      const matchSegment = segmentFilter === "TODOS" || c.segment === segmentFilter;

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && c.isActive) ||
        (statusFilter === "inactive" && !c.isActive);

      return matchSearch && matchSegment && matchStatus;
    });
  }, [customers, search, segmentFilter, statusFilter]);

  // ── Contadores ─────────────────────────────────────────────────────────────
  const activeCount = customers.filter((c) => c.isActive).length;
  const inactiveCount = customers.filter((c) => !c.isActive).length;
  const alertCount = customers.filter((c) => {
    if (!c.isActive) return false;
    const { status } = getRestockInfo(c.lastOrderDate ? new Date(c.lastOrderDate) : null, c.restockCycleDays);
    return status === "CRITICO" || status === "URGENTE";
  }).length;

  // ── Handlers ───────────────────────────────────────────────────────────────
  function handleNew() {
    setEditingCustomer(null);
    setSheetOpen(true);
  }

  function handleEdit(customer: CustomerRow) {
    setEditingCustomer({
      id: customer.id,
      name: customer.name,
      contactName: customer.contactName,
      whatsapp: customer.whatsapp,
      segment: customer.segment,
      restockCycleDays: customer.restockCycleDays,
      lastOrderDate: customer.lastOrderDate,
      isActive: customer.isActive,
      notes: customer.notes,
    });
    setSheetOpen(true);
  }

  function handleDeleteIntent(customer: CustomerRow) {
    setDeletingCustomer({ id: customer.id, name: customer.name });
    setDeleteDialogOpen(true);
  }

  return (
    <>
      {/* ── Barra de ações ──────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Estatísticas rápidas */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>
            <span className="font-semibold text-foreground">{activeCount}</span> ativos
          </span>
          <span className="text-border">|</span>
          <span>
            <span className="font-semibold text-foreground">{inactiveCount}</span> inativos
          </span>
          {alertCount > 0 && (
            <>
              <span className="text-border">|</span>
              <span className="font-semibold text-orange-600">
                ⚠️ {alertCount} precisando de contato
              </span>
            </>
          )}
        </div>

        <Button onClick={handleNew} className="gap-2 self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Novo Cliente
        </Button>
      </div>

      {/* ── Busca ───────────────────────────────────────────────────────────── */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Buscar por nome, contato ou WhatsApp..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* ── Filtros ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3">
        {/* Status filter */}
        <div className="flex items-center gap-2">
          {(["active", "all", "inactive"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                statusFilter === s
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {s === "active" ? "Ativos" : s === "inactive" ? "Inativos" : "Todos"}
            </button>
          ))}
        </div>

        {/* Segment filter */}
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setSegmentFilter(tab.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                segmentFilter === tab.value
                  ? "bg-primary/10 text-primary ring-1 ring-primary/30"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tabela de Clientes ───────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 py-16 text-center">
          <UserX className="mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-sm font-medium text-muted-foreground">Nenhum cliente encontrado</p>
          <p className="text-xs text-muted-foreground/70">
            {search ? "Tente uma busca diferente" : "Clique em \"Novo Cliente\" para começar"}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Cliente
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">
                    Segmento
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">
                    WhatsApp
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:table-cell">
                    Última Compra
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Reposição
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground xl:table-cell">
                    Pedidos
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer, index) => {
                  const restockInfo = getRestockInfo(
                    customer.lastOrderDate ? new Date(customer.lastOrderDate) : null,
                    customer.restockCycleDays
                  );

                  const initials = customer.name
                    .split(" ")
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")
                    .toUpperCase();

                  const whatsappUrl = `https://wa.me/55${customer.whatsapp.replace(/\D/g, "")}`;
                  const rowOpacity = !customer.isActive ? "opacity-60" : "";

                  return (
                    <tr
                      key={customer.id}
                      className={`animate-fade-in border-b border-border transition-colors hover:bg-muted/30 ${rowOpacity}`}
                      style={{ animationDelay: `${index * 30}ms` }}
                    >
                      {/* Cliente */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarFallback className="bg-primary/10 text-[10px] font-bold text-primary">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-semibold text-foreground leading-tight">
                                {customer.name}
                              </p>
                              {!customer.isActive && (
                                <Badge variant="outline" className="h-4 px-1.5 text-[9px] text-muted-foreground">
                                  Inativo
                                </Badge>
                              )}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {customer.contactName}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Segmento */}
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-semibold ${SEGMENT_COLORS[customer.segment] ?? ""}`}
                        >
                          {SEGMENT_LABELS[customer.segment] ?? customer.segment}
                        </Badge>
                      </td>

                      {/* WhatsApp */}
                      <td className="hidden px-4 py-3 md:table-cell">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-xs font-medium text-green-600 hover:text-green-700 hover:underline"
                        >
                          <MessageCircle className="h-3 w-3" />
                          {customer.whatsapp}
                        </a>
                      </td>

                      {/* Última Compra */}
                      <td className="hidden px-4 py-3 lg:table-cell">
                        <div className="text-xs text-foreground">
                          {formatDate(customer.lastOrderDate as string | null)}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          Ciclo: {customer.restockCycleDays}d
                        </div>
                      </td>

                      {/* Status de Reposição */}
                      <td className="px-4 py-3">
                        {customer.isActive ? (
                          <RestockStatusBadge status={restockInfo.status} />
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Pedidos */}
                      <td className="hidden px-4 py-3 xl:table-cell">
                        <span className="text-xs text-muted-foreground">
                          {customer._count.orders} pedido{customer._count.orders !== 1 ? "s" : ""}
                        </span>
                      </td>

                      {/* Ações */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="WhatsApp"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-green-200 bg-green-50 text-green-600 transition-all hover:border-green-400 hover:bg-green-100 hover:scale-105"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                          <a
                            href={`tel:${customer.whatsapp}`}
                            title="Ligar"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-muted/60 text-muted-foreground transition-all hover:border-primary/40 hover:bg-accent hover:text-primary hover:scale-105"
                          >
                            <PhoneCall className="h-3.5 w-3.5" />
                          </a>
                          <button
                            title="Editar"
                            onClick={() => handleEdit(customer)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-muted/60 text-muted-foreground transition-all hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 hover:scale-105"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            title="Remover"
                            onClick={() => handleDeleteIntent(customer)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-muted/60 text-muted-foreground transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-600 hover:scale-105"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer da tabela */}
          <div className="border-t border-border bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
            Exibindo {filtered.length} de {customers.length} clientes
          </div>
        </div>
      )}

      {/* ── Sheet de Criação/Edição ──────────────────────────────────────────── */}
      <CustomerSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        customer={editingCustomer}
      />

      {/* ── Dialog de Exclusão ────────────────────────────────────────────────── */}
      {deletingCustomer && (
        <DeleteDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          customerId={deletingCustomer.id}
          customerName={deletingCustomer.name}
        />
      )}
    </>
  );
}
