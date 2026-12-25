# DSH 中文化工具集 · DSH Chinese Localization

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/qiqi0126/dsh-zh-localization@main/assets/icon.png" alt="DSH Chinese Localization icon" width="180" height="180">
</p>

<p align="center">
  <strong>让 DeepSeek Harness 插件详情页显示中文 —— 安全写入 meta.detail、自动备份、幂等可回滚，并附带本地化审计脚本。</strong><br>
  <strong>Make DeepSeek Harness plugin detail pages render Chinese — safe meta.detail injection, automatic backups, idempotent and reversible, with companion localization audits.</strong>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2563EB.svg"></a>
  <a href="CHANGELOG.md"><img alt="Toolkit v1.0.0" src="https://img.shields.io/badge/toolkit-v1.0.0-7C3AED.svg"></a>
  <a href="docs/ARCHITECTURE.md"><img alt="Platform" src="https://img.shields.io/badge/platform-Windows%2010%2F11-0078D6.svg"></a>
  <a href="docs/ARCHITECTURE.md"><img alt="Runtime" src="https://img.shields.io/badge/runtime-Node.js%2018%2B-5391FE.svg"></a>
  <a href="docs/ARCHITECTURE.md"><img alt="Stack" src="https://img.shields.io/badge/stack-DSH%20locale%20toolkit-512BD4.svg"></a>
  <a href="#文档索引"><img alt="Docs" src="https://img.shields.io/badge/docs-bilingual%20%E4%B8%AD%2FEN-10B981.svg"></a>
</p>

<p align="center">
  <a href="#简体中文">简体中文</a> · <a href="#english">English</a> · <a href="docs/ARCHITECTURE.md">架构 ARCHITECTURE.md</a> · <a href="docs/REPORT.zh-CN.md">改造报告 REPORT.zh-CN.md</a>
</p>

---

## 简体中文

### 项目简介

**DSH 中文化工具集（dsh-zh-localization）** 是一组围绕 DeepSeek Harness（DSH）插件本地化文件的工具脚本。主工具 `dsh-zh-localizer.js` 只做一件事：为已安装的 DSH 插件在 `locale/zh.json` 与 `locale/en.json` 中写入 `meta.detail`，指向该插件自带的中文文档，让插件详情页显示中文而不是默认的英文 `README.md`。

- **只增不改**：仅新增或更新 `meta.detail`；已有 `title`、`description` 等字段原样保留；不修改插件代码、`package.json` 或 README。
- **质量阈值**：中文候选按固定优先级选择（`README.zh.md` → `README.zh-CN.md` → `README.zh-cn.md` → `README.zh_CN.md` → `README_zh.md` → `README-zh.md` → `docs/DETAIL.md` → `docs/README.zh.md` → `README.cn.md`），剔除代码块与行内代码后须 **≥ 50 个中文字符且中文占比 ≥ 40%**。
- **可逆备份**：首次修改前自动备份原 `zh.json` / `en.json` 到 `$DSH_HOME/localization-backup/<包名>/locale/`，`--restore` 一键恢复。
- **幂等**：已是目标 `detail` 的包计入「已是目标（无需改动）」，不重复备份或写入。
- **只读审计同行**：23 个脚本覆盖 locale 完整性、未翻译条目、README 中文占比、技能描述与正文、斜杠命令描述、`meta.detail` 目标存在性、JS 语法与 Host 文档选择路径。
- **历史改造报告**：`docs/REPORT.zh-CN.md` 记录了原环境的一次全中文化改造（详情页 24/24、技能描述 33/33、`meta.detail` 52 条有效）。

> 版本：**1.0.0** · 许可证：**MIT** · 平台：**Windows 10 / 11**（脚本本身基于 Node.js，跨平台）· 运行时：**Node.js 18+** · 类型：Node 脚本工具集（非 DSH 插件）

### 核心特性

| 脚本 / 工具 | 作用 | 关键参数 / 行为 |
| --- | --- | --- |
| **`dsh-zh-localizer.js`** | 主工具：为已安装插件写入 `meta.detail` | 无参数 = 执行；`--dry-run` 只报告；`--restore` 从备份恢复 |
| **`tests/localizer.test.mjs`** | 2 项 `node:test` 自测（临时 DSH home） | `node --test tests/localizer.test.mjs` |
| **`check-syntax.js`** | 检查脚本语法 | `node check-syntax.js` |
| **审计脚本**（`audit-*.js`、`scan-*.js`、`check-zh-docs.js`、`check-detail-targets.js`、`find-enum*.js`、`extract-ui-strings.js`） | 只读扫描 locale、技能、斜杠命令、README 中文占比与 `meta.detail` 目标 | 输出审计报告，不改文件 |
| **验证脚本**（`verify-all.mjs`、`verify-detail.mjs`、`verify-host-path.mjs`） | 批量校验本地化结果、详情目标与 Host 文档选择路径 | 只读 |
| **`inject-detail*.js`** | 原环境的一次性辅助脚本，保留用于完整记录 | 使用前请先阅读代码并确认目标 |

