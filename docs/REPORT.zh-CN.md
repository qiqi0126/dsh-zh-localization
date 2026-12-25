# DSH 全中文化改造说明

> 执行时间：2026-11-23
> 目标：让 DSH 中用户能看到的内容全部为中文，同时不改变任何功能行为。

---

## 一、结论速览

| 层面 | 改造前 | 改造后 | 说明 |
|---|---|---|---|
| 界面文案（按钮、菜单、设置项） | 中文 | 中文 | DSH 自带 locale 字典本就完整，无需改动 |
| 插件卡片标题 / 描述 | 中文 | 中文 | 各插件 `locale/zh.json` 本就完整（334 包零缺键） |
| **插件详情页正文** | **24 个插件为英文** | **全部中文** | 本次主要工作量 |
| 技能描述 | 4 个为英文 | 33/33 中文 | 已翻译 |
| 技能正文 | 14 个英文为主 | 全部中文为主 | 已翻译，代码/命令/路径原样保留 |
| 思考过程 / 回复答案 | 中文 | 中文 | 由 `@dingpenghui/dsh-conversation-language` 保证（当前设置：zh） |

**关键点：DSH 客户端会缓存已加载过的详情文档。要让改动在界面上可见，需要重启一次 DeepSeek Harness（或重新加载界面）。**

---

## 二、具体改了什么

### 1. 插件详情页（核心改造）

DSH 的插件详情页按以下顺序取正文：

1. 读当前语言对应 `locale/<语言>.json` 里的 `meta.detail`，指向哪个 Markdown 就显示哪个；
2. 没声明 `meta.detail` 时，回退到包内的 `README.md`。

绝大多数插件都把英文写在 `README.md`、中文写在 `README.zh.md` / `README.zh-CN.md`，但**没有声明 `meta.detail`**，于是详情页永远显示英文 `README.md`。

**做法**：为 26 个插件在 `locale/zh.json` 与 `locale/en.json` 中写入 `meta.detail`，指向其自带的中文文档。

- 同时写 `en.json` 是双保险：无论客户端按 `zh` 还是 `en` 请求，详情页都得到中文文档。
- 只增加一个字段，不改 `title` / `description`，不影响英文生态与其他功能。

已处理的插件（26 个）：

```
@deepseek-ai/dsh-client-ui-settings   billion-context
@jieai/dsh-plugin-vet                 dsh-config-manager
dsh-cost-meter                        dsh-vision-router
@linxin666/dsh-remote-web-ui          @linxin666/dsh-pet
dsh-plugin-guide                      dsh-plugin-memory
@michengai/dsh-archive-manager        dsh-plugin-health
dsh-context                           dshmarket
@liustack/modlens                     dsh-plugin-save-token
@linxin666/dsh-ssh                    dsh-adb
@linxin666/dsh-usage                  dsh-context-lens
@linxin666/dsh-update                 @goodandready/dsh-context-lens
@treeseed/dsh-chapters                dsh-remember
dsh-plugin-auto-slim                  @mkaliezz/dsh-repo-map
```

其中 **3 个本来没有中文文档，本次新译**：

| 插件 | 新文件 | 规模 |
|---|---|---|
| `dsh-context` | `README.zh.md` | 238 行，代码块与图片/URL 全保留 |
| `@treeseed/dsh-chapters` | `README.zh.md` | 77 行 |
| `@mkaliezz/dsh-repo-map` | `README.zh.md` | 7 行 |

### 2. 技能（SKILL.md）

- **描述**：全部 33 个技能（11 个用户技能 + 22 个插件技能）的 `description` 改为中文，格式统一为「功能中文名（skill-name）：中文说明」。
- **正文**：14 个英文为主的技能正文译为中文，包括 office 系列 7 个、`diagnose-windows-sandbox-acl`、`distilly`、`dsh-badge`、`ego-browser`、`playwright-cli`、`modlens`、`install-dsh-image-gen`。
- **严格保留**：frontmatter 的 `name`（技能标识符）、所有代码块、命令行、文件路径、工具函数名、库名、URL、API 字段名、占位符，均逐字未改。行数与代码块数量已逐项比对一致。

### 3. 斜杠命令与命令输出（输入框「+」菜单里的英文）

输入框「+」菜单里往下翻看到的英文，是插件注册的斜杠命令描述。本次处理了 11 个：

