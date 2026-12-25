# Concorrência e auditoria no estoque

## Invariante

Cada linha de `TblMovimentacao` preserva saldo anterior, saldo posterior, tipo, motivo e operador. O saldo de `TblProduto` só é alterado na mesma transação que grava a linha de auditoria. Ajuste de inventário é uma contagem absoluta; entrada e saída são relativas. A API rejeita saldo negativo, números não inteiros e valores acima do limite.

## Bloqueios

`recordMovement` bloqueia primeiro a conta, verifica a chave idempotente e bloqueia o produto com FOR UPDATE. Dois operadores concorrentes sobre o mesmo produto são serializados na linha do produto. O segundo enxerga o saldo confirmado pelo primeiro. A ordem de bloqueio é estável. Qualquer falha desfaz o movimento e a atualização. A chave única por operador impede repetir a mesma operação; o servidor compara o conteúdo do reenvio e trata divergência como conflito.

## SQL e relatório

Mantenha quantidades inteiras e custos DECIMAL. O painel agrega valores no banco. Na interface, o custo agregado é formatado sem converter a string decimal em ponto flutuante. Catálogo e movimentos usam paginação com deslocamento validado e parâmetros para os filtros. A exportação limita o volume, escapa aspas e protege células iniciadas por operadores de fórmula.

## Exercícios

1. Rode o teste concorrente e explique por que vence apenas uma saída de sete unidades partindo de dez.
2. Force um erro entre o INSERT de auditoria e a atualização do saldo em um teste local. Inspecione o rollback.
3. Reenvie a mesma operação e repita com a mesma chave e quantidade diferente. Compare as respostas.
4. Modele um inventário com etapa de conferência. Explique quando aplicar o ajuste absoluto.
5. Inclua um SKU iniciado por estritamente um operador de fórmula. Confirme que o CSV não o executa ao abrir.
