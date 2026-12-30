import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { TOTP } from 'otpauth'
import { createApp } from '../server/index.js'
import { date, addMonths } from '../server/utils.js'
import { initialize } from '../server/seed.js'
import { maintenance } from '../server/actions.js'

const email = 'owner@example.test',
  password = 'valid-for-this-test-only'
const company = (name = 'Minerva') => ({
  name,
  email: name.toLowerCase() + '@example.test',
  contact: 'Anu',
  employees: 25,
  city: 'Erode',
  district: 'Erode',
  state: 'Tamil Nadu',
  pin: '638011',
  frequency: 'Monthly',
})
const partner = {
  name: 'Partner A',
  email: 'partner@example.test',
  contact: 'Ravi',
  plan: 'Starter',
  share: 80,
  agreement: { accepted: [true, true, true, true], version: '1.0' },
}
const terms = {
  onboarding: 5000,
  subscription: 3500,
  percent: 50,
  hours: 48,
  days: 7,
  appliesTo: 'Onboarding',
}
async function start(t, demo = false) {
  const app = createApp({
    CREATONS_DB: ':memory:',
    ADMIN_EMAIL: email,
    ADMIN_PASSWORD: password,
    CREATONS_MODE: demo ? 'demo' : 'production',
  })
  const store = app.locals.store
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
    store.db.close()
  })
  const base = 'http://127.0.0.1:' + server.address().port
  function browser(token = '') {
    let cookie = ''
    async function req(path, body, status = 200) {
      const headers = { cookie }
      const options = { method: body ? 'POST' : 'GET', headers }
      if (body instanceof FormData) options.body = body
      else if (body) {
        headers['Content-Type'] = 'application/json'
        options.body = JSON.stringify(body)
      }
      const response = await fetch(
        base + '/api/' + path + (token ? '?token=' + encodeURIComponent(token) : ''),
        options,
      )
      const result = response.headers.get('content-type')?.includes('application/json')
        ? await response.json()
        : await response.arrayBuffer()
      assert.equal(response.status, status, path + ' ' + JSON.stringify(result).slice(0, 250))
      cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie
      return result
    }
    const state = (status) => req('state', null, status)
    const act = (action, payload = {}, status) => req('action', { action, ...payload }, status)
    const save = (entity, record, extras = {}, status) => act('save', { entity, record, ...extras }, status)
    const reset = (url, code, status) => req('reset', { token: url.split('=')[1], password, code }, status)
    const upload = (text = '%PDF-1.4\n%%EOF', status) => {
      const form = new FormData()
      form.set('file', new Blob([text], { type: 'application/pdf' }), 'sample.pdf')
      return req('upload', form, status)
    }
    const submit = async (payment, utr, amount = payment.expected, status) =>
      act('submit', { id: payment.id, date: date(), amount, utr, mode: 'UPI', proof: await upload() }, status)
    const approve = (p, decision = 'Verified', status) =>
      act('verify', { id: p.id, confirmed: true, decision }, status)
    return { req, act, state, save, reset, upload, submit, approve }
  }
  const owner = browser()
  if (!demo) await owner.req('login', { email, password })
  return { ...owner, browser, store, base }
}

test('demo seed separates deposits from earnings, supports logout and refuses live mode', async (t) => {
  const api = await start(t, true)
  const state = await api.state()
  assert.equal(state.demo, true)
  assert.equal(state.companies.length, 1250)
  assert.equal(state.partners.length, 50)
  assert.equal(state.payments.filter((p) => p.status === 'Pending').length, 12)
  assert.equal(
    state.payments.filter((p) => p.type === 'Deposit').every((p) => !p.partnerShare && !p.creatonsShare),
    true,
  )
  assert.equal(
    state.payments
      .filter((p) => p.status === 'Verified' && p.type !== 'Deposit')
      .every((p) => p.partnerShare + p.creatonsShare === p.amount),
    true,
  )
  assert.throws(() => initialize(api.store, false), /mode/)
  assert.equal((await api.store.query('PRAGMA foreign_key_check').all()).length, 0)
  await api.req('logout', {})
  await api.state(401)
  await api.req('login', { demo: true })
  await api.act('readAll')
  assert.ok((await api.state()).notifications.every((n) => n.read))
})