| 机制 / 规则 | 说明 |
| --- | --- |
| **插件识别** | 在 `$DSH_PROFILE_DIR/node_modules`（含 `@scope`）中查找带 `cordis.patch.yml` 或 `package.json#dsh` 且存在 `README.md` 的包。 |
| **中文候选与阈值** | 按候选文件名顺序取第一个满足「≥50 中文字符 且 去代码后中文占比 ≥40%」的文档；不满足则跳过并报告。 |
| **环境变量** | `DSH_HOME`（默认 `%USERPROFILE%\.dsh`）与 `DSH_PROFILE_DIR`（默认 `$DSH_HOME/profiles/desktop`）决定扫描与备份位置。 |
| **备份与恢复** | 首次修改前复制原 locale 文件到 `$DSH_HOME/localization-backup/<包名>/locale/`；`--restore` 按备份覆盖恢复。 |
| **界面缓存** | DSH 按 `(包名, 版本, 语言)` 缓存详情文档；运行后需重启 DSH 或重新加载界面才能看到变化。 |

### 实测验证摘要

2026-12-25 发布前执行的检查：

- **Node 自测**：`node --test tests/localizer.test.mjs` **2 / 2 通过** —— 临时 DSH home 中构造合格插件：`--dry-run` 报告将注入 1 个但不写文件；正式运行后 `zh.json` 与 `en.json` 均写入 `meta.detail = "README.zh.md"` 并备份原文件；重复运行报告「已是目标（无需改动）：1」；`--restore` 移除 `meta.detail`。仅英文 README 的插件被计入「缺合格中文文档（跳过）：1」，locale 保持不变。
- **JavaScript 语法**：仓库内 23 个 `.js` / `.mjs` 文件（19 个根目录 `.js` + 3 个根目录 `.mjs` + 1 个测试 `.mjs`）全部通过 `node --check`。
- **历史实况数据**：`docs/REPORT.zh-CN.md` 记录原环境实测详情页 24/24、技能描述 33/33、`meta.detail` 52 条全部有效；本次发布未重跑原环境。

完整记录见 [docs/TESTING.md](docs/TESTING.md)。

### 系统要求 / Requirements

- **操作系统**：Windows 10 / Windows 11（脚本本身是纯 Node.js，macOS / Linux 亦可运行，但仅在 Windows 上验证）
- **运行时**：Node.js 18 及以上
- **DSH**：已安装 DeepSeek Harness 桌面端并存在 profile（默认 `%USERPROFILE%\.dsh\profiles\desktop`）；运行后重启 DSH 才会看到界面变化
- **权限**：对 `DSH_HOME`、profile 的 `node_modules` 与 `$DSH_HOME/localization-backup/` 有读写权限
- **网络**：不需要；全部本地运行

### 安装与启用

本工具是脚本工具集，不是 DSH 插件，不需要 `dsh plugin add`；也不需要 `npm install`（零第三方依赖）。

#### 方式 A：克隆或下载源码

```powershell
git clone https://github.com/qiqi0126/dsh-zh-localization.git
cd dsh-zh-localization
```

