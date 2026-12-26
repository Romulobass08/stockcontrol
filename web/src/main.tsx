import { StockDemo } from './pages/StockDemo.js'
import { Brand, Workspace } from './Workspace.js'
import { Dashboard } from './pages/Dashboard.js'
import { Guide } from './pages/Guide.js'
import { Inventory } from './pages/Inventory.js'
import { useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { styled, ThemeProvider } from 'styled-components'
import { api, AuthProvider, errorMessage, useAuth } from './auth.js'
import { Button, ErrorMessage, Input, Loading, Modal } from './components.js'
import { GlobalStyle, theme } from './theme.js'

const Header = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 18px clamp(18px, 5vw, 72px);
  background: ${({ theme }) => theme.dark};
  color: white;
  border-bottom: 1px solid #343b4a;
  a { color: #FAFAFA; font-weight: 650; text-decoration: none; }
`

const Main = styled.main`
  max-width: 1500px;
  margin: auto;
  padding: clamp(22px, 5vw, 56px) clamp(16px, 4vw, 36px);
`

const AuthLayout = styled.section`
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 16px;
`

const Card = styled.section`
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: clamp(20px, 4vw, 36px);
  border: 1px solid ${({ theme }) => theme.line};
  border-radius: ${({ theme }) => theme.radius};
  background: ${({ theme }) => theme.surface};
  h1 { font-size: clamp(1.9rem, 4vw, 2.65rem); }
`

const Intro = styled(Card)`
  flex: 1 1 265px;
  justify-content: center;
  border-top: 3px solid #fb7185;
  color: ${({ theme }) => theme.ink};
  background: ${({ theme }) => theme.accent};
  h2 { font-size: clamp(1.45rem, 3vw, 2.15rem); line-height: 1.2; }
`

const FormCard = styled(Card)`
  flex: 1.2 1 320px;
  min-width: 0;
`

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 15px;
`

function SessionStatus() {
  const auth = useAuth()
  const [retrying, setRetrying] = useState(false)
  if (auth.loading) return <Loading />
  if (!auth.restoreError) return null
  return (
    <Card>
      <ErrorMessage>{auth.restoreError}</ErrorMessage>
      <Button disabled={retrying} onClick={async () => {
        setRetrying(true)
        try { await auth.restore() } finally { setRetrying(false) }
      }}>Tentar novamente</Button>
    </Card>
  )
}


function AccessForm() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (auth.user) return <Navigate to="/dashboard" replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || auth.loading) return
    const fields = new FormData(event.currentTarget)
    const credentials = { email: String(fields.get('email')), senha: String(fields.get('senha')) }
    if (new TextEncoder().encode(credentials.senha).length > 72) {
      setError('A senha deve ter até 72 bytes em UTF-8.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await auth.login(credentials)
      navigate('/dashboard', { replace: true })
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <Intro as="aside">
        <h2>Gestão de estoque</h2>
        <p>Acompanhe o catálogo, planeje reposições e consulte o histórico de movimentações.</p>
      </Intro>
      <FormCard>
        <h1>Entrar</h1>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <Form onSubmit={submit} aria-busy={busy}>
          <Input label="E-mail" name="email" type="email" autoComplete="email" maxLength={254} required />
          <Input label="Senha" name="senha" type="password" autoComplete="current-password"
            minLength={12} maxLength={72} required />
          <Button type="submit" disabled={busy || auth.loading}>{busy ? 'Aguarde…' : 'Entrar'}</Button>
        </Form>
    <p><Link to="/demo">Experimentar demonstração</Link></p>
      </FormCard>
    </AuthLayout>
  )
}

function ProtectedRoute() {
  const auth = useAuth()
  if (auth.loading || auth.restoreError) return <SessionStatus />
  return auth.user ? <Outlet /> : <Navigate to="/login" replace />
}

function WorkspaceRoute() {
  const auth = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return <>
    <Workspace signOut={() => { setError(''); setSigningOut(true) }} />
    {signingOut && <Modal title="Encerrar sessão?" close={() => { if (!busy) setSigningOut(false) }}>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <Button disabled={busy} onClick={async () => {
        setBusy(true)
        try { await auth.logout() }
        catch (failure) { setError(errorMessage(failure)) }
        finally { setBusy(false) }
      }}>Confirmar saída</Button>
    </Modal>}
  </>
}

function AccessLayout() {
  return <><Header><Link to="/" aria-label="StockControl"><Brand /></Link></Header><Main><Outlet /></Main></>
}

function InventoryRoute() {
  const location = useLocation()
  return <Inventory key={location.pathname} />
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/demo" replace />} />
            <Route path="/demo" element={<StockDemo />}>
              <Route index element={<Dashboard />} />
              <Route path="como-funciona" element={<Guide local />} />
              <Route path=":section" element={<InventoryRoute />} />
            </Route>
            <Route element={<AuthProvider><Outlet /></AuthProvider>}>
            <Route element={<AccessLayout />}>
              <Route path="/login" element={<AccessForm key="login" />} />
              <Route path="*" element={<Card><h1>Página não encontrada</h1><Link to="/">Voltar ao início</Link></Card>} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<WorkspaceRoute />}>
                <Route index element={<Dashboard />} />
                <Route path="como-funciona" element={<Guide />} />
                <Route path=":section" element={<InventoryRoute />} />
              </Route>
            </Route>
            </Route>
          </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
