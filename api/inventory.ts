import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { z } from 'zod'
import { HttpError } from './http.js'

export const movementInput = z.strictObject({
  chave: z.uuid(),
  tipo: z.enum(['entrada', 'saida', 'inventario']),
  quantidade: z.number().int().min(0).max(1_000_000_000),
  motivo: z.string().trim().min(3).max(250),
}).refine(data => data.tipo === 'inventario' || data.quantidade > 0)

export function nextBalance(before: number, type: z.infer<typeof movementInput>['tipo'], quantity: number) {
  const after = type === 'inventario' ? quantity : before + (type === 'entrada' ? quantity : -quantity)
  if (!Number.isSafeInteger(after) || after < 0 || after > 1_000_000_000) {
    throw new HttpError(409, after < 0 ? 'Estoque insuficiente.' : 'Quantidade acima do limite.')
  }
  return after
}

export async function recordMovement(pool: Pool, actor: number, product: number, data: z.infer<typeof movementInput>) {
  const db = await pool.getConnection()
  try {
    await db.beginTransaction()
    // A chave idempotente pertence ao usuário. Bloqueie a conta antes do produto.
    const [[user]] = await db.execute<RowDataPacket[]>('SELECT papel,ativo FROM TblUsuario WHERE id=? FOR UPDATE', [actor])
    if (!user?.ativo || user.papel !== 'admin') throw new HttpError(403, 'Operação restrita ao operador.')
    const [[previous]] = await db.execute<RowDataPacket[]>(`
      SELECT id,produtoId,tipo,quantidade,motivo,saldoPosterior FROM TblMovimentacao WHERE usuarioId=? AND chave=?`,
    [actor, data.chave])
    if (previous) {
      if (previous.produtoId !== product || previous.tipo !== data.tipo ||
          previous.quantidade !== data.quantidade || previous.motivo !== data.motivo) {
        throw new HttpError(409, 'A chave já pertence a outra movimentação.')
      }
      await db.commit()
      return { id: previous.id, saldo: previous.saldoPosterior, repetida: true }
    }
    const [[item]] = await db.execute<RowDataPacket[]>('SELECT saldo,ativo FROM TblProduto WHERE id=? FOR UPDATE', [product])
    if (!item?.ativo) throw new HttpError(404, 'Produto ativo não encontrado.')
    const after = nextBalance(item.saldo, data.tipo, data.quantidade)
    const [entry] = await db.execute<ResultSetHeader>(`
      INSERT INTO TblMovimentacao (produtoId,usuarioId,chave,tipo,quantidade,saldoAnterior,saldoPosterior,motivo)
      VALUES (?,?,?,?,?,?,?,?)`,
    [product, actor, data.chave, data.tipo, data.quantidade, item.saldo, after, data.motivo])
    await db.execute('UPDATE TblProduto SET saldo=? WHERE id=?', [after, product])
    await db.commit()
    return { id: entry.insertId, saldo: after, repetida: false }
  } catch (error) {
    await db.rollback()
    throw error
  } finally { db.release() }
}

export function csvCell(value: unknown) {
  let text = String(value ?? '')
  if (/^[\s\uFEFF]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