或从 [Releases](https://github.com/qiqi0126/dsh-zh-localization/releases/latest) 下载 `dsh-zh-localization-v1.0.0.zip` 并用 `SHA256SUMS-dsh-zh-localization.txt` 校验后解压。

#### 方式 B：预览再执行

```powershell
# 1. 先预览：只报告，不写文件
node .\dsh-zh-localizer.js --dry-run

# 2. 执行：写入 meta.detail 并备份原文件
node .\dsh-zh-localizer.js

# 3. 重启 DeepSeek Harness（或重新加载界面）查看中文详情页
```

#### 方式 C：指定 DSH 位置或回滚

```powershell
# 非默认位置
$env:DSH_HOME = "D:\path\to\.dsh"
$env:DSH_PROFILE_DIR = "D:\path\to\.dsh\profiles\desktop"
node .\dsh-zh-localizer.js --dry-run

# 从备份恢复所有 locale 文件
node .\dsh-zh-localizer.js --restore

# 自测（使用临时 DSH home，不触碰真实安装）
node --test .\tests\localizer.test.mjs
```

### 快速开始

#### `dsh-zh-localizer.js` 做了什么

```text
DSH_HOME（默认 %USERPROFILE%\.dsh）
  └─ profiles/desktop/node_modules
        └─ <插件包>/
             ├─ cordis.patch.yml 或 package.json#dsh   ← 判定是否为 DSH 插件
             ├─ README.md                              ← 没有 README 的包不参与
             ├─ README.zh.md / README.zh-CN.md / docs/DETAIL.md ...  ← 中文候选
             └─ locale/zh.json, en.json                ← 写入 meta.detail

dsh-zh-localizer.js
  ├─ 扫描 node_modules（含 @scope）
  ├─ 选择合格中文文档：≥50 个中文字符 且 去代码后中文占比 ≥40%
  ├─ 首次修改前备份到 $DSH_HOME/localization-backup/<包名>/locale/
  ├─ 仅增量写入 meta.detail，不覆盖 title / description
  └─ 支持 --dry-run / --restore
```

#### 典型输出含义

| 输出类别 | 含义 | 是否写文件 |
| --- | --- | --- |
| 将注入 / 已注入 | 找到合格中文文档并写入（或已写入）`meta.detail` | 是（`--dry-run` 时否） |
| 已是目标（无需改动） | 两个 locale 的 `meta.detail` 已指向目标文档 | 否 |
| 缺合格中文文档（跳过） | 没有满足阈值的中文候选，或缺少 `README.md` / 插件标识 | 否 |
| `--restore` | 按 `$DSH_HOME/localization-backup` 备份恢复 locale 文件 | 是（恢复） |

### 命令速览

| 分类 | 命令 | 作用 |
| --- | --- | --- |
| 预览 | `node dsh-zh-localizer.js --dry-run` | 报告将注入的插件，不写文件 |
| 执行 | `node dsh-zh-localizer.js` | 增量写入 `meta.detail` 并先备份 |
| 恢复 | `node dsh-zh-localizer.js --restore` | 从备份恢复所有 locale 文件 |
| 自测 | `node --test tests/localizer.test.mjs` | 2 项 `node:test` 自测 |
| 语法 | `node check-syntax.js` | 检查仓库脚本语法 |
| 审计 | `node audit-*.js`、`node scan-*.js`、`node check-zh-docs.js`、`node check-detail-targets.js` | 只读审计 locale / 技能 / 命令 / 文档占比 |
| 校验 | `node verify-all.mjs`、`node verify-detail.mjs`、`node verify-host-path.mjs` | 批量校验本地化结果与 Host 路径 |
| npm 脚本 | `npm test`、`npm run dry-run` | 等价于自测与预览 |

### 架构总览

```text
dsh-zh-localizer.js（主工具，CommonJS）
  ├─ 定位：$DSH_PROFILE_DIR/node_modules，$DSH_HOME/localization-backup
  ├─ 扫描：顶层包与 @scope 包，读取 cordis.patch.yml / package.json#dsh
  ├─ 选文档：按 9 个候选名依次检查，CJK 数量与占比双重阈值
  ├─ 备份：首次写入前复制 zh.json / en.json 到备份目录
  ├─ 写入：仅改 meta.detail，保持其它字段与 JSON 结构
  └─ 恢复：--restore 用备份覆盖原文件

审计与验证脚本（只读）
  ├─ locale 完整性 / 未翻译条目 / README 中文占比 / 技能 / 斜杠命令
  ├─ meta.detail 目标存在性 / JS 语法 / Host 文档选择路径
  └─ verify-*.mjs 汇总校验

tests/localizer.test.mjs（node:test + 临时 DSH home）
```

- **主工具**：`dsh-zh-localizer.js`，CLI 仅有 `--dry-run`、`--restore` 两个开关，所有路径来自 `DSH_HOME` / `DSH_PROFILE_DIR`。
- **审计与验证脚本**：22 个辅助脚本，输出报告或汇总校验，不改 locale 文件；`inject-detail*.js` 为原环境一次性辅助脚本。
- **文档**：`docs/REPORT.zh-CN.md` 是历史改造报告；`docs/ARCHITECTURE.md` 与 `docs/TESTING.md` 描述当前设计与验证。
- 详细设计见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

### 安全与可靠性

- **只增不改**：主工具只动 `locale/zh.json` 与 `locale/en.json` 的 `meta.detail`；不改 `title`、`description`、README、插件代码或 `package.json`。
- **写前备份**：首次修改前必须先成功备份，否则不会写入；`--restore` 提供整批回滚。
- **先预览**：推荐始终先运行 `--dry-run`，检查目标插件列表与被跳过的包。
- **不碰真实安装的自测**：`tests/localizer.test.mjs` 全部在临时 DSH home 中运行。
- **零网络、零依赖**：脚本只使用 Node 内置模块，不联网、不上传任何数据。
- **隐私边界**：仓库不包含真实 DSH profile、插件 locale 文件、个人路径或备份目录；`docs/REPORT.zh-CN.md` 中的个人路径已替换为环境变量与占位符。

### 目录结构

```text
dsh-zh-localization/
├── dsh-zh-localizer.js        # 主工具：写入 meta.detail、--dry-run、--restore
├── audit-commands.js / audit-commands2.js / audit-plugin-ui-strings.js
├── audit-skills.js / audit-ui-packages.js
├── check-detail-targets.js / check-syntax.js / check-zh-docs.js
├── extract-ui-strings.js / find-enum-outputs.js / find-enums.js / find-enums2.js
├── inject-detail.js / inject-detail-en.js / inject-detail-rest.js
├── scan-locale.js / scan-readme-ratio.js / scan-untranslated.js
├── verify-all.mjs / verify-detail.mjs / verify-host-path.mjs
├── tests/
│   └── localizer.test.mjs     # 2 项 node:test 自测（临时 DSH home）
├── docs/
│   ├── ARCHITECTURE.md        # 架构与关键设计（中英双语）
│   ├── TESTING.md             # 测试说明（中英双语）
│   ├── FAQ.md                 # 常见问题（中英双语）
│   └── REPORT.zh-CN.md        # 原环境全中文化改造报告（历史记录）
├── assets/icon.png            # 512×512 项目图标
├── package.json               # 元数据、scripts.test / scripts.dry-run
├── README.md                  # 本文件（中英双语）
├── CHANGELOG.md / CONTRIBUTING.md / SECURITY.md / AGENTS.md
├── LICENSE                    # MIT License
└── .github/                   # CI 工作流、Issue 与 PR 模板
```

### 文档索引

| 文档 | 内容 | 语言 |
| --- | --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 主工具流程、候选文档阈值、备份恢复与审计脚本 | 中英双语 |
| [docs/TESTING.md](docs/TESTING.md) | 2 项自测、23 个脚本语法检查与历史实测边界 | 中英双语 |
| [docs/FAQ.md](docs/FAQ.md) | 界面未变、跳过原因、升级丢失、预览与回滚 | 中英双语 |
| [docs/REPORT.zh-CN.md](docs/REPORT.zh-CN.md) | 原环境全中文化改造报告（历史记录，已脱敏） | 简体中文 |
| [CHANGELOG.md](CHANGELOG.md) | 版本记录与验证结果 | 中英双语 |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 贡献流程与规范 | 中英双语 |
| [SECURITY.md](SECURITY.md) | 写入范围、备份与报告方式 | 中英双语 |
| [AGENTS.md](AGENTS.md) | 面向 AI 编程代理的仓库约定 | 中英双语 |
| [LICENSE](LICENSE) | MIT License | English |

### 开发与测试

```powershell
# 2 项自测（使用临时 DSH home）
node --test tests\localizer.test.mjs

# 检查仓库全部脚本语法（23 个 .js / .mjs）
node check-syntax.js

# 预览（不写文件）
node dsh-zh-localizer.js --dry-run
```

- **CI**：`.github/workflows/ci.yml` 在 `ubuntu-latest` 上执行 `node --check`（全部 `.js` / `.mjs`）与 `node --test tests/localizer.test.mjs`。
- **修改约定**：改主工具行为或阈值时同步更新 README、`docs/ARCHITECTURE.md` 与 `docs/TESTING.md`；保持零第三方依赖与 Node 18+ 兼容；中英文文档保持同步。

### 已知限制与注意事项

- **需要重启 DSH**：DSH 按 `(包名, 版本, 语言)` 缓存详情文档，运行后不重启或重新加载界面不会看到变化。
- **插件升级后会丢失**：升级插件会覆盖包目录与 `meta.detail`，升级后重新运行 `node dsh-zh-localizer.js` 再重启即可。
- **只处理详情页正文**：主工具不翻译界面按钮、技能正文或命令描述；审计脚本只报告这些问题，不会自动修改。
- **中文质量阈值可能跳过插件**：没有 `README.md`、没有插件标识，或中文文档不足 50 个中文字符 / 占比低于 40% 的包会被跳过。
- **`inject-detail*.js` 为一次性辅助脚本**：针对原环境的特定插件列表编写，仓库保留仅为记录；运行前请先阅读代码并确认目标。
- **历史数据未重跑**：`docs/REPORT.zh-CN.md` 中的 24/24、33/33、52 条是原环境实测记录，本次发布未在原环境重新验证。
- **JSON 重新序列化**：写入 `meta.detail` 时 locale JSON 会按标准两空格格式重写；已有字段值不变，但空白格式可能变化（原文件已备份）。

### 贡献与反馈

欢迎提交 Issue 与 Pull Request。提交前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)、[SECURITY.md](SECURITY.md) 与 [AGENTS.md](AGENTS.md)，保持中英文档同步，并附上 Node 版本、DSH 版本、执行的命令与脱敏后的输出。请勿在 Issue 中粘贴真实 profile 路径、locale 备份或私有插件内容。安全问题请通过 GitHub 私密漏洞报告渠道反馈。

