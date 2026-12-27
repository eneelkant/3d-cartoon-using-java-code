import { expect, test } from '@playwright/test';

test('opens Animation Intelligence from dashboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Launch Studio' }).first().click();
  await page.getByRole('button', { name: 'Animation Intelligence' }).click();
  await expect(page.getByRole('heading', { name: 'Animation Intelligence' })).toBeVisible();
  await expect(page.getByText(/Additive facial, IK, retarget/i)).toBeVisible();
});
