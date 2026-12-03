import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {dirname, resolve, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const prefix = '/homelab-infrastructure/';
const types = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json'};
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (path === '/favicon.ico') return response.writeHead(204).end();
  if (!path.startsWith(prefix)) return response.writeHead(404).end();
  const stripped = path.slice(prefix.length);
  const file = resolve(root, stripped.endsWith('/') ? stripped + 'index.html' : stripped);
  if (!file.startsWith(root + sep) || !Object.hasOwn(types, extname(file))) return response.writeHead(404).end();
  try {
    const content = await readFile(file);
    return response.writeHead(200, {'Content-Type': types[extname(file)] + '; charset=utf-8'}).end(content);
  } catch {
    return response.writeHead(404).end();
  }
});
await new Promise((yes, no) => {
  server.once('error', no);
  server.listen(0, '127.0.0.1', yes);
});

const origin = 'http://127.0.0.1:' + server.address().port;
const base = origin + prefix + 'demo/';
const expected = new Set(['', 'index.html', 'app.js', 'style.css', 'fixtures/control-center.json']);
const invalidRequests = [];
const errors = [];
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    args: ['--disable-background-networking', '--no-proxy-server'],
  });
  const context = await browser.newContext({viewport: {width: 1440, height: 1040}, serviceWorkers: 'block'});
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && url.href.startsWith(base) && expected.has(url.href.slice(base.length).split('#')[0])) {
      await route.continue();
    } else {
      invalidRequests.push(url.origin + url.pathname);
      await route.abort();
    }
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const screen = async view => {
    await page.goto(base + '#' + view);
    await page.locator('#screen').waitFor({state: 'visible'});
    const active = page.getByRole('link', {name: new RegExp(view, 'i')});
    assert.equal(await active.getAttribute('aria-current'), 'page');
  };
  const scenario = id => page.locator('#scenario').selectOption(id);
  const capture = async name => {
    if (process.env.CAPTURE_SCREENSHOTS === '1') {
      await page.mouse.move(0, 0);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({path: resolve(root, 'docs/screenshots', name + '.png'), fullPage: true});
    }
  };
  const detail = page.locator('#detail');
  const value = label => detail.locator('dt').getByText(label, {exact: true}).locator('xpath=following-sibling::dd[1]').innerText();
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  await screen('overview');
  assert.equal(await page.locator('.hosts article').count(), 2);
  assert.equal(await page.getByRole('img', {name: /history/}).count(), 2);
  assert.match(await page.locator('.tiles').innerText(), /8 \/ 8/);
  assert.match(await page.locator('.tiles').innerText(), /36 \/ 36/);
  assert.match(await page.locator('.tiles').innerText(), /25/);
  assert.match(await page.locator('.hosts').innerText(), /Swap[\s\S]*Load average[\s\S]*Memory cache/);
  assert.equal(await page.locator('#sample-time').innerText(), 'Latest observation · 14:29:56 UTC');
  await capture('overview');

  await page.getByRole('link', {name: 'Services'}).click();
  await page.getByRole('heading', {name: 'Services', exact: true}).waitFor();
  assert.equal(await page.locator('.service-grid article').count(), 8);
  await capture('services');
  await page.locator('#service-search').fill('job');
  await page.locator('#service-host').selectOption('boreal');
  assert.equal(await page.locator('#service-count').innerText(), '1 of 8 services');
  const workerDetails = page.getByRole('button', {name: 'Details: Job worker'});
  await workerDetails.focus();
  await page.keyboard.press('Enter');
  await detail.waitFor({state: 'visible'});
  assert.equal(await value('Functional evidence'), 'passed');
  assert.equal(await value('Queued jobs'), '0');
  await page.keyboard.press('Escape');
  await detail.waitFor({state: 'hidden'});
  assert.equal(await workerDetails.evaluate(button => button === document.activeElement), true);
  await page.getByRole('link', {name: 'Overview'}).click();
  await page.getByRole('heading', {name: 'Overview', exact: true}).waitFor();
  await page.goBack();
  await page.getByRole('heading', {name: 'Services', exact: true}).waitFor();
  assert.equal(await page.locator('#service-search').inputValue(), 'job');
  await page.locator('#service-search').fill('');
  await page.locator('#service-host').selectOption('');

  await screen('containers');
  assert.equal(await page.locator('tbody tr').count(), 36);
  assert.equal(await page.locator('tbody').getByText('Healthy', {exact: true}).count(), 25);
  assert.equal(await page.locator('tbody').getByText('No healthcheck', {exact: true}).count(), 11);
  await page.getByRole('button', {name: 'Details: job-worker', exact: true}).click();
  assert.equal(await value('Uptime'), '4 h 12 min');
  assert.equal(await value('Restart count'), '0');
  await page.keyboard.press('Escape');
  await detail.waitFor({state: 'hidden'});
  await capture('containers');
  await page.locator('#container-sort').selectOption('cpu');
  assert.match(await page.locator('tbody tr').first().innerText(), /job-worker/);
  await page.locator('#container-sort').selectOption('memory');
  assert.match(await page.locator('tbody tr').first().innerText(), /object-store/);
  await page.locator('#container-group').check();
  assert.deepEqual(await page.locator('caption').allTextContents(), ['Atlas', 'Boreal']);
  await scenario('degraded');
  await page.locator('#container-state').selectOption('exited');
  assert.equal(await page.locator('tbody tr').count(), 1);
  await page.locator('#container-search').fill('not-found');
  assert.equal(await page.locator('tbody tr').count(), 0);
  await page.locator('#container-search').fill('');
  await page.locator('#container-host').selectOption('boreal');
  assert.equal(await page.locator('tbody tr').count(), 0);
  await page.locator('#container-state').selectOption('');
  await page.locator('#container-host').selectOption('');
  await page.locator('#container-group').uncheck();

  await screen('overview');
  await scenario('degraded');
  assert.match(await page.locator('.issues').innerText(), /backlog|threshold/);
  await capture('degraded');
  for (const [service, expected] of [['HTTP gateway', 'TLS expiry warning'], ['Object service', 'TLS expiry critical']]) {
    const button = page.getByRole('button', {name: 'Inspect: ' + service, exact: true});
    await button.click();
    assert.equal(await value('TLS status'), expected);
    await page.keyboard.press('Escape');
    await detail.waitFor({state: 'hidden'});
  }
  await page.getByRole('button', {name: 'Inspect: Job worker'}).click();
  assert.equal(await value('Runtime'), 'Running');
  assert.equal(await value('Docker healthcheck'), 'Unhealthy');
  assert.equal(await value('Functional evidence'), 'failed');
  await page.getByRole('button', {name: 'Close details'}).click();
  await detail.waitFor({state: 'hidden'});
  await scenario('stale');
  await page.getByRole('button', {name: 'Inspect: Job worker'}).click();
  assert.equal(await value('Sample status'), 'Stale sample');
  assert.equal(await value('Queued jobs'), 'Stale · value withheld');
  assert.equal(await value('Observed at'), '14:28:16 UTC');
  assert.equal(await value('Functional evidence'), 'No current verification');
  await capture('diagnostics');
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: 'Inspect: Object catalog'}).click();
  assert.equal(await value('Sample status'), 'Expired sample');
  assert.equal(await value('Indexed objects'), 'Expired');
  await page.keyboard.press('Escape');
  await scenario('missing');
  await page.getByRole('button', {name: 'Inspect: Sample collector'}).click();
  assert.equal(await value('Sample status'), 'Collection error');
  assert.equal(await value('Invalid samples'), 'Collection error');
  await page.keyboard.press('Escape');
  await detail.waitFor({state: 'hidden'});
  await page.getByRole('button', {name: 'Inspect: Object catalog'}).click();
  assert.equal(await value('Application API'), 'unavailable');
  assert.equal(await value('HTTP probe'), 'passed');
  assert.equal(await value('Indexed objects'), 'Unavailable');
  await page.keyboard.press('Escape');
  await scenario('recovery');
  assert.match(await page.locator('.hosts').innerText(), /Collection recovered/);
  await page.getByRole('link', {name: 'Services'}).click();
  await page.getByRole('heading', {name: 'Services', exact: true}).waitFor();
  await page.getByRole('button', {name: 'Details: Job worker'}).click();
  assert.equal(await value('Queued jobs'), '0');
  await page.keyboard.press('Escape');
  await scenario('degraded');
  await page.locator('#service-status').selectOption('degraded');
  assert.equal(await page.locator('.service-grid article').count(), 1);

  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({width, height: 860});
    for (const view of ['overview', 'services', 'containers']) {
      await screen(view);
      assert.equal(await noOverflow(), true, 'Page overflow at ' + width + ' px on ' + view + ': ' + await page.evaluate(() => Array.from(document.querySelectorAll('body *')).filter(e => e.getBoundingClientRect().right > innerWidth).slice(0,8).map(e => e.tagName + '.' + e.className).join(', ')));
    }
  }
  await page.setViewportSize({width: 390, height: 844});
  await screen('overview');
  await scenario('normal');
  await capture('mobile');
  assert.deepEqual(errors, []);
  assert.deepEqual(invalidRequests, []);
  console.log('Browser checks passed on 3 views, 5 scenarios and 7 viewport widths. No non-demo request.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
