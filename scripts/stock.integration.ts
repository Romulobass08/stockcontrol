import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { parseEnv } from 'node:util'
import { createPool, type Pool, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise'
import { databaseEnv, databaseOptions } from '../api/db-config.js'
import { recordMovement } from '../api/inventory.js'

test('MySQL conserva saldo e histórico com concorrência, reenvio, rollback e permissões', async t => {
  const env = parseEnv(await readFile('.env','utf8'))
  const db = databaseEnv.parse(env)
  assert.deepEqual([env.NODE_ENV,db.DB_PROFILE,db.DB_HOST,db.DB_PORT,db.DB_NAME], ['development','local','localhost',3312,'stockcontrol'])
  const pool = createPool({ ...databaseOptions(db), connectionLimit: 4 })
  let category = 0
  let product = 0
  let secondOperator = 0
  t.after(async () => {
    try {
      if (product) {
        await pool.execute('DELETE FROM TblMovimentacao WHERE produtoId=?',[product])
        await pool.execute('DELETE FROM TblProduto WHERE id=?',[product])
      }
      if (category) await pool.execute('DELETE FROM TblCategoria WHERE id=?',[category])
      if (secondOperator) await pool.execute('DELETE FROM TblUsuario WHERE id=?',[secondOperator])
    } finally { await pool.end() }
  })
  const [[operator]] = await pool.execute<RowDataPacket[]>("SELECT id,senhaHash FROM TblUsuario WHERE papel='admin' ORDER BY id LIMIT 1")
  const [[viewer]] = await pool.execute<RowDataPacket[]>("SELECT id FROM TblUsuario WHERE papel='usuario' ORDER BY id LIMIT 1")
  assert.ok(operator && viewer, 'Execute o seed local antes da integração.')
  const suffix = randomUUID()
  const [second] = await pool.execute<ResultSetHeader>(
    "INSERT INTO TblUsuario (nome,email,senhaHash,papel) VALUES (?,?,?,'admin')",
    ['Operador fictício',suffix+'@test.local',operator.senhaHash])
  secondOperator = second.insertId
  const [cat] = await pool.execute<ResultSetHeader>('INSERT INTO TblCategoria (nome) VALUES (?)',[suffix])
  category = cat.insertId
  const [item] = await pool.execute<ResultSetHeader>('INSERT INTO TblProduto (sku,nome,categoriaId) VALUES (?,?,?)',[suffix,'Produto de teste',category])
  product = item.insertId
  const entry = { chave: randomUUID(), tipo: 'entrada' as const, quantidade: 10, motivo: 'Entrada de integração' }
  assert.equal((await recordMovement(pool, operator.id, product, entry)).saldo,10)
  assert.equal((await recordMovement(pool, operator.id, product, entry)).repetida,true)
  await assert.rejects(recordMovement(pool, operator.id, product, { ...entry, quantidade: 11 }), /chave/)
  await assert.rejects(recordMovement(pool, viewer.id, product, { ...entry, chave: randomUUID() }), /restrita/)
  const results = await Promise.allSettled([operator.id,secondOperator].map(actor =>
    recordMovement(pool,actor,product,{ chave:randomUUID(),tipo:'saida',quantidade:7,motivo:'Expedição de integração' })))
  assert.equal(results.filter(result => result.status === 'fulfilled').length,1)
  const rejected = results.find(result => result.status === 'rejected')
  assert.match(String(rejected?.reason), /insuficiente/)
  const sabotaged = {
    async getConnection() {
      const connection = await pool.getConnection()
      return new Proxy(connection, {
        get(target, key) {
          if (key === 'execute') return (sql: string, values: unknown[]) => {
            if (sql.startsWith('UPDATE TblProduto SET saldo')) throw new Error('falha simulada após auditoria')
            return target.execute(sql, values as never)
          }
          const value = Reflect.get(target, key)
          return typeof value === 'function' ? value.bind(target) : value
        },
      })
    },
  } as unknown as Pool
  await assert.rejects(recordMovement(sabotaged, operator.id, product, {
    chave: randomUUID(), tipo: 'entrada', quantidade: 2, motivo: 'Teste de rollback',
  }), /falha simulada após auditoria/)
  const [[balance]] = await pool.execute<RowDataPacket[]>('SELECT saldo FROM TblProduto WHERE id=?',[product])
  const [ledger] = await pool.execute<RowDataPacket[]>(
    'SELECT saldoAnterior,saldoPosterior FROM TblMovimentacao WHERE produtoId=? ORDER BY id',[product])
  assert.equal(balance.saldo,3)
  assert.deepEqual(ledger.map(row => [row.saldoAnterior,row.saldoPosterior]),[[0,10],[10,3]])
})
