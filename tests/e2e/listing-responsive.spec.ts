import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const routes = ['/posts', '/categories', '/tags'];
const realRoutes = [
  '/posts/page/2', '/categories/development', '/categories/development/page/2',
  '/tags/javascript', '/tags/javascript/page/2', '/tags/page/2',
];

test('titles retain space and metadata never overflows the content pane', async ({ page }) => {
  for (const route of process.env.E2E_REAL_LISTINGS === '1' ? [...routes, ...realRoutes] : routes) {
    await page.goto(route);
    const table = page.locator('[data-listing-table]');
    await expect(table).toBeVisible();
    await expect(table.locator('[data-listing-owner], [data-listing-permissions]')).toHaveCount(0);
    const first = table.locator('[data-listing-title]').first();
    await expect(first).toBeVisible();
    await first.evaluate(el => { el.textContent = '中英文混排：' + 'LongUnbrokenTitle'.repeat(8); });
    for (const width of [320, 390, 767, 768, 820, 900, 1024, 1279, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 768 });
      const result = await table.evaluate(el => {
        const pane = el.closest<HTMLElement>('#content-scroll')!;
        const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-listing-row]'));
        return {
          overflow: Math.max(pane.scrollWidth - pane.clientWidth, el.scrollWidth - el.clientWidth),
          badRows: rows.filter(row => {
            const title = row.querySelector<HTMLElement>('[data-listing-title]')!;
            const meta = row.querySelector<HTMLElement>('[data-listing-date], [data-listing-count]')!;
            return title.scrollWidth > title.clientWidth + 1 || title.scrollHeight > title.clientHeight + 1
              || title.clientWidth < row.clientWidth * 0.5 || meta.clientWidth < 1
              || meta.scrollWidth > meta.clientWidth + 1 || getComputedStyle(meta).whiteSpace !== 'nowrap';
          }).length,
        };
      });
      expect(result, route + ' at ' + width).toEqual({ overflow: 0, badRows: 0 });
    }
  }
});

test('compact rows reveal summaries on request and still link to an article', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 768 });
  await page.goto('/posts');
  const row = page.locator('[data-listing-row]').first();
  const summary = row.locator('[data-listing-summary]');
  await expect(summary).toBeHidden();
  await page.getByLabel('显示摘要').check();
  await expect(summary).toBeVisible();
  await row.click();
  await expect(page.locator('article > header > h1')).toBeVisible();
  await expect(page.locator('article > header > h1')).toBeInViewport();
});

test('short screens keep navigation reachable and terminal lets keyboard users leave', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 540 });
  await page.goto('/posts');
  const terminal = page.getByLabel('Terminal command input').filter({ visible: true });
  await expect(terminal).not.toBeFocused();
  await terminal.fill('hel');
  await terminal.press('Tab');
  await expect(terminal).toHaveValue('help ');
  await terminal.press('Shift+Tab');
  await expect(terminal).not.toBeFocused();
  await terminal.fill('');
  await terminal.press('Tab');
  await expect(terminal).not.toBeFocused();
  await page.setViewportSize({ width: 390, height: 540 });
  await page.locator('[data-mobile-navigation] summary').click();
  const search = page.getByLabel('Grep search input').filter({ visible: true });
  await search.scrollIntoViewIfNeeded();
  await expect(search).toBeInViewport();
  await expect(page.locator('[data-mobile-navigation] summary')).toBeInViewport();
});

test('article index has accessible names, contrast and landmarks in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto('/posts');
  const theme = page.getByRole('button', { name: 'Toggle Theme' });
  await expect(theme).toHaveAttribute('aria-pressed', 'false');
  for (const dark of [false, true]) {
    if (dark) await theme.click();
    await expect(theme).toHaveAttribute('aria-pressed', String(dark));
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(dark);
    const { violations } = await new AxeBuilder({ page })
      .withRules(['color-contrast', 'duplicate-id-active', 'label', 'landmark-one-main', 'link-name'])
      .analyze();
    expect(violations.map(v => [v.id, v.nodes[0].failureSummary, v.nodes.map(n => n.target)])).toEqual([]);
  }
});

