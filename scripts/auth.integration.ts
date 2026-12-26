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

test('proxy local libera a demonstração estática e bloqueia sessões públicas', async () => {
  const origin = 'http://localhost:5177'
  assert.equal((await fetch(origin + '/demo')).status, 200)
  const base = origin + '/api'
  assert.equal((await fetch(base + '/auth/demo')).status, 404)
  for (const [route, expected] of [['demo', 404], ['register', 403]] as const) {
    const response = await fetch(base + '/auth/' + route, { method: 'POST', headers: { Origin: origin } })
    assert.equal(response.status, expected)
    assert.equal(response.headers.get('set-cookie'), null)
  }
  assert.equal((await fetch(base + '/estoque/visao-geral')).status, 401)
})
