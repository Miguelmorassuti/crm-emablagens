/**
 * src/lib/validations/order.ts
 * Schema Zod para criação de pedidos.
 */

import { z } from "zod";

export const orderSchema = z.object({
  customerId: z.string().min(1, "Selecione um cliente"),
  orderDate: z.string().min(1, "Informe a data do pedido"),
  totalValue: z.coerce
    .number({ invalid_type_error: "Informe o valor do pedido" })
    .min(0.01, "Valor mínimo: R$ 0,01")
    .max(999999.99, "Valor máximo excedido"),
  mainProducts: z
    .string()
    .min(3, "Descreva os produtos (mínimo 3 caracteres)")
    .max(500, "Máximo 500 caracteres"),
});

export type OrderFormValues = z.infer<typeof orderSchema>;
