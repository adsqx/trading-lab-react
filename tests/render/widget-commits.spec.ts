import { expect, test, type Page } from "@playwright/test";

type Counts = Record<string, number>;
declare global { interface Window { __workspaceCommits?: Counts } }

async function counts(page: Page) {
  return page.evaluate(async () => {
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    if (!window.__workspaceCommits) throw new Error("Build with tests/render/vite.config.ts first");
    return {...window.__workspaceCommits};
  });
}
async function check(page: Page, name: string, before: Counts, untouched: string[], updated: string[]) {
  const after = await counts(page);
  const delta = Object.fromEntries([...new Set([...Object.keys(before), ...Object.keys(after)])]
    .map(key => [key, (after[key] ?? 0) - (before[key] ?? 0)]));
  console.log(name, JSON.stringify(delta));
  for (const key of untouched) {
    expect(before[key], `${key} must have been mounted`).toBeGreaterThan(0);
    expect(delta[key], `${name} must not commit ${key}`).toBe(0);
  }
  for (const key of updated) expect(delta[key], `${name} must commit ${key}`).toBeGreaterThan(0);
}
const shell = ["PublicDemo", "AppShell", "WorkspaceSidebar", "WorkspaceHeader", "Navigation"];
const market = ["MarketDepth", "SummaryWidget"];

test("changing chart interval and worker readout does not commit its shell or siblings", async ({page}) => {
  await page.goto("/rynki/BTCUSDT");
  const chart = page.locator("canvas.worker-chart");
  await expect(chart).toHaveAttribute("data-visible-bars", /^[1-9]\d*$/);
  let before = await counts(page);
  await page.getByRole("button", { name: "1m", exact: true }).click();
  await expect(chart).toHaveAttribute("aria-label", /BTCUSDT, 1m/);
  await expect(chart).toHaveAttribute("data-visible-bars", /^[1-9]\d*$/);
  await check(page, "interval", before, [...shell, ...market, "PageOutlet", "MarketPanel"], ["MarketChart", "WorkerChart"]);
  before = await counts(page);
  await page.getByRole("button", { name: "Linia", exact: true }).click();
  await expect(page.getByRole("button", { name: "Linia", exact: true })).toHaveAttribute("aria-pressed", "true");
  await check(page, "worker tools", before, [...shell, ...market, "PageOutlet", "MarketChart"], ["WorkerChart"]);
});

test("market search only commits the directory, not the shell or right summary", async ({page}) => {
  await page.goto("/rynki");
  const search = page.getByRole("searchbox", { name: "Szukaj instrumentu w symulatorze" });
  await expect(search).toBeVisible();
  const before = await counts(page);
  await search.fill("ETH/USDC");
  await expect(page.getByRole("link", { name: /ETHUSDC/ })).toBeVisible();
  await check(page, "market search", before, [...shell, "SummaryWidget", "PageOutlet"], ["MarketDirectory"]);
});

test("analytics scanner, period and symbol keep independent commit boundaries", async ({page}) => {
  await page.goto("/analityka");
  await expect(page.getByRole("heading", { name: /BTCUSDT · historia/ })).toBeVisible();
  let before = await counts(page);
  await page.getByRole("searchbox", { name: "Szukaj pary" }).fill("XRP");
  await expect(page.locator("tbody")).toContainText("XRP");
  await check(page, "analytics scanner", before, [...shell, "SummaryWidget", "PageOutlet", "PriceTrend"], ["AnalyticsScanner"]);
  before = await counts(page);
  await page.getByRole("button", { name: "3 d", exact: true }).click();
  await expect(page.getByText("Zamknięte świece · 3 d")).toBeVisible();
  await check(page, "analytics period", before, [...shell, "SummaryWidget", "PageOutlet", "AnalyticsScanner"], ["PriceTrend"]);
  before = await counts(page);
  await page.locator(".analytics-actions select").selectOption("ETHUSDT");
  await expect(page.getByRole("heading", { name: /ETHUSDT · historia/ })).toBeVisible();
  await check(page, "analytics symbol", before, [...shell, "PageOutlet", "AnalyticsScanner"], ["PriceTrend", "SummaryWidget"]);
});


test("switching instruments updates the simulated quote, depth and chart without rebuilding navigation", async ({page}) => {
  await page.goto("/rynki/BTCUSDT");
  const chart = page.locator("canvas.worker-chart");
  await expect(chart).toHaveAttribute("data-visible-bars", /^[1-9]\d*$/);
  const oldPrice = await page.locator(".public-demo-graph .price strong").textContent();
  const oldDepth = await page.locator(".public-depth .book-row").first().textContent();
  const before = await counts(page);
  await page.getByRole("complementary", {name:"Lewy panel Trading Lab"}).getByRole("link", {name:"ETHUSDT"}).click();
  await expect(chart).toHaveAttribute("aria-label", /ETHUSDT, 5m/);
  await expect(chart).toHaveAttribute("data-visible-bars", /^[1-9]\d*$/);
  await expect(page.locator(".public-demo-graph .price strong")).not.toHaveText(oldPrice!);
  await expect(page.locator(".public-depth .book-row").first()).not.toHaveText(oldDepth!);
  await check(page, "instrument quote/depth", before, ["WorkspaceHeader", "WorkspaceSidebar", "Navigation", "PageOutlet"],
    ["MarketPanel", "MarketChart", "WorkerChart", "MarketDepth", "SummaryWidget"]);
});


test("the right summary widget retains its identity when entering and leaving analytics", async ({page}) => {
  await page.goto("/");
  const summary = page.locator(".workspace-context > section").first();
  const original = await summary.elementHandle();
  const sidebar = page.getByRole("navigation", {name:"Nawigacja boczna"});
  await sidebar.getByRole("link", {name:"Analityka",exact:true}).click();
  await expect(page.getByRole("heading", {name:"Analityka",exact:true})).toBeVisible();
  expect(await summary.evaluate((node,initial) => node === initial, original)).toBe(true);
  await sidebar.getByRole("link", {name:"Panel",exact:true}).click();
  await expect(page).toHaveURL(/\/(?:\?|$)/);
  expect(await summary.evaluate((node,initial) => node === initial, original)).toBe(true);
});
