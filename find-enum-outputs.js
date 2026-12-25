// 找出命令输出/客户端 UI 里直接插入的、可能显示给用户的枚举变量
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(process.env.DSH_PROFILE_DIR, 'node_modules', '@treeseed', 'dsh-chapters', 'lib');

const ENUM_FIELDS = ['status', 'source', 'autorun', 'intent', 'phase', 'kind', 'action', 'state', 'mode', 'scope', 'tier', 'basis', 'activation'];
const files = ['commands.js', 'tools.js', 'rules-commands.js', 'client.js'];

for (const f of files) {
  const p = path.join(dir, f);
  if (!fs.existsSync(p)) continue;
  const txt = fs.readFileSync(p, 'utf8');
  const lines = txt.split('\n');
  const hits = [];
  lines.forEach((line, idx) => {
    // 找模板字符串里的 ${...}
    const re = /\$\{([^}]*)\}/g;
    let m;
    while ((m = re.exec(line)) !== null) {
      const expr = m[1];
      for (const field of ENUM_FIELDS) {
        if (new RegExp('\\.' + field + '\\b').test(expr)) {
          hits.push({ line: idx + 1, expr, field, text: line.trim().slice(0, 150) });
          break;
        }
      }
    }
  });
  if (hits.length) {
    console.log(`\n===== ${f}：${hits.length} 处 ===`);
    for (const h of hits.slice(0, 40)) {
      console.log(`  L${h.line} [${h.field}] \${${h.expr}}`);
      console.log(`      ${h.text}`);
    }
  } else {
    console.log(`\n===== ${f}：无 ===`);
  }
}
