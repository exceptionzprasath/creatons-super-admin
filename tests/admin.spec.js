import { test, expect } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })
test('price calculator follows Basic slabs and excludes the onboarding charge from recurring rates', async ({
  page,
}) => {
  await page.goto('/#packages')
  const field = page.locator('input[name=employees]')
  const subscription = page.locator('.adm-line').filter({ hasText: 'Subscription' }).first()
  for (const [n, price] of [
    [8, '₹2,000'],
    [25, '₹3,500'],
    [45, '₹5,000'],
    [60, '₹5,750'],
    [100, '₹8,750'],
    [200, '₹16,250'],
  ]) {
    await field.fill(String(n))
    await expect(subscription).toContainText(price)
  }
  await page.locator('[name=frequency]').selectOption('Yearly')
  await expect(subscription).toContainText('₹1,95,000')
  await button(page, 'Configure pricing').click()
  await button(page, 'Add slab').click()
  await expect(page.locator('.adm-slab')).toHaveCount(4)
  await button(page, 'Review changes').click()
  await expect(page.getByText('Apply new pricing?')).toBeVisible()
  await page
    .getByRole('dialog', { name: 'Apply new pricing?' })
    .getByRole('button', { name: 'Cancel' })
    .click()
  await expect(page.locator('#adm-pricing')).toBeVisible()
})
test('create and disable a reusable discount', async ({ page }) => {
  const name = 'New offer ' + Date.now()
  await page.goto('/#offers?add=1')
  await page.locator('input[name=name]').fill(name)
  await page.locator('input[name=percent]').fill('17')
  await page.locator('select[name=appliesTo]').selectOption('Both')
  await button(page, 'Save offer').click()
  const row = page.locator('tbody tr').filter({ hasText: name })
  await expect(row).toContainText('17%')
  await row.getByRole('button', { name: 'Edit' }).click()
  await page.locator('select[name=status]').selectOption('Inactive')
  await button(page, 'Save offer').click()
  await expect(row).toContainText('Inactive')
})
test('UPI settings validate invalid IDs, customer QR and renewal reminders fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#settings?tab=Payments')
  const upi = page.locator('[name=upi]')
  await expect(upi).toHaveValue('creatons@demo')
  await expect(page.getByAltText('Receiving UPI account')).toBeVisible()
  await upi.fill('invalid')
  await expect(page.getByAltText('Receiving UPI account')).toHaveCount(0)
  await button(page, 'Save changes').click()
  await button(page, 'Save settings').click()
  await expect(page.getByText('Enter a valid UPI ID.').first()).toBeVisible()
  await button(page, 'Renewals').click()
  await page.getByLabel('New reminder in days').fill('4')
  await button(page, 'Add reminder').click()
  await expect(button(page, 'Remove reminder at 4 days')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('sub-admin creation saves scoped permissions; staff sessions can be revoked', async ({ page }) => {
  const id = Date.now()
  await page.goto('/#admins?add=1')
  await page.locator('#adm-editor [name=name]').fill('Audit test ' + id)
  await page.locator('#adm-editor [name=email]').fill('audit-' + id + '@example.com')
  await page.getByRole('combobox', { name: 'Role', exact: true }).selectOption('Custom Role')
  await page.getByLabel('Companies edit', { exact: true }).check()
  await expect(page.getByLabel('Companies view', { exact: true })).toBeChecked()
  await button(page, 'Review access').click()
  await button(page, 'Create account').click()
  const row = page.locator('tbody tr').filter({ hasText: 'Audit test ' + id })
  await expect(row).toContainText('Custom Role')
  await row.getByRole('button', { name: 'Revoke sessions' }).click()
  await button(page, 'Confirm').click()
  await expect(page.getByText('Sessions revoked')).toBeVisible()
  await row.getByRole('button', { name: 'Deactivate account' }).click()
  await button(page, 'Confirm').click()
  await expect(row).toContainText('Inactive')
  await expect(row.getByRole('button', { name: 'Set up access' })).toBeDisabled()
})
