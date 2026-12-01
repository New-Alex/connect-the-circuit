const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { training, rounds, makeBoard, rotate } = require('../puzzle.js');
const evidence = resolve(__dirname, '../evidence');

async function solve(page, level) {
  const { masks } = makeBoard(level);
  const solved = makeBoard(level, true).masks;
  for (let i = 0; i < masks.length; i += 1) {
    for (let j = 0; masks[i] !== solved[i] && j < 4; j += 1) {
      await page.locator(`[data-cell="${i}"]`).click();
      masks[i] = rotate(masks[i]);
    }
  }
}

async function run(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://telegram.org/js/telegram-web-app.js', route =>
    route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.clock.install();
  await page.goto(pathToFileURL(resolve(__dirname, '../index.html')).href);
  await page.getByRole('heading', { name: 'Connect the Circuit' }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await page.screenshot({ path: resolve(evidence, width + '-start.png'), fullPage: true });

  await page.getByRole('button', { name: 'Practice' }).click();
  await page.clock.fastForward(100_000);
  await solve(page, training);
  await page.getByRole('heading', { name: 'Practice complete' }).waitFor();
  await page.getByRole('button', { name: 'Start 90-second round' }).click();
  for (const [index, level] of rounds.entries()) {
    await solve(page, level);
    assert.equal(await page.getByRole('status').innerText(), 'Terminals connected: 2 / 2');
    await page.getByRole('button', { name: index === rounds.length - 1 ? 'Lock in and finish' : 'Lock in and continue' }).click();
  }
  await page.getByRole('heading', { name: 'Round complete' }).waitFor();
  assert.deepEqual(await page.locator('.result-stats strong').allTextContents(), ['100', '10%']);
  assert.equal(await page.getByRole('link', { name: 'Discuss a project' }).getAttribute('href'), 'https://t.me/AlexanderD_Tech');
  await page.screenshot({ path: resolve(evidence, width + '-result.png'), fullPage: true });
  await page.getByRole('button', { name: 'Play again' }).click();
  await page.getByRole('button', { name: 'Skip circuit' }).click();
  await page.clock.fastForward(91_000);
  assert.deepEqual(await page.locator('.result-stats strong').allTextContents(), ['0', '0%']);

  await page.getByRole('button', { name: 'Play again' }).click();
  for (let turn = 0; turn < 3; turn += 1) await page.locator('[data-cell="5"]').click();
  assert.equal(await page.getByRole('status').innerText(), 'Terminals connected: 1 / 2');
  await page.clock.fastForward(91_000);
  assert.deepEqual(await page.locator('.result-stats strong').allTextContents(), ['10', '1%']);

  await page.locator('#language').selectOption('ru');
  await page.getByRole('heading', { name: 'Раунд завершён' }).waitFor();
  await page.locator('#language').selectOption('de');
  await page.getByRole('heading', { name: 'Runde beendet' }).waitFor();
  await page.reload();
  assert.equal(await page.locator('#language').inputValue(), 'de');
  assert.equal(await page.getByText('Bestleistung').locator('..').locator('dd').innerText(), '100');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`${width}px: practice, five circuits, 0%, 1%, 10%, skip, timeout, language and personal best persistence`);
}

(async () => {
  await mkdir(evidence, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await run(browser, 390);
    await run(browser, 1280);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