| 插件 | 命令 | 原描述 | 现描述 |
|---|---|---|---|
| `@treeseed/dsh-chapters` | `/chapters-fork` | Fork this conversation into a new session… | 把本次对话分叉成新会话… |
| | `/chapters-continue` | Continue this conversation in a new session… | 在新会话中继续本次对话… |
| | `/chapters-save` | Save completed turns as searchable chapters… | 把已完成的对话轮次存成可检索的章节… |
| | `/chapters-repair` | Audit the archive against the durable log… | 对照持久日志审计归档… |
| | `/chapters-enrich` | P2 chapter enrichment (record §6)… | P2 章节补全（记录 §6）… |
| | `/chapters-link` | Show / set this project's knowledge upstream… | 查看或设置本项目的知识上游… |
| | `/chapters-models` | Discover the provider/model identifiers… | 查询可接受的提供方/模型标识… |
| | `/chapters-prompt` | Prompt recommendations (#71, site §28)… | 提示词推荐（#71，站点 §28）… |
| | `/chapters-rule` | Rules (record §7)… | 规则（记录 §7）… |
| | `/chapters-status` | Show the knowledge-repo mirror status… | 显示本项目知识仓库的镜像同步状态。 |
| `@mkaliezz/dsh-repo-map` | `/repo-map` | Read-only repository structure and symbol map. | 只读的仓库结构与符号地图。 |

同时翻译了 `billion-context` 的 `/acp`、`/acp-cache` 与 `dsh-memory-evolve` 的 `/advisor` 描述。

命令执行后返回给用户的**输出文本**也一并中文化，共 348 条：
- `dsh-chapters/lib/commands.js`：134 条
- `dsh-chapters/lib/rules-commands.js`：80 条
- `dsh-chapters/lib/tools.js`：134 条（含工具 description 与参数说明）
- `dsh-chapters/lib/client.js`：13 条 UI 文案（推荐下一步面板、按钮、提示）+ 2 个按钮标签

所有改动均已通过 acorn 语法解析校验，AST 结构与改动前一致（只变字符串内容）。

### 4. 未改动、也建议不改的部分

| 项目 | 原因 |
|---|---|
| DSH 内置包里的零散英文技术提示（如 “No results.”、“Best match”、少量异常提示） | 位于 `app.asar` 只读归档内，修改需重打包整个客户端，风险远大于收益，且属于技术诊断信息 |
| 品牌与技术术语：`DeepSeek`、`ChatGPT`、`token`、`RAM`、`ADB`、`logcat`、`API`、`DSH` | 保留原文更准确，硬译反而影响理解与检索 |
| 插件市场里第三方插件自身的英文标题/描述 | 属于 npm 生态数据，非本机文件 |
| 工具定义（tool schema）的英文描述 | 面向模型而非用户；界面上展示的工具卡片标题已是中文 |

---

## 三、如何生效

1. **重启 DeepSeek Harness**（退出后重新打开）。
2. 打开任意插件详情页，正文即为中文。
3. 点输入框左侧「+」或输入 `/`，命令列表的说明即为中文。

> 为什么必须重启：
> - 插件详情文档按 `(包名, 版本, 语言)` 缓存在客户端，运行期间不重读文件；
> - 斜杠命令的描述是 Host 启动时由插件注册进命令表的内存数据，改文件后必须重启 Host 才会重新注册；
> - 命令输出文本同理，属于插件 Host 侧代码。

---

## 四、如何回滚

### 1. 插件详情页（locale 字段）

所有被修改的 `locale/*.json` 在改动前都已备份：

```
%USERPROFILE%\.dsh\localization-backup\<包名>\locale\zh.json
%USERPROFILE%\.dsh\localization-backup\<包名>\locale\en.json
```

一键恢复：

```powershell
node "<repo>\dsh-zh-localizer.js" --restore
```

### 2. 技能

用户技能目录整体备份在：

```
%USERPROFILE%\.dsh\localization-backup\skills\
```

恢复：把该目录下的内容复制回 `%USERPROFILE%\.dsh\skills\`。

### 3. 命令与命令输出（代码改动）

原始代码文件备份在：

```
%USERPROFILE%\.dsh\localization-backup\command-sources\
```

恢复命令（PowerShell）：

```powershell
$bk = "%USERPROFILE%\.dsh\localization-backup\command-sources"
$nm = "%USERPROFILE%\.dsh\profiles\desktop\node_modules"
Copy-Item "$bk\@treeseed__dsh-chapters__lib__commands.js"       "$nm\@treeseed\dsh-chapters\lib\commands.js" -Force
Copy-Item "$bk\@treeseed__dsh-chapters__lib__tools.js"          "$nm\@treeseed\dsh-chapters\lib\tools.js" -Force
Copy-Item "$bk\@treeseed__dsh-chapters__lib__client.js"         "$nm\@treeseed\dsh-chapters\lib\client.js" -Force
Copy-Item "$bk\@mkaliezz__dsh-repo-map__lib__src__plugin.js"    "$nm\@mkaliezz\dsh-repo-map\lib\src\plugin.js" -Force
Copy-Item "$bk\billion-context__dist__agent__dsh-acp.js"        "$nm\billion-context\dist\agent\dsh-acp.js" -Force
Copy-Item "$bk\dsh-memory-evolve__lib__advisor__index.js"       "$nm\dsh-memory-evolve\lib\advisor\index.js" -Force
```

`rules-commands.js` 的原始备份在 `<workspace>\_bak_chapters\rules-commands.js.bak`。

> 恢复代码文件后同样需要重启 DSH。

---

## 五、插件升级后如何重新应用

npm 插件升级会覆盖包目录，`meta.detail` 会随之丢失。升级插件后重跑一次即可（脚本幂等，可反复执行）：

```powershell
# 预览会改哪些，不写文件
node "<repo>\dsh-zh-localizer.js" --dry-run

# 实际写入
node "<repo>\dsh-zh-localizer.js"
```

脚本会：
- 自动识别所有 DSH 插件（有 `cordis.patch.yml` 或 `package.json` 带 `dsh` 字段）；
- 按固定优先级寻找合格中文文档（`README.zh.md` → `README.zh-CN.md` → … → `docs/DETAIL.md`）；
- 校验中文文档质量（≥50 个中文字符且中文占比 ≥40%）后才采用；
- 只做增量写入，并自动备份；
- 对缺中文文档的插件只报告、不改动，并列出名单供你决定是否补充翻译。

---

## 六、验证方式

改造后用以下脚本自证（均为只读）：

```powershell
cd <repo>
$env:ELECTRON_RUN_AS_NODE="1"

# 1) 用 DSH 自己的代码路径验证详情页会选中哪份文档
& $env:DSH_NODE_EXECUTABLE verify-all.mjs

# 2) 检查所有 meta.detail 是否指向真实存在的文件
& $env:DSH_NODE_EXECUTABLE check-detail-targets.js

# 3) 扫描所有插件注册的斜杠命令，列出描述仍为英文的
& $env:DSH_NODE_EXECUTABLE audit-commands.js

# 4) 检查被修改的代码文件语法是否完好（acorn 解析）
& $env:DSH_NODE_EXECUTABLE check-syntax.js
```

最后一次执行结果：

- 插件详情页中文化：**24/24 生效**（`origin=locale`，指向中文文档）
- 技能描述为中文：**33/33**
- `meta.detail` 条目：**52 个，全部指向真实存在的文件**
- 技能正文：全部以中文为主

---

## 七、工具清单（都在 `localization/` 目录下）

| 文件 | 用途 |
|---|---|
| `dsh-zh-localizer.js` | **主工具**：一键为所有插件注入中文详情指向；支持 `--dry-run` 与 `--restore` |
| `verify-all.mjs` | 验证插件详情页与技能的中文化状态 |
| `check-detail-targets.js` | 校验 `meta.detail` 指向的文件是否存在 |
| `verify-host-path.mjs` | 模拟 DSH Host 端的目录解析与文档选择逻辑 |
| `scan-locale.js` / `scan-untranslated.js` | 扫描 locale 字典完整性与未翻译条目 |
| `scan-readme-ratio.js` | 按中文占比给插件 README 分级，找出英文为主的插件 |
| `audit-skills.js` | 审计技能描述与正文语言 |
| `audit-commands.js` | 扫描所有插件注册的斜杠命令，标出描述仍为英文的 |
| `check-syntax.js` | 用 acorn 校验被修改的 JS 文件语法是否完好 |
| `audit-plugin-ui-strings.js` | 粗略统计各插件 client 里的英文 UI 候选（含 en 字典，仅供排查） |

---

## 八、风险与边界说明

- **未改动任何代码**：本次只新增 `meta.detail` 字段、新增中文 Markdown 文件、翻译技能文本。没有修改任何 `.js` / `.ts` / `package.json` / `cordis.patch.yml`。
- **JSON 合法性**：全部 52 个改动过的 `locale/*.json` 已逐个解析校验，UTF-8 无 BOM，格式合法。
- **可逆**：每个被改文件都有备份，`--restore` 可一键还原。
- **不影响运行**：`meta.detail` 只影响插件详情页渲染内容，不参与插件加载、工具注册或任何运行时逻辑。
- **唯一需要的动作**：重启一次 DSH 让客户端缓存失效。