### 许可证

本项目采用 [MIT License](LICENSE) 开源。Copyright © 2026 qiqi0126。

### 免责声明

本工具会写入已安装 DSH 插件的 `locale/zh.json` 与 `locale/en.json` 的 `meta.detail` 字段，并创建备份文件；虽然采用增量写入与可逆备份，仍可能受 DSH 版本、插件目录结构或 JSON 格式差异影响。使用者应自行备份重要数据并先在测试环境预览。作者不对因插件升级、配置变化、缓存未刷新或误用一次性脚本造成的任何损失承担责任。

---

## English

### Overview

**DSH Chinese Localization (`dsh-zh-localization`)** is a set of scripts around DeepSeek Harness (DSH) plugin localization files. The main tool, `dsh-zh-localizer.js`, does one thing: writes `meta.detail` into `locale/zh.json` and `locale/en.json` of installed DSH plugins so their detail pages render the bundled Chinese document instead of the default English `README.md`.

- **Additive only**: adds or updates `meta.detail` only; existing `title`, `description` and other fields stay as-is; plugin code, `package.json` and READMEs are never touched.
- **Quality gate**: Chinese candidates are tried in a fixed priority order (`README.zh.md` → `README.zh-CN.md` → `README.zh-cn.md` → `README.zh_CN.md` → `README_zh.md` → `README-zh.md` → `docs/DETAIL.md` → `docs/README.zh.md` → `README.cn.md`) and must have **>= 50 CJK characters and >= 40% Chinese ratio** after stripping code blocks and inline code.
- **Reversible backups**: before the first write, original `zh.json` / `en.json` are copied to `$DSH_HOME/localization-backup/<package>/locale/`; `--restore` brings them back.
- **Idempotent**: packages already at the target `detail` are reported as “already at target (no change needed)” without re-backup or rewrite.
- **Read-only audits alongside**: 23 scripts cover locale completeness, untranslated entries, README Chinese ratio, skill descriptions and bodies, slash-command descriptions, `meta.detail` target existence, JS syntax and the Host document-selection path.
- **Historical report**: `docs/REPORT.zh-CN.md` records an original-environment full localization pass (24/24 detail pages, 33/33 skill descriptions, 52 valid `meta.detail` entries).

