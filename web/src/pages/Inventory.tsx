import { Link, Navigate, useParams } from 'react-router-dom'
import { Download, Plus, Search } from 'lucide-react'
import { movementLabel, formatMoney } from './stock-format.js'
import { useContext, useEffect, useState, type FormEvent } from 'react'
import { api, AuthContext, errorMessage } from '../auth.js'
import { Button, ErrorMessage, Modal } from '../components.js'
import { Badge, Form, Layout, Neutral, PageHeading, Panel, Row, TableWrap } from './Inventory.styles.js'

import { StockDemoContext } from './StockDemo.js'

type Item = { id: number; sku: string; nome: string; categoria: string; fornecedor: string | null;
  categoriaId: number; fornecedorId: number | null; saldo: number; minimo: number; custo: string; ativo: number }
type Option = { id: number; nome: string; contato?: string }
type Movement = { quantidade?: number; criadaEm?: string; id: number; produto: string; operador: string; tipo: string; saldoAnterior: number; saldoPosterior: number; motivo: string }
type Dialog = 'produto' | 'mover' | 'categoria' | 'fornecedor'
const initialFilters = { busca: '', categoria: '', fornecedor: '', baixo: '' }

export function Inventory() {
  const auth = useContext(AuthContext)
  const demo = useContext(StockDemoContext)
  const base = demo ? '/demo' : '/dashboard'
  const { section } = useParams()
  const catalogSection = section === 'categorias' || section === 'fornecedores'
  const alerts = section === 'alertas'
  const products = section === 'produtos' || alerts
  const movements = section === 'movimentacoes'
  const operator = auth?.user?.papel === 'admin'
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
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [selected, setSelected] = useState<Item | null>(null)
  const [movementKey, setMovementKey] = useState('')
  const headers = { Authorization: 'Bearer ' + auth?.token }

  async function get<T>(path: string, signal: AbortSignal, params?: object) {
    if (demo) return demo.read(path, params) as T
    const reply = await api.get<{ resultado: T[] }>('/estoque/' + path, { headers, signal, params })
    return reply.data.resultado[0]
  }

  useEffect(() => {
    if (!demo && !auth?.token) return
    const controller = new AbortController()
    setCatalogLoading(true)
    get<{ categorias: Option[]; fornecedores: Option[] }>('catalogo', controller.signal)
      .then(catalog => { setCategories(catalog.categorias); setSuppliers(catalog.fornecedores) })
      .catch(failure => { if (!controller.signal.aborted) setError(errorMessage(failure)) })
      .finally(() => { if (!controller.signal.aborted) setCatalogLoading(false) })
    return () => controller.abort()
  }, [auth?.token, demo, revision])

  useEffect(() => {
    if ((!demo && !auth?.token) || !products) return
    const controller = new AbortController()
    setLoading(true)
    const params = { pagina: page, ...Object.fromEntries(Object.entries(filter).filter(([, value]) => value)),
      ...(alerts ? { baixo: 'sim' } : {}) }
    get<{ produtos: Item[]; temMais: boolean }>('produtos', controller.signal, params).then(data => {
      setItems(data.produtos); setMore(data.temMais)
    }).catch(failure => { if (!controller.signal.aborted) { setItems([]); setMore(false); setError(errorMessage(failure)) } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [auth?.token, demo, revision, filter, page, products, alerts])

  useEffect(() => {
    if ((!demo && !auth?.token) || !movements) return
    const controller = new AbortController()
    setHistoryLoading(true)
    get<{ movimentos: Movement[]; temMais: boolean }>('movimentos', controller.signal, { pagina: historyPage })
      .then(data => { setHistory(data.movimentos); setMoreHistory(data.temMais) })
      .catch(failure => { if (!controller.signal.aborted) { setHistory([]); setMoreHistory(false); setError(errorMessage(failure)) } })
      .finally(() => { if (!controller.signal.aborted) setHistoryLoading(false) })
    return () => controller.abort()
  }, [auth?.token, demo, revision, historyPage, movements])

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
        if (demo) demo.move(selected.id, String(values.get('tipo')), Number(values.get('quantidade')), String(values.get('motivo')))
        else await api.post('/estoque/produtos/' + selected.id + '/movimentos', {
          chave: movementKey, tipo: values.get('tipo'), quantidade: Number(values.get('quantidade')), motivo: values.get('motivo'),
        }, { headers })
      } else if (dialog === 'categoria' || dialog === 'fornecedor') {
        await api.post('/estoque/' + (dialog === 'categoria' ? 'categorias' : 'fornecedores'),
          Object.fromEntries(values), { headers })
      }
      setNotice('Alteração registrada.')
      setDialog(null)
      setRevision(previous => previous + 1)
    } catch (failure) { setError(demo && failure instanceof Error ? failure.message : errorMessage(failure)) }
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

  if (!products && !movements && !catalogSection) return <Navigate to={base} replace />
  const category = section === 'categorias'
  const options = category ? categories : suppliers
  let title = 'Produtos'
  let detail = 'Consulte o catálogo e os saldos por produto.'
  if (alerts) { title = 'Alertas de estoque'; detail = 'Produtos ativos com saldo igual ou inferior ao mínimo.' }
  if (movements) { title = 'Movimentações'; detail = 'Acompanhe entradas, saídas e ajustes com o saldo antes e depois.' }
  if (catalogSection) {
    title = category ? 'Categorias' : 'Fornecedores'
    detail = category ? 'Famílias usadas para organizar o catálogo.' : 'Empresas vinculadas ao abastecimento do estoque.'
  }

  return <Layout>
    <PageHeading><div><h1>{title}</h1><p>{detail}</p></div>
      <Row>
        {!demo && products && !alerts && <Neutral onClick={() => void download()}><Download size={14} /> Exportar CSV</Neutral>}
        {operator && products && !alerts && <Button onClick={() => open('produto')}><Plus size={15} /> Novo produto</Button>}
        {operator && catalogSection && <Button onClick={() => open(category ? 'categoria' : 'fornecedor')}>
          <Plus size={15} /> {category ? 'Nova categoria' : 'Novo fornecedor'}</Button>}
        {operator && movements && <Link to={base + "/produtos"}>Selecionar produto para movimentar</Link>}
      </Row>
    </PageHeading>
    {notice && <Badge role="status" $tone="positive">{notice}</Badge>}
    {error && !dialog && <><ErrorMessage>{error}</ErrorMessage>
      <Row><Neutral onClick={() => { setError(''); setRevision(value => value + 1) }}>Tentar novamente</Neutral></Row></>}
    {products && <Panel aria-busy={loading}>
      <Row>
        <label><span><Search size={13} /> Busca</span><input value={filter.busca} maxLength={120} placeholder="Nome ou SKU"
          onChange={event => filterBy('busca', event.target.value)} /></label>
        <label>Categoria<select value={filter.categoria} onChange={event => filterBy('categoria', event.target.value)}>
          <option value="">Todas</option>{categories.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
        <label>Fornecedor<select value={filter.fornecedor} onChange={event => filterBy('fornecedor', event.target.value)}>
          <option value="">Todos</option>{suppliers.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
        {!alerts && <label><span><input type="checkbox" checked={filter.baixo === 'sim'}
          onChange={event => filterBy('baixo', event.target.checked ? 'sim' : '')} /> Só alertas</span></label>}
      </Row>
      {loading && <p role="status">Carregando produtos…</p>}
      {!loading && !items.length && !error && <p>Nenhum produto encontrado.</p>}
      {!loading && items.length > 0 && <TableWrap><table aria-label={title}>
        <thead><tr><th>Produto</th><th>Categoria / fornecedor</th><th className="number">Saldo / mínimo</th>
          <th className="number">Custo unitário</th><th>Disponibilidade</th>{(operator || demo) && <th>Ações</th>}</tr></thead>
        <tbody>{items.map(item => <tr key={item.id}>
          <td><div><strong>{item.nome}</strong><small>{item.sku}</small></div></td>
          <td data-label="Categoria / fornecedor"><div>{item.categoria}<small>{item.fornecedor || 'Sem fornecedor'}</small></div></td>
          <td data-label="Saldo / mínimo" className="number">{item.saldo} / {item.minimo}</td>
          <td data-label="Custo unitário" className="number">{formatMoney(item.custo)}</td>
          <td data-label="Disponibilidade"><Badge $tone={!item.ativo || item.saldo === 0 ? 'negative' : item.saldo <= item.minimo ? 'warning' : 'positive'}>
            {!item.ativo ? 'Inativo' : item.saldo === 0 ? 'Esgotado' : item.saldo <= item.minimo ? 'Estoque baixo' : 'Disponível'}
          </Badge></td>
          {(operator || demo) && <td data-label="Ações"><Row>{operator && <Neutral onClick={() => open('produto', item)}>Editar</Neutral>}
            <Neutral disabled={!item.ativo} onClick={() => open('mover', item)}>Movimentar</Neutral></Row></td>}
        </tr>)}</tbody>
      </table></TableWrap>}
      <Row><Neutral disabled={loading || page <= 1} onClick={() => setPage(value => value - 1)}>Anterior</Neutral>
        <span>Página {page}</span><Neutral disabled={loading || !more} onClick={() => setPage(value => value + 1)}>Próxima</Neutral></Row>
    </Panel>}
    {catalogSection && <Panel aria-busy={catalogLoading}>
      {catalogLoading && <p role="status">Carregando catálogo…</p>}
      {!catalogLoading && !options.length && !error && <p>Nenhum registro encontrado.</p>}
      {!catalogLoading && options.length > 0 && <TableWrap><table aria-label={title}>
        <thead><tr><th>Nome</th>{!category && <th>Contato</th>}</tr></thead>
        <tbody>{options.map(item => <tr key={item.id}><td><strong>{item.nome}</strong></td>
          {!category && <td data-label="Contato">{item.contato || 'Sem contato cadastrado'}</td>}</tr>)}</tbody>
      </table></TableWrap>}
    </Panel>}
    {movements && <Panel aria-busy={historyLoading}>
      {historyLoading && <p role="status">Carregando movimentações…</p>}
      {!historyLoading && !history.length && !error && <p>Nenhuma movimentação registrada.</p>}
      {!historyLoading && history.length > 0 && <TableWrap><table aria-label={title}>
        <thead><tr><th>Produto / data</th><th>Tipo</th><th className="number">Saldo anterior → atual</th><th>Operador / motivo</th></tr></thead>
        <tbody>{history.map(item => <tr key={item.id}>
          <td><div><strong>{item.produto}</strong><small>{item.criadaEm && new Date(item.criadaEm).toLocaleString('pt-BR')}</small></div></td>
          <td data-label="Tipo"><Badge $tone={item.tipo === 'entrada' ? 'positive' : item.tipo === 'saida' ? 'negative' : 'warning'}>
            {movementLabel(item.tipo)} · {item.quantidade}</Badge></td>
          <td data-label="Saldo anterior → atual" className="number">{item.saldoAnterior} → {item.saldoPosterior}</td>
          <td data-label="Operador / motivo"><div>{item.operador}<small>{item.motivo}</small></div></td>
        </tr>)}</tbody>
      </table></TableWrap>}
      <Row><Neutral disabled={historyLoading || historyPage <= 1} onClick={() => setHistoryPage(value => value - 1)}>Anterior</Neutral>
        <span>Página {historyPage}</span><Neutral disabled={historyLoading || !moreHistory} onClick={() => setHistoryPage(value => value + 1)}>Próxima</Neutral></Row>
    </Panel>}
    {dialog && <Modal title={dialog === 'mover' ? 'Registrar movimento' : 'Cadastro de ' + dialog}
      close={() => { if (!busy) setDialog(null) }}>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <Form onSubmit={save}>
          {dialog !== 'mover' && <label>Nome<input name="nome" required maxLength={dialog === 'produto' ? 120 : 100} defaultValue={selected?.nome} /></label>}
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
        </Form>
    </Modal>}
  </Layout>
}
