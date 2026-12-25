# 架构说明 · Architecture

## 简体中文

`dsh-zh-localization` 是一组围绕 DeepSeek Harness（DSH）插件本地化文件的工具脚本。主工具 `dsh-zh-localizer.js` 只做一件事：为已安装的 DSH 插件在 `locale/zh.json` 与 `locale/en.json` 中写入 `meta.detail`，指向该插件自带的中文文档，让插件详情页显示中文。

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

配套审计脚本：locale 完整性、未翻译条目、README 中文占比、技能描述/正文、
斜杠命令描述、meta.detail 目标存在性、JS 语法与 Host 文档选择路径。
```

### 关键设计

- **只增不改**：仅新增或更新 `meta.detail` 字段；已有 `title`、`description` 等字段原样保留；不修改插件代码、`package.json` 或 README。
- **质量阈值**：中文候选按 `README.zh.md` → `README.zh-CN.md` → `README.zh-cn.md` → `README.zh_CN.md` → `README_zh.md` → `README-zh.md` → `docs/DETAIL.md` → `docs/README.zh.md` → `README.cn.md` 顺序选择；剔除代码块与行内代码后统计中文占比。
- **可逆备份**：首次修改前将 `zh.json` / `en.json` 复制到 `$DSH_HOME/localization-backup/<pkg>/locale/`；`--restore` 按备份覆盖恢复。
- **幂等**：已是目标 `detail` 的包计入 `已是目标（无需改动）`，不重复备份或写入。
- **环境变量驱动**：`DSH_HOME` 与 `DSH_PROFILE_DIR` 决定读取位置，默认 `%USERPROFILE%\.dsh` 与 `%USERPROFILE%\.dsh\profiles\desktop`。
- **只读审计**：其余脚本为只读扫描/报告；`inject-detail*.js` 是原环境的一次性辅助脚本，使用前需阅读代码。

## English

`dsh-zh-localization` is a set of tools around DeepSeek Harness (DSH) plugin localization files. The main tool, `dsh-zh-localizer.js`, does one thing: writes `meta.detail` into `locale/zh.json` and `locale/en.json` of installed DSH plugins so their detail pages render the bundled Chinese document.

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
  ├─ backs up originals to $DSH_HOME/localization-backup/<pkg>/locale/ before first write
  ├─ only adds/updates meta.detail; never overwrites title / description
  └─ supports --dry-run / --restore

Companion audits: locale completeness, untranslated entries, README Chinese ratio,
skill description/body language, slash-command descriptions, meta.detail target
existence, JS syntax and Host document-selection path.
```

Key decisions: additive-only edits (`meta.detail` only); a Chinese-document quality gate (candidate filename precedence plus CJK count and ratio after stripping code); reversible backups under `$DSH_HOME/localization-backup/<pkg>/locale/` with `--restore`; idempotent repeat runs; env-driven locations (`DSH_HOME`, `DSH_PROFILE_DIR`); read-only audits; and historical `inject-detail*.js` helpers documented as one-off scripts to review before running.
