// A vitrine pública usa dados próprios para nunca consultar o estoque operacional.
const categorias = [{ id: 1, nome: 'Embalagens' }, { id: 2, nome: 'Ferramentas' }, { id: 3, nome: 'Papelaria' }]
const fornecedores = [{ id: 1, nome: 'Suprimentos Cedro', contato: '' }, { id: 2, nome: 'Distribuidora Nascente', contato: '' }]
export const demoCatalog = { categorias, fornecedores }

const items = [
  [1, 'DEMO-101', 'Caixa de papelão média', 1, 1, 23, 5, 475],
  [2, 'DEMO-102', 'Envelope reciclado', 1, 1, 3, 8, 125],
  [3, 'DEMO-201', 'Estilete retrátil', 2, 2, 15, 4, 890],
  [4, 'DEMO-202', 'Fita métrica 3 m', 2, 2, 2, 3, 1210],
  [5, 'DEMO-301', 'Caderno de inventário', 3, 1, 17, 5, 1050],
] as const

function decimal(cents: number) {
  return Math.trunc(cents / 100) + '.' + String(cents % 100).padStart(2, '0')
}

export const demoProducts = items.map(([id, sku, nome, categoriaId, fornecedorId, saldo, minimo, cents]) => ({
  id, sku, nome, categoriaId, fornecedorId, saldo, minimo, custo: decimal(cents), ativo: 1,
  categoria: categorias[categoriaId - 1].nome, fornecedor: fornecedores[fornecedorId - 1].nome,
}))

export const demoMovements = demoProducts.map(item => ({
  id: item.id, produtoId: item.id, produto: item.nome, operador: 'Carga fictícia',
  tipo: 'entrada', quantidade: item.saldo, saldoAnterior: 0, saldoPosterior: item.saldo,
  motivo: 'Carga demonstrativa', criadaEm: '2026-12-25T12:00:00Z',
}))

export const demoSummary = {
  produtos: items.length,
  unidades: String(demoProducts.reduce((total, item) => total + item.saldo, 0)),
  alertas: demoProducts.filter(item => item.saldo <= item.minimo).length,
  valor: decimal(items.reduce((total, item) => total + item[5] * item[7], 0)),
}
