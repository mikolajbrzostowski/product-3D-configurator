import { expect, test, type Page } from '@playwright/test';

/** Counts distinct colours in a screenshot of the canvas, decoded in the browser (no extra deps). */
async function distinctColours(page: Page, png: Buffer): Promise<number> {
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 16) seen.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
    return seen.size;
  }, png.toString('base64'));
}

async function readConfiguration(page: Page) {
  return JSON.parse((await page.getByTestId('configuration').textContent()) ?? '{}') as {
    productId: string;
    values: Record<string, string | number>;
  };
}

test('packaged configurator renders and updates its configuration', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  const hasWebGL = await canvas.evaluate((c: HTMLCanvasElement) => c.getContext('webgl2') !== null);
  expect(hasWebGL).toBe(true);

  // Give the demand-driven renderer time to draw the mug, then check the canvas is not blank.
  await page.waitForTimeout(1500);
  expect(await distinctColours(page, await canvas.screenshot())).toBeGreaterThan(50);

  const initial = await readConfiguration(page);
  expect(initial.productId).toBe('ceramic-mug');
  expect(initial.values).toMatchObject({ shape: 'classic', glaze: 'linen', text: 'Hello' });

  // Change text and shape through the default controls.
  const text = page.getByLabel('Personal text');
  await text.fill('Playwright');
  await page.getByRole('radio', { name: 'Tapered' }).check();
  await page.getByRole('radio', { name: 'Moss' }).check();

  await expect.poll(async () => (await readConfiguration(page)).values).toMatchObject({
    shape: 'tapered',
    glaze: 'moss',
    text: 'Playwright',
  });

  // Reset (controlled round-trip through the parent state).
  await page.getByRole('button', { name: 'Reset to defaults' }).click();
  await expect.poll(async () => (await readConfiguration(page)).values.shape).toBe('classic');

  expect(errors).toEqual([]);
});
