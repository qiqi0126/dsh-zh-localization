// 找出 zh 字典里"值仍是英文原文"的条目（键存在但未翻译）
const fs = require('node:fs');
const path = require('node:path');

function loadJson(p) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) { return null; }
}

function flatten(obj, prefix = '', out = {}) {
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) flatten(v, prefix ? prefix + '.' + k : k, out);
  } else {
    out[prefix] = obj;
  }
  return out;
}

// 判断是否"仍为英文"：含拉丁字母、且不含中日韩字符
function isEnglishOnly(s) {
  if (typeof s !== 'string') return false;
  if (!/[A-Za-z]/.test(s)) return false;
  if (/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(s)) return false;
  return true;
}

const roots = [];
if (process.env.DSH_PROFILE_DIR) {
  const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');
  if (fs.existsSync(nm)) roots.push(nm);
}
const installNM = path.dirname(process.env.DSH_INSTALL_DIR);
if (fs.existsSync(installNM)) roots.push(installNM);

const findings = [];
let checked = 0;

function inspectPkg(dir, label) {
  const localeDir = path.join(dir, 'locale');
  if (!fs.existsSync(localeDir)) return;
  const enPath = path.join(localeDir, 'en.json');
  const zhPath = path.join(localeDir, 'zh.json');
  if (!fs.existsSync(enPath) || !fs.existsSync(zhPath)) return;
  const en = loadJson(enPath);
  const zh = loadJson(zhPath);
  if (!en || !zh) return;
  checked++;
  const enF = flatten(en);
  const zhF = flatten(zh);
  const untranslated = [];
  for (const [k, zv] of Object.entries(zhF)) {
    if (typeof zv !== 'string') continue;
    if (!isEnglishOnly(zv)) continue;
    // 排除纯占位符/编号/短标识
    const t = zv.trim();
    if (t.length === 0) continue;
    // 如果与 en 完全相同，视为未翻译
    const ev = enF[k];
    if (typeof ev === 'string' && t === ev.trim()) {
      untranslated.push({ key: k, value: t });
    }
  }
  if (untranslated.length > 0) {
    findings.push({ label, count: untranslated.length, sample: untranslated.slice(0, 6) });
  }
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

console.log('检查含 en+zh 字典的包: ' + checked);
console.log('存在"值仍为英文"的包: ' + findings.length);
for (const f of findings.sort((a, b) => b.count - a.count)) {
  console.log(`\n### ${f.label}  (${f.count} 条)`);
  for (const s of f.sample) console.log(`  ${s.key} = ${JSON.stringify(s.value).slice(0, 160)}`);
}