test('empty live database requires authentication and isolates write permissions', async (t) => {
  const api = await start(t)
  const stranger = api.browser()
  await stranger.state(401)
  await stranger.req('login', { email, password: 'incorrect' }, 401)
  await stranger.req('login', { demo: true }, 400)
  const original = await api.state()
  assert.deepEqual(original.companies, [])
  assert.equal(original.demo, false)
  assert.equal(original.settings.payment.upi, '')
  assert.equal(original.user.password, undefined)
  assert.equal(original.user.secret, undefined)
  await api.save('companies', company())
  const c = await api.save('companies', {
    ...company('Second'),
    state: 'Kerala',
    district: 'Ernakulam',
    city: 'Kochi',
  })
  const { record: user } = await api.save('admins', {
    name: 'Auditor',
    email: 'audit@example.test',
    role: 'Viewer',
    region: 'Tamil Nadu',
    permissions: { companies: ['view'] },
  })
  const setup = await api.act('resetLink', { id: user.id })
  await stranger.reset(setup.url)
  const scoped = await stranger.state()
  assert.equal(scoped.companies.length, 1)
  assert.equal(scoped.companies[0].name, 'Minerva')
  assert.equal(scoped.admins.length, 0)
  assert.equal(
    scoped.logs.some((l) => l.companyId === c.record.id),
    false,
  )
  await stranger.save('companies', { id: c.record.id, status: 'Inactive' }, {}, 404)
  await stranger.save('companies', { id: scoped.companies[0].id, status: 'Inactive' }, {}, 403)
  await stranger.act('settings', { patch: { pricing: { extra: 0 } } }, 403)
  await stranger.act('resetLink', { id: original.user.id }, 403)
  await stranger.reset(setup.url, null, 410)
  await api.act('revoke', { id: user.id })
  await stranger.state(401)
  const response = await fetch(api.base + '/api/action', {
    method: 'POST',
    headers: { Origin: 'https://other.test', 'Content-Type': 'application/json' },
    body: '{}',
  })
  assert.equal(response.status, 403)
})

