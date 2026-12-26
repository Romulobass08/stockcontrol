import { lazy, Suspense, useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Boxes, CircleDollarSign, Package, PackageX, Play, TriangleAlert } from 'lucide-react'
import { styled } from 'styled-components'
import { api, AuthContext, errorMessage } from '../auth.js'
import { ErrorMessage } from '../components.js'
import type { Day } from './FlowChart.js'
import { Badge, Cards, Layout, Neutral, PageHeading, Panel, Row, Stat, StockRow } from './Inventory.styles.js'
import { count, formatMoney, movementLabel } from './stock-format.js'

import { StockDemoContext } from './StockDemo.js'

const FlowChart = lazy(() => import('./FlowChart.js'))

type Overview = {
  cadastrados: number; produtos: number; unidades: string; alertas: number; valor: string; esgotados: number
  categorias: { nome: string; unidades: number | string }[]
  serie: Day[]
  referenciaDemo?: string
  reposicao: { id: number; sku: string; nome: string; saldo: number; minimo: number }[]
  recentes: { id: number; produto: string; tipo: string; quantidade: number; criadaEm: string }[]
  maisMovidos: { nome: string; sku: string; unidades: string | number }[]
}

const BoardRow = styled.div`
  display: flex; flex-wrap: wrap; gap: 16px; align-items: stretch;
  > section { flex: 1 1 260px; }
  > .flow { flex: 1.65 1 425px; }
`
const IconTile = styled.span`
  display: inline-grid; place-items: center; width: 33px; height: 33px; border-radius: 8px;
  background: #312738; color: #fda4af; flex: none;
  &.warning { background: #3b301b; color: #ffdb91; }
  &.units { background: #2b3249; color: #c6d0ff; }
`
const TourLink = styled(Link)`
  display: inline-flex; align-items: center; gap: 8px; min-height: 40px; border-radius: 8px; padding: 8px 13px;
  background: #be123c; color: white; text-decoration: none; font-weight: 700; font-size: .9rem;
  &:hover { background: #a11337; }
`
const Distribution = styled.div`
  display: flex; flex-direction: column; gap: 8px;
  label { display: flex; justify-content: space-between; gap: 8px; font-size: .84rem; }
  progress { display: block; width: 100%; height: 6px; appearance: none; border: 0; border-radius: 9px; overflow: hidden;
    background: #111318; margin-top: 4px; }
  progress::-webkit-progress-bar { background: #111318; }
  progress::-webkit-progress-value { background: #a4adf1; border-radius: 9px; }
  progress::-moz-progress-bar { background: #a4adf1; }
`

