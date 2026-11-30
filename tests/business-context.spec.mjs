import { expect, test } from '@playwright/test'

const fixture = JSON.parse(process.env.BURBOT_STUDIO_CONTEXT_CASE || 'null')

test('a shared source, its stored geography, observations, tasks and archives use the same recorded context', async ({
  page,
}) => {
  test.skip(
    !fixture,
    'Run with the PostgreSQL Studio context integration fixture.',
  )
  const { source, task, operator, check, snapshot } = fixture
  await page.goto('/#/monitoring/sources/' + source + '?check=' + check)
  await expect(
    page.getByRole('heading', { name: 'arleg.eu/projekty/74a/', exact: true }),
  ).toBeVisible()
  await expect(
    page
      .getByText('Grant · Dotacje na usługi rozwojowe', { exact: false })
      .first(),
  ).toBeVisible()
  await expect(
    page.getByText('Recruitment · Nabór R16', { exact: false }).first(),
  ).toBeVisible()
  await expect(
    page.locator('[data-snapshot-id="' + snapshot + '"]').first(),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Obszar', exact: true }).click()
  const inspector = page.getByRole('dialog', { name: 'Obszar' })
  await expect(
    inspector.getByRole('link', { name: 'powiat zgorzelecki', exact: true }),
  ).toBeVisible()
  await expect(
    inspector.getByRole('region', { name: 'Previous evidence' }),
  ).toContainText('Original geography evidence')
  await expect(
    inspector.getByRole('region', { name: 'Current evidence' }),
  ).toContainText('Observed county paragraph')
  await inspector.getByText('Show changes in extracted text').click()
  await expect(inspector.locator('ins')).toContainText('Observed')
  await expect(
    inspector.getByText(
      'Reference target resolved. Evidence requires semantic validation.',
    ),
  ).toBeVisible()
  await page.goto('/#/tasks')
  const owner = page.getByRole('link', { name: /Operator · ARLEG/ }).first()
  await expect(owner).toHaveAttribute('href', '#/tasks/objects/' + operator)
  await owner.click()
  await expect(
    page.getByRole('button', { name: 'Obszar', exact: true }).first(),
  ).toBeVisible()
  await page.goto('/#/tasks/' + task)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Obszar')
  await expect(
    page.getByText('Task status actions do not write business field values.'),
  ).toBeVisible()
  await page.goto('/#/tasks/history?source=' + source)
  await expect(
    page.getByRole('button', { name: /Source workflow · arleg.eu/ }).first(),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'View recorded check' }).first(),
  ).toBeVisible()
  await expect(page.locator('[data-snapshot-id]').first()).toHaveAccessibleName(
    'Open snapshot in Firefox',
  )
  await page.goto('/#/monitoring/checks/failed')
  await expect(page.getByText(/Exact cause not available/)).toBeVisible()
  await expect(
    page.getByText('Field evaluation coverage was not recorded.'),
  ).toBeVisible()
  await expect(page.getByText('0 problem fields')).toHaveCount(0)
  for (const path of [
    '/monitoring/sources',
    '/tasks',
    '/tasks/all',
    '/tasks/history',
    '/objects/' + operator,
  ]) {
    await page.goto('/#' + path)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.locator('body')).not.toContainText(
      /(?:BusinessObject|Entity|Task|Snapshot|Workflow|Field) #\d+/,
    )
  }
})
