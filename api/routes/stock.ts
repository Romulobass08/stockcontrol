import { demoEmail } from '../demo-account.js'
import { demoDataset, loadLocalDemo } from '../demo-dataset.js'
import { dashboard } from '../dashboard.js'
import { Router, type RequestHandler } from 'express'
import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { z } from 'zod'
import { csvCell, movementInput, recordMovement } from '../inventory.js'
import { HttpError, reply } from '../http.js'

const id = z.coerce.number().int().min(1).max(4_294_967_295)
const catalogInput = z.strictObject({
  sku: z.string().trim().min(1).max(40), nome: z.string().trim().min(1).max(120),
  categoriaId: id, fornecedorId: id.nullable(), minimo: z.number().int().min(0).max(1_000_000_000),
  custo: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/), ativo: z.boolean().default(true),
})
const pageInput = z.coerce.number().int().min(1).max(1000).default(1)
const catalogQuery = z.strictObject({
  pagina: pageInput, busca: z.string().trim().max(120).default(''), categoria: id.optional(),
  fornecedor: id.optional(), baixo: z.enum(['sim']).optional(),
})
const operator: RequestHandler = (_req, res, next) => {
  if (res.locals.user.papel !== 'admin') throw new HttpError(403, 'Operação restrita ao operador.')
  next()
}

