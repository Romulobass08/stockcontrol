import assert from 'node:assert/strict'
import { test } from 'node:test'
import { demoCatalog, demoMovements, demoProducts } from './demo-stock.js'
import { nextBalance } from './inventory.js'

test('a vitrine tem 100 SKUs e preserva a trilha de saldo em todos os 300 movimentos', () => {
  assert.equal(demoCatalog.categorias.length, 10)
  assert.equal(demoCatalog.fornecedores.length, 15)
  assert.equal(new Set(demoProducts.map(item => item.sku)).size, 100)
  assert.equal(demoMovements.length, 300)
  for (const item of demoProducts) {
    const moves = demoMovements.filter(move => move.produtoId === item.id).reverse()
    let balance = 0
    for (const move of moves) {
      assert.equal(move.saldoAnterior, balance)
      balance = nextBalance(balance, move.tipo, move.quantidade)
      assert.equal(move.saldoPosterior, balance)
    }
    assert.equal(item.saldo, balance)
  }
  assert.ok(demoProducts.some(item => item.saldo === 0))
  assert.ok(demoProducts.some(item => item.saldo > 0 && item.saldo <= item.minimo))
  assert.ok(new Set(demoMovements.slice(0, 40).map(move => move.tipo)).size > 1)
})
