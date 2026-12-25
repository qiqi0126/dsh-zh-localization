// 直接调用 DSH 的详情文档选择逻辑，验证 meta.detail 是否被选中
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const nm = path.dirname(process.env.DSH_INSTALL_DIR);
const libUrl = pathToFileURL(path.join(nm, 'dsh-plugin-detail', 'lib', 'index.js')).href;
const mod = await import(libUrl);

const cases = [
  ['dsh-adb', '1.7.0'],
  ['dsh-config-manager', '0.2.4'],
  ['@linxin666/dsh-ssh', '0.4.13'],
  ['dshmarket', '1.73.7'],
  ['dsh-plugin-guide', '0.3.40'],
  ['@goodandready/dsh-context-lens', '0.1.35'],
];

for (const [pkg, ver] of cases) {
  const dir = path.join(process.env.DSH_PROFILE_DIR, 'node_modules', pkg);
  if (!fs.existsSync(dir)) { console.log(`${pkg}: 目录不存在`); continue; }
  try {
    const files = mod.localFiles(dir, ver);
    const doc = await mod.readPackageDocument(files, '', mod.languageChain('zh'), 4 * 1024 * 1024, new AbortController().signal);
    if (!doc) { console.log(`${pkg}: 无文档`); continue; }
    const head = doc.markdown.split('\n').filter(l => l.trim()).slice(0, 2).join(' / ').slice(0, 120);
    console.log(`${pkg}: origin=${doc.origin} path=${doc.path}`);
    console.log(`   开头: ${head}`);
  } catch (e) {
    console.log(`${pkg}: 错误 ${e.message}`);
  }
}
