// Converts every *.png in the given folders to WebP (max 1600 px wide) using Edge's canvas. Deletes the PNG.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'msedge' }); const p = await b.newPage();
  for (const dir of process.argv.slice(2)) for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.png'))) {
    const src = path.join(dir, f); const b64 = fs.readFileSync(src).toString('base64');
    const out = await p.evaluate(async (b64) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const s = Math.min(1, 1600 / img.width); const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.82).split(',')[1];
    }, b64);
    const dest = path.join(dir, f.replace(/^_/, '').replace(/\.png$/, '.webp')); fs.writeFileSync(dest, Buffer.from(out, 'base64')); fs.unlinkSync(src);
    console.log(dest, Math.round(fs.statSync(dest).size / 1024) + ' KB');
  }
  await b.close();
})();
