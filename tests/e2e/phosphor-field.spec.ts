import { expect, test } from '@playwright/test';

test('phosphor dots follow interaction and leave no animation while reading', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => localStorage.setItem('tsb:background', 'film'));
  await page.goto('/posts?fx=auto');
  const field = page.locator('phosphor-field:defined');
  const dots = field.locator('.dots');
  await expect(field).toHaveCSS('pointer-events', 'none');
  await expect(page.locator('[data-effects]')).toHaveCount(0);
  await expect(dots).toBeHidden();
  await page.mouse.move(96, 700);
  await expect(dots).toHaveCSS('opacity', '1');
  await expect.poll(() => field.locator('.glow').evaluate(el => Math.round(el.getBoundingClientRect().x + el.clientWidth / 2))).toBe(96);
  await expect(dots).toBeHidden();
  await expect.poll(() => field.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.locator('[data-listing-row]').first().click();
  await expect(page.locator('article')).toBeVisible();
  await expect(field).toHaveCount(1);
  await page.mouse.move(128, 600);
  await expect(dots).toBeVisible();
});

test('reduced motion cancels active effects and prevents new ones', async ({ page }) => {
  await page.goto('/posts');
  const field = page.locator('phosphor-field:defined');
  await expect(field).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(field.locator('.dots')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.click(8, 8);
  await expect(field.locator('.dots')).toBeHidden();
  await expect.poll(() => field.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test.describe('mobile backgrounds', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('effects stay in the menu strip and do not intercept taps', async ({ page }) => {
    await page.goto('/about');
    const field = page.locator('phosphor-field:defined');
    const menu = page.locator('[data-mobile-navigation] summary');
    await expect(field.locator('.dots')).toBeHidden();
    expect((await field.boundingBox())!.height).toBeLessThanOrEqual((await menu.boundingBox())!.height);
    await menu.tap();
    await expect(field.locator('.dots')).toBeVisible();
    await expect(page.getByRole('navigation', { name: '主导航' })).toBeVisible();
    await expect.poll(() => field.locator('.echo').evaluate(el => el.getAnimations().length)).toBe(1);
  });
});