test('theme survives navigation and obsolete reading settings have no effect', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/posts');
  const theme = page.getByRole('button', { name: 'Toggle Theme' });
  await expect(page.locator('.terminal-bar button')).toHaveCount(1);
  await page.evaluate(() => localStorage.setItem('tsb:a11y', '1'));
  await expect(theme).toHaveAttribute('aria-pressed', 'false');
  await theme.click();
  await page.locator('[data-listing-row]').first().click();
  await expect(page.locator('article')).toBeVisible();
  for (const reload of [false, true]) {
    if (reload) await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(theme).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).not.toHaveClass(/font-mode-system/);
    await expect(page.locator('.prose-terminal')).toHaveCSS('font-size', '18px');
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  }
});

test('search allows refining a query without opening the sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/search');
  const topics = page.locator('[data-search-tags]');
  await expect(topics).toBeVisible();
  await expect(topics.locator('a').first()).toHaveAttribute('href', /^\/tags\//);
  const search = page.getByRole('searchbox');
  await search.fill('"zzqvnotfoundqvxz"');
  await search.press('Enter');
  await expect(page.locator('#grep-results')).toContainText('没有找到');
  await expect(topics).toBeHidden();
  await search.fill(process.env.E2E_SEARCH_QUERY ?? '像素');
  await page.getByRole('button', { name: '搜索', exact: true }).click();
  await expect(page.locator('.grep-card-title').first()).toBeVisible();
  const result = page.locator('.grep-card').first();
  await expect(result.locator('.grep-card-path')).toContainText('/posts/');
  await expect(result).toHaveAttribute('href', /^\/posts\/[^/]+$/);
  await result.click();
  await expect(page.locator('article > header > h1')).toBeVisible();
});

test('home system info and long article content stay inside the reading pane', async ({ page }) => {
  await page.goto('/');
  await page.getByText('$ neofetch', { exact: true }).click();
  const pane = page.locator('#content-scroll');
  for (const width of [320, 768, 900]) {
    await page.setViewportSize({ width, height: 640 });
    expect(await pane.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  }
  await page.locator('[data-listing-row]').first().click();
  const prose = page.locator('.prose-terminal');
  await expect(prose).toBeVisible();
  await prose.evaluate(el => {
    const text = 'long_url_segment'.repeat(20);
    const link = document.createElement('a');
    link.textContent = text;
    const pre = document.createElement('pre');
    pre.textContent = text;
    const table = document.createElement('table');
    const row = table.insertRow();
    for (let i = 0; i < 12; i++) row.insertCell().textContent = '列' + i;
    el.prepend(link, pre, table);
  });
  for (const width of [320, 390, 768, 900, 1440, 1920]) {
    await page.setViewportSize({ width, height: 720 });
    expect(await pane.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
    expect(await prose.evaluate(el => el.clientWidth)).toBeLessThanOrEqual(768);
    for (const selector of ['pre', 'table']) {
      const block = prose.locator(selector).first();
      expect(await block.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
    }
  }
});

test('large windows fit short pages and preserve the article reading column', async ({ page }) => {
  await page.setViewportSize({ width: 2320, height: 1360 });
  for (const route of ['/', '/posts', '/categories', '/tags', '/archive', '/about', '/search']) {
    await page.goto(route);
    const pane = page.locator('#content-scroll');
    await expect(pane).toBeVisible();
    const gap = await pane.evaluate(el =>
      el.getBoundingClientRect().bottom - el.firstElementChild!.getBoundingClientRect().bottom);
    expect(gap, route).toBeLessThan(300);
    await expect(page.getByLabel('Terminal command input').filter({ visible: true })).toBeInViewport();
  }
  await page.goto('/posts');
  const toggle = page.getByLabel('显示摘要');
  await expect(toggle).toBeChecked();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await page.setViewportSize({ width: 2320, height: 1360 });
  await toggle.uncheck();
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.setViewportSize({ width: 2320, height: 1360 });
  await expect(toggle).not.toBeChecked();
  await page.locator('[data-listing-row]').first().click();
  await expect(page.locator('article')).toBeVisible();
  const layout = await page.locator('main').evaluate(el => {
    const toc = document.querySelector('aside[data-toc]')?.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return {
      tall: box.height > window.innerHeight * 0.8,
      sideBySide: !toc || (toc.left >= box.right - 1 && toc.top <= box.top),
    };
  });
  expect(layout).toEqual({ tall: true, sideBySide: true });
});