export function Dashboard() {
  const token = useContext(AuthContext)?.token
  const demo = useContext(StockDemoContext)
  const [data, setData] = useState<Overview>()
  const current = demo?.overview ?? data
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (demo || !token) return
    const controller = new AbortController()
    setError('')
    api.get<{ resultado: Overview[] }>('/estoque/visao-geral', {
      headers: { Authorization: 'Bearer ' + token }, signal: controller.signal,
    }).then(response => setData(response.data.resultado[0]))
      .catch(failure => { if (!controller.signal.aborted) setError(errorMessage(failure)) })
    return () => controller.abort()
  }, [token, revision, Boolean(demo)])

  const entries = current?.serie.reduce((sum, day) => sum + BigInt(day.entrada), 0n)
  const exits = current?.serie.reduce((sum, day) => sum + BigInt(day.saida), 0n)
  const traffic = Boolean(entries || exits)
  const maximumCategory = current ? Math.max(1, ...current.categorias.map(category => Number(category.unidades))) : 1

  const base = demo ? '/demo' : '/dashboard'
  return <Layout>
    <PageHeading>
      <div><h1>Visão geral do estoque</h1><p>Acompanhe o saldo, a reposição e o fluxo de mercadorias.</p></div>
      <TourLink to={base + "/como-funciona?tour=1"}><Play size={16} />Conheça o sistema</TourLink>
    </PageHeading>
    {error && <Panel><ErrorMessage>{error}</ErrorMessage><Row><Neutral onClick={() => setRevision(value => value + 1)}>Tentar novamente</Neutral></Row></Panel>}
    {!current && !error && <Panel role="status">Carregando os indicadores do estoque…</Panel>}
    {current && <>
      <Cards>
        {[
          { label: 'Produtos cadastrados', value: count(current.cadastrados), note: count(current.produtos) + ' ativos', icon: Package },
          { label: 'Unidades em estoque', value: count(current.unidades), note: 'Produtos ativos', icon: Boxes, tone: 'units' },
          { label: 'Precisam de reposição', value: count(current.alertas), note: 'No mínimo ou abaixo', icon: TriangleAlert, tone: 'warning' },
          { label: 'Produtos esgotados', value: count(current.esgotados), note: 'Ativos com saldo zero', icon: PackageX, tone: 'warning' },
          { label: 'Valor do estoque', value: formatMoney(current.valor), note: 'Saldo × custo unitário', icon: CircleDollarSign },
        ].map(({ label, value, note, icon: Icon, tone }) => <Stat key={label}>
          <IconTile className={tone}><Icon size={17} aria-hidden="true" /></IconTile>
          <span className="metric-label">{label}</span><strong>{value}</strong><small>{note}</small>
        </Stat>)}
      </Cards>
      <BoardRow>
        <Panel className="flow">
          <header><div><h2>Fluxo de mercadorias</h2><p>Unidades por dia · últimos 30 dias (UTC){current.referenciaDemo && ' até ' + current.referenciaDemo.split('-').reverse().join('/')}</p></div>
            <Link to={base + "/movimentacoes"}>Histórico <ArrowRight size={13} /></Link></header>
          <Row>
            <Badge $tone="positive"><ArrowDownLeft size={14} />{count(String(entries))} entradas</Badge>
            <Badge $tone="negative"><ArrowUpRight size={14} />{count(String(exits))} saídas</Badge>
          </Row>
          {traffic ? <><Suspense fallback={<p role="status">Carregando gráfico…</p>}><FlowChart days={current.serie} description="Gráfico diário de entradas e saídas. Consulte os valores por dia abaixo." /></Suspense>
            <details><summary>Consultar valores por dia</summary>
              <ul>{current.serie.filter(day => Number(day.entrada) || Number(day.saida)).map(day =>
                <li key={day.dia}>{day.dia} · {count(day.entrada)} entradas · {count(day.saida)} saídas</li>)}</ul>
            </details></> : <p>Sem entradas ou saídas no período.</p>}
        </Panel>
        <Panel>
          <header><div><h2>Estoque por categoria</h2><p>Distribuição das unidades ativas</p></div></header>
          <Distribution>{current.categorias.length ? current.categorias.map((category, index) => <div key={category.nome}>
            <label htmlFor={'category-' + index}>{category.nome}<strong>{count(category.unidades)}</strong></label>
            <progress id={'category-' + index} value={Number(category.unidades)} max={maximumCategory} />
          </div>) : <p>Sem categorias com produtos ativos.</p>}</Distribution>
        </Panel>
      </BoardRow>
      <BoardRow>
        <Panel>
          <header><h2>Reposição prioritária</h2><Link to={base + "/alertas"}>Ver alertas</Link></header>
          {current.reposicao.map(item => <StockRow key={item.id}><div><strong>{item.nome}</strong><small>{item.sku} · mín. {item.minimo}</small></div>
            <Badge $tone={item.saldo ? 'warning' : 'negative'}>{item.saldo ? item.saldo + ' un.' : 'Esgotado'}</Badge></StockRow>)}
          {!current.reposicao.length && <p>Nenhum produto precisa de reposição.</p>}
        </Panel>
        <Panel>
          <header><h2>Movimentações recentes</h2></header>
          {current.recentes.map(item => <StockRow key={item.id}><div><strong>{item.produto}</strong>
            <small>{new Date(item.criadaEm).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</small></div>
            <Badge $tone={item.tipo === 'entrada' ? 'positive' : item.tipo === 'saida' ? 'negative' : 'warning'}>
              {movementLabel(item.tipo)} · {count(item.quantidade)}
            </Badge></StockRow>)}
          {!current.recentes.length && <p>Nenhuma movimentação registrada.</p>}
        </Panel>
        <Panel>
          <header><div><h2>Maior movimentação</h2><p>Variação total de saldo em 30 dias</p></div></header>
          {current.maisMovidos.map(item => <StockRow key={item.sku}><div><strong>{item.nome}</strong><small>{item.sku}</small></div>
            <strong>{count(item.unidades)} un.</strong></StockRow>)}
          {!current.maisMovidos.length && <p>Sem variação de saldo no período.</p>}
        </Panel>
      </BoardRow>
    </>}
  </Layout>
}