test('registration, documents, expiring discounts and proof verification remain scoped and atomic', async (t) => {
  const api = await start(t)
  await api.upload('<!doctype html>', 400)
  const other = await api.save('companies', company('Other'))
  const privateFile = await api.upload()
  const created = await api.save('companies', company(), { link: { ...terms, kind: 'Registration' } })
  const { record, link, payment } = created
  assert.equal(record.status, 'Pending')
  assert.equal(record.price, 3500)
  assert.equal(payment.expected, 6000)
  const guest = api.browser(link.url.split('=')[1])
  const opened = await guest.state()
  assert.equal(opened.companies.length, 1)
  assert.equal(opened.link.status, 'Opened')
  assert.equal(opened.payments.length, 1)
  assert.equal(opened.user.role, 'Guest')
  await guest.act('readAll', {}, 403)
  await guest.act('verify', { id: payment.id, confirmed: true, decision: 'Verified' }, 403)
  await guest.req('file/' + privateFile.id, null, 404)
  await guest.save('companies', { id: other.record.id, name: 'Another' }, {}, 404)
  await guest.submit(payment, 'REF0001', 6000, 403)
  const file = await guest.upload()
  const patch = { id: record.id, contact: 'Ashwin', employees: 1000, status: 'Active', price: 1 }
  await guest.save('companies', patch, { documents: [{ name: 'GST Registration', file }] })
  await guest.act('updateLink', { id: link.id, operation: 'complete' })
  await guest.save('companies', patch, {}, 403)
  const state = await api.state()
  assert.equal(state.companies[0].price, 3500)
  assert.equal(state.companies[0].employees, 25)
  assert.equal(state.companies[0].status, 'Pending')
  assert.equal(state.companies[0].contact, 'Ashwin')
  assert.ok((await api.req('file/' + file.id)).byteLength > 0)
  await api.save('documents', { ...state.documents[0], file: privateFile, status: 'Verified' })
  assert.equal((await api.state()).documents[0].versions[0].file.id, file.id)
  api.store.links.put({ ...api.store.links.get(link.id), offerEndsAt: '2000-01-01T00:00:00Z' })
  maintenance(api.store)
  assert.equal((await guest.state()).payments[0].expected, 8500)
  const proof = await guest.submit(payment, 'REF0001', 8500)
  assert.equal(proof.record.status, 'Pending')
  await api.act('verify', { id: payment.id, decision: 'Verified', confirmed: false }, 400)
  assert.equal((await api.state()).companies[0].status, 'Pending')
  await api.approve(payment, 'Proof requested')
  await guest.submit(payment, 'REF0002', 8500)
  const paid = await api.approve(payment)
  assert.ok(paid.record.receipt)
  assert.equal(paid.record.creatonsShare, 8500)
  assert.equal(paid.record.status, 'Verified')
  await api.approve(payment, 'Verified', 409)
  assert.equal((await guest.state()).link.status, 'Activated')
  const tenant = api.browser()
  await tenant.reset(paid.url)
  const scoped = await tenant.state()
  assert.equal(scoped.user.companyId, record.id)
  assert.equal(scoped.companies.length, 1)
  assert.equal(scoped.companies[0].status, 'Active')
  assert.equal(scoped.companies[0].expiry, addMonths(date(), 1))
  assert.equal(scoped.payments[0].creatonsShare, undefined)
  await tenant.act('link', { companyId: record.id, ...terms }, 403)
  await tenant.save('companies', { id: other.record.id, name: 'Unsupported' }, {}, 404)
  await tenant.save('companies', { id: record.id, status: 'Suspended', setup: { payroll: true } })
  assert.equal((await tenant.state()).companies[0].status, 'Active')
  await api.save('companies', { id: record.id, status: 'Locked' }, {}, 400)
  await api.save('companies', { id: record.id, status: 'Locked' }, { reason: 'Payment review' })
  await tenant.state(401)
})

test('partner agreements, deposit, verified share, hold and manual settlement ledger', async (t) => {
  const api = await start(t)
  await api.save('partners', { ...partner, agreement: null }, {}, 400)
  const created = await api.save('partners', partner)
  const partnerId = created.record.id
  assert.equal(created.payment.expected, 10000)
  assert.equal(created.record.status, 'Pending')
  assert.equal(created.record.agreement.actor, 'Super Admin')
  await api.save('partners', { id: partnerId, status: 'Active' }, {}, 400)
  await api.submit(created.payment, 'DEPOSIT001')
  assert.equal((await api.state()).transactions.length, 0)
  const activation = await api.approve(created.payment)
  const tenant = api.browser()
  await tenant.reset(activation.url)
  assert.equal((await tenant.state()).partners.length, 1)
  const { record: c, payment } = await api.save('companies', { ...company(), partnerId }, { link: terms })
  await api.save('companies', company('Unrelated'))
  assert.equal((await tenant.state()).companies.length, 1)
  await api.submit(payment, 'DEPOSIT001', 6000, 409)
  await api.submit(payment, 'INCOMING001')
  const { record: p } = await api.approve(payment)
  assert.equal(p.partnerShare, 4800)
  assert.equal(p.creatonsShare, 1200)
  const state = await api.state()
  assert.deepEqual(
    state.transactions.map((t) => t.type),
    ['Earning', 'Deposit'],
  )
  const transaction = (record, status) => api.act('transaction', { record }, status)
  const request = { partnerId, type: 'Settlement', status: 'Pending', amount: 2500 }
  await api.save(
    'partners',
    { id: partnerId, status: 'Hold', restrictions: ['settlements', 'registrations'] },
    { reason: 'Reconciliation' },
  )
  assert.equal((await api.state()).companies.find((row) => row.id === c.id).status, 'Active')
  await transaction(request, 400)
  await api.save('companies', { ...company('Other'), partnerId }, {}, 400)
  await api.save('partners', { id: partnerId, status: 'Active', restrictions: [] })
  const pending = await transaction(request)
  await transaction(request, 400)
  const id = pending.record.id
  await transaction({ id, status: 'Completed', utr: 'OUT001' }, 409)
  await transaction({ id, status: 'Approved' })
  const paid = await transaction({ id, status: 'Completed', utr: 'OUT001', proof: await api.upload() })
  assert.equal(paid.record.amount, 2500)
  await transaction({ id, status: 'Completed', utr: 'OUT002' }, 409)
  const refund = await transaction({ ...request, type: 'Refund', amount: 10000 })
  await transaction({ id: refund.record.id, status: 'Approved' })
  await transaction({ id: refund.record.id, status: 'Completed', utr: 'OUT001' }, 409)
  await transaction({ id: refund.record.id, status: 'Completed', utr: 'REFUND001' })
  await transaction({ ...request, type: 'Refund', amount: 1 }, 400)
  api.store
    .query('PRAGMA foreign_key_check')
    .all()
    .forEach((row) => assert.fail(JSON.stringify(row)))
})

