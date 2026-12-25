const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(process.env.DSH_PROFILE_DIR, 'node_modules', '@treeseed', 'dsh-chapters', 'lib');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));

for (const term of ['unset', 'disarmed', 'armed']) {
  console.log(`\n########## "${term}"`);
  for (const f of files) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    let i = -1, n = 0;
    while ((i = txt.indexOf(term, i + 1)) !== -1 && n < 3) {
      console.log(`--- ${f} @${i}`);
      console.log(txt.slice(Math.max(0, i - 180), i + 180).replace(/\n/g, ' '));
      n++;
    }
  }
}