> Version: **1.0.0** · License: **MIT** · Platform: **Windows 10 / 11** (Node scripts are cross-platform) · Runtime: **Node.js 18+** · Type: Node script toolkit (not a DSH plugin)

### Key Features

| Script / tool | Purpose | Key arguments / behavior |
| --- | --- | --- |
| **`dsh-zh-localizer.js`** | Main tool: writes `meta.detail` for installed plugins | no args = run; `--dry-run` reports only; `--restore` restores from backup |
| **`tests/localizer.test.mjs`** | 2 `node:test` self-tests (temporary DSH home) | `node --test tests/localizer.test.mjs` |
| **`check-syntax.js`** | Syntax check across scripts | `node check-syntax.js` |
| **Audit scripts** (`audit-*.js`, `scan-*.js`, `check-zh-docs.js`, `check-detail-targets.js`, `find-enum*.js`, `extract-ui-strings.js`) | Read-only scans of locales, skills, slash commands, README Chinese ratio and `meta.detail` targets | Print reports, never write files |
| **Verification scripts** (`verify-all.mjs`, `verify-detail.mjs`, `verify-host-path.mjs`) | Batch-verify localization results, detail targets and the Host document-selection path | Read-only |
| **`inject-detail*.js`** | One-off helper scripts from the original environment, kept for completeness | Read the code and confirm the targets before running |