test('partial receipt creates a distinct balance, grants exactly one reward and renews at the agreed price', async (t) => {
  const api = await start(t)
  const ref = await api.save('companies', company())
  const referredBy = ref.record.referralCode
  await api.save('companies', { ...company(), referredBy }, {}, 400)
  const c = await api.save('companies', { ...company('Client'), referredBy }, { link: terms })
  await api.submit(c.payment, 'PARTIAL001', 2000)
  await api.approve(c.payment, 'Verified', 400)
  const partial = await api.approve(c.payment, 'Partial')
  assert.equal(partial.balance.expected, 4000)
  assert.equal(partial.record.creatonsShare, 2000)
  const interim = await api.state()
  assert.equal(interim.companies[0].status, 'Pending')
  assert.equal(interim.referrals[0].status, 'Pending')
  await api.submit(partial.balance, 'PARTIAL002')
  await api.approve(partial.balance)
  const state = await api.state()
  assert.equal(state.referrals[0].status, 'Earned')
  assert.equal(state.referrals[0].percent, 8)
  const renewal = await api.act('link', {
    companyId: ref.record.id,
    type: 'Renewal',
    appliesTo: 'Subscription',
    useReferral: true,
  })
  assert.equal(renewal.payment.expected, 3220)
  await api.act(
    'link',
    { companyId: ref.record.id, type: 'Renewal', appliesTo: 'Subscription', useReferral: true },
    409,
  )
  await api.submit(renewal.payment, 'RENEW001')
  await api.approve(renewal.payment)
  assert.equal((await api.state()).referrals[0].status, 'Redeemed')
})

test('pricing history, slab edges, draft ownership, link disabling and transaction rollback', async (t) => {
  const api = await start(t)
  for (const [employees, price] of [
    [10, 2000],
    [11, 3500],
    [30, 3500],
    [31, 5000],
    [50, 5000],
    [51, 5075],
    [60, 5750],
    [200, 16250],
  ]) {
    const { record } = await api.save('companies', { ...company('Client' + employees), employees })
    assert.equal(record.price, price)
  }
  await api.act('settings', { patch: { pricing: { extra: 100 } } })
  await api.act(
    'settings',
    {
      patch: {
        pricing: {
          slabs: [
            { max: 10, price: 500 },
            { max: 9, price: 700 },
          ],
        },
      },
    },
    400,
  )
  const { record } = await api.save('companies', { ...company('New'), employees: 60 })
  const after = await api.state()
  assert.equal(record.price, 6000)
  assert.equal(after.companies.find((c) => c.name === 'Client60').price, 5750)
  assert.equal(after.history[0].previous.pricing.extra, 75)
  await api.save('companies', company('Recover'), { link: { onboarding: -1 } }, 400)
  assert.equal((await api.state()).companies.length, 9)
  await api.save('drafts', { id: 'recover', kind: 'Company', data: { name: 'Recover' } })
  assert.equal((await api.state()).drafts[0].data.name, 'Recover')
  await api.act('deleteDraft', { id: 'recover' })
  assert.equal((await api.state()).drafts.length, 0)
  const { record: link } = await api.act('link', { companyId: record.id, ...terms })
  const guest = api.browser(link.url.split('=')[1])
  await guest.state()
  await api.act('updateLink', { id: link.id, operation: 'disable' })
  await guest.state(410)
  assert.throws(() => api.store.query('DELETE FROM logs').run(), /cannot be deleted/)
})

