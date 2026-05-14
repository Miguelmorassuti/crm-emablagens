/**
 * src/lib/restock.ts
 * Utilitários para calcular o status de reposição de estoque dos clientes.
 */

export type RestockStatus = "CRITICO" | "URGENTE" | "PROXIMO" | "EM_DIA" | "SEM_PEDIDO";

export interface RestockInfo {
  status: RestockStatus;
  daysLeft: number | null;      // null se nunca comprou
  daysOverdue: number | null;   // positivo se já venceu
  nextRestockDate: Date | null;
}

/**
 * Calcula o status de reposição com base na última compra e no ciclo médio.
 *
 * Regras:
 *  🔴 CRITICO   → já passou do prazo (daysLeft < 0)
 *  🟠 URGENTE   → 0 a 3 dias restantes
 *  🔵 PROXIMO   → 4 a 7 dias restantes
 *  🟢 EM_DIA    → mais de 7 dias restantes
 *  ⚪ SEM_PEDIDO → nunca registrou uma compra
 */
export function getRestockInfo(
  lastOrderDate: Date | null,
  restockCycleDays: number
): RestockInfo {
  if (!lastOrderDate) {
    return {
      status: "SEM_PEDIDO",
      daysLeft: null,
      daysOverdue: null,
      nextRestockDate: null,
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const last = new Date(lastOrderDate);
  last.setHours(0, 0, 0, 0);

  const daysSinceOrder = Math.floor(
    (today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
  );

  const daysLeft = restockCycleDays - daysSinceOrder;

  const nextRestockDate = new Date(last);
  nextRestockDate.setDate(nextRestockDate.getDate() + restockCycleDays);

  let status: RestockStatus;
  if (daysLeft < 0) status = "CRITICO";
  else if (daysLeft <= 3) status = "URGENTE";
  else if (daysLeft <= 7) status = "PROXIMO";
  else status = "EM_DIA";

  return {
    status,
    daysLeft,
    daysOverdue: daysLeft < 0 ? Math.abs(daysLeft) : 0,
    nextRestockDate,
  };
}

/** Labels de exibição para o status */
export const RESTOCK_STATUS_LABELS: Record<RestockStatus, string> = {
  CRITICO: "Vencido",
  URGENTE: "Urgente",
  PROXIMO: "Em breve",
  EM_DIA: "Em dia",
  SEM_PEDIDO: "Sem pedido",
};

/** Labels de exibição para os segmentos */
export const SEGMENT_LABELS: Record<string, string> = {
  PIZZARIA: "Pizzaria",
  HAMBURGUERIA: "Hamburgueria",
  PADARIA: "Padaria",
  RESTAURANTE: "Restaurante",
  DOCERIA: "Doçaria",
  LANCHONETE: "Lanchonete",
  SORVETERIA: "Sorveteria",
  OUTROS: "Outros",
};

/** Formata um valor monetário em Real brasileiro */
export function formatCurrency(value: number | string): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num);
}

/** Formata uma data no padrão dd/mm/yyyy */
export function formatDate(date: Date | string | null): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("pt-BR").format(new Date(date));
}
