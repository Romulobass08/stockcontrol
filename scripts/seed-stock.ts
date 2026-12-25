import { randomUUID } from 'node:crypto'
import type { Connection, ResultSetHeader, RowDataPacket } from 'mysql2/promise'

export async function seedStock(db: Connection, adminEmail: string) {
  const [[admin]] = await db.execute<RowDataPacket[]>('SELECT id FROM TblUsuario WHERE email=? AND papel=?', [adminEmail, 'admin'])
  if (!admin) throw new Error()
  for (const name of ['Embalagens', 'Ferramentas', 'Papelaria']) {
    await db.execute('INSERT INTO TblCategoria (nome) VALUES (?) ON DUPLICATE KEY UPDATE id=id', [name])
  }
  for (const name of ['Suprimentos Cedro', 'Distribuidora Nascente']) {
    await db.execute('INSERT INTO TblFornecedor (nome) VALUES (?) ON DUPLICATE KEY UPDATE id=id', [name])
  }
  const [categories] = await db.query<RowDataPacket[]>('SELECT id,nome FROM TblCategoria')
  const [suppliers] = await db.query<RowDataPacket[]>('SELECT id,nome FROM TblFornecedor')
  const products = [
    ['DEMO-101','Caixa de papelão média','Embalagens','Suprimentos Cedro',24,5,'4.75'],
    ['DEMO-102','Envelope reciclado','Embalagens','Suprimentos Cedro',3,8,'1.25'],
    ['DEMO-201','Estilete retrátil','Ferramentas','Distribuidora Nascente',16,4,'8.90'],
    ['DEMO-202','Fita métrica 3 m','Ferramentas','Distribuidora Nascente',2,3,'12.10'],
    ['DEMO-301','Caderno de inventário','Papelaria','Suprimentos Cedro',18,5,'10.50'],
  ] as const
  for (const [sku,name,category,supplier,quantity,minimum,cost] of products) {
    const [[present]] = await db.execute<RowDataPacket[]>('SELECT id FROM TblProduto WHERE sku=?', [sku])
    if (present) continue
    const [item] = await db.execute<ResultSetHeader>(`
      INSERT INTO TblProduto (sku,nome,categoriaId,fornecedorId,minimo,custo) VALUES (?,?,?,?,?,?)`,
    [sku,name,categories.find(row => row.nome === category)?.id,suppliers.find(row => row.nome === supplier)?.id,minimum,cost])
    await db.execute(`
      INSERT INTO TblMovimentacao (produtoId,usuarioId,chave,tipo,quantidade,saldoAnterior,saldoPosterior,motivo)
      VALUES (?,?,?,'entrada',?,0,?,'Carga fictícia inicial')`, [item.insertId,admin.id,randomUUID(),quantity,quantity])
    await db.execute('UPDATE TblProduto SET saldo=? WHERE id=?', [quantity,item.insertId])
    if (quantity > 5) {
      await db.execute(`
        INSERT INTO TblMovimentacao (produtoId,usuarioId,chave,tipo,quantidade,saldoAnterior,saldoPosterior,motivo)
        VALUES (?,?,?,'saida',1,?,?,'Expedição fictícia')`, [item.insertId,admin.id,randomUUID(),quantity,quantity - 1])
      await db.execute('UPDATE TblProduto SET saldo=? WHERE id=?', [quantity - 1,item.insertId])
    }
  }
}
