/**
 * prisma/seed.ts
 *
 * Seed para o CRM Multiembalagens Pompéia.
 * Usa pg nativo para inserção direta no banco (Prisma v7 + Neon).
 *
 * Distribuição de alertas de reposição:
 *  🔴 CRÍTICO   → lastOrderDate + restockCycleDays < HOJE (já vencido)
 *  🟡 URGENTE   → próximos 3 dias
 *  🟢 PRÓXIMO   → próximos 4–7 dias
 *  ⚪ EM DIA    → mais de 7 dias restantes
 */

import pg from "pg";

// Helper: subtrai N dias a partir de hoje
function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(10, 0, 0, 0);
  return d;
}

// Helper: gera um CUID-like simples para IDs
function cuid(): string {
  return "c" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

async function main() {
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL não definida no .env");

  console.log("🔗 Conectando ao Neon...");
  const client = new pg.Client({ connectionString });
  await client.connect();
  console.log("✅ Conectado!\n");

  // ─── Limpeza das tabelas (ordem respeitando FK) ─────────────────────────
  console.log("🧹 Limpando tabelas...");
  await client.query("DELETE FROM orders");
  await client.query("DELETE FROM customers");
  await client.query("DELETE FROM users");

  // ─── Usuário administrador ───────────────────────────────────────────────
  const userId = cuid();
  await client.query(
    `INSERT INTO users (id, name, email, "createdAt", "updatedAt")
     VALUES ($1, $2, $3, NOW(), NOW())`,
    [userId, "Carlos Pompéia", "carlos@multiembalagens.com.br"]
  );
  console.log("✅ Usuário criado: Carlos Pompéia");

  // ─── Clientes Mockados ───────────────────────────────────────────────────
  // Estratégia dos lastOrderDate + restockCycleDays:
  //   🔴 Crítico:  comprou há 18d, ciclo 15d  → 3 dias vencido
  //   🔴 Crítico:  comprou há 22d, ciclo 20d  → 2 dias vencido
  //   🟡 Urgente:  comprou há 13d, ciclo 14d  → vence amanhã
  //   🟡 Urgente:  comprou há 27d, ciclo 28d  → vence em 1 dia
  //   🟢 Próximo:  comprou há 10d, ciclo 15d  → vence em 5 dias
  //   🟢 Próximo:  comprou há 21d, ciclo 28d  → vence em 7 dias
  //   ⚪ Em dia:   comprou há 5d,  ciclo 30d  → vence em 25 dias
  //   ⚪ Em dia:   comprou há 2d,  ciclo 15d  → vence em 13 dias
  //   ⛔ Inativo:  deve ser ignorado nos alertas

  const customers = [
    // 🔴 CRÍTICO
    {
      id: cuid(), name: "Pizzaria do Zé", contactName: "José Ferreira",
      whatsapp: "11991234567", segment: "PIZZARIA",
      lastOrderDate: daysAgo(18), restockCycleDays: 15,
      notes: "Compra toda semana às sextas. Prefere embalagens brancas.", isActive: true,
    },
    {
      id: cuid(), name: "Burger House Centro", contactName: "Amanda Oliveira",
      whatsapp: "11987654321", segment: "HAMBURGUERIA",
      lastOrderDate: daysAgo(22), restockCycleDays: 20,
      notes: "Vai muito nos caixas de hambúrguer e sacolas kraft.", isActive: true,
    },
    // 🟡 URGENTE
    {
      id: cuid(), name: "Padaria Central", contactName: "Roberto Alves",
      whatsapp: "11998765432", segment: "PADARIA",
      lastOrderDate: daysAgo(13), restockCycleDays: 14,
      notes: "Maior volume em sacos de papel e caixas de bolo.", isActive: true,
    },
    {
      id: cuid(), name: "Sorveteria Bella Gelato", contactName: "Mariana Costa",
      whatsapp: "11912345678", segment: "SORVETERIA",
      lastOrderDate: daysAgo(27), restockCycleDays: 28,
      notes: "Pedidos grandes no verão. Copinhos e paletas.", isActive: true,
    },
    // 🟢 PRÓXIMO
    {
      id: cuid(), name: "Lanchonete Sabor & Arte", contactName: "Fábio Santos",
      whatsapp: "11955551234", segment: "LANCHONETE",
      lastOrderDate: daysAgo(10), restockCycleDays: 15,
      notes: "Prefere caixas de papelão duplex. Compra mensal.", isActive: true,
    },
    {
      id: cuid(), name: "Doçaria Encanto", contactName: "Patrícia Mendes",
      whatsapp: "11933334567", segment: "DOCERIA",
      lastOrderDate: daysAgo(21), restockCycleDays: 28,
      notes: "Muito sazonal, pico no Dia dos Namorados e Natal.", isActive: true,
    },
    // ⚪ EM DIA
    {
      id: cuid(), name: "Restaurante Família Bongiorno", contactName: "Luigi Bongiorno",
      whatsapp: "11944445678", segment: "RESTAURANTE",
      lastOrderDate: daysAgo(5), restockCycleDays: 30,
      notes: "Restaurante italiano, alto volume em guardanapos e descartáveis.", isActive: true,
    },
    {
      id: cuid(), name: "Hamburgueria The Stack", contactName: "Thiago Lima",
      whatsapp: "11966667890", segment: "HAMBURGUERIA",
      lastOrderDate: daysAgo(2), restockCycleDays: 15,
      notes: "Novo cliente, em fase de teste. Pedido inicial de avaliação.", isActive: true,
    },
    // ⛔ INATIVO
    {
      id: cuid(), name: "Bistrô Desativado", contactName: "Carlos Nunes",
      whatsapp: "11900000000", segment: "RESTAURANTE",
      lastOrderDate: daysAgo(60), restockCycleDays: 30,
      notes: "Estabelecimento fechado temporariamente.", isActive: false,
    },
  ];

  for (const c of customers) {
    await client.query(
      `INSERT INTO customers (id, name, "contactName", whatsapp, segment, "lastOrderDate", "restockCycleDays", notes, "isActive", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5::\"Segment\", $6, $7, $8, $9, NOW(), NOW())`,
      [c.id, c.name, c.contactName, c.whatsapp, c.segment, c.lastOrderDate, c.restockCycleDays, c.notes, c.isActive]
    );
  }
  console.log(`✅ ${customers.length} clientes criados`);

  // ─── Histórico de Pedidos ────────────────────────────────────────────────
  const [piza, burger, padaria, sorvete, lanche, docaria, bongiorno, stack] = customers;

  const orders = [
    // Pizzaria do Zé — 3 pedidos
    { customerId: piza.id, orderDate: daysAgo(18), totalValue: 1850.00, mainProducts: "2000 Caixas de Pizza G, 500 Caixas de Pizza P, 300 Sacos Kraft" },
    { customerId: piza.id, orderDate: daysAgo(33), totalValue: 1620.50, mainProducts: "1800 Caixas de Pizza G, 400 Caixas de Pizza M" },
    { customerId: piza.id, orderDate: daysAgo(48), totalValue: 1710.00, mainProducts: "1900 Caixas de Pizza G, 300 Sacos Kraft Pequenos" },
    // Burger House Centro — 2 pedidos
    { customerId: burger.id, orderDate: daysAgo(22), totalValue: 980.00, mainProducts: "1000 Caixas de Hambúrguer M, 500 Sacolas Kraft, 2000 Guardanapos" },
    { customerId: burger.id, orderDate: daysAgo(42), totalValue: 850.00, mainProducts: "800 Caixas de Hambúrguer G, 600 Sacolas Kraft" },
    // Padaria Central — 2 pedidos
    { customerId: padaria.id, orderDate: daysAgo(13), totalValue: 430.00, mainProducts: "500 Sacos de Papel Branco 1kg, 200 Caixas de Bolo 30x30, 100 Caixas de Bolo 20x20" },
    { customerId: padaria.id, orderDate: daysAgo(27), totalValue: 380.00, mainProducts: "400 Sacos de Papel Branco 1kg, 150 Caixas de Bolo 30x30" },
    // Sorveteria Bella Gelato — 1 pedido
    { customerId: sorvete.id, orderDate: daysAgo(27), totalValue: 620.00, mainProducts: "2000 Copinhos Descartáveis 150ml, 1000 Copinhos 300ml, 500 Colheres Descartáveis" },
    // Lanchonete Sabor & Arte — 2 pedidos
    { customerId: lanche.id, orderDate: daysAgo(10), totalValue: 760.00, mainProducts: "800 Caixas de Papelão Duplex, 400 Embalagens Hot Dog, 1000 Canudos" },
    { customerId: lanche.id, orderDate: daysAgo(25), totalValue: 690.00, mainProducts: "700 Caixas de Papelão Duplex, 500 Embalagens Hot Dog" },
    // Doçaria Encanto — 1 pedido
    { customerId: docaria.id, orderDate: daysAgo(21), totalValue: 540.00, mainProducts: "300 Caixas Bombom Branco, 500 Forminhas N.5, 200 Sacos Celofane" },
    // Restaurante Família Bongiorno — 2 pedidos
    { customerId: bongiorno.id, orderDate: daysAgo(5), totalValue: 1240.00, mainProducts: "5000 Guardanapos, 1000 Palhetas Agitadoras, 500 Copos Descartáveis 200ml" },
    { customerId: bongiorno.id, orderDate: daysAgo(35), totalValue: 1100.00, mainProducts: "4000 Guardanapos, 800 Palhetas, 300 Embalagens Marmita" },
    // Hamburgueria The Stack — 1 pedido
    { customerId: stack.id, orderDate: daysAgo(2), totalValue: 310.00, mainProducts: "300 Caixas de Hambúrguer M, 200 Sacolas Kraft, 500 Guardanapos" },
  ];

  for (const o of orders) {
    await client.query(
      `INSERT INTO orders (id, "orderDate", "totalValue", "mainProducts", "customerId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [cuid(), o.orderDate, o.totalValue, o.mainProducts, o.customerId]
    );
  }
  console.log(`✅ ${orders.length} pedidos criados`);

  // ─── Resumo Final ────────────────────────────────────────────────────────
  console.log("\n📊 Resumo do Seed:");
  console.log("  🔴 Crítico (vencidos):   2 clientes — Pizzaria do Zé, Burger House Centro");
  console.log("  🟡 Urgente (1–3 dias):   2 clientes — Padaria Central, Sorveteria Bella Gelato");
  console.log("  🟢 Próximo (4–7 dias):   2 clientes — Lanchonete Sabor & Arte, Doçaria Encanto");
  console.log("  ⚪ Em dia (>7 dias):     2 clientes — Restaurante Família Bongiorno, Hamburgueria The Stack");
  console.log("  ⛔ Inativo:              1 cliente  — Bistrô Desativado (não aparece nos alertas)");
  console.log("\n✅ Seed concluído com sucesso!");

  await client.end();
}

main().catch((e) => {
  console.error("❌ Erro no seed:", e);
  process.exit(1);
});
