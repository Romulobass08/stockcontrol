// O catálogo fictício é independente do estoque operacional.
const families = [
  ['Embalagens', 'Caixa reforçada', 'Envelope reciclado', 'Filme de proteção'],
  ['Ferramentas', 'Chave combinada', 'Estilete retrátil', 'Fita métrica'],
  ['Papelaria', 'Bloco de inventário', 'Prancheta', 'Caneta para expedição'],
  ['Segurança', 'Luva de proteção', 'Óculos de segurança', 'Colete refletivo'],
  ['Limpeza', 'Pano multiuso', 'Escova industrial', 'Dispenser'],
  ['Organização', 'Caixa organizadora', 'Divisor de gaveta', 'Bandeja modular'],
  ['Etiquetagem', 'Rolo térmico', 'Etiqueta adesiva', 'Ribbon'],
  ['Expedição', 'Lacre numerado', 'Cinta de carga', 'Protetor de quina'],
  ['Manutenção', 'Lubrificante técnico', 'Abraçadeira', 'Kit de vedação'],
  ['Informática', 'Cabo de rede', 'Adaptador USB', 'Suporte de terminal'],
]
const suppliers = ['Cedro', 'Nascente', 'Aurora', 'Ipê', 'Vale', 'Sabiá', 'Farol', 'Candeia', 'Brisa', 'Lagoa', 'Horizonte', 'Pedreira', 'Vereda', 'Nuvem', 'Pontal']
const categorias = families.map(([nome], index) => ({ id: index + 1, nome }))
const fornecedores = suppliers.map((nome, index) => ({ id: index + 1, nome: 'Distribuidora ' + nome, contato: '' }))
export const demoCatalog = { categorias, fornecedores }

function decimal(cents: number) {
  return Math.trunc(cents / 100) + '.' + String(cents % 100).padStart(2, '0')
}

const referenceDay = new Date()
referenceDay.setUTCHours(8, 0, 0, 0)
const variants = ['Compact', 'Reforçado', 'Flex', 'Oficina', 'Reserva', 'Longo', 'Profissional', 'Leve', 'Max', 'Essencial']

const categoriesCount = categorias.length
const inventory = Array.from({ length: 100 }, (_, index) => {
  const id = index + 1
  const category = index % categoriesCount
  const supplier = index % fornecedores.length
  const variation = Math.floor(index / categoriesCount)
  const nome = families[category][1 + variation % 3] + ' ' + variants[variation]
  const minimo = 5 + index % 12
  const initial = 20 + index % 50
  const restock = 8 + index % 20
  const saldo = index % 8 === 0 ? 0 : index % 5 === 0 ? minimo - 2 : minimo + 6 + index % 15
  const cents = 175 + index * 131
  const operations = [
    { tipo: 'entrada', quantidade: initial, motivo: 'Recebimento de compra' },
    { tipo: 'entrada', quantidade: restock, motivo: 'Reposição do centro de distribuição' },
    { tipo: 'saida', quantidade: initial + restock - saldo, motivo: 'Expedição de pedido' },
  ] as const
  let balance = 0
  const movements = operations.map(({ tipo, quantidade, motivo }, step) => {
    const saldoAnterior = balance
    balance += tipo === 'entrada' ? quantidade : -quantidade
    return {
      id: step * 100 + id, produtoId: id, produto: nome, operador: 'Equipe logística fictícia',
      tipo: tipo as 'entrada' | 'saida' | 'inventario', quantidade, saldoAnterior, saldoPosterior: balance, motivo: String(motivo),
      criadaEm: new Date(referenceDay.getTime() - (24 - index % 19 - step * 3) * 86_400_000 + index * 60_000).toISOString(),
    }
  })
  return {
    cents, movements,
    product: {
      id, sku: 'DEP-' + String(id).padStart(3, '0'), nome, categoriaId: category + 1, fornecedorId: supplier + 1,
      saldo: balance, minimo, custo: decimal(cents), ativo: 1,
      categoria: categorias[category].nome, fornecedor: fornecedores[supplier].nome,
    },
  }
})

export const demoProducts = inventory.map(item => item.product)
export const demoMovements = inventory.flatMap(item => item.movements).sort((a, b) => b.criadaEm.localeCompare(a.criadaEm) || b.id - a.id)
export const demoSummary = {
  produtos: demoProducts.length,
  unidades: String(demoProducts.reduce((total, item) => total + item.saldo, 0)),
  alertas: demoProducts.filter(item => item.saldo <= item.minimo).length,
  valor: decimal(inventory.reduce((total, item) => total + item.product.saldo * item.cents, 0)),
}
