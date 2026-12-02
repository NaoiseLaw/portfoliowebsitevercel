import { expect, test, type Page } from "@playwright/test";

// Needs a real browser (the "browser" project in playwright.config.ts).
test.skip(Boolean(process.env.E2E_SKIP_BROWSER), "E2E_SKIP_BROWSER is set");

// Opacity of the first line of the home page hero, sampled on every frame for two seconds.
const sampleHeroOpacity = (page: Page): Promise<number[]> =>
  page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const seen = new Set<number>();
        const start = performance.now();
        const tick = () => {
          const line = document.querySelector("#hero span.inline-block");
          if (line) seen.add(Math.round(Number(getComputedStyle(line).opacity) * 100) / 100);
          if (performance.now() - start < 2000) requestAnimationFrame(tick);
          else resolve([...seen].sort());
        };
        tick();
      }),
  );

const inBetween = (values: number[]): number[] => values.filter((value) => value > 0 && value < 1);

test("with reduced motion the hero appears without fading", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  const values = await sampleHeroOpacity(page);

  expect(inBetween(values)).toEqual([]);
  expect(values).toContain(1);
  await context.close();
});

test("without that setting the hero still fades in", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "no-preference" });
  const page = await context.newPage();
  await page.goto("/");
  const values = await sampleHeroOpacity(page);

  expect(inBetween(values).length).toBeGreaterThan(0);
  expect(values).toContain(1);
  await context.close();
});
