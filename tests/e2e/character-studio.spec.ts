import { expect, test } from '@playwright/test';

test('opens Character Studio and creates from description', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Launch Studio' }).first().click();
  await page.getByRole('button', { name: 'Character Studio' }).click();
  await expect(page.getByText(/Character Studio ·/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: /Ellie the Elephant/i })).toBeVisible();
  await page.getByRole('button', { name: 'Create from description' }).click();
  await expect(page.getByText(/Created from prompt/i)).toBeVisible({ timeout: 15_000 });
});
