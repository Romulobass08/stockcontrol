import type { Pool, RowDataPacket } from 'mysql2/promise'
import type { demoDataset } from './demo-dataset.js'

export async function dashboard(pool: Pool, demo?: typeof demoDataset) {
  const since = demo ? new Date(demo.movements[0].criadaEm) : new Date()
  since.setUTCHours(0, 0, 0, 0)
  since.setUTCDate(since.getUTCDate() - 29)
  const days = Array.from({ length: 30 }, (_, index) =>
    new Date(since.getTime() + index * 86_400_000).toISOString().slice(0, 10))
  if (demo) {
    const moves = demo.movements.filter(move => move.criadaEm >= days[0])
    return {
      ...demo.summary,
      referenciaDemo: days.at(-1),
      cadastrados: demo.products.length,
      esgotados: demo.products.filter(product => product.saldo === 0).length,
      categorias: demo.catalog.categorias.map(category => ({
        nome: category.nome,
        unidades: demo.products.filter(product => product.categoriaId === category.id)
          .reduce((sum, product) => sum + product.saldo, 0),
      })).sort((a, b) => b.unidades - a.unidades),
      reposicao: demo.products.filter(product => product.saldo <= product.minimo)
        .sort((a, b) => a.saldo - b.saldo).slice(0, 5),
      recentes: demo.movements.slice(0, 5),
      serie: days.map(dia => ({
        dia,
        entrada: moves.filter(move => move.tipo === 'entrada' && move.criadaEm.startsWith(dia))
          .reduce((sum, move) => sum + move.quantidade, 0),
        saida: moves.filter(move => move.tipo === 'saida' && move.criadaEm.startsWith(dia))
          .reduce((sum, move) => sum + move.quantidade, 0),
      })),
      maisMovidos: demo.products.map(product => ({
        nome: product.nome, sku: product.sku,
        unidades: moves.filter(move => move.produtoId === product.id).reduce((sum, move) => sum + move.quantidade, 0),
      })).filter(item => item.unidades > 0).sort((a, b) => b.unidades - a.unidades).slice(0, 5),
    }
  }

  const [totals, categories, alerts, recent, series, ranking] = await Promise.all([
    pool.query<RowDataPacket[]>(`SELECT COUNT(*) cadastrados, COUNT(CASE WHEN ativo THEN 1 END) produtos,
      CAST(COALESCE(SUM(CASE WHEN ativo THEN saldo END),0) AS CHAR) unidades,
      COUNT(CASE WHEN ativo AND saldo<=minimo THEN 1 END) alertas,
      COUNT(CASE WHEN ativo AND saldo=0 THEN 1 END) esgotados,
      CAST(CAST(COALESCE(SUM(CASE WHEN ativo THEN saldo*custo END),0) AS DECIMAL(38,2)) AS CHAR) valor FROM TblProduto`),
    pool.query<RowDataPacket[]>(`SELECT c.nome, SUM(p.saldo) unidades FROM TblProduto p
      JOIN TblCategoria c ON c.id=p.categoriaId WHERE p.ativo GROUP BY c.id,c.nome ORDER BY unidades DESC,c.nome`),
    pool.query<RowDataPacket[]>(`SELECT id,sku,nome,saldo,minimo FROM TblProduto
      WHERE ativo AND saldo<=minimo ORDER BY saldo,sku LIMIT 5`),
    pool.query<RowDataPacket[]>(`SELECT m.id,p.nome produto,m.tipo,m.quantidade,m.criadaEm
      FROM TblMovimentacao m JOIN TblProduto p ON p.id=m.produtoId ORDER BY m.criadaEm DESC,m.id DESC LIMIT 5`),
    pool.execute<RowDataPacket[]>(`SELECT DATE_FORMAT(criadaEm,'%Y-%m-%d') dia,
      SUM(CASE WHEN tipo='entrada' THEN quantidade ELSE 0 END) entrada,
      SUM(CASE WHEN tipo='saida' THEN quantidade ELSE 0 END) saida FROM TblMovimentacao
      WHERE criadaEm>=? AND criadaEm<UTC_DATE()+INTERVAL 1 DAY GROUP BY dia`, [since]),
    pool.execute<RowDataPacket[]>(`SELECT p.nome,p.sku,SUM(ABS(CAST(m.saldoPosterior AS SIGNED)-CAST(m.saldoAnterior AS SIGNED))) unidades
      FROM TblMovimentacao m JOIN TblProduto p ON p.id=m.produtoId
      WHERE m.criadaEm>=? AND m.criadaEm<UTC_DATE()+INTERVAL 1 DAY
      GROUP BY p.id,p.nome,p.sku HAVING unidades>0 ORDER BY unidades DESC,p.sku LIMIT 5`, [since]),
  ])
  return {
    ...totals[0][0], categorias: categories[0], reposicao: alerts[0], recentes: recent[0], maisMovidos: ranking[0],
    serie: days.map(dia => series[0].find(row => row.dia === dia) ?? { dia, entrada: 0, saida: 0 }),
  }
}
