// 扫描所有 dsh-client-ui-* 与带 client 的插件：client.js 是否含中文 UI 字典
const fs = require('node:fs');
const path = require('node:path');

const nm = path.dirname(process.env.DSH_INSTALL_DIR);
const profileNM = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');

function listDirs(root) {
  const out = [];
  let ents;
  try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch (e) { return out; }
  for (const e of ents) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    if (e.name.startsWith('@')) {
      let scoped = [];
      try { scoped = fs.readdirSync(path.join(root, e.name), { withFileTypes: true }); } catch (er) { continue; }
      for (const s of scoped) {
        if (s.isDirectory()) out.push({ name: e.name + '/' + s.name, dir: path.join(root, e.name, s.name) });
      }
    } else {
      out.push({ name: e.name, dir: path.join(root, e.name) });
    }
  }
  return out;
}

const rows = [];
for (const root of [nm, profileNM]) {
  for (const d of listDirs(root)) {
    const pkgPath = path.join(d.dir, 'package.json');
    if (!fs.existsSync(pkgPath)) continue;
    let pkg;
    try { pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')); } catch (e) { continue; }
    // 找 client 入口
    const exportsField = pkg.exports || {};
    let clientPath = null;
    const cand = exportsField['./client'] || (typeof exportsField === 'string' ? null : null);
    if (typeof cand === 'string') clientPath = path.join(d.dir, cand);
    else if (cand && typeof cand === 'object' && typeof cand.default === 'string') clientPath = path.join(d.dir, cand.default);
    if (!clientPath) {
      for (const guess of ['client.js', 'lib/client.js', 'dist/client.js']) {
        if (fs.existsSync(path.join(d.dir, guess))) { clientPath = path.join(d.dir, guess); break; }
      }
    }
    if (!clientPath || !fs.existsSync(clientPath)) continue;
    let txt;
    try { txt = fs.readFileSync(clientPath, 'utf8'); } catch (e) { continue; }
    const zhCount = (txt.match(/[\u4e00-\u9fff]/g) || []).length;
    // 统计可能的英文 UI 字符串（引号内以大写开头、含空格、长度>8）
    rows.push({ name: d.name, file: clientPath.replace(root, '<root>'), bytes: txt.length, zhCount, pkgName: pkg.name });
  }
}

const noZh = rows.filter(r => r.zhCount === 0);
console.log('含 client 入口的包: ' + rows.length);
console.log('client.js 完全不含中文的包: ' + noZh.length);
console.log('\n=== 需人工确认是否有用户可见文案 ===');
noZh.sort((a, b) => b.bytes - a.bytes).forEach(r => {
  console.log(`  ${String(r.bytes).padStart(7)}B  ${r.name}  (${r.file})`);
});
console.log('\n=== 含中文的包（按中文字符数升序，前 15）===');
rows.filter(r => r.zhCount > 0).sort((a, b) => a.zhCount - b.zhCount).slice(0, 15).forEach(r => {
  console.log(`  zh=${String(r.zhCount).padStart(5)}  ${String(r.bytes).padStart(7)}B  ${r.name}`);
});
