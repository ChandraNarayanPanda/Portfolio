import { test as base, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { navLinks } from "../src/data/content.js";

const SECTIONS = navLinks.map((l) => l.href);

/* every test also fails on an uncaught error, a console error or a failed
   request to our own site */
const test = base.extend({
  page: async ({ page }, provide) => {
    const problems = [];
    page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
    page.on("response", (r) => {
      if (r.url().startsWith("http://localhost") && r.status() >= 400)
        problems.push(`${r.status()} ${r.url()}`);
    });
    await provide(page);
    expect(problems).toEqual([]);
  },
});

/* waits until the intro animation has finished and gone */
async function open(page, path = "/") {
  await page.goto(path);
  await expect(page.locator("footer")).toBeAttached();
  await expect(page.getByRole("status", { name: "Loading" })).toHaveCount(0);
}

async function scrollThrough(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = page.viewportSize().height * 0.6;
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(60);
  }
}

/* elements that stick out of the window and are not deliberately clipped */
const overflowing = () => {
  const vw = document.documentElement.clientWidth;
  const clipped = (el) => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement)
      if (getComputedStyle(a).overflowX !== "visible") return true;
    return false;
  };
  const out = [...document.querySelectorAll("main *, footer *")].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width && (r.right > vw + 1 || r.left < -1) && !clipped(el);
  });
  return {
    scroll: document.documentElement.scrollWidth - vw,
    elements: out.map((el) => el.outerHTML.slice(0, 120)),
  };
};

/* text wider than its own box, or cut off by a clipping parent */
const clippedText = () =>
  [...document.querySelectorAll("h1,h2,h3,p,dd,dt,button,a,label,li")]
    .filter((el) => !el.closest("[aria-hidden=true], .sr-only") && el.getClientRects().length)
    .filter((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const t = range.getBoundingClientRect();
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline")
        return true;
      return t.right > document.documentElement.clientWidth + 1;
    })
    .filter((el) => !el.matches(".sr-only") && !el.querySelector(".sr-only, [aria-hidden=true]"))
    .map((el) => el.textContent.trim().slice(0, 60));

test.describe("layout", () => {
  test("no overflow or clipped text from 320px to 3840px", async ({ browser, baseURL }) => {
    test.setTimeout(240_000);
    const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
    const page = await context.newPage();
    await open(page);
    const widths = [
      320, 340, 360, 375, 390, 393, 412, 430, 480, 533, 560, 600, 639, 640, 700, 767, 768, 800, 820,
      900, 1023, 1024, 1100, 1180, 1200, 1280, 1366, 1440, 1536, 1728, 1920, 2560, 3440, 3840,
    ];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(120);
      expect(await page.evaluate(overflowing), `overflow at ${width}`).toEqual({
        scroll: 0,
        elements: [],
      });
      expect(await page.evaluate(clippedText), `clipped text at ${width}`).toEqual([]);
    }
    await context.close();
  });

  test("certificate text never runs into the ticket stub", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
    const page = await context.newPage();
    await open(page);
    for (const width of [320, 600, 768, 900, 1024, 1150, 1200, 1280, 1366, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(120);
      const hits = await page.evaluate(() =>
        [...document.querySelectorAll("#certificates h3, #certificates h3 ~ button")].filter((el) => {
          const stub = el.closest(".grid").lastElementChild.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(el);
          const r = range.getBoundingClientRect();
          return r.right > stub.left && r.left < stub.right && r.bottom > stub.top && r.top < stub.bottom;
        }).map((el) => el.textContent)
      );
      expect(hits, `at ${width}`).toEqual([]);
    }
    await context.close();
  });

  for (const [width, height] of [[320, 568], [390, 844], [540, 720], [700, 900], [667, 375]]) {
    test(`hero tagline is not covered by the photo at ${width}x${height}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, reducedMotion: "reduce", viewport: { width, height } });
      const page = await context.newPage();
      await open(page);
      const tagline = await page.locator("#home p").first().boundingBox();
      const photo = await page.locator("#home img").first().boundingBox();
      expect(photo.y).toBeGreaterThanOrEqual(tagline.y + tagline.height - 1);
      expect(photo.width / photo.height).toBeCloseTo(1024 / 1053, 1);
      await context.close();
    });
  }

  test("images load, keep their shape and every section appears on scroll", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    await scrollThrough(page);
    const broken = () =>
      page.evaluate(() =>
        [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.currentSrc || i.src)
      );
    await expect.poll(broken).toEqual([]);
    for (const id of SECTIONS) {
      const heading = page.locator(`${id} :is(h1, h2)`).first();
      await heading.scrollIntoViewIfNeeded();
      await expect(heading).toHaveCSS("opacity", "1");
    }
  });

  test("layout does not shift while loading", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "layout-shift entries exist only in Chromium");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((l) =>
        l.getEntries().forEach((e) => !e.hadRecentInput && (window.__cls += e.value))
      ).observe({ type: "layout-shift", buffered: true });
    });
    await open(page);
    await scrollThrough(page);
    expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.1);
  });
});

test.describe("navigation", () => {
  /* the section sits at the top of the window, under the fixed header */
  const expectAt = async (page, hash) => {
    const gap = () =>
      page.evaluate((h) => {
        const el = document.querySelector(h);
        /* after a reload the app may not have drawn the section yet: keep waiting */
        if (!el) return -1;
        const target = el.getBoundingClientRect().top;
        const end =
          window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        return end && target > 0 ? 64 : Math.round(target);
      }, hash);
    await expect.poll(gap, { timeout: 15_000 }).toBeGreaterThanOrEqual(56);
    await expect.poll(gap).toBeLessThanOrEqual(96);
  };

  for (const reducedMotion of ["no-preference", "reduce"]) {
    test(`opening and reloading /#experience works (motion: ${reducedMotion})`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, reducedMotion, viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await open(page, "/#experience");
      await expectAt(page, "#experience");
      await page.waitForTimeout(800);
      await expectAt(page, "#experience");
      await page.reload();
      await expect(page.getByRole("status", { name: "Loading" })).toHaveCount(0);
      await expectAt(page, "#experience");
      await context.close();
    });
  }

  test("desktop links, active state, back and forward", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await open(page);
    const nav = page.getByRole("navigation", { name: "Primary" });
    for (const { label, href } of navLinks.slice(1)) {
      await nav.getByRole("link", { name: label, exact: true }).click();
      await expectAt(page, href);
      await expect(nav.locator("[aria-current]")).toHaveText(label);
    }
    await page.goBack();
    await expectAt(page, "#certificates");
    await page.goForward();
    await expectAt(page, "#contact");
  });

  test("mobile menu opens, locks the page, navigates and closes", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await open(page);
    const menu = page.locator("#mobile-menu");
    for (const hash of ["#experience", "#contact", "#about"]) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(menu).toBeVisible();
      await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
      await expect(page.locator("main")).toHaveAttribute("inert", "");
      await menu.locator(`a[href="${hash}"]`).click();
      await expect(menu).toHaveCount(0);
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
      await expectAt(page, hash);
    }
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  });

  test("every menu item is reachable on a phone held sideways", async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await open(page);
    await page.getByRole("button", { name: "Open menu" }).click();
    for (const link of await page.locator("#mobile-menu a").all()) {
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeInViewport({ ratio: 0.95 });
    }
  });

  test("the page scrolls again if the menu is open when the layout turns desktop", async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await open(page);
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.setViewportSize({ width: 1180, height: 820 });
    await expect(page.locator("#mobile-menu")).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  });
});

