#!/usr/bin/env node
/**
 * DSH 插件详情页中文化工具（可重复运行）
 *
 * 作用：
 *   为已安装的 DSH 插件，在其 locale/zh.json 与 locale/en.json 里写入 meta.detail，
 *   指向该插件自带的简体中文说明文档。DSH 的插件详情页会优先读取 meta.detail，
 *   于是详情页显示中文，而不是默认的英文 README.md。
 *
 * 为什么这样做是安全的：
 *   - 只做增量写入：仅为 locale JSON 增加一个 detail 字段，不改代码、不改 README.md、不改 package.json。
 *   - 不删除、不覆盖已有的 title / description 等其他字段。
 *   - 修改前自动备份原文件到 $DSH_HOME/localization-backup/。
 *   - 找不到合格中文文档的插件会被跳过并报告，不做任何改动。
 *
 * 用法：
 *   node dsh-zh-localizer.js            # 执行
 *   node dsh-zh-localizer.js --dry-run  # 只报告，不写文件
 *   node dsh-zh-localizer.js --restore  # 从备份恢复
 *
 * 注意：DSH 客户端会缓存已加载的详情文档；插件升级或本工具运行后，
 *       需重启 DeepSeek Harness（或重新加载界面）才能看到变化。
 */
const fs = require('node:fs');
const path = require('node:path');

const DRY_RUN = process.argv.includes('--dry-run');
const RESTORE = process.argv.includes('--restore');

const DSH_HOME = process.env.DSH_HOME || path.join(process.env.USERPROFILE || process.env.HOME || '.', '.dsh');
const PROFILE_DIR = process.env.DSH_PROFILE_DIR || path.join(DSH_HOME, 'profiles', 'desktop');
const NODE_MODULES = path.join(PROFILE_DIR, 'node_modules');
const BACKUP_ROOT = path.join(DSH_HOME, 'localization-backup');

// 中文文档的候选文件名，按优先级排序（含连字符写法，如 README-zh.md）
const ZH_DOC_CANDIDATES = [
  'README.zh.md', 'README.zh-CN.md', 'README.zh-cn.md',
  'README.zh_CN.md', 'README_zh.md', 'README-zh.md',
  'docs/DETAIL.md', 'docs/README.zh.md', 'README.cn.md',
];

/** 统计中文字符数 */
function cjkCount(text) {
  return (text.match(/[\u4e00-\u9fff]/g) || []).length;
}

/** 中文字符占比（剔除代码块与行内代码，避免代码把比例拉低） */
function cjkRatio(text) {
  const noCode = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  const cjk = (noCode.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = (noCode.match(/[A-Za-z]{2,}/g) || []).length;
  const total = cjk + words * 2;
  return total === 0 ? 0 : cjk / total;
}

/** 列出 node_modules 下所有包目录（含 @scope） */
function listPackages(root) {
  const out = [];
  let ents;
  try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch (e) { return out; }
  for (const e of ents) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const full = path.join(root, e.name);
    if (e.name.startsWith('@')) {
      let scoped;
      try { scoped = fs.readdirSync(full, { withFileTypes: true }); } catch (er) { continue; }
      for (const s of scoped) {
        if (s.isDirectory()) out.push({ name: e.name + '/' + s.name, dir: path.join(full, s.name) });
      }
    } else {
      out.push({ name: e.name, dir: full });
    }
  }
  return out;
}

/** 该包是否是 DSH 插件/包（有 cordis.patch.yml 或 package.json 带 dsh 字段） */
function isDshPlugin(dir) {
  if (fs.existsSync(path.join(dir, 'cordis.patch.yml'))) return true;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    return Boolean(pkg.dsh);
  } catch (e) { return false; }
}

/** 读取 JSON（容忍 BOM 与空文件）；损坏时返回 null */
function readJson(file) {
  if (!fs.existsSync(file)) return {};
  try {
    const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
    if (raw.trim() === '') return {};
    return JSON.parse(raw);
  } catch (e) { return null; }
}

/** 写入 JSON（2 空格缩进、UTF-8 无 BOM、末尾换行） */
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

