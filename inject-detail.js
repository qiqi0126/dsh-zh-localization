// 任务A：为已有中文文档的插件注入 locale/zh.json 的 meta.detail（详情页中文化）
// 安全性：只改 locale/zh.json，先备份原文件；不触碰代码与 README.md
const fs = require('node:fs');
const path = require('node:path');

const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');
const backupRoot = path.join(process.env.DSH_HOME, 'localization-backup');

// 包名 → 中文文档相对路径（均为已验证存在且质量合格的文件）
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
  ['dshmarket', 'README.zh.md'],
  ['@liustack/modlens', 'README.zh-CN.md'],
  ['dsh-plugin-save-token', 'README.zh-CN.md'],
  ['@linxin666/dsh-ssh', 'README.zh.md'],
  ['dsh-adb', 'README.zh-CN.md'],
  ['@linxin666/dsh-usage', 'README.zh.md'],
  ['dsh-context-lens', 'README.zh.md'],
  ['@linxin666/dsh-update', 'README.zh.md'],
  ['@goodandready/dsh-context-lens', 'README.zh.md'],
  ['dsh-remember', 'README.zh-CN.md'],
  ['dsh-plugin-auto-slim', 'README.zh.md'],
];

let changed = 0, skipped = 0, failed = 0;
for (const [pkg, doc] of PLAN) {
  const dir = path.join(nm, pkg);
  const zhPath = path.join(dir, 'locale', 'zh.json');
  const docPath = path.join(dir, doc);

  if (!fs.existsSync(dir)) { console.log(`跳过 ${pkg}: 目录不存在`); skipped++; continue; }
  if (!fs.existsSync(docPath)) { console.log(`跳过 ${pkg}: 中文文档 ${doc} 不存在`); skipped++; continue; }

  try {
    // 备份
    const backupDir = path.join(backupRoot, pkg.replace(/[\\/]/g, '__'), 'locale');
    fs.mkdirSync(backupDir, { recursive: true });
    if (fs.existsSync(zhPath)) {
      fs.copyFileSync(zhPath, path.join(backupDir, 'zh.json'));
    }

    // 读取或初始化
    let data = {};
    if (fs.existsSync(zhPath)) {
      const raw = fs.readFileSync(zhPath, 'utf8').replace(/^\uFEFF/, '');
      if (raw.trim() !== '') data = JSON.parse(raw);
    }
    if (!data.meta || typeof data.meta !== 'object') data.meta = {};
    // 已有正确 detail 则不重复写
    if (data.meta.detail === doc) { console.log(`已是目标 ${pkg}`); skipped++; continue; }
    data.meta.detail = doc;

    const out = JSON.stringify(data, null, 2) + '\n';
    fs.writeFileSync(zhPath, out, 'utf8');
    console.log(`已注入 ${pkg} → ${doc}`);
    changed++;
  } catch (e) {
    console.log(`失败 ${pkg}: ${e.message}`);
    failed++;
  }
}
console.log(`\n完成：修改 ${changed}，跳过 ${skipped}，失败 ${failed}`);
console.log(`备份目录：${backupRoot}`);