test('TOTP enrollment, one-time codes and live session revocation', async (t) => {
  const api = await start(t)
  const other = api.browser()
  await other.req('login', { email, password })
  const { uri } = await api.act('enroll2fa')
  const { URI } = await import('otpauth')
  const generator = URI.parse(uri)
  assert.ok(generator instanceof TOTP)
  const code = generator.generate()
  await api.act('confirm2fa', { code })
  assert.equal((await api.state()).user.twoFactor, true)
  await other.state(401)
  await other.req('login', { email, password }, 401)
  await other.req('login', { email, password, code }, 401)
  await other.req('login', { email, password, code: generator.generate({ timestamp: Date.now() + 30000 }) })
  assert.equal((await other.state()).user.twoFactor, true)
})

test('daily reminders and locks honor configured grace and do not duplicate', async (t) => {
  const api = await start(t)
  const { record: c } = await api.save('companies', company())
  await api.act('settings', { patch: { renewal: { days: [7], autoLock: true } } })
  await api.save('companies', { id: c.id, status: 'Active', expiry: date(7) })
  const advance = () => {
    api.store.query("UPDATE metadata SET value='yesterday' WHERE key='day'").run()
    maintenance(api.store)
  }
  advance()
  maintenance(api.store)
  assert.equal((await api.state()).notifications.filter((n) => n.category === 'Renewals').length, 1)
  await api.save('companies', { id: c.id, expiry: date(-8) })
  advance()
  assert.equal((await api.state()).companies[0].status, 'Locked')
  assert.equal(addMonths('2028-01-31', 1), '2028-02-29')
})

test('waivers, custom invoice numbering and receipt numbering leave an auditable history', async (t) => {
  const api = await start(t)
  await api.act('settings', { patch: { payment: { invoicePrefix: 'pay-test', receiptPrefix: 'cr-test' } } })
  const c = await api.save('companies', company(), { link: terms })
  assert.match(c.payment.id, /^PAY-TEST-\d{6}$/)
  await api.act('waive', { id: c.payment.id, reason: 'Not a renewal' }, 409)
  await api.submit(c.payment, 'REC001')
  const paid = await api.approve(c.payment)
  assert.match(paid.record.receipt, /^CR-TEST-\d{6}$/)
  const oldExpiry = (await api.state()).companies[0].expiry
  const renewal = await api.act('link', {
    companyId: c.record.id,
    type: 'Renewal',
    subscription: 3500,
    percent: 0,
  })
  const guest = api.browser(renewal.record.url.split('=')[1])
  await guest.state()
  const id = renewal.payment.id
  await api.act('waive', { id, reason: '' }, 400)
  const { record } = await api.act('waive', { id, reason: 'Courtesy extension' })
  assert.equal(record.status, 'Waived')
  assert.equal(record.originalExpected, 3500)
  assert.equal(record.expected, 0)
  assert.equal(record.creatonsShare, 0)
  assert.equal((await api.state()).companies[0].expiry, addMonths(oldExpiry, 1))
  await guest.state(410)
  await api.act('waive', { id, reason: 'Duplicate' }, 409)
})

test('demo reset issues tenant session even when the browser previously had demo super access', async (t) => {
  const api = await start(t, true)
  const state = await api.state()
  const active = state.companies.find((c) => c.status === 'Active')
  const login = await api.act('resetLink', { id: active.id })
  const tenant = api.browser()
  await tenant.state()
  await tenant.reset(login.url)
  const mine = await tenant.state()
  assert.equal(mine.user.role, 'Company Admin')
  assert.equal(mine.companies.length, 1)
  assert.ok(mine.payments.every((p) => p.companyId === active.id))
  await tenant.req('logout', {})
  await tenant.state(401)
  await tenant.req('login', { email: active.email, password })
  assert.equal((await tenant.state()).user.companyId, active.id)
  const renewal = await api.act('link', { companyId: active.id, type: 'Renewal', subscription: 100 })
  await tenant.submit(renewal.payment, 'OWN001')
  await tenant.approve(renewal.payment, 'Verified', 403)
  assert.equal((await tenant.state()).payments[0].status, 'Pending')
})

