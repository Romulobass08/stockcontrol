import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

test('API local com MySQL autentica, renova, revoga e distingue os papéis do seed', async () => {
  const base = 'http://localhost:3004/api'
  const origin = 'http://localhost:5177'
  const lines = (await readFile('ACESSOS-TESTE.txt', 'utf8')).trimEnd().split(/\r?\n/)
  assert.equal(lines.length, 2, 'Execute o seed local antes da integração.')
  const health = await fetch(`${base}/health`, { redirect: 'error', signal: AbortSignal.timeout(5000) })
  assert.equal(health.status, 200, 'A API local e o banco devem estar saudáveis.')

  for (const [index, line] of lines.entries()) {
    const [email, senha, papel] = line.split('\t')
    const admin = index === 1
    assert.ok(email === (admin ? 'gestor@stockcontrol.example.test' : 'pessoa@stockcontrol.example.test')
      && /^[a-f0-9]{48}$/.test(senha ?? '') && papel === (admin ? 'admin' : 'usuario'), 'Acesso fictício inválido.')
    const login = await fetch(`${base}/auth/login`, {
      method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, senha }), redirect: 'error', signal: AbortSignal.timeout(5000),
    })
    assert.equal(login.status, 200)
    const cookie = login.headers.get('set-cookie')?.split(';', 1)[0]
    assert.ok(cookie, 'Login deve emitir um cookie de sessão.')
    const refresh = await fetch(`${base}/auth/refresh`, {
      method: 'POST', headers: { Origin: origin, Cookie: cookie }, redirect: 'error', signal: AbortSignal.timeout(5000),
    })
    assert.equal(refresh.status, 200)
    const refreshedCookie = refresh.headers.get('set-cookie')?.split(';', 1)[0]
    assert.ok(refreshedCookie && refreshedCookie !== cookie, 'Renovação deve trocar o cookie.')
    const { resultado: [{ accessToken }] } = await refresh.json()
    const headers = { Authorization: `Bearer ${accessToken}` }
    const role = await fetch(`${base}/admin`, { headers, redirect: 'error', signal: AbortSignal.timeout(5000) })
    assert.equal(role.status, admin ? 200 : 403)
    if (admin) {
      const overview = await fetch(base + '/estoque/visao-geral', { headers })
      assert.equal(overview.status, 200)
      const { resultado: [totals] } = await overview.json()
      assert.ok(totals.cadastrados >= 5)
      assert.equal(totals.serie.length, 30)
      assert.match(totals.valor, /^\d+\.\d{2}$/)
    }
    const logout = await fetch(`${base}/auth/logout`, {
      method: 'POST', headers: { Origin: origin, Cookie: refreshedCookie }, redirect: 'error', signal: AbortSignal.timeout(5000),
    })
    assert.equal(logout.status, 200)
    const profile = await fetch(`${base}/me`, { headers, redirect: 'error', signal: AbortSignal.timeout(5000) })
    assert.equal(profile.status, 401)
  }
})

test('proxy local abre a vitrine persistida e mantém estoque e escrita isolados', async () => {
  const origin = 'http://localhost:5177'
  const base = origin + '/api'
  const availability = await fetch(base + '/auth/demo')
  assert.equal(availability.status, 200)
  assert.equal((await availability.json()).resultado[0].disponivel, true)
  const session = await fetch(base + '/auth/demo', { method: 'POST', headers: { Origin: origin } })
  assert.equal(session.status, 200)
  const cookie = session.headers.get('set-cookie')?.split(';', 1)[0]
  assert.ok(cookie)
  const { resultado: [{ accessToken }] } = await session.json()
  const headers = { Authorization: 'Bearer ' + accessToken, Origin: origin }
  try {
    const response = await fetch(base + '/estoque/visao-geral', { headers })
    assert.equal(response.status, 200)
    const { resultado: [dashboard] } = await response.json()
    assert.equal(dashboard.cadastrados, 100)
    assert.equal(dashboard.categorias.length, 10)
    assert.equal(dashboard.serie.length, 30)
    assert.ok(dashboard.serie.some((day: { entrada: number; saida: number }) => day.entrada > 0 && day.saida > 0))
    assert.match(dashboard.valor, /^\d+\.\d{2}$/)
    const catalog = await fetch(base + '/estoque/catalogo', { headers })
    assert.equal((await catalog.json()).resultado[0].fornecedores.length, 15)
    const write = await fetch(base + '/estoque/produtos/1/movimentos', { method: 'POST', headers })
    assert.equal(write.status, 403)
    const csv = await fetch(base + '/estoque/relatorio.csv', { headers })
    assert.equal(csv.status, 200)
    assert.equal((await csv.text()).trim().split(/\r?\n/).length, 101)
  } finally {
    const logout = await fetch(base + '/auth/logout', { method: 'POST', headers: { Origin: origin, Cookie: cookie } })
    assert.equal(logout.status, 200)
  }
})
