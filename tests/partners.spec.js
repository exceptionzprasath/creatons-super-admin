import { test, expect } from '@playwright/test'

const button = (container, name) => container.getByRole('button', { name, exact: true })
async function state(page) {
  const response = await page.request.get('/api/state')
  expect(response.ok()).toBeTruthy()
  const result = await response.json()
  expect(result.demo, 'Partner tests require a disposable demo workspace').toBe(true)
  return result
}
const route = (page, path) => page.goto('/#' + path)
const update = async (page, action, body) => {
  const response = await page.request.post('/api/action', { data: { ...body, action } })
  const result = await response.json()
  expect(response.ok(), result.error).toBeTruthy()
  return result
}

test('partner directory, drill-down, live comparison charts and Excel export', async ({ page }) => {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  const data = await state(page)
  await route(page, 'partners?status=Pending')
  await expect(page.getByLabel('Partner status')).toHaveValue('Pending')
  await page.getByLabel('Partner status').selectOption('Active')
  const active = data.partners.find((p) => p.status === 'Active')
  await page.getByPlaceholder('Search by partner or ID').fill(active.id)
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await button(page, active.name).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(active.name)
  await button(page, 'Agreement').click()
  await expect(page.locator('.pw-terms')).toContainText(active.agreement.text)
  await button(page, 'All partners').click()
  await button(page, 'Compare partners').click()
  await expect(page.locator('.pw-comparison thead th')).toHaveCount(4)
  await button(page, 'Top five').click()
  await expect(page.locator('.pw-comparison thead th')).toHaveCount(6)
  await page.getByLabel('Compare metric').selectOption('Monthly revenue')
  await expect(page.locator('.pw-chart .recharts-line-curve')).toHaveCount(5)
  await page.getByLabel('Compare metric').selectOption('New companies')
  await expect(page.locator('.pw-chart .recharts-line-curve')).toHaveCount(5)
  await button(page, 'Choose partners').click()
  await page.locator('.pw-choices input:checked').first().uncheck()
  await button(page, 'Done').click()
  await expect(page.locator('.pw-comparison thead th')).toHaveCount(5)
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Export Excel').click()])
  expect(download.suggestedFilename()).toMatch(/\.xlsx$/)
  expect(await download.failure()).toBeNull()
  expect(errors).toEqual([])
})