test('other tenants and public links cannot retrieve proofs or authorize transactions', async (t) => {
  const api = await start(t)
  const first = await api.save('companies', company(), { link: terms })
  const second = await api.save('companies', company('Second'), { link: terms })
  const client1 = api.browser(first.link.url.split('=')[1])
  const client2 = api.browser(second.link.url.split('=')[1])
  const file = await client1.upload()
  await client1.req('file/' + file.id)
  await client2.req('file/' + file.id, null, 404)
  await client2.act(
    'submit',
    { id: second.payment.id, amount: 6000, date: date(), utr: 'CROSS001', proof: file },
    403,
  )
  await client1.submit(second.payment, 'CROSS002', 6000, 403)
  await client1.submit(first.payment, 'CLIENT001')
  await client1.upload(undefined, 403)
  const proofId = api.store.payments.get(first.payment.id).proof.id
  const paid = await api.approve(first.payment)
  await api.submit(second.payment, 'CLIENT002')
  const other = await api.approve(second.payment)
  const a = api.browser(),
    b = api.browser()
  await a.reset(paid.url)
  await b.reset(other.url)
  await a.req('file/' + proofId)
  await b.req('file/' + proofId, null, 404)
  await b.save('companies', { id: second.record.id, setup: { notes: file.url } })
  await b.save('documents', { companyId: second.record.id, name: 'ID', file }, {}, 403)
  await b.req('file/' + file.id, null, 404)
  await b.save('documents', { companyId: first.record.id, name: 'ID' }, {}, 404)
  await b.act('waive', { id: first.payment.id, reason: 'Wrong account' }, 403)
  await b.act('revoke', { id: 'super-admin' }, 403)
})

test('restricted billing staff may quote an agreed renewal but cannot edit financial terms', async (t) => {
  const api = await start(t)
  const { record: c } = await api.save('companies', company())
  await api.save('companies', { id: c.id, status: 'Active', expiry: date(7) })
  const { record: admin } = await api.save('admins', {
    name: 'Sonia',
    email: 'sales@example.test',
    role: 'Sales Admin',
    permissions: { companies: ['view', 'create', 'edit'], payments: ['view', 'create', 'edit'] },
  })
  const staff = api.browser()
  await staff.reset((await api.act('resetLink', { id: admin.id })).url)
  await staff.save('companies', { ...company('New'), price: 1 }, {}, 403)
  await staff.act('link', { companyId: c.id, subscription: 1, type: 'Renewal' }, 403)
  await staff.act('link', { companyId: c.id, subscription: c.price, type: 'Renewal', percent: 99 }, 403)
  const link = await staff.act('link', { companyId: c.id, subscription: c.price, type: 'Renewal' })
  assert.equal(link.payment.expected, c.price)
  await staff.act('verify', { id: link.payment.id, decision: 'Verified', confirmed: true }, 403)
  await staff.act('settings', { patch: { pricing: { extra: 0 } } }, 403)
  await staff.act('resetLink', { id: c.id }, 403)
  await staff.act('waive', { id: link.payment.id, reason: 'Courtesy' }, 403)
  await staff.act('settings', { patch: { checklist: [] } }, 403)
  await staff.save('admins', { id: admin.id, role: 'Super Admin' }, {}, 403)
})

test('production initialization fails closed on mode typos and missing or weak credentials', () => {
  const options = { CREATONS_MODE: 'production', CREATONS_DB: ':memory:', ADMIN_EMAIL: email }
  assert.throws(() => createApp({ ...options, CREATONS_MODE: 'producion' }), /CREATONS_MODE/)
  assert.throws(() => createApp(options), /ADMIN_PASSWORD/)
  assert.throws(() => createApp({ ...options, ADMIN_PASSWORD: 'short' }), /ADMIN_PASSWORD/)
})
