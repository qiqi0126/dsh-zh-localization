# 测试说明 · Testing

## 简体中文

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| Node 自测 | `node --test tests/localizer.test.mjs` | **2 / 2 通过** |
| JavaScript 语法 | 对全部 `.js` / `.mjs` 运行 `node --check`（23 个文件） | 全部通过 |
| 原环境实测记录 | 见 `docs/REPORT.zh-CN.md` | 详情页 24/24、技能描述 33/33、`meta.detail` 52 条全部有效（历史记录，本次未重跑） |

自测使用临时 DSH home，不触碰真实安装：

1. 构造带 `cordis.patch.yml`、`README.md`、`README.zh.md`（满足中文阈值）与 `locale/zh.json` / `en.json` 的临时插件：
   `--dry-run` 报告将注入 1 个但不写文件；正式运行后两个 locale 均写入 `meta.detail = "README.zh.md"`，原文件备份到 `localization-backup`；再次运行报告「已是目标（无需改动）：1」；`--restore` 后 `meta.detail` 被移除。
2. 只有英文 README 的插件被计入「缺合格中文文档（跳过）：1」，locale 文件保持不变。

## English

| Check | Command | Result |
| --- | --- | --- |
| Node self-test | `node --test tests/localizer.test.mjs` | **2 / 2 passed** |
| JavaScript syntax | `node --check` on all `.js` / `.mjs` files (23 files) | all passed |
| Original-environment record | see `docs/REPORT.zh-CN.md` | 24/24 detail pages, 33/33 skill descriptions, 52 `meta.detail` entries valid (historical record, not re-run here) |

The self-tests use a temporary DSH home and never touch a real installation: (1) a fixture plugin with `cordis.patch.yml`, `README.md`, a qualified `README.zh.md` and `locale/zh.json` / `en.json` — `--dry-run` reports one pending injection without writing; the real run writes `meta.detail = "README.zh.md"` into both locale files and backs up originals; a repeat run reports “already at target: 1”; `--restore` removes `meta.detail`. (2) A plugin with only an English README is counted as “missing qualified Chinese doc: 1” and its locale file remains untouched.
