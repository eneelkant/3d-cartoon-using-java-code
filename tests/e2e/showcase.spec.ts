import { expect, test } from '@playwright/test';

test.describe('premium showcase homepage', () => {
  test('loads hero and navigates sections', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Your imagination/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Launch Studio' }).first()).toBeVisible();
    await page.getByRole('link', { name: 'Explore Characters' }).click();
    await expect(page.getByRole('heading', { name: /Original procedural presets/i })).toBeVisible();
    await page.getByRole('tab', { name: 'Animals' }).click();
    await expect(page.getByRole('button', { name: 'View Character' }).first()).toBeVisible();
  });

  test('character gallery filters and opens viewer', async ({ page }) => {
    await page.goto('/#characters');
    await expect(page.getByRole('heading', { name: /Original procedural presets/i })).toBeVisible();
    await page.getByRole('tab', { name: 'Fantasy' }).click();
    await expect(page.getByText(/Spark the Fantasy/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'View Character' }).first().click();
    await expect(page.getByRole('heading', { name: /Orbit, animate/i })).toBeVisible();
    await expect(page.getByLabel('Switch character')).toBeVisible();
  });

  test('interactive viewer changes animation and expression', async ({ page }) => {
    await page.goto('/#viewer');
    await expect(page.getByLabel('Play animation clip')).toBeVisible({ timeout: 20_000 });
    await page.getByLabel('Play animation clip').selectOption('walk');
    await page.getByLabel('Set facial expression').selectOption('surprised');
    await expect(page.getByText(/Animation:\s*walk/i)).toBeVisible();
    await expect(page.getByText(/Expression:\s*surprised/i)).toBeVisible();
    await page.getByRole('button', { name: 'Side' }).click();
    await page.getByRole('button', { name: 'Reset camera' }).click();
  });

  test('film preview and launch studio', async ({ page }) => {
    await page.goto('/#films');
    await expect(page.getByRole('heading', { name: /Films rendered/i })).toBeVisible();
    await expect(page.locator('#jungle-film-video')).toBeVisible();
    await page.getByRole('button', { name: 'Launch Studio' }).first().click();
    await expect(page.getByRole('heading', { name: '3D Cartoon Animator Pro' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Open Elephant & Monkey demo/i })).toBeVisible();
  });

  test('reduced motion keeps poster path usable', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Your imagination/i })).toBeVisible();
    await expect(page.locator('.showcase-hero__poster, .showcase-hero__video')).toHaveCount(2);
  });
});
