// 双保险：给 en.json 也加 meta.detail（指向同一中文文档），
// 使详情页无论客户端下发 zh 还是 en 都显示中文，同时保留英文 title/description 不破坏英文生态。
const fs = require('node:fs');
const path = require('node:path');

const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');
const backupRoot = path.join(process.env.DSH_HOME, 'localization-backup');

const PLAN = [
  ['@jieai/dsh-plugin-vet', 'README.zh.md'],
  ['dsh-config-manager', 'README.zh-CN.md'],
  ['dsh-cost-meter', 'README.zh-CN.md'],
  ['dsh-vision-router', 'README.zh.md'],
  ['@linxin666/dsh-remote-web-ui', 'README.zh.md'],
  ['@linxin666/dsh-pet', 'README.zh.md'],
  ['dsh-plugin-guide', 'README-zh.md'],
  ['dsh-plugin-memory', 'README.zh.md'],
  ['@michengai/dsh-archive-manager', 'README.zh-CN.md'],
  ['dsh-plugin-health', 'README.zh.md'],
  ['dsh-context', 'README.zh.md'],
  ['dshmarket', 'README.zh.md'],
  ['@liustack/modlens', 'README.zh-CN.md'],
  ['dsh-plugin-save-token', 'README.zh-CN.md'],
  ['@linxin666/dsh-ssh', 'README.zh.md'],
  ['dsh-adb', 'README.zh-CN.md'],
  ['@linxin666/dsh-usage', 'README.zh.md'],
  ['dsh-context-lens', 'README.zh.md'],
  ['@linxin666/dsh-update', 'README.zh.md'],
  ['@goodandready/dsh-context-lens', 'README.zh.md'],
  ['@treeseed/dsh-chapters', 'README.zh.md'],
  ['dsh-remember', 'README.zh-CN.md'],
  ['dsh-plugin-auto-slim', 'README.zh.md'],
  ['@mkaliezz/dsh-repo-map', 'README.zh.md'],
];

let changed = 0, skipped = 0, failed = 0;
for (const [pkg, doc] of PLAN) {
  const dir = path.join(nm, pkg);
  const enPath = path.join(dir, 'locale', 'en.json');
  const docPath = path.join(dir, doc);
  if (!fs.existsSync(dir) || !fs.existsSync(docPath)) { skipped++; continue; }
  try {
    const bdir = path.join(backupRoot, pkg.replace(/[\\/]/g, '__'), 'locale');
    fs.mkdirSync(bdir, { recursive: true });
    if (fs.existsSync(enPath)) fs.copyFileSync(enPath, path.join(bdir, 'en.json'));

    let data = {};
    if (fs.existsSync(enPath)) {
      const raw = fs.readFileSync(enPath, 'utf8').replace(/^\uFEFF/, '');
      if (raw.trim() !== '') data = JSON.parse(raw);
    }
    if (!data.meta || typeof data.meta !== 'object') data.meta = {};
    if (data.meta.detail === doc) { skipped++; continue; }
    data.meta.detail = doc;
    fs.mkdirSync(path.dirname(enPath), { recursive: true });
    fs.writeFileSync(enPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    changed++;
  } catch (e) {
    console.log(`失败 ${pkg}: ${e.message}`);
    failed++;
  }
}
console.log(`en.json 注入完成：修改 ${changed}，跳过 ${skipped}，失败 ${failed}`);
