// 收尾：为 3 个新翻译插件注入 meta.detail（chapters 需创建 locale/zh.json）
const fs = require('node:fs');
const path = require('node:path');

const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');
const backupRoot = path.join(process.env.DSH_HOME, 'localization-backup');

const PLAN = [
  { pkg: 'dsh-context', doc: 'README.zh.md', title: '上下文统计', description: '在对话中统计与展示上下文占用：系统提示、工具定义、消息、技能注入与工具调用的占比，并提供 /context 命令。' },
  { pkg: '@treeseed/dsh-chapters', doc: 'README.zh.md', title: '章节归档', description: '逐字章节归档与零 token 索引：把长对话存成 Markdown 章节，用小上下文模型也能按目录检索。' },
  { pkg: '@mkaliezz/dsh-repo-map', doc: 'README.zh.md', title: '仓库结构图', description: '轻量只读的仓库结构与符号映射，帮模型快速了解代码库布局，不把整份源码注入上下文。' },
];

for (const { pkg, doc, title, description } of PLAN) {
  const dir = path.join(nm, pkg);
  const zhPath = path.join(dir, 'locale', 'zh.json');
  const docPath = path.join(dir, doc);

  if (!fs.existsSync(dir)) { console.log(`跳过 ${pkg}: 目录不存在`); continue; }
  if (!fs.existsSync(docPath)) { console.log(`跳过 ${pkg}: ${doc} 不存在`); continue; }

  // 备份
  const bdir = path.join(backupRoot, pkg.replace(/[\\/]/g, '__'), 'locale');
  fs.mkdirSync(bdir, { recursive: true });
  if (fs.existsSync(zhPath)) fs.copyFileSync(zhPath, path.join(bdir, 'zh.json'));

  let data = {};
  if (fs.existsSync(zhPath)) {
    const raw = fs.readFileSync(zhPath, 'utf8').replace(/^\uFEFF/, '');
    if (raw.trim() !== '') { try { data = JSON.parse(raw); } catch (e) { console.log(`${pkg}: 原 zh.json 解析失败，重建 (${e.message})`); data = {}; } }
  }
  if (!data.meta || typeof data.meta !== 'object') data.meta = {};
  // 保留已有 title/description，缺失时补上
  if (!data.meta.title) data.meta.title = title;
  if (!data.meta.description) data.meta.description = description;
  data.meta.detail = doc;

  fs.mkdirSync(path.dirname(zhPath), { recursive: true });
  fs.writeFileSync(zhPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`已写入 ${pkg} → detail=${doc}${fs.existsSync(zhPath) ? '' : ''}`);
}

// 检查两个已有 zh.json 的最终内容
for (const p of ['dsh-context', '@mkaliezz/dsh-repo-map', '@treeseed/dsh-chapters']) {
  const f = path.join(nm, p, 'locale', 'zh.json');
  console.log('\n--- ' + p);
  console.log(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '(不存在)');
}
