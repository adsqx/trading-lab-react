import { expect, test } from '@playwright/test';

test('loads the instrument by URL and keeps layout on back and reload', async ({ page }) => {
  await page.goto('/rynki?uklad=obecny&szerokosc=pelna');
  const instrument = page.getByRole('link', { name: /ETH\s*\/\s*USDT|ETHUSDT/i }).first();
  await expect(instrument).toBeVisible();
  await instrument.click();
  await expect(page).toHaveURL(/\/rynki\/ETHUSDT\?uklad=obecny&szerokosc=pelna/);
  await expect(page.locator('canvas.worker-chart')).toHaveAttribute('data-visible-bars', /^[1-9]\d*$/);
  await page.reload();
  await expect(page).toHaveTitle(/ETHUSDT/);
  await page.goBack();
  await expect(page).toHaveURL(/\/rynki\?uklad=obecny&szerokosc=pelna/);
  await expect(instrument).toBeVisible();
});

test('charts allow annotations and undo', async ({ page }) => {
  await page.goto('/rynki/BTCUSDT');
  const chart = page.locator('canvas.worker-chart');
  await expect(chart).toHaveAttribute('data-visible-bars', /^[1-9]\d*$/);
  await page.getByRole('button', { name: 'Linia', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Linia', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await chart.click({ position: { x: 65, y: 65 } });
  await chart.click({ position: { x: 180, y: 100 } });
  await expect(chart).toHaveAttribute('data-line-count', '1');
  await page.getByRole('button', { name: 'Cofnij linię' }).click();
  await expect(chart).toHaveAttribute('data-line-count', '0');
});

test('the chat renders a streamed local answer and clears it', async ({ page }) => {
  await page.goto('/czat');
  const input = page.getByRole('textbox', { name: 'Pytanie do przewodnika' });
  await input.fill('Co to jest spread?');
  const log = page.getByRole('log', { name: 'Wiadomości' });
  await page.getByRole('button', { name: 'Wyślij', exact: true }).click();
  await expect(log).toHaveAttribute('aria-busy', 'true');
  await expect(log).toContainText('Co to jest spread?');
  await expect(log).toHaveAttribute('aria-busy', 'false');
  await expect(log.locator('.guide-answer').last()).toContainText(/spread/i);
  await page.getByRole('button', { name: 'Wyczyść', exact: true }).click();
  await expect(log).not.toContainText('Co to jest spread?');
});

test('falls back to a live main-thread Canvas without OffscreenCanvas', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen');
  });
  await page.goto('/rynki/BTCUSDT');
  const chart = page.locator('canvas.worker-chart');
  await expect(chart).toHaveAttribute('data-renderer', 'main');
  await expect(chart).toHaveAttribute('data-visible-bars', /^[1-9]\d*$/);
  await expect(page.getByRole('button', { name: 'Przybliż wykres' })).toBeEnabled();
});

test('keeps the catalog, scanner, layout and read-only routes interactive', async ({page,isMobile}) => {
  const consoleErrors:string[]=[];
  page.on("pageerror",error=>consoleErrors.push(error.message));
  page.on("console",message=>{if(message.type()==="error")consoleErrors.push(message.text());});
  await page.goto('/rynki?uklad=nastepny-z-boksami');
  const shell=page.locator('.shell');
  await expect(shell).toHaveAttribute('data-layout-surface','edge-to-edge');
  if(isMobile) await expect(shell).toHaveAttribute('data-mobile-cards','true');
  else await expect(shell).not.toHaveAttribute('data-mobile-cards','true');
  const search=page.getByRole('searchbox',{name:'Szukaj instrumentu w symulatorze'});
  await search.fill('ETH/USDC');
  await expect(page.getByRole('link',{name:/ETHUSDC/})).toBeVisible();
  await expect(page.locator('.public-market-list').getByRole('link',{name:/BTCUSDT/})).toHaveCount(0);

  await page.goto('/analityka');
  await expect(page.getByRole('heading',{name:'Analityka'})).toBeVisible();
  await expect(page.locator('.analytics-trend')).toBeVisible();
  await page.getByRole('button',{name:'3 d',exact:true}).click();
  await expect(page.getByText('Zamknięte świece · 3 d')).toBeVisible();
  await page.locator('.analytics-actions select').selectOption('ETHUSDT');
  await expect(page.getByRole('heading',{name:'ETHUSDT · historia ceny'})).toBeVisible();
  await page.getByRole('searchbox',{name:'Szukaj pary'}).fill('XRP');
  await expect(page.locator('tbody')).toContainText('XRP');
  await page.goto('/zlecenia');
  await expect(page.getByRole('heading',{name:'Zlecenia'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Przejdź do rynków'})).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
