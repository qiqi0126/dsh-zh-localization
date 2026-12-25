// 系统扫描所有插件注册的斜杠命令定义（name + description），标出描述为英文的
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

const found = [];

/**
 * 从 JS 源码中提取形如 { name: 'xxx', description: '...' } 的命令定义。
 * 覆盖单引号/双引号/模板字符串，以及少量跨行情况。
 */
function extractCommands(src, file) {
  const out = [];
  // 匹配 name: '...' 后 400 字符内出现 description: '...'
  const re = /name:\s*(['"`])([a-z][a-z0-9-]{1,64})\1\s*,\s*(?:[^{}]{0,200}?)description:\s*(['"`])((?:\\.|(?!\3)[^\\])*)\3/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    // 只保留真正的 DSH 斜杠命令：后续 1200 字符内出现 input: { 或 handler
    const after = src.slice(m.index, m.index + 1200);
    if (!/input:\s*\{/.test(after) && !/handler\s*[:(]/.test(after)) continue;
    const name = m[2];
    const raw = m[4];
    // 解码常见转义
    const desc = raw
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
      .replace(/\\n/g, ' ')
      .replace(/\\\\/g, '\\');
    out.push({ name, desc, file });
  }
  return out;
}

for (const pkg of listPackages(nm)) {
  const libDir = path.join(pkg.dir, 'lib');
  const distDir = path.join(pkg.dir, 'dist');
  for (const dir of [libDir, distDir]) {
    if (!fs.existsSync(dir)) continue;
    let files = [];
    try {
      files = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) { continue; }
    const walk = (d, depth) => {
      if (depth > 2) return;
      let es = [];
      try { es = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
      for (const e of es) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) { if (e.name !== 'node_modules') walk(full, depth + 1); continue; }
        if (!e.name.endsWith('.js')) continue;
        let src;
        try { src = fs.readFileSync(full, 'utf8'); } catch (er) { continue; }
        if (!src.includes('description:')) continue;
        for (const c of extractCommands(src, full)) {
          found.push({ ...c, pkg: pkg.name });
        }
      }
    };
    walk(dir, 0);
  }
}

// 去重（同包同名）
const seen = new Set();
const uniq = found.filter(c => {
  const k = c.pkg + '|' + c.name;
  if (seen.has(k)) return false;
  seen.add(k);
  return true;
});

const isCjk = (s) => /[\u4e00-\u9fff]/.test(s);
const en = uniq.filter(c => !isCjk(c.desc));
const zh = uniq.filter(c => isCjk(c.desc));

console.log(`扫描到命令定义: ${uniq.length} 个（中文描述 ${zh.length}，英文描述 ${en.length}）`);
console.log('\n===== 描述为英文的命令 =====');
for (const c of en.sort((a, b) => a.pkg.localeCompare(b.pkg) || a.name.localeCompare(b.name))) {
  console.log(`\n[${c.pkg}] /${c.name}`);
  console.log(`  desc: ${c.desc.slice(0, 220)}`);
  console.log(`  file: ${c.file.replace(nm, '<nm>')}`);
}
