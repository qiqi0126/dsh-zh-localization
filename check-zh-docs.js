// 检查 24 个英文为主插件的既有中文文档质量
const fs = require('node:fs');
const path = require('node:path');

const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');
const targets = [
  '@jieai/dsh-plugin-vet', 'dsh-config-manager', 'dsh-cost-meter', 'dsh-vision-router', '@linxin666/dsh-remote-web-ui',
  '@linxin666/dsh-pet', 'dsh-plugin-guide', 'dsh-plugin-memory', '@michengai/dsh-archive-manager', 'dsh-plugin-health',
  'dsh-context', 'dshmarket', '@liustack/modlens', 'dsh-plugin-save-token', '@linxin666/dsh-ssh', 'dsh-adb',
  '@linxin666/dsh-usage', 'dsh-context-lens', '@linxin666/dsh-update', '@goodandready/dsh-context-lens',
  '@treeseed/dsh-chapters', 'dsh-remember', 'dsh-plugin-auto-slim', '@mkaliezz/dsh-repo-map',
];

const ZH_CANDIDATES = ['README.zh.md', 'README.zh-CN.md', 'README_zh.md', 'README.zh_CN.md', 'README.zh-cn.md', 'README.cn.md', 'README.zh.md'];

function cjkRatio(text) {
  const noCode = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  const cjk = (noCode.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = (noCode.match(/[A-Za-z]{2,}/g) || []).length;
  const total = cjk + words * 2;
  return total === 0 ? 0 : cjk / total;
}

console.log('包名\t状态\t中文文件\t中文字符\t中文占比\tREADME字节');
for (const t of targets) {
  const dir = path.join(nm, t);
  if (!fs.existsSync(dir)) { console.log(`${t}\t路径不存在`); continue; }
  const enPath = path.join(dir, 'README.md');
  const enBytes = fs.existsSync(enPath) ? fs.statSync(enPath).size : 0;
  let found = null;
  for (const c of [...new Set(ZH_CANDIDATES)]) {
    const p = path.join(dir, c);
    if (fs.existsSync(p)) {
      const txt = fs.readFileSync(p, 'utf8');
      const cjk = (txt.match(/[\u4e00-\u9fff]/g) || []).length;
      found = { file: c, cjk, ratio: cjkRatio(txt), bytes: Buffer.byteLength(txt, 'utf8') };
      break;
    }
  }
  // 也检查 docs/ 下的中文文件
  if (!found && fs.existsSync(path.join(dir, 'docs'))) {
    const docs = fs.readdirSync(path.join(dir, 'docs')).filter(f => /zh|cn/i.test(f) && f.endsWith('.md'));
    if (docs.length) found = { file: 'docs/' + docs[0], cjk: 0, ratio: 0, bytes: 0, note: 'docs 中文文件: ' + docs.join(',') };
  }
  if (found) {
    const ok = found.ratio >= 0.6 && found.cjk >= 50;
    console.log(`${t}\t${ok ? '可用' : '质量不足'}\t${found.file}\t${found.cjk}\t${(found.ratio * 100).toFixed(0)}%\t${enBytes}`);
  } else {
    console.log(`${t}\t缺中文文档\t-\t0\t0%\t${enBytes}`);
  }
}
