const { chromium } = require('playwright');
const URL = 'https://namegenius-lilac.vercel.app', OUT = 'docs/namegenius-page/captures/';
const step = async (n, f) => { try { await f(); console.log('ok  ', n); } catch (e) { console.log('FAIL', n, String(e.message).split('\n')[0]); } };
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
  await p.getByRole('button', { name: /OPERATE MASTER CONSOLE/ }).first().click(); await p.waitForTimeout(800);
  await p.locator('input').first().fill('Lumen');
  await p.getByRole('button', { name: /SYNTHESIZE NAMES/ }).evaluate(e => e.click()); await p.waitForTimeout(6000);
  await step('detail', async () => {
    await p.getByRole('heading', { name: /Prism|Cadence|Smalllabs/ }).first().click({ timeout: 5000 });
    await p.waitForTimeout(1500); await p.screenshot({ path: OUT + 'd08-detail.png' });
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  });
  await step('discovery-steps', async () => {
    await p.getByRole('button', { name: /Tune Preferences/ }).first().evaluate(e => e.click()); await p.waitForTimeout(800);
    for (const n of ['02', '04', '07']) {
      await p.getByRole('button', { name: new RegExp(n) }).first().evaluate(e => e.click()); await p.waitForTimeout(700);
      await p.screenshot({ path: `${OUT}d09-discovery-${n}.png` });
    }
  });
  await step('compare-with-two', async () => {
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    const cmp = p.getByRole('button', { name: /compare/i });
    const n = await cmp.count(); console.log('compare btns', n);
  });
  await b.close();
})();
