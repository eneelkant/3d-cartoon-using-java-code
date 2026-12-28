import { expect, test } from '@playwright/test';

test('opens Agent Integrations from dashboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Launch Studio' }).first().click();
  await page.getByRole('button', { name: 'Agent Integrations' }).click();
  await expect(page.getByRole('heading', { name: 'Client integrations' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'MCP bridge' })).toBeVisible();
  await expect(page.getByText(/Cursor/i).first()).toBeVisible();
});
