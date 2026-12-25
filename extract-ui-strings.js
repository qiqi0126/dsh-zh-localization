// 从 client.js 中提取疑似用户可见的英文 UI 文案（非代码标识符）
const fs = require('node:fs');
const path = require('node:path');

const nm = path.dirname(process.env.DSH_INSTALL_DIR);
const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error('用法: node extract-ui-strings.js <client.js 路径> [...]');
  process.exit(1);
}

// 常见非文案的英文词（技术标识/框架）
const NOISE = /^(?:div|span|button|input|label|class|style|type|click|change|keydown|keyup|mouse|pointer|touch|focus|blur|hover|active|disabled|hidden|visible|true|false|null|undefined|string|number|boolean|object|array|function|default|value|data|id|name|key|ref|props|state|children|target|current|event|error|message|warning|info|debug|log|test|dev|prod|init|setup|mount|render|create|update|delete|remove|add|set|get|load|save|open|close|show|hide|enable|disable|apply|reset|clear|submit|cancel|confirm|ok|yes|no|on|off|yes|dark|light|auto|system|user|admin|left|right|top|bottom|center|start|end|next|prev|first|last|min|max|small|medium|large|sm|md|lg|xl|px|em|rem|vh|vw|flex|grid|block|inline|none|full|half|row|column|wrap|nowrap|center|middle|bold|italic|underline|strikethrough|uppercase|lowercase|capitalize|truncate|ellipsis|overflow|scroll|fixed|absolute|relative|static|sticky|inherit|initial|unset|revert|auto|hidden|visible|scroll|clip|pointer|default|move|grab|grabbing|cursor|opacity|transform|transition|animation|duration|delay|ease|linear|infinite|alternate|forwards|backwards|both|running|paused|paused|idle|loading|success|failure|pending|rejected|resolved|fulfilled|unknown|ready|done|finished|started|stopped|cancelled|aborted|timeout|retry|attempt|fallback|backup|primary|secondary|tertiary|accent|danger|warning|success|info|neutral|muted|subtle|strong|weak|emphasis|highlight|link|visited|hover|focus|active|disabled|checked|selected|expanded|collapsed|open|closed|required|optional|readonly|editable|locked|unlocked|public|private|protected|internal|external|local|remote|online|offline|connected|disconnected|available|unavailable|enabled|disabled|active|inactive|running|stopped|paused|resumed|created|updated|deleted|archived|restored|imported|exported|uploaded|downloaded|synced|pending|queued|processing|completed|failed|skipped)$/i;

const results = [];
for (const t of targets) {
  const full = path.isAbsolute(t) ? t : path.resolve(t);
  if (!fs.existsSync(full)) { console.log('不存在: ' + full); continue; }
  const txt = fs.readFileSync(full, 'utf8');
  const strings = new Map();
  // 匹配模板字符串或普通字符串
  const re = /[`'"]([A-Z][A-Za-z0-9 ,.'’!?:;()\-/%&+]{6,120})[`'"]/g;
  let m;
  while ((m = re.exec(txt)) !== null) {
    const s = m[1].trim();
    if (!/^[A-Z]/.test(s)) continue;
    if (!/\s/.test(s)) continue;            // 必须含空格（短语）
    if (NOISE.test(s)) continue;
    if (/^[A-Z_]+$/.test(s)) continue;      // 全大写常量
    if (/(?:px|rem|em|%|ms|s)$/.test(s)) continue;
    strings.set(s, (strings.get(s) || 0) + 1);
  }
  console.log(`\n===== ${path.basename(path.dirname(path.dirname(full)))} (${strings.size} 条候选) =====`);
  [...strings.entries()].slice(0, 120).forEach(([s, c]) => console.log(`  [${c}] ${s}`));
  results.push({ file: full, count: strings.size });
}
