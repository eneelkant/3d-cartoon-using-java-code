import { expect, test } from '@playwright/test';

test('opens Render Dashboard from dashboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Launch Studio' }).first().click();
  await page.getByRole('button', { name: 'Render Dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Render configuration' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'MCP bridge (optional)' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Submit render/i })).toBeVisible();
});

test('Render nav is available from Film Director chrome', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Launch Studio' }).first().click();
  await page.getByRole('button', { name: 'Film Director' }).click();
  await page.getByRole('button', { name: 'Generate film' }).click();
  await expect(page.getByText(/Film ready/i)).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Render', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Render queue' })).toBeVisible();
});
