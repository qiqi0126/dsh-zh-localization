// 查找 chapters 插件里状态枚举的取值集合
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(process.env.DSH_PROFILE_DIR, 'node_modules', '@treeseed', 'dsh-chapters', 'lib');

const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
const patterns = {
  'status 取值': /status\s*[:=]\s*'([a-z-]+)'/g,
  'source 取值': /source\s*[:=]\s*'([a-z-]+)'/g,
  'autorun 取值': /autorun\s*[:=]\s*'([a-z-]+)'/g,
  'intent 取值': /intent\s*[:=]\s*'([a-z-]+)'/g,
};

for (const [label, re] of Object.entries(patterns)) {
  const vals = new Set();
  for (const f of files) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    let m;
    const r = new RegExp(re.source, 'g');
    while ((m = r.exec(txt)) !== null) vals.add(m[1]);
  }
  console.log(`${label}: ${[...vals].sort().join(', ')}`);
}

// 找 effective 的定义，看 source 从哪来
console.log('\n=== 含 effective 的文件 ===');
for (const f of files) {
  const txt = fs.readFileSync(path.join(dir, f), 'utf8');
  const i = txt.indexOf('effective');
  if (i >= 0) {
    console.log(`--- ${f} @${i}`);
    console.log(txt.slice(Math.max(0, i - 200), i + 700));
    console.log();
  }
}
