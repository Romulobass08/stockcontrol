import assert from 'node:assert/strict'
import { test } from 'node:test'
import { csvCell, nextBalance } from './inventory.js'

test('saída e inventário respeitam saldo não negativo e limite inteiro', () => {
  assert.equal(nextBalance(20, 'saida', 8), 12)
  assert.equal(nextBalance(20, 'inventario', 0), 0)
  assert.throws(() => nextBalance(6, 'saida', 7), /insuficiente/)
  assert.throws(() => nextBalance(1_000_000_000, 'entrada', 1), /limite/)
})

test('exportação escapa separadores e neutraliza fórmulas de planilha', () => {
  assert.equal(csvCell('caixa, 20"'), '"caixa, 20"""')
  for (const formula of ['=1+1',' +2+2','-1+2','@SUM(1)','\t=5']) {
    assert.ok(csvCell(formula).startsWith('"\''))
  }
})
