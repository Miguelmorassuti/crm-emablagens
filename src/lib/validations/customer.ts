/**
 * src/lib/validations/customer.ts
 * Schema Zod para criação e edição de clientes.
 */

import { z } from "zod";

export const SEGMENT_OPTIONS = [
  { value: "PIZZARIA",     label: "Pizzaria" },
  { value: "HAMBURGUERIA", label: "Hamburgueria" },
  { value: "PADARIA",      label: "Padaria" },
  { value: "RESTAURANTE",  label: "Restaurante" },
  { value: "DOCERIA",      label: "Doçaria" },
  { value: "LANCHONETE",   label: "Lanchonete" },
  { value: "SORVETERIA",   label: "Sorveteria" },
  { value: "OUTROS",       label: "Outros" },
] as const;

export const SEGMENT_VALUES = SEGMENT_OPTIONS.map((s) => s.value) as [
  string,
  ...string[]
];

export const customerSchema = z.object({
  name: z
    .string()
    .min(2, "Nome deve ter ao menos 2 caracteres")
    .max(100, "Nome muito longo"),
  contactName: z
    .string()
    .min(2, "Nome do contato deve ter ao menos 2 caracteres")
    .max(100, "Nome muito longo"),
  whatsapp: z
    .string()
    .min(10, "WhatsApp inválido — mínimo 10 dígitos")
    .max(15, "WhatsApp inválido — máximo 15 dígitos")
    .regex(/^\d+$/, "Apenas números, sem espaços ou traços"),
  segment: z.enum(SEGMENT_VALUES as [string, ...string[]], {
    errorMap: () => ({ message: "Selecione um segmento" }),
  }),
  restockCycleDays: z.coerce
    .number({ invalid_type_error: "Informe o ciclo em dias" })
    .int("Apenas números inteiros")
    .min(1, "Ciclo mínimo: 1 dia")
    .max(365, "Ciclo máximo: 365 dias"),
  lastOrderDate: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
  notes: z.string().max(500, "Máximo 500 caracteres").nullable().optional(),
});

export type CustomerFormValues = z.infer<typeof customerSchema>;
