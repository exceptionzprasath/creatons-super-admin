import { test, expect } from '@playwright/test'

const unique = () => 'Spec' + Date.now()
const button = (page, name) => page.getByRole('button', { name, exact: true })
const field = (page, name) => page.locator('[name="' + name + '"]').first()
async function start(page, name, link = false) {
  await page.goto('/#companies?add=1')
  if (link) {
    await button(page, 'Send registration link').click()
    await field(page, 'contact').fill('Arun Kumar')
  }
  await field(page, 'name').fill(name)
  await field(page, 'employees').fill('60')
  await field(page, 'mobile').fill('9001020304')
  await field(page, 'email').fill(name + '@example.com')
}
async function address(page) {
  await field(page, 'contact').fill('Arun Kumar')
  await field(page, 'address').fill('12 Mill Road')
  await field(page, 'pin').fill('638011')
  await expect(field(page, 'city')).toHaveValue('Erode')
  await expect(field(page, 'state')).toHaveValue('Tamil Nadu')
}
test('directory searches, filters, switches views, exports and opens a profile', async ({ page }) => {
  await page.goto('/#companies')
  const search = page.getByRole('searchbox', { name: 'Search companies, IDs or PINs' })
  await search.fill('CR-C001')
  await expect(page.locator('.co-directory tbody tr')).toHaveCount(1)
  await button(page, 'Filters').click()
  await page.getByPlaceholder('All PINs').fill('560001')
  await expect(page.getByText('No companies found')).toBeVisible()
  await page.getByPlaceholder('All PINs').clear()
  await button(page, 'Cards view').click()
  await expect(page.locator('.co-tile')).toHaveCount(1)
  const download = page.waitForEvent('download')
  await button(page, 'Export').click()
  expect((await download).suggestedFilename()).toContain('.csv')
  await page.locator('.co-tile').click()
  await expect(page.getByText('Company setup', { exact: true })).toBeVisible()
  await button(page, 'Change status').click()
  await field(page, 'status').selectOption('Suspended')
  await button(page, 'Confirm change').click()
  await expect(page.locator('textarea:invalid')).toBeVisible()
  await button(page, 'Cancel').click()
  await button(page, 'Company details').click()
  await expect(page.getByText('Registered on')).toBeVisible()
})
test('dashboard company and certificate subsets stay scoped on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#companies')
  await page.evaluate(() => sessionStorage.setItem('dashboard-ids', JSON.stringify(['CR-C001', 'CR-C002'])))
  await page.goto('/#companies?subset=dashboard')
  await expect(page.locator('.co-tile')).toHaveCount(2)
  await expect(button(page, 'Cards view')).toBeInViewport()
  const state = await (await page.request.get('/api/state')).json()
  const d = state.documents.find(
    (d) => Date.parse(d.expiry) > Date.now() && Date.parse(d.expiry) < Date.now() + 28 * 86400000,
  )
  await page.evaluate((id) => sessionStorage.setItem('doc-ids', JSON.stringify([id])), d.id)
  await page.goto('/#compliance?expiring=1')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(page.locator('tbody tr')).toContainText(d.number)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('company registration resumes a draft and creates a pending bill with factory details', async ({
  page,
}) => {
  const name = unique()
  await start(page, name)
  await field(page, 'type').selectOption('Factory')
  await button(page, 'Save & continue later').click()
  const draft = page.locator('.co-draft').filter({ hasText: name })
  await expect(draft).toBeVisible()
  await page.reload()
  await draft.getByRole('button', { name: 'Resume' }).click()
  await expect(field(page, 'name')).toHaveValue(name)
  await button(page, 'Next').click()
  await address(page)
  await button(page, 'Next').click()
  await field(page, 'licence').fill('TN-2026')
  await page.locator('summary').filter({ hasText: 'Factory Licence' }).click()
  const section = page
    .locator('details')
    .filter({ has: page.locator('summary').filter({ hasText: 'Factory Licence' }) })
  await section.locator('[name=number]').fill('TN-2026')
  await section
    .getByLabel('Certificate', { exact: true })
    .setInputFiles({
      name: 'licence.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n%%EOF'),
    })
  await expect(section.getByText('Replace licence.pdf')).toBeVisible()
  await button(page, 'Next').click()
  await expect(page.locator('.co-plan').first()).toContainText('₹5,750')
  await button(page, 'Next').click()
  await expect(page.locator('.co-bill')).toContainText('₹8,250')
  await button(page, 'Create company & payment link').click()
  await expect(page.getByRole('heading', { name: 'Company profile' })).toBeVisible()
  const state = await (await page.request.get('/api/state')).json()
  const company = state.companies.find((c) => c.name === name)
  expect(company.status).toBe('Pending')
  expect(state.payments.find((p) => p.companyId === company.id)).toMatchObject({
    status: 'Unpaid',
    expected: 8250,
  })
  expect(state.documents.find((d) => d.companyId === company.id)).toMatchObject({
    number: 'TN-2026',
    status: 'Pending',
  })
  expect(state.drafts.some((d) => d.data.company?.name === name)).toBe(false)
  await page.goto('/#companies?id=' + company.id + '&tab=Employees')
  await page.getByLabel('Aadhaar').check()
  await field(page, 'complete').fill('30')
  await button(page, 'Save settings').click()
  await expect(page.getByText('Company settings saved')).toBeVisible()
  await page.reload()
  await expect(page.getByText('50% of employee documents complete')).toBeVisible()
})
test('registration links expose only the intended company and proceed to payment', async ({ page }) => {
  const name = unique()
  await start(page, name, true)
  await button(page, 'Next').click()
  await button(page, 'Next').click()
  await button(page, 'Generate registration link').click()
  await expect(page.getByRole('heading', { name: 'Company profile' })).toBeVisible()
  const state = await (await page.request.get('/api/state')).json()
  const c = state.companies.find((c) => c.name === name)
  const link = state.links.find((l) => l.companyId === c.id)
  const token = new URL(link.url, page.url()).search
  await page.goto(link.url)
  await expect(page.getByRole('heading', { name: 'Register ' + name })).toBeVisible()
  await button(page, 'Next').click()
  await address(page)
  await button(page, 'Next').click()
  await button(page, 'Continue to payment').click()
  await expect(page.locator('.co-public')).toHaveCount(0)
  const guest = await (await page.request.get('/api/state' + token)).json()
  expect(guest.companies).toHaveLength(1)
  expect(guest.link.status).toBe('Form Completed')
  expect(guest.payments[0].status).toBe('Unpaid')
})
