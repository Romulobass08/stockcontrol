export function formatMoney(value: string) {
  const [integer, decimals = ''] = value.split('.')
  return 'R$ ' + new Intl.NumberFormat('pt-BR').format(BigInt(integer)) + ',' + decimals.padEnd(2, '0')
}

export function count(value: string | number) {
  return new Intl.NumberFormat('pt-BR').format(BigInt(value))
}

export function movementLabel(type: string) {
  if (type === 'entrada') return 'Entrada'
  if (type === 'saida') return 'Saída'
  return 'Inventário'
}
