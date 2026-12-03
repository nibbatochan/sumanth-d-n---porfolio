const { chromium } = require('playwright');
const URL = 'https://namegenius-lilac.vercel.app', OUT = 'docs/namegenius-page/captures/';
const step = async (n, f) => { try { await f(); console.log('ok  ', n); } catch (e) { console.log('FAIL', n, String(e.message).split('\n')[0]); } };
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
  await p.getByRole('button', { name: /OPERATE MASTER CONSOLE/ }).first().click(); await p.waitForTimeout(1000);
  await step('fill', async () => {
    await p.locator('input').first().fill('Lumen');
    await p.locator('textarea').first().fill('A tool that helps solo founders ship small products fast');
    await p.locator('input[placeholder*="Linear"]').fill('Linear, Stripe');
  });
  await step('brief-bottom', async () => {
    await p.getByRole('button', { name: /TECHNICAL & FAST/ }).scrollIntoViewIfNeeded();
    await p.waitForTimeout(500); await p.screenshot({ path: OUT + 'd06-brief-filled.png' });
  });
  await step('synth', async () => {
    await p.getByRole('button', { name: /SYNTHESIZE NAMES/ }).evaluate(e => e.click());
    await p.waitForTimeout(7000);
    await p.screenshot({ path: OUT + 'd07-results.png' });
    await p.screenshot({ path: OUT + 'd07b-results-full.png', fullPage: true });
  });
  console.log((await p.$$eval('button', n => n.filter(e => e.offsetParent).map(e => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30).replace(/\n/g, ' ')))).join(' | '));
  await step('discovery', async () => {
    await p.getByRole('button', { name: /tune|preferences/i }).first().evaluate(e => e.click());
    await p.waitForTimeout(1200); await p.screenshot({ path: OUT + 'd09-discovery.png' });
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  });
  await step('detail', async () => {
    await p.getByRole('button', { name: /details|view|dossier|breakdown/i }).first().evaluate(e => e.click());
    await p.waitForTimeout(1200); await p.screenshot({ path: OUT + 'd08-detail.png' });
  });
  await b.close();
})();
