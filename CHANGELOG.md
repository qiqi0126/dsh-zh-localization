# Changelog · 更新日志

All notable changes to **DSH Chinese Localization Toolkit** are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

本项目的重要变更均记录于此，格式参考 Keep a Changelog 与语义化版本。

## [1.0.0] — 2026-12-25

### Added / 新增

- `dsh-zh-localizer.js`：为所有已安装 DSH 插件在 `locale/zh.json` 与 `locale/en.json` 中写入 `meta.detail`，只选满足「≥50 个中文字符且中文占比 ≥40%」的文档（优先级：`README.zh.md` → `README.zh-CN.md` → … → `docs/DETAIL.md`）。
- 自动备份原 locale 文件到 `$DSH_HOME/localization-backup/`，支持 `--dry-run` 预览与 `--restore` 一键恢复；重复运行幂等。
- 中文文档候选、质量阈值、备份机制全部内建；缺合格中文文档的插件只报告、不改动。
- 22 个配套审计/扫描/校验脚本：locale 完整性、未翻译条目、README 中文占比、技能描述与正文语言、斜杠命令英文描述、`meta.detail` 目标存在性、acorn 语法校验等。
- Node 自测使用临时 DSH home 验证注入、备份、幂等与恢复全流程，不触碰真实 DSH 安装。

- `dsh-zh-localizer.js`: writes `meta.detail` into `locale/zh.json` and `locale/en.json` of every installed DSH plugin, selecting only documents with at least 50 CJK characters and >= 40% Chinese ratio (precedence: `README.zh.md` → `README.zh-CN.md` → ... → `docs/DETAIL.md`).
- Backs up original locale files to `$DSH_HOME/localization-backup/`; supports `--dry-run` preview and one-command `--restore`; idempotent on repeat runs.
- Candidate names, quality thresholds and backups are built in; plugins without a qualified Chinese doc are only reported, never modified.
- 22 companion audit/scan/verify scripts: locale completeness, untranslated entries, README Chinese ratio, skill descriptions and body language, English slash-command descriptions, `meta.detail` target existence, acorn syntax checks and more.
- Node self-tests use a temporary DSH home to verify injection, backup, idempotence and restore without touching a real DSH installation.

### Verified / 验证

- Node 自测：**2 / 2 通过**（注入 + 备份 + 幂等 + 恢复；缺中文文档时跳过且不改动）。
- 全部 29 个 JavaScript / MJS 文件通过 `node --check`。
- 原环境实测记录：插件详情页中文化 24/24 生效、技能描述中文 33/33、`meta.detail` 52 条全部指向真实文件（见 `docs/REPORT.zh-CN.md`；本次发布未在真实 profile 上重跑）。

### Documentation / 文档

- 统一为 `local-desktop-control` 风格的中英双语 README 与配套文档；README 图片使用 jsDelivr CDN 地址，避免 `raw.githubusercontent.com` 不可达导致裂图。
- Bilingual README unified with the `local-desktop-control` template; README images use jsDelivr CDN URLs so they load even when `raw.githubusercontent.com` is unreachable.
- Public release sanitized: personal paths, real server credentials, private session logs and backups removed.
