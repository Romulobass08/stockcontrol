import type { demoCatalog, demoProducts, demoMovements, demoSummary } from './stock-fixture.js'
export type StockScenario = { catalog: typeof demoCatalog; products: typeof demoProducts; movements: typeof demoMovements; summary: typeof demoSummary }

export function stockOverview(demo: StockScenario) {
  const since = new Date(demo.movements[0].criadaEm)
  since.setUTCHours(0, 0, 0, 0)
  since.setUTCDate(since.getUTCDate() - 29)
  const days = Array.from({ length: 30 }, (_, index) =>
    new Date(since.getTime() + index * 86_400_000).toISOString().slice(0, 10))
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
