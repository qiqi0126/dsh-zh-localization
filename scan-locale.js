// 扫描所有插件的 locale 字典完整性：对比 en 与 zh 的键集合差异（修正路径映射）
const fs = require('node:fs');
const path = require('node:path');

function flatten(obj, prefix = '') {
  const out = [];
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) {
      out.push(...flatten(v, prefix ? prefix + '.' + k : k));
    }
  } else {
    out.push(prefix);
  }
  return out;
}

function loadJson(p) {
  try {
    const raw = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

const roots = [];
if (process.env.DSH_PROFILE_DIR) {
  const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');
  if (fs.existsSync(nm)) roots.push(nm);
}
const installNM = path.dirname(process.env.DSH_INSTALL_DIR);
if (fs.existsSync(installNM)) roots.push(installNM);

const report = [];

function collectLocaleKeys(localeDir, id) {
  // 优先 locale/<id>.json，其次 locale/<id>/*.json
  const keys = new Set();
  const filePath = path.join(localeDir, id + '.json');
  if (fs.existsSync(filePath)) {
    const json = loadJson(filePath);
    if (!json) return null;
    for (const k of flatten(json)) keys.add(k);
    return keys;
  }
  const dirPath = path.join(localeDir, id);
  if (fs.existsSync(dirPath)) {
    let subs = [];
    try { subs = fs.readdirSync(dirPath).filter((x) => x.endsWith('.json')); } catch (e) { return null; }
    if (subs.length === 0) return null;
    for (const sf of subs) {
      const json = loadJson(path.join(dirPath, sf));
      if (!json) return null;
      for (const k of flatten(json)) keys.add(path.basename(sf, '.json') + '.' + k);
    }
    return keys;
  }
  return null;
}

function inspectPkg(dir, label) {
  const localeDir = path.join(dir, 'locale');
  if (!fs.existsSync(localeDir)) return;
  let ids = new Set();
  try {
    for (const f of fs.readdirSync(localeDir)) {
      const full = path.join(localeDir, f);
      const st = fs.statSync(full);
      if (st.isFile() && f.endsWith('.json')) ids.add(path.basename(f, '.json'));
      else if (st.isDirectory()) ids.add(f);
    }
  } catch (e) { return; }

  const en = ids.has('en') ? collectLocaleKeys(localeDir, 'en') : null;
  const zh = ids.has('zh') ? collectLocaleKeys(localeDir, 'zh') : null;
  if (!en && !zh) return;

  if (!en || !zh) {
    report.push({ label, dir, issue: !en ? '缺失 en 字典' : '缺失 zh 字典', enCount: en ? en.size : 0, zhCount: zh ? zh.size : 0 });
    return;
  }
  const missing = [...en].filter((k) => !zh.has(k));
  report.push({
    label,
    dir,
    enCount: en.size,
    zhCount: zh.size,
    missingCount: missing.length,
    missingSample: missing.slice(0, 10),
    complete: missing.length === 0,
  });
}

for (const root of roots) {
  let entries = [];
  try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch (e) { continue; }
  for (const ent of entries) {
    if (!ent.isDirectory() || ent.name.startsWith('.')) continue;
    const full = path.join(root, ent.name);
    if (ent.name.startsWith('@')) {
      try {
        for (const s of fs.readdirSync(full, { withFileTypes: true })) {
          if (s.isDirectory()) inspectPkg(path.join(full, s.name), ent.name + '/' + s.name);
        }
      } catch (e) {}
    } else {
      inspectPkg(full, ent.name);
    }
  }
}

const incomplete = report.filter((r) => r.issue || r.missingCount > 0);
console.log('有 locale 字典的包: ' + report.length);
console.log('缺键/缺字典: ' + incomplete.length);
console.log('==== 有缺口 ====');
for (const r of incomplete.sort((a, b) => (b.missingCount || 0) - (a.missingCount || 0))) {
  console.log(`${r.label}\t${r.issue ? '[' + r.issue + ']' : ''} en=${r.enCount} zh=${r.zhCount} missing=${r.missingCount || 0}${r.missingSample && r.missingSample.length ? ' 例:' + r.missingSample.join(' | ') : ''}`);
}