| Mechanism / rule | Details |
| --- | --- |
| **Plugin detection** | Scans `$DSH_PROFILE_DIR/node_modules` (including `@scope` packages) for packages with `cordis.patch.yml` or `package.json#dsh` and a `README.md`. |
| **Chinese candidates & thresholds** | Picks the first candidate matching “>= 50 CJK chars and >= 40% Chinese ratio after stripping code”; otherwise skips and reports. |
| **Environment variables** | `DSH_HOME` (default `%USERPROFILE%\.dsh`) and `DSH_PROFILE_DIR` (default `$DSH_HOME/profiles/desktop`) control scan and backup paths. |
| **Backup & restore** | Copies original locale files to `$DSH_HOME/localization-backup/<package>/locale/` before the first write; `--restore` overwrites them back from backups. |
| **UI cache** | DSH caches detail documents by `(package, version, language)`; restart DSH or reload the UI after running. |

### Verified Test Summary

Checks run before publication on 2026-12-25:

- **Node self-tests**: `node --test tests/localizer.test.mjs` — **2 / 2 passed**: with a fixture plugin in a temporary DSH home, `--dry-run` reports one pending injection without writing; a real run writes `meta.detail = "README.zh.md"` into both `zh.json` and `en.json` and backs up originals; a repeat run reports “already at target: 1”; `--restore` removes `meta.detail`. A plugin with only an English README is counted as “missing qualified Chinese doc: 1” and its locale file stays untouched.
- **JavaScript syntax**: all 23 `.js` / `.mjs` files in the repository (19 root `.js` + 3 root `.mjs` + 1 test `.mjs`) pass `node --check`.
- **Historical live data**: `docs/REPORT.zh-CN.md` records 24/24 detail pages, 33/33 skill descriptions and 52 valid `meta.detail` entries from the original environment; not re-run for this release.

Full record in [docs/TESTING.md](docs/TESTING.md).

### 系统要求 / Requirements

- **OS**: Windows 10 / Windows 11 (the scripts are pure Node.js and also run on macOS / Linux, but were only verified on Windows)
- **Runtime**: Node.js 18+
- **DSH**: DeepSeek Harness desktop installed with a profile (default `%USERPROFILE%\.dsh\profiles\desktop`); restart DSH after running to see UI changes
- **Permissions**: read/write access to `DSH_HOME`, the profile `node_modules` and `$DSH_HOME/localization-backup/`
- **Network**: none needed; everything runs locally

### Installation

This is a script toolkit, not a DSH plugin — no `dsh plugin add` and no `npm install` (zero third-party dependencies).

#### Option A — Clone or download the source

```powershell
git clone https://github.com/qiqi0126/dsh-zh-localization.git
cd dsh-zh-localization
```