export function stockRouter(pool: Pool, localDemo = false) {
  const router = Router()
  const demo = (res: Parameters<RequestHandler>[1]) => res.locals.user.email === demoEmail
  const dataset = () => localDemo ? loadLocalDemo(pool) : Promise.resolve(demoDataset)
  router.get('/estoque/visao-geral', async (_req, res) => {
    reply(res, 200, 'Visão geral.', [await dashboard(pool, demo(res) ? await dataset() : undefined)])
  })
  router.get('/estoque/painel', async (_req, res) => {
    if (demo(res)) return reply(res, 200, 'Resumo do estoque.', [(await dataset()).summary])
    const [[totals]] = await pool.query<RowDataPacket[]>(`
      SELECT COUNT(*) produtos, COALESCE(SUM(saldo),0) unidades,
        COALESCE(SUM(CASE WHEN saldo<=minimo THEN 1 ELSE 0 END),0) alertas,
        COALESCE(SUM(saldo*custo),0) valor
      FROM TblProduto WHERE ativo=TRUE`)
    reply(res, 200, 'Resumo do estoque.', [totals])
  })
  router.get('/estoque/catalogo', async (_req, res) => {
    if (demo(res)) return reply(res, 200, 'Catálogo carregado.', [(await dataset()).catalog])
    const [categorias] = await pool.query<RowDataPacket[]>('SELECT id,nome FROM TblCategoria ORDER BY nome LIMIT 200')
    const [fornecedores] = await pool.query<RowDataPacket[]>('SELECT id,nome,contato FROM TblFornecedor ORDER BY nome LIMIT 200')
    reply(res, 200, 'Catálogo carregado.', [{ categorias, fornecedores }])
  })
  router.post('/estoque/categorias', operator, async (req, res) => {
    const { nome } = z.strictObject({ nome: z.string().trim().min(1).max(100) }).parse(req.body)
    await pool.execute('INSERT INTO TblCategoria (nome) VALUES (?)', [nome])
    reply(res, 201, 'Categoria criada.')
  })
  router.post('/estoque/fornecedores', operator, async (req, res) => {
    const { nome, contato } = z.strictObject({
      nome: z.string().trim().min(1).max(100), contato: z.string().trim().max(254).default(''),
    }).parse(req.body)
    await pool.execute('INSERT INTO TblFornecedor (nome,contato) VALUES (?,?)', [nome, contato])
    reply(res, 201, 'Fornecedor criado.')
  })
  router.get('/estoque/produtos', async (req, res) => {
    const data = catalogQuery.parse(req.query)
    const offset = (data.pagina - 1) * 40
    if (demo(res)) {
      const term = data.busca.toLocaleLowerCase('pt-BR')
      const matches = (await dataset()).products.filter(item =>
        (item.nome.toLocaleLowerCase('pt-BR').includes(term) || item.sku.toLowerCase().includes(term)) &&
        (!data.categoria || data.categoria === item.categoriaId) &&
        (!data.fornecedor || data.fornecedor === item.fornecedorId) &&
        (!data.baixo || item.saldo <= item.minimo))
      return reply(res, 200, 'Produtos carregados.', [{ produtos: matches.slice(offset, offset + 40), temMais: matches.length > offset + 40 }])
    }
    const [rows] = await pool.execute<RowDataPacket[]>(`
      SELECT p.*,c.nome categoria,f.nome fornecedor FROM TblProduto p
      JOIN TblCategoria c ON c.id=p.categoriaId LEFT JOIN TblFornecedor f ON f.id=p.fornecedorId
      WHERE (?='' OR LOCATE(?,p.nome)>0 OR LOCATE(?,p.sku)>0)
      AND (? IS NULL OR p.categoriaId=?) AND (? IS NULL OR p.fornecedorId=?)
      AND (?=0 OR (p.ativo AND p.saldo<=p.minimo))
      ORDER BY p.ativo DESC,p.nome,p.id LIMIT 41 OFFSET ${offset}`, [
      data.busca,data.busca,data.busca,data.categoria ?? null,data.categoria ?? null,
      data.fornecedor ?? null,data.fornecedor ?? null,data.baixo ? 1 : 0,
    ])
    reply(res, 200, 'Produtos carregados.', [{ produtos: rows.slice(0, 40), temMais: rows.length > 40 }])
  })
  router.post('/estoque/produtos', operator, async (req, res) => {
    const data = catalogInput.parse(req.body)
    const [created] = await pool.execute<ResultSetHeader>(`
      INSERT INTO TblProduto (sku,nome,categoriaId,fornecedorId,minimo,custo,ativo) VALUES (?,?,?,?,?,?,?)`,
    [data.sku,data.nome,data.categoriaId,data.fornecedorId,data.minimo,data.custo,data.ativo])
    reply(res, 201, 'Produto criado.', [{ id: created.insertId }])
  })
  router.patch('/estoque/produtos/:id', operator, async (req, res) => {
    const product = id.parse(req.params.id)
    const data = catalogInput.parse(req.body)
    const [updated] = await pool.execute<ResultSetHeader>(`
      UPDATE TblProduto SET sku=?,nome=?,categoriaId=?,fornecedorId=?,minimo=?,custo=?,ativo=? WHERE id=?`,
    [data.sku,data.nome,data.categoriaId,data.fornecedorId,data.minimo,data.custo,data.ativo,product])
    if (!updated.affectedRows) throw new HttpError(404, 'Produto não encontrado.')
    reply(res, 200, 'Produto atualizado.')
  })
  router.post('/estoque/produtos/:id/movimentos', operator, async (req, res) => {
    const movement = await recordMovement(pool, res.locals.user.id, id.parse(req.params.id), movementInput.parse(req.body))
    reply(res, movement.repetida ? 200 : 201, 'Movimentação registrada.', [movement])
  })
  router.get('/estoque/movimentos', async (req, res) => {
    const data = z.strictObject({ produto: id.optional(), pagina: pageInput }).parse(req.query)
    const offset = (data.pagina - 1) * 40
    if (demo(res)) {
      const matches = (await dataset()).movements.filter(item => !data.produto || data.produto === item.produtoId)
      return reply(res, 200, 'Movimentações carregadas.', [{ movimentos: matches.slice(offset, offset + 40), temMais: matches.length > offset + 40 }])
    }
    const [rows] = await pool.execute<RowDataPacket[]>(`
      SELECT m.id,p.nome produto,u.nome operador,m.tipo,m.quantidade,m.saldoAnterior,m.saldoPosterior,m.motivo,m.criadaEm
      FROM TblMovimentacao m JOIN TblProduto p ON p.id=m.produtoId JOIN TblUsuario u ON u.id=m.usuarioId
      WHERE (? IS NULL OR m.produtoId=?) ORDER BY m.id DESC LIMIT 41 OFFSET ${offset}`,
    [data.produto ?? null, data.produto ?? null])
    reply(res, 200, 'Movimentações carregadas.', [{ movimentos: rows.slice(0, 40), temMais: rows.length > 40 }])
  })
  router.get('/estoque/relatorio.csv', async (_req, res) => {
    const rows = demo(res) ? (await dataset()).products : (await pool.query<RowDataPacket[]>(`
      SELECT sku,nome,saldo,minimo,custo FROM TblProduto WHERE ativo=TRUE ORDER BY id LIMIT 1001`))[0]
    if (rows.length > 1000) throw new HttpError(409, 'Relatório acima de mil registros. A exportação foi interrompida.')
    const csv = [['SKU','Produto','Saldo','Mínimo','Custo'].map(csvCell).join(',')]
    for (const row of rows) csv.push([row.sku,row.nome,row.saldo,row.minimo,row.custo].map(csvCell).join(','))
    res.attachment('estoque.csv').type('text/csv').send('\uFEFF' + csv.join('\r\n'))
  })
  return router
}
