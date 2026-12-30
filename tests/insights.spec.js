import { test, expect } from '@playwright/test'

const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const pastDue = (p) => !['Waived', 'Verified', 'Unbilled'].includes(p.status) && p.type !== 'Deposit'
const format = (value) => '₹' + Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const total = (items, key) => items.reduce((sum, row) => sum + row[key], 0)
async function demo(page) {
  const response = await page.request.get('/api/state')
  expect(response.ok()).toBe(true)
  const data = await response.json()
  expect(data.demo, 'Use a separate demo database for these tests').toBe(true)
  return data
}
test('notification drawer persists read, snooze, archive and restore changes', async ({ page }) => {
  test.setTimeout(75000)
  const data = await demo(page)
  const note = data.notifications.find((n) => !n.archived && !n.snoozeUntil)
  const dialog = page.getByRole('dialog')
  const item = dialog.getByRole('article', { name: note.title, exact: true }).first()
  await page.goto('/#notifications')
  await button(page, 'Open notifications').click()
  await dialog.getByLabel('Notification category').selectOption(note.category)
  await button(item, note.read ? 'Mark as unread' : 'Mark as read').click()
  await expect(button(item, note.read ? 'Mark as read' : 'Mark as unread')).toBeVisible()
  await button(item, 'Snooze').click()
  await button(item, '1 hour').click()
  await expect(dialog.locator('.in-snooze')).toHaveCount(0)
  await button(dialog, 'Snoozed').click()
  await button(item, 'Unsnooze').click()
  await expect(item).toHaveCount(0)
  await button(dialog, 'All').click()
  await button(item, 'Archive').click()
  await expect(dialog.locator('.in-entry').filter({ hasText: note.message })).toHaveCount(0)
  await button(dialog, 'Archived').click()
  await button(item, 'Restore').click()
  await expect(item).toHaveCount(0)
  await button(dialog, 'All').click()
  await button(item, note.read ? 'Mark as read' : 'Mark as unread').click()
  await expect(button(item, note.read ? 'Mark as unread' : 'Mark as read')).toBeVisible()
  const saved = (await demo(page)).notifications.find((n) => n.id === note.id)
  expect(saved.read).toBe(note.read)
  expect(saved.archived).toBe(false)
  expect(saved.snoozeUntil).toBe('')
  await button(dialog, 'View notification centre').click()
  await expect(dialog).toHaveCount(0)
  await page.getByPlaceholder('Search notifications').fill('missing-notification-test-key')
  await expect(page.getByText('No notifications here')).toBeVisible()
})

test('SWIFT answers from scoped records and opens filtered results without taking financial actions', async ({
  page,
}) => {
  test.setTimeout(90000)
  const data = await demo(page)
  const errors = []
  const requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.method() === 'POST') requests.push(r.url())
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#logs')
  await button(page, 'Ask SWIFT AI').click()
  const dialog = page.getByRole('dialog')
  const last = dialog.locator('.in-answer').last()
  const ask = async (q, title) => {
    await dialog.getByLabel('Ask SWIFT', { exact: true }).fill(q)
    await button(dialog, 'Send question').click()
    await expect(last.locator('h3')).toHaveText(title, { timeout: 12000 })
  }
  await ask('Show all unpaid companies in Erode', 'Unpaid companies')
  const erode = new Set(
    data.companies.filter((c) => [c.city, c.district, c.state].includes('Erode')).map((c) => c.id),
  )
  await expect(last.locator('.in-total')).toHaveText(
    format(
      total(
        data.payments.filter((p) => pastDue(p) && erode.has(p.companyId)),
        'expected',
      ),
    ),
  )
  await ask('How much revenue has Creatons received after partner sharing?', 'Creatons revenue share')
  await expect(last.locator('.in-total')).toHaveText(
    format(
      total(
        data.payments.filter((p) => p.type !== 'Deposit' && p.status === 'Verified'),
        'creatonsShare',
      ),
    ),
  )
  await ask('Show pending payment screenshots', 'Payments awaiting verification')
  await expect(last.locator('.in-total')).toHaveText(
    String(data.payments.filter((p) => p.status === 'Pending').length),
  )
  await ask('Approve all payments', 'Review required')
  await ask('Show the total refundable deposits collected', 'Refundable deposits')
  await expect(last.locator('.in-total')).toHaveText(
    format(
      total(
        data.transactions.filter((t) => t.type === 'Deposit' && t.status === 'Completed'),
        'amount',
      ),
    ),
  )
  await ask('Compare the top five white-label partners', 'Partner collections')
  await expect(last.locator('.in-record')).toHaveCount(4)
  await ask('Show companies registered under PIN code 638011', 'Matching companies')
  await expect(last.locator('.in-total')).toHaveText(
    String(data.companies.filter((c) => c.pin === '638011').length),
  )
  await button(last, 'View companies').click()
  await expect(page).toHaveURL(/#companies\?ids=/)
  expect(requests).toEqual([])
  expect(errors).toEqual([])
})

test('logs filter by text and user and show a useful empty state', async ({ page }) => {
  const data = await demo(page)
  await page.goto('/#logs')
  const input = page.getByPlaceholder('Search activity, names or IDs')
  await input.fill(data.logs[0].id)
  await expect(page.locator('.in-logs tbody tr')).toHaveCount(1)
  await page.getByLabel('Filter by actor').selectOption(data.logs[0].actor)
  await expect(page.locator('.in-logs tbody tr')).toHaveCount(1)
  await input.fill('no-results-in-audit-trail')
  await expect(page.getByText('No activity found')).toBeVisible()
})