Or download `dsh-zh-localization-v1.0.0.zip` from [Releases](https://github.com/qiqi0126/dsh-zh-localization/releases/latest), verify it against `SHA256SUMS-dsh-zh-localization.txt` and extract.

#### Option B — Preview, then run

```powershell
# 1. Preview first: report only, no writes
node .\dsh-zh-localizer.js --dry-run

# 2. Run: write meta.detail and back up originals
node .\dsh-zh-localizer.js

# 3. Restart DeepSeek Harness (or reload the UI) to see Chinese detail pages
```

#### Option C — Custom DSH location or rollback

```powershell
# Non-default location
$env:DSH_HOME = "D:\path\to\.dsh"
$env:DSH_PROFILE_DIR = "D:\path\to\.dsh\profiles\desktop"
node .\dsh-zh-localizer.js --dry-run

# Restore all locale files from backups
node .\dsh-zh-localizer.js --restore

# Self-tests (temporary DSH home; never touches a real install)
node --test .\tests\localizer.test.mjs
```

### Quick Start

#### What `dsh-zh-localizer.js` does

```text
DSH_HOME (default %USERPROFILE%\.dsh)
  └─ profiles/desktop/node_modules
        └─ <plugin package>/
             ├─ cordis.patch.yml or package.json#dsh   ← DSH plugin detection
             ├─ README.md                              ← packages without README are skipped
             ├─ README.zh.md / README.zh-CN.md / docs/DETAIL.md ...  ← Chinese candidates
             └─ locale/zh.json, en.json                ← receives meta.detail

dsh-zh-localizer.js
  ├─ scans node_modules (including @scope)
  ├─ picks a qualified Chinese doc: >= 50 CJK chars and >= 40% Chinese ratio after stripping code
  ├─ backs up originals to $DSH_HOME/localization-backup/<package>/locale/ before first write
  ├─ only adds/updates meta.detail; never overwrites title / description
  └─ supports --dry-run / --restore
```

#### Typical output meaning

| Output category | Meaning | Writes files? |
| --- | --- | --- |
| pending / injected | Qualified Chinese doc found and `meta.detail` written (or would be) | yes (no under `--dry-run`) |
| already at target | Both locales already point `meta.detail` at the target doc | no |
| missing qualified Chinese doc (skipped) | No candidate passing the gate, or missing `README.md` / plugin marker | no |
| `--restore` | Restores locale files from `$DSH_HOME/localization-backup` | yes (restore) |

### Command Overview

| Category | Command | Purpose |
| --- | --- | --- |
| Preview | `node dsh-zh-localizer.js --dry-run` | Report plugins that would be injected; no writes |
| Run | `node dsh-zh-localizer.js` | Additively write `meta.detail` after backing up |
| Restore | `node dsh-zh-localizer.js --restore` | Restore all locale files from backups |
| Tests | `node --test tests/localizer.test.mjs` | 2 `node:test` self-tests |
| Syntax | `node check-syntax.js` | Syntax-check repository scripts |
| Audits | `node audit-*.js`, `node scan-*.js`, `node check-zh-docs.js`, `node check-detail-targets.js` | Read-only audit of locales / skills / commands / doc ratio |
| Verify | `node verify-all.mjs`, `node verify-detail.mjs`, `node verify-host-path.mjs` | Batch-verify localization results and Host paths |
| npm scripts | `npm test`, `npm run dry-run` | Same as self-tests and preview |

### Architecture Overview

```text
dsh-zh-localizer.js (main tool, CommonJS)
  ├─ locate: $DSH_PROFILE_DIR/node_modules, $DSH_HOME/localization-backup
  ├─ scan: top-level and @scope packages; read cordis.patch.yml / package.json#dsh
  ├─ choose doc: try 9 candidate names; require CJK count and ratio thresholds
  ├─ backup: copy zh.json / en.json to the backup directory before first write
  ├─ write: change meta.detail only; keep other fields and JSON structure
  └─ restore: --restore overwrites originals from backups

Audit and verification scripts (read-only)
  ├─ locale completeness / untranslated entries / README Chinese ratio / skills / slash commands
  ├─ meta.detail target existence / JS syntax / Host document-selection path
  └─ verify-*.mjs summary checks

tests/localizer.test.mjs (node:test + temporary DSH home)
```

- **Main tool**: `dsh-zh-localizer.js`, with only `--dry-run` and `--restore` switches; all paths come from `DSH_HOME` / `DSH_PROFILE_DIR`.
- **Audit and verification scripts**: 22 helper scripts that print reports or summary checks and never edit locale files; `inject-detail*.js` are one-off helpers from the original environment.
- **Docs**: `docs/REPORT.zh-CN.md` is the historical report; `docs/ARCHITECTURE.md` and `docs/TESTING.md` describe the current design and verification.
- See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for details.

### Security & Reliability

- **Additive only**: the main tool only touches `meta.detail` in `locale/zh.json` and `locale/en.json`; it never edits `title`, `description`, READMEs, plugin code or `package.json`.
- **Backup before write**: writing only proceeds after a successful backup; `--restore` offers batch rollback.
- **Preview first**: always run `--dry-run` to review targeted plugins and skipped packages.
- **Self-tests never touch real installs**: `tests/localizer.test.mjs` runs entirely in a temporary DSH home.
- **Zero network, zero dependencies**: scripts use only Node built-ins — no network, no uploads.
- **Privacy boundary**: the repository contains no real DSH profile, plugin locale files, personal paths or backup directories; personal paths in `docs/REPORT.zh-CN.md` were replaced with environment variables and placeholders.

### Repository Layout

```text
dsh-zh-localization/
├── dsh-zh-localizer.js        # main tool: meta.detail injection, --dry-run, --restore
├── audit-commands.js / audit-commands2.js / audit-plugin-ui-strings.js
├── audit-skills.js / audit-ui-packages.js
├── check-detail-targets.js / check-syntax.js / check-zh-docs.js
├── extract-ui-strings.js / find-enum-outputs.js / find-enums.js / find-enums2.js
├── inject-detail.js / inject-detail-en.js / inject-detail-rest.js
├── scan-locale.js / scan-readme-ratio.js / scan-untranslated.js
├── verify-all.mjs / verify-detail.mjs / verify-host-path.mjs
├── tests/
│   └── localizer.test.mjs     # 2 node:test self-tests (temporary DSH home)
├── docs/
│   ├── ARCHITECTURE.md        # architecture and key decisions (bilingual)
│   ├── TESTING.md             # testing guide (bilingual)
│   ├── FAQ.md                 # FAQ (bilingual)
│   └── REPORT.zh-CN.md        # original-environment localization report (historical)
├── assets/icon.png            # 512×512 project icon
├── package.json               # metadata, scripts.test / scripts.dry-run
├── README.md                  # This file (bilingual)
├── CHANGELOG.md / CONTRIBUTING.md / SECURITY.md / AGENTS.md
├── LICENSE                    # MIT License
└── .github/                   # CI workflow, issue and PR templates
```

### Documentation Index

| Document | Contents | Language |
| --- | --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | main flow, candidate thresholds, backup/restore and audits | 中文 + English |
| [docs/TESTING.md](docs/TESTING.md) | 2 self-tests, 23-script syntax check and historical boundary | 中文 + English |
| [docs/FAQ.md](docs/FAQ.md) | UI unchanged, skip reasons, upgrade loss, preview and rollback | 中文 + English |
| [docs/REPORT.zh-CN.md](docs/REPORT.zh-CN.md) | original-environment localization report (historical, redacted) | 简体中文 |
| [CHANGELOG.md](CHANGELOG.md) | version history and verification results | 中文 + English |
| [CONTRIBUTING.md](CONTRIBUTING.md) | contribution flow and conventions | 中文 + English |
| [SECURITY.md](SECURITY.md) | write scope, backups and reporting | 中文 + English |
| [AGENTS.md](AGENTS.md) | repository conventions for AI coding agents | 中文 + English |
| [LICENSE](LICENSE) | MIT License | English |

### Development & Testing

```powershell
# 2 self-tests (temporary DSH home)
node --test tests\localizer.test.mjs

# Syntax-check every script in the repo (23 .js / .mjs)
node check-syntax.js

# Preview (no writes)
node dsh-zh-localizer.js --dry-run
```

- **CI**: `.github/workflows/ci.yml` runs `node --check` on all `.js` / `.mjs` files and `node --test tests/localizer.test.mjs` on `ubuntu-latest`.
- **Editing conventions**: when changing main-tool behavior or thresholds, update README, `docs/ARCHITECTURE.md` and `docs/TESTING.md` together; keep zero third-party dependencies and Node 18+ compatibility; keep Chinese and English docs in sync.

### Known Limitations

- **Restart required**: DSH caches detail documents by `(package, version, language)`; changes are invisible until DSH restarts or the UI reloads.
- **Lost on plugin upgrade**: upgrading a plugin replaces its package directory and `meta.detail`; re-run `node dsh-zh-localizer.js` and restart DSH.
- **Detail-page body only**: the main tool does not translate UI buttons, skill bodies or command descriptions; audits only report them.
- **The Chinese quality gate may skip plugins**: packages without `README.md`, without a plugin marker, or with fewer than 50 CJK characters / below 40% Chinese ratio are skipped.
- **`inject-detail*.js` are one-off helpers**: written for a specific plugin list in the original environment and kept for the record; read the code and confirm targets before running.
- **Historical numbers were not re-run**: the 24/24, 33/33 and 52 entries in `docs/REPORT.zh-CN.md` are original-environment results and were not re-verified for this release.
- **JSON is re-serialized**: writing `meta.detail` rewrites locale JSON in standard two-space formatting; field values stay the same but whitespace may change (originals are backed up).

### Contributing & Feedback

Issues and Pull Requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and [AGENTS.md](AGENTS.md) first, keep Chinese and English docs in sync, and include Node version, DSH version, commands run and redacted output. Never paste real profile paths, locale backups or private plugin contents into an issue. Report security issues through GitHub private vulnerability reporting.

### License

Released under the [MIT License](LICENSE). Copyright © 2026 qiqi0126.

### Disclaimer

This tool writes the `meta.detail` field in `locale/zh.json` and `locale/en.json` of installed DSH plugins and creates backup files; despite additive writes and reversible backups, it can be affected by DSH version, plugin directory structure or JSON formatting differences. Users should back up important data and preview in a test environment first. The authors accept no liability for loss caused by plugin upgrades, configuration changes, unrefreshed caches or misuse of the one-off helpers.

---

## 更多项目 · More Projects

**qiqi0126** 持续发布 DeepSeek Harness 插件、Windows 桌面自动化、Agent 技能与独立游戏。浏览全部项目与中英双语介绍：[github.com/qiqi0126](https://github.com/qiqi0126)

**qiqi0126** keeps shipping DeepSeek Harness plugins, Windows desktop automation, agent skills and indie games. Browse every project with bilingual docs at [github.com/qiqi0126](https://github.com/qiqi0126).
