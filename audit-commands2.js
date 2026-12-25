// 精确扫描：只有同时带 input 与 handler（或描述紧邻 handler）的才是 DSH 斜杠命令
const fs = require('node:fs');
const path = require('node:path');

const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');

function listPackages(root) {
  const res = [];
  let ents;
  try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch (e) { return res; }
  for (const e of ents) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const full = path.join(root, e.name);
    if (e.name.startsWith('@')) {
      let sc = [];
      try { sc = fs.readdirSync(full, { withFileTypes: true }); } catch (er) { continue; }
      for (const s of sc) if (s.isDirectory()) res.push({ name: e.name + '/' + s.name, dir: path.join(full, s.name) });
    } else res.push({ name: e.name, dir: full });
  }
  return res;
}

const results = [];

function walkJs(dir, depth, cb) {
  if (depth > 3) return;
  let es = [];
  try { es = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of es) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') walkJs(full, depth + 1, cb); continue; }
    if (!/\.(js|mjs|cjs)$/.test(e.name)) continue;
    cb(full);
  }
}

for (const pkg of listPackages(nm)) {
  for (const sub of ['lib', 'dist']) {
    const base = path.join(pkg.dir, sub);
    if (!fs.existsSync(base)) continue;
    walkJs(base, 0, (file) => {
      let src;
      try { src = fs.readFileSync(file, 'utf8'); } catch (e) { return; }
      if (!/name:\s*['"`][a-z][a-z0-9-]+['"`]/.test(src)) return;
      // 匹配命令对象：name + description，且 200 字符内出现 input: 或 handler
      const re = /name:\s*(['"`])([a-z][a-z0-9-]{1,64})\1\s*,\s*description:\s*(['"`])((?:\\.|(?!\3)[^\\])*)\3/g;
      let m;
      while ((m = re.exec(src)) !== null) {
        const name = m[2];
        const raw = m[4];
        const after = src.slice(m.index, m.index + 1200);
        const isCommand = /input:\s*\{/.test(after) || /async\s+handler\s*\(/.test(after) || / handler:\s*(async\s*)?\(/.test(after);
        if (!isCommand) continue;
        const desc = raw
          .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
          .replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\n/g, ' ').replace(/\\\\/g, '\\');
        results.push({ pkg: pkg.name, name, desc, file, index: m.index });
      }
    });
  }
}

// 去重
const seen = new Set();
const uniq = results.filter(r => {
  const k = r.pkg + '|' + r.name;
  if (seen.has(k)) return false;
  seen.add(k);
  return true;
});

const isCjk = s => /[\u4e00-\u9fff]/.test(s);
const en = uniq.filter(r => !isCjk(r.desc));
console.log(`DSH 命令定义总数: ${uniq.length}；英文描述: ${en.length}`);
if (en.length === 0) console.log('全部已是中文');
for (const r of en.sort((a, b) => a.pkg.localeCompare(b.pkg) || a.name.localeCompare(b.name))) {
  console.log(`\n[${r.pkg}] /${r.name}`);
  console.log(`  描述: ${r.desc.slice(0, 240)}`);
  console.log(`  位置: ${r.file.replace(nm, '<nm>')} @${r.index}`);
}
