const { chromium } = require('playwright');
const URL = 'https://namegenius-lilac.vercel.app';
const OUT = 'docs/namegenius-page/captures/';
const log = (...a) => console.log(...a);
const step = async (name, fn) => { try { await fn(); log('ok  ', name); } catch (e) { log('FAIL', name, String(e.message).split('\n')[0]); } };
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });

  // 1. load sequence (page-load behaviour), fresh context
  {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await c.newPage();
    await step('load-sequence', async () => {
      const t0 = Date.now();
      p.goto(URL);
      for (const ms of [150, 400, 800, 1400, 2400, 4000]) {
        const wait = ms - (Date.now() - t0); if (wait > 0) await p.waitForTimeout(wait);
        await p.screenshot({ path: `${OUT}load-${String(ms).padStart(4, '0')}ms.png` });
      }
    });
    await c.close();
  }

  // 2. desktop flow with video of the hero/game
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: OUT + 'video-tmp', size: { width: 1440, height: 900 } } });
  const p = await c.newPage();
  await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  await step('d01-home', () => p.screenshot({ path: OUT + 'd01-home.png' }));
  await step('d02-hero-gadget-zoom', () => p.screenshot({ path: OUT + 'd02-gadget.png', clip: { x: 800, y: 180, width: 520, height: 590 } }));
  await step('d03-play-game', async () => {
    await p.getByRole('button', { name: /PLAY/ }).first().click(); await p.waitForTimeout(6000);
    await p.screenshot({ path: OUT + 'd03-game-playing.png' });
    await p.keyboard.down('Space'); await p.waitForTimeout(150); await p.keyboard.up('Space');
    await p.mouse.click(1050, 450); await p.waitForTimeout(8000);
    await p.screenshot({ path: OUT + 'd04-game-later.png' });
  });
  await step('d05-console', async () => {
    await p.getByRole('button', { name: /OPERATE MASTER CONSOLE/ }).first().click(); await p.waitForTimeout(1200);
    await p.screenshot({ path: OUT + 'd05-console.png' });
  });
  await step('d06-fill-and-synthesize', async () => {
    await p.getByRole('button', { name: /start from brief/ }).click().catch(() => {});
    await p.locator('textarea').first().fill('A tool that helps solo founders ship small products fast');
    await p.locator('input[placeholder*="Linear"]').fill('Linear, Stripe');
    await p.getByRole('button', { name: /TECHNICAL & FAST/ }).click();
    await p.screenshot({ path: OUT + 'd06-brief-filled.png' });
    await p.getByRole('button', { name: /SYNTHESIZE NAMES/ }).click();
    await p.waitForTimeout(6000);
    await p.screenshot({ path: OUT + 'd07-results.png' });
    await p.screenshot({ path: OUT + 'd07b-results-full.png', fullPage: true });
  });
  await step('d08-detail-modal', async () => {
    const card = p.locator('article, [class*="TactileCard"], [class*="key-cap"]').first();
    await p.getByText(/\.com|\.io|\.ai/).first().click({ timeout: 4000 }).catch(() => {});
    await p.waitForTimeout(1200);
    await p.screenshot({ path: OUT + 'd08-after-card-click.png' });
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  });
  await step('d09-discovery', async () => {
    await p.getByRole('button', { name: /Tune Preferences/i }).first().click({ timeout: 4000 });
    await p.waitForTimeout(1200); await p.screenshot({ path: OUT + 'd09-discovery.png' });
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  });
  for (const [k, re] of [['d10-compare', /^COMPARE$/], ['d11-saved', /^SAVED$/], ['d12-lab', /LAB/]]) {
    await step(k, async () => { await p.getByRole('button', { name: re }).first().click(); await p.waitForTimeout(2000); await p.screenshot({ path: `${OUT}${k}.png` }); });
  }
  await step('d13-storyboard', async () => {
    await p.getByRole('button', { name: /HOME/ }).first().click(); await p.waitForTimeout(800);
    await p.locator('header button, nav button').last().click(); await p.waitForTimeout(1500);
    await p.screenshot({ path: OUT + 'd13-storyboard.png' });
  });
  const vid = p.video(); await c.close(); log('video', await vid.path());

  // 3. mobile
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mp = await m.newPage();
  await mp.goto(URL, { waitUntil: 'networkidle' }); await mp.waitForTimeout(2500);
  await step('m01-home', () => mp.screenshot({ path: OUT + 'm01-home.png' }));
  await step('m02-full', () => mp.screenshot({ path: OUT + 'm02-home-full.png', fullPage: true }));
  await m.close(); await b.close();
})();
