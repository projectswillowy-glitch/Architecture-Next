/**
 * Mobile navigation (hamburger) test for iPhone-class viewports.
 *
 *   node scripts/test-mobile-nav.mjs [baseUrl]
 *
 * Defaults to http://127.0.0.1:5199. Exits non-zero when any check fails.
 */
import { chromium } from "playwright";

const BASE = (
  process.argv[2] ||
  process.env.BASE_URL ||
  "http://127.0.0.1:5199"
).replace(/\/$/, "");

const TRIGGER = 'button[aria-controls="mobile-navigation-drawer"]';
const DRAWER = "#mobile-navigation-drawer";
const DESKTOP_NAV = 'nav[aria-label="Desktop Navigation"]';
const ROUTES = ["/", "/courses"];

const IPHONES = [
  { name: "iPhone SE (320)", width: 320, height: 568 },
  { name: "iPhone 8 (375x667)", width: 375, height: 667 },
  { name: "iPhone 13 mini (375x812)", width: 375, height: 812 },
  { name: "iPhone 14/15 (390x844)", width: 390, height: 844 },
  { name: "iPhone 15 Pro Max (430x932)", width: 430, height: 932 },
];

const DESKTOPS = [
  { name: "Laptop (1024x768)", width: 1024, height: 768 },
  { name: "Desktop (1280x900)", width: 1280, height: 900 },
];

const results = [];

function check(scope, label, pass, detail = "") {
  results.push({ scope, label, pass, detail });
  console.log(
    `  ${pass ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`
  );
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Real touch taps (not mouse clicks) so a single tap must open the drawer —
// this is the "needs two taps on iPhone" regression guard.
async function openMenu(page) {
  await page.locator(TRIGGER).first().tap();
  await wait(450);
}

async function isOpen(page) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const trigger = document.querySelector(
      'button[aria-controls="mobile-navigation-drawer"]'
    );
    return (
      trigger?.getAttribute("aria-expanded") === "true" &&
      r.right > window.innerWidth - 4 &&
      r.left < window.innerWidth - 10
    );
  }, DRAWER);
}

async function drawerMetrics(page) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const r = el.getBoundingClientRect();
    const items = [...el.querySelectorAll("a[href], button")]
      .filter((n) => n.offsetParent !== null)
      .map((n) => {
        const b = n.getBoundingClientRect();
        return {
          text: (n.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24),
          h: Math.round(b.height),
        };
      });
    return {
      left: Math.round(r.left),
      right: Math.round(r.right),
      top: Math.round(r.top),
      bottom: Math.round(r.bottom),
      width: Math.round(r.width),
      height: Math.round(r.height),
      vw: window.innerWidth,
      vh: window.innerHeight,
      bodyOverflow: getComputedStyle(document.body).overflow,
      scrollWidth: document.documentElement.scrollWidth,
      items,
      smallTargets: items.filter((i) => i.h > 0 && i.h < 40),
    };
  }, DRAWER);
}

