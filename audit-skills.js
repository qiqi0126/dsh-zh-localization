// 审计所有技能的 description 与正文语言（用户技能 + 插件技能）
const fs = require('node:fs');
const path = require('node:path');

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

function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const mm = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (mm) fm[mm[1]] = mm[2].trim().replace(/^["']|["']$/g, '');
  }
  return fm;
}

function cjkRatio(text) {
  const noCode = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  const cjk = (noCode.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = (noCode.match(/[A-Za-z]{2,}/g) || []).length;
  const total = cjk + words * 2;
  return total === 0 ? 0 : cjk / total;
}

const roots = [];
roots.push(path.join(process.env.DSH_HOME, 'skills'));
roots.push(path.join(process.env.DSH_PROFILE_DIR, 'node_modules'));

const files = [];
for (const r of roots) {
  if (!fs.existsSync(r)) continue;
  findSkillFiles(r, 0, files);
}

const rows = [];
for (const f of files) {
  let text;
  try { text = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
  const fm = parseFrontmatter(text);
  const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---/, '');
  const desc = fm.description || '';
  rows.push({
    name: fm.name || path.basename(path.dirname(f)),
    path: f,
    desc,
    descCjk: /[\u4e00-\u9fff]/.test(desc),
    bodyRatio: cjkRatio(body),
    bodyBytes: Buffer.byteLength(body, 'utf8'),
    bodyCjk: (body.match(/[\u4e00-\u9fff]/g) || []).length,
  });
}

console.log('技能总数: ' + rows.length);
const descEn = rows.filter(r => !r.descCjk);
console.log('\n【描述不是中文的技能】' + descEn.length + ' 个');
for (const r of descEn) console.log(`  ${r.name}\n     ${r.desc.slice(0, 150)}`);

console.log('\n【正文以英文为主（中文<50%）的技能】');
const bodyEn = rows.filter(r => r.bodyRatio < 0.5).sort((a, b) => b.bodyBytes - a.bodyBytes);
console.log('  共 ' + bodyEn.length + ' 个，正文合计 ' + bodyEn.reduce((s, r) => s + r.bodyBytes, 0) + ' 字节');
for (const r of bodyEn) console.log(`  ${(r.bodyRatio * 100).toFixed(0).padStart(3)}%  ${String(r.bodyBytes).padStart(7)}B  ${r.name}  (${r.path.replace(process.env.DSH_HOME, '~')})`);

console.log('\n【正文基本中文（>=50%）】' + (rows.length - bodyEn.length) + ' 个');
