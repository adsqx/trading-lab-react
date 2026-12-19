import { expect, test, type Page } from "@playwright/test";

const selectors = [".workspace-page-frame", ".workspace-panel", ".workspace-scroll", ".workspace-left-rail",
  ".workspace-heading", ".workspace-heading h1", ".workspace-main", ".workspace-context", ".workspace-context .summary"] as const;

async function rememberChrome(page: Page) {
  const snapshot = await page.evaluateHandle(selectors => selectors.map(selector => {
    const matches = document.querySelectorAll(selector);
    if (matches.length !== 1) throw Error(selector + ": " + matches.length);
    return matches[0]!;
  }), selectors);
  return async () => {
    expect(await page.evaluate(({ selectors, snapshot }) => selectors.every((selector, index) => {
      const current = document.querySelectorAll(selector);
      return current.length === 1 && current[0] === snapshot[index];
    }), { selectors, snapshot })).toBe(true);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  };
}

async function position(page: Page, selector: string) {
  return page.locator(selector).evaluate(node => {
    const { x, y } = node.getBoundingClientRect();
    return { x, y };
  });
}
async function wheelInside(page: Page) {
  const viewport = page.locator(".workspace-scroll");
  await viewport.evaluate(el => {el.scrollTop = 0;});
  const rect = (await viewport.boundingBox())!;
  await page.mouse.move(rect.x + 30, rect.y + Math.min(rect.height / 2, 180));
  await page.mouse.wheel(0, 130);
  await expect.poll(() => viewport.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
}

async function swipeInside(page: Page) {
  const viewport = page.locator(".workspace-scroll");
  const rect = (await viewport.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  try {
    const x = Math.round(rect.x + 5);
    const y = Math.round(rect.y + Math.min(rect.height * .65, 430));
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{x, y}] });
    for (let step = 1; step <= 7; step++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - 22 * step }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(() => viewport.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  } finally {
    await cdp.detach();
  }
}

for (const mode of ["wczesniejszy","obecny","nastepny-z-boksami"]) {
  test("one workspace through all routes: " + mode, async ({ page, isMobile }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/?uklad=" + mode);
    await expect(page.locator("canvas.worker-chart")).toHaveAttribute("data-visible-bars", /^[1-9]\d*$/);
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BODY");
    const same = await rememberChrome(page);
    const nav = page.getByRole("navigation", { name: isMobile ? "Nawigacja mobilna" : "Nawigacja boczna", exact: true });
    const left = isMobile ? null : await position(page, ".workspace-left-rail");
    if (!isMobile) {
      const right = await position(page, ".workspace-context");
      await wheelInside(page);
      expect(await position(page, ".workspace-context")).toEqual(right);
      expect(await position(page, ".workspace-left-rail")).toEqual(left);
      await page.getByRole("button", { name: "Tylko ikony w lewym panelu" }).click();
      await expect(page.locator(".shell")).toHaveAttribute("data-left-rail", "icons");
      await same();
    } else {
      await swipeInside(page);
      await same();
    }

    async function route(label: string, title: string) {
      await nav.getByRole("link", { name: label, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await same();
      if (left) expect(await position(page, ".workspace-left-rail")).toEqual(left);
    }

    await route("Rynki", "Rynki Krypto");
    if (!isMobile) {
      const right = await position(page, ".workspace-context");
      await wheelInside(page);
      expect(await position(page, ".workspace-context")).toEqual(right);
      expect(await position(page, ".workspace-left-rail")).toEqual(left);
    }
    await page.locator(".public-market-list a[href^='/rynki/ETHUSDT?']").first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ETHUSDT");
    await expect(page.locator("canvas.worker-chart")).toHaveAttribute("data-visible-bars", /^[1-9]\d*$/);
    await same();
    if (isMobile) {
      await page.getByRole("button", { name: "Zamknij panel instrumentu" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rynki Krypto");
      await same();
    }
    await route("Analityka", "Analityka");
    await page.locator(".analytics-actions select").selectOption("ETHUSDT");
    await expect(page.locator(".workspace-context")).toContainText("ETHUSDT");
    await route("Czat", "Czat");
    await route("Zlecenia", "Zlecenia");
    await route("Panel", "Przegląd rynku");
    await page.goBack();
    await expect(page.getByRole("heading", {level:1})).toHaveText("Zlecenia");
    await same();
    expect(errors).toEqual([]);
  });
}

test("all sidebar destinations remain reachable in a short desktop window", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.setViewportSize({ width: 1200, height: 245 });
  await page.goto("/");
  const same = await rememberChrome(page);
  const positionBefore = await position(page, ".workspace-left-rail");
  await page.getByRole("navigation", { name:"Nawigacja boczna" }).getByRole("link", { name: "Czat", exact:true }).click();
  await expect(page.getByRole("heading", {level:1})).toHaveText("Czat");
  await same();
  expect(await position(page, ".workspace-left-rail")).toEqual(positionBefore);
});
