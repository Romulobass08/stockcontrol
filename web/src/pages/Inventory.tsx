import { useEffect, useState, type FormEvent } from 'react'
import { api, errorMessage, useAuth } from '../auth.js'
import { Button, ErrorMessage, Modal } from '../components.js'
import { Cards, Form, Layout, Logistics, LowStock, Neutral, Panel, Row, Stat, StockRow } from './Inventory.styles.js'

type Item = { id: number; sku: string; nome: string; categoria: string; fornecedor: string | null;
  categoriaId: number; fornecedorId: number | null; saldo: number; minimo: number; custo: string; ativo: number }
type Option = { id: number; nome: string }
type Summary = { produtos: number; unidades: string; alertas: number; valor: string }
type Movement = { quantidade?: number; criadaEm?: string; id: number; produto: string; operador: string; tipo: string; saldoAnterior: number; saldoPosterior: number; motivo: string }
type Dialog = 'produto' | 'mover' | 'categoria' | 'fornecedor' | 'sair'
const initialFilters = { busca: '', categoria: '', fornecedor: '', baixo: '' }

function formatMoney(value: string) {
  const [integer, decimals = ''] = value.split('.')
  return 'R$ ' + new Intl.NumberFormat('pt-BR').format(BigInt(integer)) + ',' + decimals.padEnd(2, '0')
}