async function testMobile(browser, device) {
  const scope = `${device.name} ${device.width}x${device.height}`;
  console.log(`\n${scope}`);
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    screen: { width: device.width, height: device.height },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  for (const route of ROUTES) {
    const prefix = `${route} `;
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    await page.locator(TRIGGER).first().waitFor({ state: "visible" });
    await wait(250);

    check(scope, `${prefix}trigger visible`, true);
    check(
      scope,
      `${prefix}desktop nav hidden`,
      !(await page.locator(DESKTOP_NAV).first().isVisible()),
    );

    await openMenu(page);
    const openedOnFirstTap = await isOpen(page);
    check(scope, `${prefix}opens on a single tap`, openedOnFirstTap);

    const m = await drawerMetrics(page);
    check(scope, `${prefix}fills viewport height`, m.top <= 1 && m.bottom >= m.vh - 2,
      `top ${m.top}, bottom ${m.bottom} of ${m.vh}`);
    check(scope, `${prefix}flush right`, m.right >= m.vw - 2,
      `right ${m.right} of ${m.vw}, width ${m.width}`);
    check(scope, `${prefix}no horizontal page overflow`, m.scrollWidth <= m.vw + 1,
      `scrollWidth ${m.scrollWidth}`);
    check(scope, `${prefix}background scroll locked`, m.bodyOverflow === "hidden",
      `body overflow "${m.bodyOverflow}"`);
    check(scope, `${prefix}touch targets >= 40px`,
      m.smallTargets.length === 0,
      m.smallTargets.map((t) => `${t.text}:${t.h}px`).join(", "));

    // Tab must stay inside the drawer (focus trap)
    for (let i = 0; i < 14; i++) await page.keyboard.press("Tab");
    const trapped = await page.evaluate((sel) => {
      const drawer = document.querySelector(sel);
      return !!drawer && drawer.contains(document.activeElement);
    }, DRAWER);
    check(scope, `${prefix}focus trapped`, trapped);

    // Backdrop tap closes
    await page.mouse.click(8, Math.round(device.height / 2));
    await wait(420);
    check(scope, `${prefix}backdrop closes`, !(await isOpen(page)));

    // Escape closes
    await openMenu(page);
    await page.keyboard.press("Escape");
    await wait(420);
    check(scope, `${prefix}Escape closes`, !(await isOpen(page)));

    // Close button closes
    await openMenu(page);
    await page
      .locator(`${DRAWER} button[aria-label="Close navigation menu"]`)
      .click();
    await wait(420);
    check(scope, `${prefix}close button closes`, !(await isOpen(page)));
  }

  // Link tap navigates and closes the drawer
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.locator(TRIGGER).first().waitFor({ state: "visible" });
  await openMenu(page);
  await page.locator(`${DRAWER} a`, { hasText: "Courses" }).first().tap();
  await wait(600);
  const navigated = new URL(page.url()).pathname.startsWith("/courses");
  check(scope, "nav link navigates + closes", navigated && !(await isOpen(page)));

  check(scope, "no runtime errors", pageErrors.length === 0, pageErrors.join(" | "));
  await context.close();
}

async function testDesktop(browser, device) {
  const scope = `${device.name} ${device.width}x${device.height}`;
  console.log(`\n${scope}`);
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page
    .locator(DESKTOP_NAV)
    .first()
    .waitFor({ state: "visible", timeout: 15000 })
    .catch(() => {});
  check(scope, "hamburger hidden", !(await page.locator(TRIGGER).first().isVisible()));
  check(scope, "desktop nav visible", await page.locator(DESKTOP_NAV).first().isVisible());
  await context.close();
}

// Use the installed Playwright browser when present, otherwise fall back to a
// locally installed Chrome/Edge channel (no extra download).
async function launchBrowser() {
  const attempts = process.env.PW_CHANNEL
    ? [{ channel: process.env.PW_CHANNEL }]
    : [{}, { channel: "chrome" }, { channel: "msedge" }];
  const errors = [];
  for (const options of attempts) {
    try {
      return await chromium.launch(options);
    } catch (error) {
      errors.push(`${options.channel || "bundled"}: ${error.message.split("\n")[0]}`);
    }
  }
  throw new Error(
    `Could not launch a Chromium browser.\n${errors.join("\n")}\nRun: npx playwright install chromium`
  );
}

const browser = await launchBrowser();
try {
  for (const device of IPHONES) await testMobile(browser, device);
  for (const device of DESKTOPS) await testDesktop(browser, device);
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
console.log(
  `\n${results.length - failed.length}/${results.length} checks passed${
    failed.length ? ` — ${failed.length} failed` : ""
  }`
);
if (failed.length) {
  console.log("\nFailures:");
  for (const f of failed) console.log(` - ${f.scope}: ${f.label} ${f.detail}`);
  process.exitCode = 1;
}
