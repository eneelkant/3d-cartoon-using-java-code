import { expect, test } from '@playwright/test';

test('loads dashboard and opens elephant-monkey demo', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Launch Studio' }).first().click();
  await expect(page.getByRole('heading', { name: '3D Cartoon Animator Pro' })).toBeVisible();
  await page.getByRole('button', { name: /Open Elephant & Monkey demo/i }).click();
  await expect(page.getByText(/Elephant and Monkey Jungle Adventure/i).first()).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(/Jungle Approach/i).first()).toBeVisible();
  await page.getByRole('button', { name: 'Play' }).click();
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'Pause' }).click();
});
