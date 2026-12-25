// 统计 DSH 插件 README 的中文占比，分级出"英文为主"的插件（详情页英文问题）
const fs = require('node:fs');
const path = require('node:path');

const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');
const dirs = [];
for (const ent of fs.readdirSync(nm, { withFileTypes: true })) {
  if (!ent.isDirectory() || ent.name.startsWith('.')) continue;
  const full = path.join(nm, ent.name);
  if (ent.name.startsWith('@')) {
    for (const s of fs.readdirSync(full, { withFileTypes: true })) {
      if (s.isDirectory()) dirs.push({ name: ent.name + '/' + s.name, dir: path.join(full, s.name) });
    }
  } else {
    dirs.push({ name: ent.name, dir: full });
  }
}

function cjkRatio(text) {
  const noCode = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  const cjk = (noCode.match(/[\u4e00-\u9fff]/g) || []).length;
  // 英文单词数（只算字母词，长度>=2）
  const words = (noCode.match(/[A-Za-z]{2,}/g) || []).length;
  // 粗略：中文字数 vs 英文词数*2（一个英文词约2个汉字信息量）
  const enWeight = words * 2;
  const total = cjk + enWeight;
  return total === 0 ? 0 : cjk / total;
}

const rows = [];
for (const d of dirs) {
  if (!fs.existsSync(path.join(d.dir, 'cordis.patch.yml'))) continue;
  const readme = path.join(d.dir, 'README.md');
  if (!fs.existsSync(readme)) {
    rows.push({ name: d.name, ratio: -1, bytes: 0, note: '无 README' });
    continue;
  }
  let text;
  try { text = fs.readFileSync(readme, 'utf8'); } catch (e) { continue; }
  const bytes = Buffer.byteLength(text, 'utf8');
  const ratio = cjkRatio(text);
  // 检查是否已有中文 detail
  let hasDetail = false, detailOk = false;
  const zj = path.join(d.dir, 'locale', 'zh.json');
  if (fs.existsSync(zj)) {
    try {
      const z = JSON.parse(fs.readFileSync(zj, 'utf8'));
      if (z && z.meta && typeof z.meta.detail === 'string') {
        hasDetail = true;
        detailOk = fs.existsSync(path.join(d.dir, z.meta.detail));
      }
    } catch (e) {}
  }
  rows.push({ name: d.name, ratio, bytes, hasDetail, detailOk });
}

console.log('插件总数: ' + rows.length);
const noReadme = rows.filter(r => r.ratio < 0);
console.log('无 README: ' + noReadme.length + (noReadme.length ? ' → ' + noReadme.map(r => r.name).join(', ') : ''));
const scored = rows.filter(r => r.ratio >= 0);

function bucket(lo, hi, label) {
  const list = scored.filter(r => r.ratio >= lo && r.ratio < hi);
  console.log(`\n【${label}】${list.length} 个`);
  list.sort((a, b) => b.bytes - a.bytes).forEach(r => {
    console.log(`  ${(r.ratio * 100).toFixed(0).padStart(3)}%  ${String(r.bytes).padStart(7)}B  ${r.name}${r.detailOk ? '  [已有中文detail]' : r.hasDetail ? '  [detail指向缺失文件]' : ''}`);
  });
}
bucket(0, 0.15, '英文为主 (中文<15%)');
bucket(0.15, 0.5, '英文偏多 (15%-50%)');
bucket(0.5, 0.85, '中文为主 (50%-85%)');
bucket(0.85, 1.01, '基本全中文 (>=85%)');
