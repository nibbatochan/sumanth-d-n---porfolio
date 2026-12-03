const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const names = ['renderCatSprite', 'renderMantisSniper', 'renderBeetleInfantry', 'renderBossMech', 'renderPhishingHydra', 'renderDDoSTitan', 'renderDNSSaucer', 'renderRansomDreadnought', 'renderZeroDayOverlord'];
const cut = (n) => {
  const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('missing ' + n);
  let j = src.indexOf('{', src.indexOf(')', i)), d = 0;
  for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); }
};
let out = `// Canvas sprite drawing copied from the live NameGenius game (DomainGameEngine.jsx, git commit 130efcc, 2026-09-24).\n// Plain ctx calls only. Do not edit the drawing code: it must match the live app.\n\n`;
const bodies = names.map(cut);
bodies.forEach((b, i) => { out += 'export ' + b + '\n\n'; });
fs.writeFileSync(process.argv[3], out);
// free identifiers report: words followed by "(" that are not ctx/Math methods or declared render names
const idents = new Set(); bodies.join('\n').replace(/(?<![.\w])([A-Za-z_]\w*)\s*\(/g, (m, w) => idents.add(w));
console.log([...idents].filter(w => !['function','if','for','while','switch','return','catch'].includes(w)).join(' '));
