// 扫描已启用插件（profile bundles）的 client 入口，统计疑似英文 UI 文案数量
const fs = require('node:fs');
const path = require('node:path');

const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');
const profileDir = process.env.DSH_PROFILE_DIR;

// 读取 profile package.json 的启用 bundles
let bundles = [];
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(profileDir, 'package.json'), 'utf8'));
  bundles = pkg?.dsh?.profile?.bundles || [];
} catch (e) { console.log('读取 profile package.json 失败'); }

// 过滤出第三方（非 @deepseek-ai 内置）bundle
const thirdParty = bundles.filter(b => !b.startsWith('@deepseek-ai/'));

const NOISE = /^(?:div|span|button|input|label|class|style|type|click|change|keydown|keyup|mouse|pointer|touch|focus|blur|hover|active|disabled|hidden|visible|true|false|null|undefined|string|number|boolean|object|array|function|default|value|data|id|name|key|ref|props|state|children|target|current|event|error|message|warning|info|debug|log|test|dev|prod|init|setup|mount|render|create|update|delete|remove|add|set|get|load|save|open|close|show|hide|enable|disable|apply|reset|clear|submit|cancel|confirm|ok|yes|no|on|off|dark|light|auto|system|user|admin|left|right|top|bottom|center|start|end|next|prev|first|last|min|max|small|medium|large|sm|md|lg|xl|px|em|rem|vh|vw|flex|grid|block|inline|none|full|half|row|column|wrap|nowrap|middle|bold|italic|underline|strikethrough|uppercase|lowercase|capitalize|truncate|ellipsis|overflow|scroll|fixed|absolute|relative|static|sticky|inherit|initial|unset|revert|clip|pointer|move|grab|grabbing|cursor|opacity|transform|transition|animation|duration|delay|ease|linear|infinite|alternate|forwards|backwards|both|running|paused|idle|loading|success|failure|pending|rejected|resolved|fulfilled|unknown|ready|done|finished|started|stopped|cancelled|aborted|timeout|retry|attempt|fallback|backup|primary|secondary|tertiary|accent|danger|neutral|muted|subtle|strong|weak|emphasis|highlight|link|visited|checked|selected|expanded|collapsed|closed|required|optional|readonly|editable|locked|unlocked|public|private|protected|internal|external|local|remote|online|offline|connected|disconnected|available|unavailable|enabled|inactive|resumed|created|updated|deleted|archived|restored|imported|exported|uploaded|downloaded|synced|queued|processing|completed|failed|skipped)$/i;

function countEnglishUi(file) {
  let txt;
  try { txt = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
  const zh = (txt.match(/[\u4e00-\u9fff]/g) || []).length;
  const strings = new Set();
  const re = /[`'"]([A-Z][A-Za-z0-9 ,.'’!?:;()\-/%&+]{8,120})[`'"]/g;
  let m;
  while ((m = re.exec(txt)) !== null) {
    const s = m[1].trim();
    if (!/^[A-Z]/.test(s)) continue;
    if (!/\s/.test(s)) continue;
    if (NOISE.test(s)) continue;
    if (/^[A-Z_]+$/.test(s)) continue;
    if (/(?:px|rem|em|ms)$/.test(s)) continue;
    if (/^M[\d.]/.test(s)) continue; // SVG 路径
    if (/^(?:http|www\.)/.test(s)) continue;
    strings.add(s);
  }
  return { zh, count: strings.size, sample: [...strings].slice(0, 3) };
}

const rows = [];
for (const b of thirdParty) {
  const dir = path.join(nm, ...b.split('/'));
  if (!fs.existsSync(dir)) continue;
  const candidates = ['lib/client.js', 'dist/client.js', 'client.js'];
  let found = null;
  for (const c of candidates) {
    const p = path.join(dir, ...c.split('/'));
    if (fs.existsSync(p)) { found = p; break; }
  }
  if (!found) continue;
  const r = countEnglishUi(found);
  if (!r) continue;
  rows.push({ bundle: b, ...r });
}

rows.sort((a, b) => b.count - a.count);
console.log(`已启用第三方 bundle 中带 client 入口的: ${rows.length}`);
console.log('\n=== 按疑似英文 UI 文案数量排序（前 20）===');
for (const r of rows.slice(0, 20)) {
  console.log(`  ${String(r.count).padStart(4)} 条  zh=${String(r.zh).padStart(5)}  ${r.bundle}`);
  if (r.count > 0) r.sample.forEach(s => console.log(`          · ${s.slice(0, 90)}`));
}
const total = rows.reduce((s, r) => s + r.count, 0);
console.log(`\n疑似英文 UI 文案合计: ${total} 条（分布在 ${rows.filter(r => r.count > 0).length} 个插件）`);