export function Inventory() {
  const auth = useAuth()
  const operator = auth.user?.papel === 'admin'
  const [summary, setSummary] = useState<Summary>()
  const [categories, setCategories] = useState<Option[]>([])
  const [suppliers, setSuppliers] = useState<Option[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [history, setHistory] = useState<Movement[]>([])
  const [filter, setFilter] = useState(initialFilters)
  const [page, setPage] = useState(1)
  const [historyPage, setHistoryPage] = useState(1)
  const [moreHistory, setMoreHistory] = useState(false)
  const [more, setMore] = useState(false)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [selected, setSelected] = useState<Item | null>(null)
  const [movementKey, setMovementKey] = useState('')
  const headers = { Authorization: 'Bearer ' + auth.token }

  async function get<T>(path: string, signal: AbortSignal, params?: object) {
    const reply = await api.get<{ resultado: T[] }>('/estoque/' + path, { headers, signal, params })
    return reply.data.resultado[0]
  }

  useEffect(() => {
    if (!auth.token) return
    const controller = new AbortController()
    Promise.all([
      get<Summary>('painel', controller.signal),
      get<{ categorias: Option[]; fornecedores: Option[] }>('catalogo', controller.signal),
    ]).then(([totals, catalog]) => {
      setSummary(totals); setCategories(catalog.categorias); setSuppliers(catalog.fornecedores)
    }).catch(failure => { if (!controller.signal.aborted) setError(errorMessage(failure)) })
    return () => controller.abort()
  }, [auth.token, revision])

  useEffect(() => {
    if (!auth.token) return
    const controller = new AbortController()
    setLoading(true)
    const params = { pagina: page, ...Object.fromEntries(Object.entries(filter).filter(([, value]) => value)) }
    get<{ produtos: Item[]; temMais: boolean }>('produtos', controller.signal, params).then(data => {
      setItems(data.produtos); setMore(data.temMais)
    }).catch(failure => { if (!controller.signal.aborted) setError(errorMessage(failure)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [auth.token, revision, filter, page])

  useEffect(() => {
    if (!auth.token) return
    const controller = new AbortController()
    get<{ movimentos: Movement[]; temMais: boolean }>('movimentos', controller.signal, { pagina: historyPage })
      .then(data => { setHistory(data.movimentos); setMoreHistory(data.temMais) })
      .catch(failure => { if (!controller.signal.aborted) setError(errorMessage(failure)) })
    return () => controller.abort()
  }, [auth.token, revision, historyPage])

  function open(next: Dialog, item?: Item) {
    setError('')
    setSelected(item ?? null)
    if (next === 'mover') setMovementKey(crypto.randomUUID())
    setDialog(next)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    const values = new FormData(event.currentTarget)
    try {
      if (dialog === 'produto') {
        await api.request({ method: selected ? 'patch' : 'post', headers,
          url: '/estoque/produtos' + (selected ? '/' + selected.id : ''),
          data: { sku: values.get('sku'), nome: values.get('nome'), categoriaId: Number(values.get('categoriaId')),
            fornecedorId: Number(values.get('fornecedorId')) || null, minimo: Number(values.get('minimo')),
            custo: String(values.get('custo')).replace(',', '.'), ativo: values.has('ativo') } })
      } else if (dialog === 'mover' && selected) {
        await api.post('/estoque/produtos/' + selected.id + '/movimentos', {
          chave: movementKey, tipo: values.get('tipo'), quantidade: Number(values.get('quantidade')), motivo: values.get('motivo'),
        }, { headers })
      } else if (dialog === 'categoria' || dialog === 'fornecedor') {
        await api.post('/estoque/' + (dialog === 'categoria' ? 'categorias' : 'fornecedores'),
          Object.fromEntries(values), { headers })
      }
      setNotice('Alteração registrada.')
      setDialog(null)
      setRevision(previous => previous + 1)
    } catch (failure) { setError(errorMessage(failure)) }
    finally { setBusy(false) }
  }

  async function download() {
    try {
      const response = await api.get<Blob>('/estoque/relatorio.csv', { headers, responseType: 'blob' })
      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url; link.download = 'estoque.csv'; link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
    } catch (failure) { setError(errorMessage(failure)) }
  }

  function filterBy(key: keyof typeof initialFilters, value: string) {
    setFilter(previous => ({ ...previous, [key]: value })); setPage(1)
  }

  return <Layout as="section">
    <Row><h1>Controle de estoque</h1><Neutral onClick={() => open('sair')}>Sair</Neutral></Row>
    {summary && <Cards>
      <Stat>Produtos ativos <strong>{summary.produtos}</strong></Stat>
      <Stat>Unidades <strong>{summary.unidades}</strong></Stat>
      <Stat>No mínimo ou abaixo <strong>{summary.alertas}</strong></Stat>
      <Stat>Valor de estoque <strong>{formatMoney(summary.valor)}</strong></Stat>
    </Cards>}
    {notice && <p role="status">{notice}</p>}
    {error && !dialog && <ErrorMessage>{error}</ErrorMessage>}
    <Logistics><Panel className="catalog">
      <Row><h2>Catálogo do armazém</h2>{operator && <><Button onClick={() => open('produto')}>Novo produto</Button>
        <Neutral onClick={() => open('categoria')}>Nova categoria</Neutral>
        <Neutral onClick={() => open('fornecedor')}>Novo fornecedor</Neutral></>}
        <Neutral onClick={() => void download()}>Exportar CSV</Neutral>
      </Row>
      <Row>
        <label>Busca<input value={filter.busca} onChange={event => filterBy('busca', event.target.value)} /></label>
        <label>Categoria<select value={filter.categoria} onChange={event => filterBy('categoria', event.target.value)}>
          <option value="">Todas</option>{categories.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
        <label>Fornecedor<select value={filter.fornecedor} onChange={event => filterBy('fornecedor', event.target.value)}>
          <option value="">Todos</option>{suppliers.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
        <label><span><input type="checkbox" checked={filter.baixo === 'sim'} onChange={event => filterBy('baixo', event.target.checked ? 'sim' : '')} /> Só alertas</span></label>
      </Row>
      {loading && <p role="status">Carregando produtos…</p>}
      {!loading && items.length === 0 && <p>Nenhum produto encontrado.</p>}
      {items.map(item => <StockRow key={item.id}>
        <div className="product"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m12 3 8 4v10l-8 4-8-4V7zm-8 4 8 4 8-4m-8 4v10" /></svg><div><strong>{item.nome}</strong><p>{item.sku} · {item.categoria}{item.fornecedor && ' · ' + item.fornecedor}</p></div></div>
        <div>
            <p className="level"><strong>{item.saldo}</strong> em estoque · mínimo {item.minimo}</p>{item.saldo === 0 && <span className="empty-stock">Esgotado</span>}
            {item.saldo <= item.minimo && <LowStock>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3 2 20h20zM12 9v4m0 3h.01" />
              </svg>
              Estoque no mínimo ou abaixo
            </LowStock>}
          </div>
        {operator && <Row>
          <Neutral onClick={() => open('produto', item)}>Editar</Neutral>
          <Button disabled={!item.ativo} onClick={() => open('mover', item)}>Registrar movimento</Button>
        </Row>}
      </StockRow>)}
      <Row><Neutral disabled={page <= 1} onClick={() => setPage(previous => previous - 1)}>Anterior</Neutral>
        <span>Página {page}</span><Neutral disabled={!more} onClick={() => setPage(previous => previous + 1)}>Próxima</Neutral></Row>
    </Panel>
    <Panel className="dispatch">
      <h2>Fluxo de movimentações</h2><p>Unidades na página atual do histórico.</p>
      {(['entrada', 'saida'] as const).map(type => {
        const quantity = (row: Movement) => Number(row.quantidade ?? Math.abs(row.saldoPosterior - row.saldoAnterior))
        const volume = history.filter(row => row.tipo === type).reduce((sum, row) => sum + quantity(row), 0)
        const max = Math.max(1, history.reduce((sum, row) => sum + quantity(row), 0))
        return <label className="movement-bar" key={type}>{type === 'entrada' ? 'Entradas' : 'Saídas'} · {volume}<meter min={0} max={max} value={volume} /></label>
      })}
      <h3>Histórico de movimentações</h3>
      {!history.length && <p>Nenhuma movimentação registrada.</p>}
      {history.map(item => <StockRow key={item.id}><strong>{item.produto}</strong>
        <span>{item.tipo} · {item.saldoAnterior} → {item.saldoPosterior}</span><span>{item.operador} · {item.motivo}</span></StockRow>)}
      <Row><Neutral disabled={historyPage <= 1} onClick={() => setHistoryPage(previous => previous - 1)}>Anterior</Neutral>
        <span>Página {historyPage}</span><Neutral disabled={!moreHistory} onClick={() => setHistoryPage(previous => previous + 1)}>Próxima</Neutral></Row>
    </Panel></Logistics>
    {dialog && <Modal title={dialog === 'mover' ? 'Registrar movimento' : dialog === 'sair' ? 'Encerrar sessão?' : 'Cadastro de ' + dialog}
      close={() => { if (!busy) setDialog(null) }}>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {dialog === 'sair' ? <Button onClick={() => void auth.logout().catch(failure => setError(errorMessage(failure)))}>Confirmar saída</Button> :
        <Form onSubmit={save}>
          {dialog !== 'mover' && <label>Nome<input name="nome" required maxLength={100} defaultValue={selected?.nome} /></label>}
          {dialog === 'produto' && <>
            <label>SKU<input name="sku" required maxLength={40} defaultValue={selected?.sku} /></label>
            <label>Categoria<select name="categoriaId" required defaultValue={selected?.categoriaId ?? ''}>
              <option value="">Selecione</option>{categories.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
            <label>Fornecedor<select name="fornecedorId" defaultValue={selected?.fornecedorId ?? ''}>
              <option value="">Sem fornecedor</option>{suppliers.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
            <label>Estoque mínimo<input name="minimo" type="number" min={0} max={1000000000} required defaultValue={selected?.minimo ?? 0} /></label>
            <label>Custo unitário<input name="custo" required inputMode="decimal" defaultValue={selected?.custo ?? '0.00'} /></label>
            <label><span><input name="ativo" type="checkbox" defaultChecked={selected ? Boolean(selected.ativo) : true} /> Ativo</span></label>
          </>}
          {dialog === 'fornecedor' && <label>Contato<input name="contato" maxLength={254} /></label>}
          {dialog === 'mover' && <>
            <p>{selected?.nome} · Saldo {selected?.saldo}</p>
            <label>Tipo<select name="tipo"><option value="entrada">Entrada</option><option value="saida">Saída</option>
              <option value="inventario">Inventário — define o saldo contado</option></select></label>
            <label>Quantidade<input name="quantidade" required type="number" min={0} max={1000000000} /></label>
            <label>Motivo<input name="motivo" required minLength={3} maxLength={250} /></label>
          </>}
          <Button disabled={busy}>Salvar</Button>
        </Form>}
    </Modal>}
  </Layout>
}