/** 为某个包选择最合适的简体中文文档 */
function pickZhDoc(dir) {
  for (const name of ZH_DOC_CANDIDATES) {
    const p = path.join(dir, ...name.split('/'));
    if (!fs.existsSync(p)) continue;
    let text;
    try { text = fs.readFileSync(p, 'utf8'); } catch (e) { continue; }
    const cjk = cjkCount(text);
    // 至少 50 个中文字符且中文占比 >= 40%，才算“可用中文文档”
    if (cjk >= 50 && cjkRatio(text) >= 0.4) return { file: name, cjk };
  }
  return null;
}

function restoreAll() {
  if (!fs.existsSync(BACKUP_ROOT)) { console.log('没有找到备份目录：' + BACKUP_ROOT); return; }
  let restored = 0;
  for (const pkg of listPackages(BACKUP_ROOT)) {
    const dir = path.join(NODE_MODULES, ...pkg.name.split('/'));
    const localeBackup = path.join(pkg.dir, 'locale');
    if (!fs.existsSync(localeBackup) || !fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(localeBackup)) {
      if (!f.endsWith('.json')) continue;
      if (DRY_RUN) { console.log(`[预览] 恢复 ${pkg.name}/locale/${f}`); continue; }
      fs.copyFileSync(path.join(localeBackup, f), path.join(dir, 'locale', f));
      restored++;
    }
  }
  console.log(DRY_RUN ? '（预览模式，未写入）' : `已恢复 ${restored} 个文件。`);
}

function main() {
  if (RESTORE) { restoreAll(); return; }
  if (!fs.existsSync(NODE_MODULES)) { console.error('找不到 profile 的 node_modules：' + NODE_MODULES); process.exit(1); }

  const stats = { total: 0, injected: 0, already: 0, noDoc: 0, badJson: 0 };
  const noDocList = [];
  const badJsonList = [];

  for (const pkg of listPackages(NODE_MODULES)) {
    if (!isDshPlugin(pkg.dir)) continue;
    if (!fs.existsSync(path.join(pkg.dir, 'README.md'))) continue; // 没有 README 的包不参与
    stats.total++;

    const doc = pickZhDoc(pkg.dir);
    if (!doc) { stats.noDoc++; noDocList.push(pkg.name); continue; }

    let changed = false;
    let bad = false;
    for (const localeFile of ['zh.json', 'en.json']) {
      const target = path.join(pkg.dir, 'locale', localeFile);
      const data = readJson(target);
      if (data === null) { bad = true; badJsonList.push(`${pkg.name}/locale/${localeFile}`); continue; }
      if (!data.meta || typeof data.meta !== 'object') data.meta = {};
      if (data.meta.detail === doc.file) continue;
      data.meta.detail = doc.file;
      if (!DRY_RUN) {
        // 首次修改前备份
        const bdir = path.join(BACKUP_ROOT, pkg.name.replace(/[\\/]/g, '__'), 'locale');
        fs.mkdirSync(bdir, { recursive: true });
        if (fs.existsSync(target) && !fs.existsSync(path.join(bdir, localeFile))) {
          fs.copyFileSync(target, path.join(bdir, localeFile));
        }
        writeJson(target, data);
      }
      changed = true;
    }
    if (bad) { stats.badJson++; continue; }
    if (changed) {
      stats.injected++;
      console.log(`${DRY_RUN ? '[预览] ' : ''}✓ ${pkg.name.padEnd(36)} → ${doc.file}（中文 ${doc.cjk} 字）`);
    } else {
      stats.already++;
    }
  }

  console.log('\n────── 汇总 ──────');
  console.log(`参与检查的插件：${stats.total}`);
  console.log(`${DRY_RUN ? '将注入' : '已注入'}：${stats.injected}`);
  console.log(`已是目标（无需改动）：${stats.already}`);
  console.log(`缺合格中文文档（跳过）：${stats.noDoc}`);
  console.log(`locale JSON 损坏（跳过）：${stats.badJson}`);
  if (noDocList.length) {
    console.log('\n以下插件没有可用的中文说明文档，未做改动（如需中文，请为其补充 README.zh.md）：');
    noDocList.sort().forEach(n => console.log('  - ' + n));
  }
  if (badJsonList.length) {
    console.log('\n以下 locale JSON 无法解析，已跳过：');
    badJsonList.forEach(n => console.log('  - ' + n));
  }
  console.log(`\n备份目录：${BACKUP_ROOT}`);
  console.log('提示：DSH 客户端缓存了已加载的详情文档，重启 DeepSeek Harness 后可见效果。');
}

main();
