// 全面验证：插件详情中文化 + 技能中文化
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const nm = path.dirname(process.env.DSH_INSTALL_DIR);
const detailMod = await import(pathToFileURL(path.join(nm, 'dsh-plugin-detail', 'lib', 'index.js')).href);
const profileNM = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');

const TARGETS = [
  '@jieai/dsh-plugin-vet', 'dsh-config-manager', 'dsh-cost-meter', 'dsh-vision-router', '@linxin666/dsh-remote-web-ui',
  '@linxin666/dsh-pet', 'dsh-plugin-guide', 'dsh-plugin-memory', '@michengai/dsh-archive-manager', 'dsh-plugin-health',
  'dsh-context', 'dshmarket', '@liustack/modlens', 'dsh-plugin-save-token', '@linxin666/dsh-ssh', 'dsh-adb',
  '@linxin666/dsh-usage', 'dsh-context-lens', '@linxin666/dsh-update', '@goodandready/dsh-context-lens',
  '@treeseed/dsh-chapters', 'dsh-remember', 'dsh-plugin-auto-slim', '@mkaliezz/dsh-repo-map',
];

console.log('══════ 一、插件详情页中文化验证 ══════');
let okCount = 0, failList = [];
for (const pkg of TARGETS) {
  const dir = path.join(profileNM, pkg);
  if (!fs.existsSync(dir)) { failList.push(pkg + ' (目录不存在)'); continue; }
  let version = '0.0.0';
  try { version = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version || version; } catch (e) {}
  try {
    const files = detailMod.localFiles(dir, version);
    const doc = await detailMod.readPackageDocument(files, '', detailMod.languageChain('zh'), 8 * 1024 * 1024, new AbortController().signal);
    if (!doc) { failList.push(pkg + ' (无文档)'); continue; }
    const cjk = (doc.markdown.match(/[\u4e00-\u9fff]/g) || []).length;
    const isZh = doc.origin === 'locale' && cjk > 30;
    if (isZh) { okCount++; console.log(`  ✓ ${pkg.padEnd(34)} origin=${doc.origin} path=${doc.path} 中文${cjk}字`); }
    else { failList.push(`${pkg} (origin=${doc.origin} path=${doc.path} 中文${cjk}字)`); }
  } catch (e) {
    failList.push(`${pkg} (${e.message})`);
  }
}
console.log(`\n结果：中文文档 ${okCount}/${TARGETS.length} 生效`);
if (failList.length) { console.log('未通过：'); failList.forEach(f => console.log('  ✗ ' + f)); }

console.log('\n══════ 二、技能中文化验证 ══════');
function findSkillFiles(root, depth, out = []) {
  if (depth > 4) return out;
  let ents;
  try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch (e) { return out; }
  for (const e of ents) {
    if (e.name === 'node_modules' && depth > 0) continue;
    const full = path.join(root, e.name);
    if (e.isDirectory()) findSkillFiles(full, depth + 1, out);
    else if (e.name === 'SKILL.md') out.push(full);
  }
  return out;
}
function cjkRatio(text) {
  const noCode = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  const cjk = (noCode.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = (noCode.match(/[A-Za-z]{2,}/g) || []).length;
  const total = cjk + words * 2;
  return total === 0 ? 0 : cjk / total;
}
const files = [];
findSkillFiles(path.join(process.env.DSH_HOME, 'skills'), 0, files);
findSkillFiles(profileNM, 0, files);

let descOk = 0, descBad = [], bodyBad = [];
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  let name = path.basename(path.dirname(f)), desc = '';
  if (m) {
    const nmMatch = m[1].match(/^name:\s*(.+)$/m);
    if (nmMatch) name = nmMatch[1].trim();
    const dMatch = m[1].match(/^description:\s*(.+)$/m);
    if (dMatch) desc = dMatch[1].trim().replace(/^["']|["']$/g, '');
  }
  const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---/, '');
  const isDescZh = /[\u4e00-\u9fff]/.test(desc);
  if (isDescZh) descOk++; else descBad.push(name);
  if (cjkRatio(body) < 0.5) bodyBad.push(`${name} (${(cjkRatio(body) * 100).toFixed(0)}%)`);
}
console.log(`  技能总数: ${files.length}`);
console.log(`  描述为中文: ${descOk}/${files.length}`);
if (descBad.length) console.log('  描述仍非中文: ' + descBad.join(', '));
if (bodyBad.length) console.log('  正文仍以英文为主: ' + bodyBad.join(', '));
else console.log('  ✓ 所有技能正文均以中文为主');
