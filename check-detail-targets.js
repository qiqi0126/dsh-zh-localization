// 检查所有 locale/*.json 的 meta.detail 是否指向真实存在的文件（避免详情页报错）
const fs = require('node:fs');
const path = require('node:path');

const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');
const out = [];
let checked = 0, broken = 0;

function listPackages(root) {
  const res = [];
  for (const e of fs.readdirSync(root, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const full = path.join(root, e.name);
    if (e.name.startsWith('@')) {
      for (const s of fs.readdirSync(full, { withFileTypes: true })) {
        if (s.isDirectory()) res.push({ name: e.name + '/' + s.name, dir: path.join(full, s.name) });
      }
    } else res.push({ name: e.name, dir: full });
  }
  return res;
}

for (const pkg of listPackages(nm)) {
  const localeDir = path.join(pkg.dir, 'locale');
  if (!fs.existsSync(localeDir)) continue;
  let files;
  try { files = fs.readdirSync(localeDir).filter(f => f.endsWith('.json')); } catch (e) { continue; }
  for (const f of files) {
    const p = path.join(localeDir, f);
    let data;
    try { data = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { continue; }
    const detail = data && data.meta && data.meta.detail;
    if (typeof detail !== 'string') continue;
    checked++;
    const target = path.join(pkg.dir, ...detail.split('/'));
    if (!fs.existsSync(target)) {
      broken++;
      out.push(`${pkg.name} | ${f} | detail="${detail}" | 文件不存在`);
    }
  }
}
console.log(`检查 meta.detail 条目: ${checked}`);
console.log(`指向不存在文件: ${broken}`);
out.forEach(l => console.log('  ✗ ' + l));