test('responsive navigation, filters and wizard at phone size', async ({ page }) => {
  await state(page)
  await page.setViewportSize({ width: 375, height: 812 })
  for (const path of [
    'partners',
    'partners?add=1',
    'partners?compare=1',
    'wallets',
    'wallets?id=CR-WL-0002',
  ]) {
    await route(page, path)
    await expect(page.locator('main h1')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  }
  await route(page, 'partners?add=1')
  await button(page, 'Continue').click()
  await expect(page.locator('input[name="name"]')).toBeFocused()
  await expect(page.getByText('Step 1 of 5')).toBeVisible()
})

test('partner onboarding retains drafts, requires agreement and leaves deposit awaiting verification', async ({
  page,
}) => {
  await state(page)
  const nonce = Date.now(),
    name = 'Partner test ' + nonce
  await route(page, 'partners?add=1')
  await page.locator('input[name="name"]').fill(name)
  await page.locator('input[name="contact"]').fill('Test Partner')
  await page.locator('input[name="email"]').fill('partner' + nonce + '@example.com')
  await page.locator('input[name="mobile"]').fill('9876543210')
  await button(page, 'Save for later').click()
  const draft = page.locator('.notice').filter({ hasText: name })
  await expect(draft).toBeVisible()
  await button(draft, 'Resume draft').click()
  await expect(page.locator('input[name="email"]')).toHaveValue('partner' + nonce + '@example.com')
  await button(page, 'Continue').click()
  await page.locator('input[name="brand"]').fill('Aruna HR')
  await expect(page.locator('.pw-login')).toContainText('Aruna HR')
  await button(page, 'Continue').click()
  await page.getByRole('button', { name: /Enterprise/ }).click()
  await page.getByLabel('Company capacity').fill('75')
  await page.getByLabel('Partner share (%)').fill('67')
  await expect(page.locator('.pw-example')).toContainText('₹3,300')
  await button(page, 'Continue').click()
  await button(page, 'Register partner').click()
  await expect(page.getByText('Step 4 of 5')).toBeVisible()
  for (const box of await page.locator('.pw-check input').all()) await box.check()
  await button(page, 'Register partner').click()
  await expect(button(page, 'Deposit payment')).toBeVisible()
  const data = await state(page)
  const partner = data.partners.find((p) => p.name === name)
  expect(partner).toMatchObject({ capacity: 75, share: 67, status: 'Pending', plan: 'Enterprise' })
  expect(partner.agreement.accepted).toEqual([true, true, true, true])
  expect(partner.agreement.signedAt).toBeTruthy()
  expect(data.payments.filter((x) => x.partnerId === partner.id)).toMatchObject([
    { expected: partner.deposit, status: 'Unpaid', type: 'Deposit' },
  ])
  expect(data.transactions.some((tx) => tx.partnerId === partner.id)).toBe(false)
  await button(page, 'View partner').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
  expect((await state(page)).drafts.some((d) => d.kind === 'Partner' && d.data.name === name)).toBe(false)
})

test('hold pauses settlements without changing client account access, then releases cleanly', async ({
  page,
}) => {
  const existing = await state(page)
  const p = existing.partners.find(
    (p) => p.status === 'Active' && existing.companies.some((c) => c.partnerId === p.id),
  )
  const clients = (state) => state.companies.filter((c) => c.partnerId === p.id).map((c) => [c.id, c.status])
  await route(page, 'partners?id=' + p.id)
  const dialog = page.getByRole('dialog')
  await button(page, 'Hold partner').click()
  await expect(button(dialog, 'Hold partner')).toBeDisabled()
  await dialog.getByLabel(/Reason/).fill('Test temporary hold')
  await button(dialog, 'Hold partner').click()
  try {
    await expect(button(page, 'Release hold')).toBeVisible()
    const held = await state(page)
    expect(held.partners.find((item) => item.id === p.id).restrictions).toContain('settlements')
    expect(clients(held)).toEqual(clients(existing))
    await button(page, 'Wallet').click()
    await expect(button(page, 'Request settlement')).toBeDisabled()
    await button(page, 'Release hold').click()
    await button(dialog, 'Release hold').click()
    await expect(button(page, 'Hold partner')).toBeVisible()
  } finally {
    const refreshed = await state(page)
    if (refreshed.partners.find((item) => item.id === p.id)?.status === 'Hold')
      await update(page, 'save', {
        entity: 'partners',
        record: { id: p.id, status: 'Active', restrictions: [] },
      })
  }
})

test('settlement lifecycle reserves earnings and records a manual transfer separately from deposits', async ({
  page,
}) => {
  const data = await state(page)
  const partner = data.partners.find((p) => p.id === 'CR-WL-0002')
  const ledger = (state) => state.transactions.filter((t) => t.partnerId === partner.id)
  const deposits = (state) => ledger(state).filter((t) => t.type === 'Deposit')
  await route(page, 'wallets?id=' + partner.id)
  const dialog = page.getByRole('dialog')
  await button(page, 'Request settlement').click()
  await dialog.getByLabel(/Amount/).fill('1')
  await dialog.getByRole('checkbox').check()
  await button(dialog, 'Create request').click()
  await expect(dialog).toHaveCount(0)
  const pending = ledger(await state(page)).find(
    (t) => t.type === 'Settlement' && t.status === 'Pending' && t.amount === 1,
  )
  expect(pending.id).toBeTruthy()
  const row = page.getByRole('row').filter({ hasText: pending.id })
  await button(row, 'Review').click()
  await dialog.getByRole('checkbox').check()
  await button(dialog, 'Approve request').click()
  await button(row, 'Record transfer').click()
  const utr = String(Date.now()).slice(-12)
  await dialog.getByLabel(/Bank reference/).fill(utr)
  await dialog.getByRole('checkbox').check()
  await button(dialog, 'Confirm transfer').click()
  await expect(row).toContainText('Completed')
  const final = await state(page)
  expect(deposits(final)).toEqual(deposits(data))
  expect(ledger(final).find((t) => t.id === pending.id)).toMatchObject({ status: 'Completed', utr })
})
