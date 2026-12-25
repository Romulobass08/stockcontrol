# StockControl

Siga [as instruções centrais](../AGENTS.md). Mudança de saldo exige movimentação auditada na mesma transação. Preserve a ordem de bloqueio usuário → produto e a chave idempotente por usuário. Valores monetários são DECIMAL em SQL e strings no JavaScript. O seed usa somente dados fictícios e conexão local.
