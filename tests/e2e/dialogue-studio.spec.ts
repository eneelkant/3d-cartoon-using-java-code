import { expect, test } from '@playwright/test';

test('opens Dialogue Studio from dashboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Launch Studio' }).first().click();
  await page.getByRole('button', { name: 'Dialogue Studio' }).click();
  await expect(page.getByText('Open or create a project first.')).toBeVisible();
});

test('demo film exposes dialogue timeline after Film Director generate', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Launch Studio' }).first().click();
  await page.getByRole('button', { name: 'Film Director' }).click();
  await page.getByRole('button', { name: 'Generate film' }).click();
  await expect(page.getByText(/Film ready/i)).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Dialogue' }).click();
  await expect(page.getByText(/Dialogue Studio ·/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add dialogue' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export SRT' })).toBeVisible();
});
