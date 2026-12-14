import { expect, test } from '@playwright/test';

test('About smile follows the pointer and sends one echo on the third activation', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  await page.goto('/about');

  const smile = page.locator('ascii-smile:defined').getByRole('button', { name: '戳一下 ASCII 笑脸' });
  const status = page.locator('[data-ascii-smile-status]');
  await expect(smile).toBeVisible();

  await page.mouse.move(1100, 350);
  await expect.poll(() => smile.evaluate((button) => (
    parseFloat(button.style.getPropertyValue('--smile-look-x'))
  ))).toBeGreaterThan(0);

  await page.evaluate(() => {
    document.body.dataset.smileEchoes = '0';
    document.addEventListener('terminal:echo', (event) => {
      if (event.target instanceof HTMLElement && event.target.matches('[data-ascii-smile]')) {
        document.body.dataset.smileEchoes = String(Number(document.body.dataset.smileEchoes) + 1);
      }
    });
  });

  await smile.click();
  await expect(status).toHaveText('嗒。');
  await smile.press('Enter');
  await expect(status).toHaveText('你在看我？');
  await expect(page.locator('body')).toHaveAttribute('data-smile-echoes', '0');
  await smile.press('Space');
  await expect(status).toHaveText('这次轮到我眨眼。');
  await expect(page.locator('body')).toHaveAttribute('data-smile-echoes', '1');
  await smile.click();
  await expect(status).toHaveText('……我刚才眨了吗？');
  await expect(page.locator('body')).toHaveAttribute('data-smile-echoes', '1');

  const theme = page.getByRole('button', { name: 'Toggle Theme' });
  await theme.click();
  await expect(status).toHaveText('关灯也看得见你。');
  await theme.click();
  await expect(status).toHaveText('嘘，装作没看见我。');

  const nav = page.getByRole('navigation', { name: '主导航' });
  await nav.getByRole('link', { name: '~/home', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(smile).toHaveCount(0);
  await nav.getByRole('link', { name: '~/about', exact: true }).click();
  await expect(status).toBeEmpty();
  await smile.click();
  await expect(status).toHaveText('嗒。');
});

test.describe('About smile on touch with reduced motion', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
  });

  test('keeps the face still and reveals dialogue on tap', async ({ page }) => {
    await page.goto('/about');
    const smile = page.locator('ascii-smile:defined [data-ascii-smile]');
    await expect(smile.locator('.eye').first()).toHaveCSS('animation-name', 'none');
    await expect(smile.locator('[data-ascii-pupil]').first()).toHaveCSS('transform', 'none');

    await smile.tap();
    await expect(page.locator('[data-ascii-smile-status]')).toHaveText('嗒。');
  });
});
