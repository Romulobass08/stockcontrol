import { createContext, useState } from 'react'
import { Button } from '../components.js'
import { Workspace } from '../Workspace.js'
import { demoCatalog, demoMovements, demoProducts, demoSummary } from './stock-fixture.js'
import { stockOverview } from './stock-overview.js'
import { Panel, Row } from './Inventory.styles.js'

type DemoSession = {
  overview: ReturnType<typeof stockOverview>
  read: (path: string, params?: object) => unknown
  move: (id: number, type: string, quantity: number, reason: string) => void
}

export const StockDemoContext = createContext<DemoSession | null>(null)

export function StockDemo() {
  const [data, setData] = useState({ products: demoProducts, movements: demoMovements })
  const units = data.products.reduce((sum, item) => sum + item.saldo, 0)
  const cents = data.products.reduce((sum, item) => sum + BigInt(item.saldo) * BigInt(item.custo.replace('.', '')), 0n)
  const value = (cents / 100n) + '.' + String(cents % 100n).padStart(2, '0')
  const overview = stockOverview({ ...data, catalog: demoCatalog, summary: {
    ...demoSummary, unidades: String(units), valor: value,
    alertas: data.products.filter(item => item.saldo <= item.minimo).length,
  } })
  const session: DemoSession = {
    overview,
    read(path, params) {
      if (path === 'catalogo') return demoCatalog
      const filter = (params ?? {}) as { pagina?: number; busca?: string; categoria?: string; fornecedor?: string; baixo?: string }
      const offset = ((filter.pagina ?? 1) - 1) * 40
      if (path === 'movimentos') return { movimentos: data.movements.slice(offset, offset + 40), temMais: data.movements.length > offset + 40 }
      if (path === 'produtos') {
        const term = (filter.busca ?? '').trim().toLocaleLowerCase('pt-BR')
        const items = data.products.filter(item => (item.nome + ' ' + item.sku).toLocaleLowerCase('pt-BR').includes(term) &&
          (!filter.categoria || Number(filter.categoria) === item.categoriaId) &&
          (!filter.fornecedor || Number(filter.fornecedor) === item.fornecedorId) && (!filter.baixo || item.saldo <= item.minimo))
        return { produtos: items.slice(offset, offset + 40), temMais: items.length > offset + 40 }
      }
      throw new Error('Consulta indisponível na demonstração.')
    },
    move(id, type, quantity, reason) {
      const product = data.products.find(item => item.id === id)
      if (!product || !['entrada', 'saida', 'inventario'].includes(type) || !Number.isInteger(quantity) ||
          quantity < (type === 'inventario' ? 0 : 1) || quantity > 1_000_000_000 || reason.trim().length < 3) {
        throw new Error('Confira o tipo, a quantidade e o motivo.')
      }
      const next = type === 'inventario' ? quantity : product.saldo + (type === 'entrada' ? quantity : -quantity)
      if (next < 0 || next > 1_000_000_000) throw new Error('A movimentação ultrapassa os limites de estoque.')
      setData({
        products: data.products.map(item => item.id === id ? { ...item, saldo: next } : item),
        movements: [{ id: 1000 + data.movements.length, produtoId: id, produto: product.nome,
          operador: 'Simulação', tipo: type as 'entrada' | 'saida' | 'inventario', quantidade: quantity,
          saldoAnterior: product.saldo, saldoPosterior: next, motivo: reason.trim(), criadaEm: new Date().toISOString() }, ...data.movements],
      })
    },
  }
  return <StockDemoContext.Provider value={session}>
    <Workspace local banner={<Panel><Row><strong>Demonstração com dados fictícios</strong>
      <Button onClick={() => setData({ products: demoProducts, movements: demoMovements })}>Restaurar cenário</Button></Row></Panel>} />
  </StockDemoContext.Provider>
}
