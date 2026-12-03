const { chromium } = require('playwright');
const OUT = 'docs/namegenius-page/check/';
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 200)));
  await p.goto('http://localhost:3001/#/project/namegenius', { waitUntil: 'networkidle' });
  await p.waitForTimeout(3000);
  await p.screenshot({ path: OUT + '1-top.png' });
  const go = async (sel, name, off = 70, wait = 2200, frac = 0) => {
    await p.evaluate(({ sel, off, frac }) => {
      const sc = document.querySelector('.overflow-y-auto'); const el = document.querySelector(sel);
      const top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
      sc.scrollTo({ top: top - off + frac * el.getBoundingClientRect().height, behavior: 'instant' });
    }, { sel, off, frac });
    await p.waitForTimeout(wait); await p.screenshot({ path: OUT + name });
  };
  await go('#ng-problem', '2-problem-entering.png', 450, 600);
  await go('#ng-problem', '3-problem.png', 60, 2000);
  await go('#ng-flow', '4-flow-a.png', 60, 2000);
  await go('#ng-flow', '5-flow-c.png', 60, 1500, 0.55);
  await go('#ng-game', '6-game.png', 60, 2500);
  await go('#ng-build', '7-build.png', 400, 3500);
  await go('#ng-learned', '8-learned.png', 60, 2500);
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