test.describe("features", () => {
  for (const [width, height] of [[375, 667], [844, 390], [1366, 768]]) {
    test(`certificate viewer fits and traps focus at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page);
      const opener = page.locator("#experience").getByRole("button").first();
      await opener.scrollIntoViewIfNeeded();
      await opener.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog");
      const close = dialog.getByRole("button", { name: "Close certificate" });
      await expect(dialog.locator("img")).toBeInViewport({ ratio: 0.98 });
      await expect(close).toBeInViewport({ ratio: 0.98 });
      await page.keyboard.press("Tab");
      await expect(close).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
    });
  }

  test("resume downloads and is a real PDF", async ({ page, request }) => {
    await open(page);
    const links = page.locator('a[href="/resume.pdf"]');
    expect(await links.count()).toBeGreaterThan(1);
    for (const link of await links.all()) await expect(link).toHaveAttribute("download");
    const res = await request.get("/resume.pdf");
    expect(res.headers()["content-type"]).toContain("application/pdf");
    expect((await res.body()).subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("links are well formed and internal ones have a target", async ({ page }) => {
    await open(page);
    const bad = await page.evaluate(() =>
      [...document.querySelectorAll("a")]
        .filter((a) => {
          const h = a.getAttribute("href");
          if (h.startsWith("#")) return !document.querySelector(h);
          if (h.startsWith("https://")) return a.target !== "_blank" || !a.rel.includes("noopener");
          return !(h.startsWith("mailto:") && h.includes("@")) && h !== "/resume.pdf";
        })
        .map((a) => a.outerHTML.slice(0, 120))
    );
    expect(bad).toEqual([]);
  });

  test("contact form validates, then opens the email app", async ({ page, browserName }) => {
    await open(page);
    const form = page.locator("#contact form");
    const send = form.getByRole("button", { name: "Send message" });
    await send.click();
    expect(await form.evaluate((f) => f.checkValidity())).toBe(false);
    await form.getByLabel("Your name").fill("Test Person");
    await form.getByLabel("Your email").fill("test@example.com");
    await form.getByLabel("Message").fill("Hello & welcome");
    expect(await form.evaluate((f) => f.checkValidity())).toBe(true);

    test.skip(browserName !== "chromium", "only Chromium reports the mailto: request");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Page.enable");
    const opened = new Promise((r) => cdp.on("Page.frameRequestedNavigation", (e) => r(e.url)));
    await send.click();
    const url = await opened;
    expect(url).toMatch(/^mailto:[^?]+@/);
    expect(url).toContain(encodeURIComponent("Hello & welcome"));
  });
});

test.describe("touch, accessibility and fallbacks", () => {
  test("touch targets are at least 44px on phones and tablets", async ({ browser, baseURL, browserName }) => {
    test.skip(browserName === "firefox", "Playwright has no mobile mode for Firefox");
    for (const [width, height] of [[360, 740], [820, 1180], [1180, 820]]) {
      const context = await browser.newContext({
        baseURL, viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: "reduce",
      });
      const page = await context.newPage();
      await open(page);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll("a, button, input, textarea")]
          .filter((el) => el.getClientRects().length && !el.matches(".sr-only"))
          .map((el) => [el.textContent.trim() || el.ariaLabel || el.name, el.getBoundingClientRect()])
          .filter(([, r]) => r.height < 43.5)
          .map(([name, r]) => `${name} ${Math.round(r.width)}x${Math.round(r.height)}`)
      );
      expect(small, `at ${width}`).toEqual([]);
      const font = await page.locator("#message").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(font, "Safari zooms into fields under 16px").toBeGreaterThanOrEqual(16);
      await context.close();
    }
  });

  for (const width of [375, 768, 1366]) {
    test(`no accessibility violations at ${width}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, reducedMotion: "reduce", viewport: { width, height: 800 } });
      const page = await context.newPage();
      await open(page);
      await scrollThrough(page);
      await page.waitForTimeout(1200);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
      await context.close();
    });
  }

  for (const width of [375, 1366]) {
    test(`light theme has no accessibility violations at ${width}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, reducedMotion: "reduce", viewport: { width, height: 900 } });
      const page = await context.newPage();
      await open(page);
      await page.getByRole("button", { name: "Switch to light theme" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
      await scrollThrough(page);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
      /* the choice is remembered */
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
      await context.close();
    });
  }

  test("pinch zoom is allowed and text can be doubled", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, reducedMotion: "reduce", viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await open(page);
    const viewport = await page.locator("meta[name=viewport]").getAttribute("content");
    expect(viewport).not.toMatch(/user-scalable|maximum-scale/);
    await page.addStyleTag({ content: "html{font-size:200%}" });
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(120);
      expect((await page.evaluate(overflowing)).scroll, `at ${width}`).toBe(0);
    }
    await context.close();
  });

  test("works without speech events and without WebGL", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      if ("speechSynthesis" in window)
        Object.defineProperty(window.speechSynthesis, "addEventListener", { value: undefined });
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return type.startsWith("webgl") ? null : original.call(this, type, ...rest);
      };
    });
    await open(page);
    await page.locator("#contact form").scrollIntoViewIfNeeded();
    await page.waitForTimeout(2500);
    await expect(page.locator("#contact form")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    await context.close();
  });

  test("project video waits for its card and never hides the picture", async ({ page }) => {
    await open(page);
    /* the first card's video; each card has its own */
    const video = page.locator("#projects video").first();
    const loaded = () => video.evaluate((v) => v.readyState);
    expect(await loaded()).toBe(0);
    const picture = page.locator("#projects img").first();
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(loaded).toBeGreaterThan(0);
    await expect(picture).toBeVisible();
    const pause = page.getByRole("button", { name: /^Pause .* preview$/ }).first();
    const paused = () => video.evaluate((v) => v.paused);
    await pause.click();
    await expect.poll(paused).toBe(true);
    await page.getByRole("button", { name: /^Play .* preview$/ }).first().click();
    await expect.poll(paused).toBe(false);
  });

  test("the game starts from the keyboard, pauses off screen and resumes", async ({ page }) => {
    await open(page);
    const board = page.getByRole("group", { name: "Stack Slicer game board" });
    await board.scrollIntoViewIfNeeded();
    await board.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Pause game" })).toBeVisible();
    const y = await page.evaluate(() => window.scrollY);
    await page.keyboard.down("ArrowLeft");
    await page.waitForTimeout(400);
    await page.keyboard.up("ArrowLeft");
    /* arrow keys move the paddle, not the page */
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.getByRole("button", { name: "Resume game" })).toBeAttached();
    await board.scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Resume", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pause game" })).toBeVisible();
  });

  test("the 3D code is only downloaded near the contact section", async ({ page }) => {
    const chunks = [];
    page.on("request", (r) => r.url().includes("Scene3D") && chunks.push(r.url()));
    await open(page);
    expect(chunks).toHaveLength(0);
    await page.locator("#contact form").scrollIntoViewIfNeeded();
    await expect.poll(() => chunks.length).toBeGreaterThan(0);
  });
});
