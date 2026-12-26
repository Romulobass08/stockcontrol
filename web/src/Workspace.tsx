import { useContext, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Activity, ArrowLeftRight, Boxes, CircleHelp, LayoutDashboard, LogOut, Package, PanelLeft, Tags, TriangleAlert, Truck, X } from 'lucide-react'
import { styled } from 'styled-components'
import { AuthContext } from './auth.js'

export const sections = [
  { path: '', label: 'Visão geral', icon: LayoutDashboard },
  { path: 'produtos', label: 'Produtos', icon: Package },
  { path: 'categorias', label: 'Categorias', icon: Tags },
  { path: 'fornecedores', label: 'Fornecedores', icon: Truck },
  { path: 'movimentacoes', label: 'Movimentações', icon: ArrowLeftRight },
  { path: 'alertas', label: 'Alertas de estoque', icon: TriangleAlert },
  { path: 'como-funciona', label: 'Como funciona', icon: CircleHelp },
]

export function Brand() {
  return <BrandMark><span><Boxes size={21} aria-hidden="true" /></span>StockControl</BrandMark>
}

const BrandMark = styled.span`
  display: inline-flex; gap: 10px; align-items: center; font-size: 17px; font-weight: 750; white-space: nowrap;
  > span { display: grid; place-items: center; width: 35px; height: 35px; background: #be123c; border-radius: 10px; }
`
const Shell = styled.div`
  display: flex; min-height: 100dvh;
  aside { display: flex; flex-direction: column; flex: 0 0 224px; width: 224px; background: #171a21; border-right: 1px solid #2a303d;
    height: 100dvh; position: sticky; top: 0; padding: 20px 13px; gap: 24px; z-index: 4; }
  aside > div:first-child { padding: 0 6px; }
  nav { display: flex; flex-direction: column; gap: 4px; }
  nav a { display: flex; align-items: center; gap: 11px; border-radius: 8px; min-height: 42px; padding: 8px 10px;
    color: #b8c0cf; text-decoration: none; font-size: 14px; white-space: nowrap; }
  nav a:hover { background: #242936; color: #fff; }
  nav a.active { background: #3a202d; color: #ffc0cb; box-shadow: inset 2px 0 #fb7185; }
  nav svg { flex: none; }
  .rail-note { margin-top: auto; display: flex; gap: 8px; align-items: center; padding: 10px; color: #aeb7c8; font-size: 13px; }
  .main { flex: 1; min-width: 0; }
  .main > header { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 66px;
    padding: 10px clamp(14px, 3vw, 40px); border-bottom: 1px solid #2a303d; background: #171a21; }
  .context, .account { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .account { flex: 0 1 auto; font-size: 13px; text-align: right; }
  .account > div:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .account small { display: block; color: #aeb7c8; }
  .avatar { display: grid; place-items: center; flex: 0 0 34px; height: 34px; border-radius: 50%; background: #3a202d; color: #ffc0cb; font-weight: 750; }
  .content { max-width: 1720px; margin: auto; padding: clamp(16px, 3vw, 40px); }
  .mobile-close { display: none; }
  &[data-collapsed="true"] aside { flex-basis: 65px; width: 65px; padding-inline: 9px; }
  &[data-collapsed="true"] aside > div:first-child { font-size: 0; overflow: hidden; padding: 0 5px; }
  &[data-collapsed="true"] aside > div:first-child > span, &[data-collapsed="true"] nav span,
  &[data-collapsed="true"] .rail-note span { font-size: 0; width: 0; overflow: hidden; }
  &[data-collapsed="true"] aside > div:first-child > span { width: 35px; }
  @media (max-width: 900px) {
    aside, &[data-collapsed="true"] aside { display: none; position: fixed; inset: 0 auto 0 0; width: min(280px, 87vw); box-shadow: 0 0 0 100vmax #0009; }
    &[data-open="true"] aside { display: flex; }
    &[data-collapsed="true"] aside > div:first-child > span { width: auto; font-size: 17px; }
    &[data-collapsed="true"] nav span, &[data-collapsed="true"] .rail-note span { width: auto; font-size: 14px; }
    .mobile-close { display: inline-flex; position: absolute; top: 20px; right: 12px; }
    .context > span { font-size: 13px; }
    .account > div:first-child { max-width: 95px; }
    .account .avatar { display: none; }
  }
`

export const IconButton = styled.button`
  display: inline-flex; place-items: center; justify-content: center; flex: none; width: 36px; height: 36px;
  border: 1px solid #3a4253; border-radius: 8px; background: #1e222b; color: #e4e8ef; cursor: pointer;
  &:hover { background: #343b4a; }
`

export function Workspace({ signOut, local = false, banner }: { signOut?: () => void; local?: boolean; banner?: ReactNode }) {
  const user = useContext(AuthContext)?.user
  const base = local ? '/demo' : '/dashboard'
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  const section = sections.find(item => location.pathname === (base + '/' + item.path).replace(/\/$/, '')) ?? sections[0]
  const demo = local || user?.email === 'demo@stockcontrol.example.test'

  return <Shell data-collapsed={collapsed} data-open={open} onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}>
    <aside id="workspace-nav">
      <div><Brand /></div>
      <IconButton className="mobile-close" title="Fechar navegação" aria-label="Fechar navegação" onClick={() => setOpen(false)}><X size={18} /></IconButton>
      <nav aria-label="Navegação principal">
        {sections.map(({ path, label, icon: Icon }) => <NavLink key={path} end={!path} title={label} aria-label={label}
          to={path ? base + '/' + path : base} onClick={() => setOpen(false)}><Icon size={18} /><span>{label}</span></NavLink>)}
      </nav>
      <div className="rail-note"><Activity size={17} aria-hidden="true" /><span>{demo ? 'Demonstração' : 'Operação de estoque'}</span></div>
    </aside>
    <div className="main">
      <header>
        <div className="context">
          <IconButton title="Alternar navegação" aria-label="Alternar navegação" aria-controls="workspace-nav" onClick={() => {
            if (window.matchMedia('(max-width: 900px)').matches) setOpen(value => !value)
            else setCollapsed(value => !value)
          }}><PanelLeft size={18} /></IconButton>
          <span>{section.label}</span>
        </div>
        <div className="account">
          <div>{user?.nome}<small>{demo ? 'Dados fictícios' : user?.papel === 'admin' ? 'Operador' : 'Consulta'}</small></div>
          <span className="avatar" aria-label={user?.nome}>{user?.nome.slice(0, 1).toUpperCase()}</span>
          {local ? <Link to="/login">Acesso operacional</Link> : <IconButton title="Sair" aria-label="Sair" onClick={signOut}><LogOut size={17} /></IconButton>}
        </div>
      </header>
      <main className="content">{banner}<Outlet /></main>
    </div>
  </Shell>
}
