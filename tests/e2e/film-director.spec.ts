import { expect, test } from '@playwright/test';

test('opens Film Director and generates a film from a story', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Launch Studio' }).first().click();
  await page.getByRole('button', { name: 'Film Director' }).click();
  await expect(page.getByText(/Film Director ·/)).toBeVisible();
  await page.getByRole('button', { name: 'Generate film' }).click();
  await expect(page.getByText(/Film ready/i)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Setup|Meet cute|Habitat|Call to adventure/i).first()).toBeVisible();
  await page.getByRole('button', { name: 'Validate continuity' }).click();
  await expect(page.getByText(/Continuity OK|missing_|warning:/i).first()).toBeVisible({
    timeout: 10_000,
  });
});
