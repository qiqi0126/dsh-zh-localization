// 模拟 Host 端 bundle-detail 的完整读取路径：resolveBundleDir → localFiles → readPackageDocument
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const nm = path.dirname(process.env.DSH_INSTALL_DIR);
const boot = await import(pathToFileURL(path.join(nm, 'dsh-app-boot', 'lib', 'index.js')).href).catch(e => {
  console.log('无法加载 dsh-app-boot: ' + e.message);
  return null;
});
console.log('dsh-app-boot 导出:', boot ? Object.keys(boot).filter(k => /resolve|profile|bundle/i.test(k)).join(', ') : '无');

const detailMod = await import(pathToFileURL(path.join(nm, 'dsh-plugin-detail', 'lib', 'index.js')).href);
const profileDir = process.env.DSH_PROFILE_DIR;
const installAnchor = process.env.DSH_INSTALL_DIR;

const cases = ['dsh-adb', 'dsh-config-manager', '@linxin666/dsh-ssh', 'dsh-plugin-guide', '@treeseed/dsh-chapters'];

for (const pkg of cases) {
  console.log('\n===== ' + pkg + ' =====');
  let dir = null;
  if (boot && typeof boot.resolveBundleDir === 'function') {
    const profileCtx = { installAnchor, dir: profileDir };
    try {
      dir = boot.resolveBundleDir('dsh', pkg, installAnchor, profileDir);
      console.log('resolveBundleDir →', dir);
    } catch (e) {
      console.log('resolveBundleDir 失败:', e.message);
    }
  }
  if (!dir) {
    dir = path.join(profileDir, 'node_modules', pkg);
    console.log('回退目录 →', dir);
  }
  if (!fs.existsSync(dir)) { console.log('目录不存在!'); continue; }
  let version = '0.0.0';
  try { version = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version || version; } catch (e) {}
  const files = detailMod.localFiles(dir, version);
  for (const lang of ['zh', 'en']) {
    try {
      const doc = await detailMod.readPackageDocument(files, '', detailMod.languageChain(lang), 8 * 1024 * 1024, new AbortController().signal);
      if (!doc) { console.log(`  lang=${lang}: 无文档`); continue; }
      const cjk = (doc.markdown.match(/[\u4e00-\u9fff]/g) || []).length;
      console.log(`  lang=${lang}: origin=${doc.origin} path=${doc.path} 中文${cjk}字`);
    } catch (e) {
      console.log(`  lang=${lang}: 错误 ${e.message}`);
    }
  }
}
