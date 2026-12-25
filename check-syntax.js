// 语法校验：用 acorn 解析所有被修改的 JS 文件，确保没有破坏语法
const fs = require('node:fs');
const path = require('node:path');

const nm = path.join(process.env.DSH_PROFILE_DIR, 'node_modules');

let acorn;
// acorn 可能在 profile 或 installation 的 node_modules
for (const base of [nm, path.dirname(process.env.DSH_INSTALL_DIR)]) {
  try {
    acorn = require(path.join(base, 'acorn'));
    break;
  } catch (e) { /* 继续找 */ }
}
if (!acorn) {
  console.error('找不到 acorn，退化为括号配平检查');
}

const files = [
  path.join(nm, '@treeseed/dsh-chapters/lib/commands.js'),
  path.join(nm, '@treeseed/dsh-chapters/lib/tools.js'),
  path.join(nm, '@treeseed/dsh-chapters/lib/rules-commands.js'),
  path.join(nm, '@treeseed/dsh-chapters/lib/client.js'),
  path.join(nm, '@mkaliezz/dsh-repo-map/lib/src/plugin.js'),
  path.join(nm, 'billion-context/dist/agent/dsh-acp.js'),
  path.join(nm, 'dsh-memory-evolve/lib/advisor/index.js'),
];

let ok = 0, fail = 0;
for (const f of files) {
  if (!fs.existsSync(f)) { console.log(`跳过（不存在）: ${f}`); continue; }
  const src = fs.readFileSync(f, 'utf8');
  const label = f.replace(nm, '<nm>');
  if (acorn) {
    try {
      acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true });
      console.log(`✓ 语法通过  ${label}`);
      ok++;
    } catch (e) {
      console.log(`✗ 语法错误  ${label}\n    ${e.message}`);
      fail++;
    }
  } else {
    // 退化：括号配平
    const pairs = { '(': ')', '[': ']', '{': '}' };
    const stack = [];
    let inStr = null, esc = false;
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (inStr) { if (ch === inStr) inStr = null; continue; }
      if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue; }
      if (pairs[ch]) stack.push(ch);
      else if (ch === ')' || ch === ']' || ch === '}') {
        const top = stack.pop();
        if (pairs[top] !== ch) { console.log(`✗ 括号不配平 ${label} @${i}`); fail++; break; }
      }
    }
    if (stack.length) { console.log(`✗ 括号未闭合 ${label}`); fail++; }
    else if (!fail) { console.log(`✓ 括号配平  ${label}`); ok++; }
  }
}
console.log(`\n结果：通过 ${ok}，失败 ${fail}`);
process.exit(fail ? 1 : 0);
