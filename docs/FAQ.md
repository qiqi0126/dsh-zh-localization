# 常见问题 · FAQ

## 简体中文

**Q：运行后界面还是英文？**
A：DSH 客户端会按 `(包名, 版本, 语言)` 缓存已加载的详情文档，重启 DeepSeek Harness（或重新加载界面）后才能看到变化。

**Q：会不会把现有翻译改坏？**
A：主工具只在 `locale/zh.json` 与 `en.json` 的 `meta` 中新增/更新 `detail` 字段，不修改 `title`、`description`，不改 README 和代码。首次修改前会备份原文件，`--restore` 可恢复。

**Q：为什么某个插件被跳过？**
A：该包没有 `README.md`、没有 `cordis.patch.yml` / `package.json#dsh`，或没有满足「≥50 个中文字符且中文占比 ≥40%」的中文文档（支持 `README.zh.md`、`README.zh-CN.md`、`docs/DETAIL.md` 等候选名）。脚本会列出被跳过的包名，不修改它们。

**Q：插件升级后中文详情消失？**
A：npm / pnpm 升级会覆盖包目录，`meta.detail` 随之丢失。升级后重新运行 `node dsh-zh-localizer.js` 即可（幂等），再重启 DSH。

**Q：怎么只预演或一键回滚？**
A：`node dsh-zh-localizer.js --dry-run` 只报告不改文件；`node dsh-zh-localizer.js --restore` 从 `$DSH_HOME/localization-backup` 恢复所有备份的 locale 文件。

**Q：路径不是默认的 `~/.dsh` 怎么办？**
A：设置环境变量 `DSH_HOME` 或 `DSH_PROFILE_DIR` 指向实际目录即可；所有脚本都从环境变量解析路径。

**Q：`inject-detail*.js` 这些脚本可以直接跑吗？**
A：它们是原环境中针对特定插件列表的一次性辅助注入脚本，仓库保留仅为完整记录。主流程请使用 `dsh-zh-localizer.js`；运行其它脚本前先阅读代码并确认目标。

## English

**Q: The UI is still English after running it.**
A: The DSH client caches loaded detail documents by `(package, version, language)`. Restart DeepSeek Harness (or reload the UI) to see the change.

**Q: Can it break existing translations?**
A: The main tool only adds or updates the `detail` field under `meta` in `locale/zh.json` and `en.json`; it never edits `title`, `description`, READMEs or code. Originals are backed up before the first write and `--restore` brings them back.

**Q: Why was a plugin skipped?**
A: It lacks `README.md`, lacks `cordis.patch.yml` / `package.json#dsh`, or has no Chinese document passing the “>= 50 CJK characters and >= 40% Chinese ratio” gate (candidates include `README.zh.md`, `README.zh-CN.md`, `docs/DETAIL.md`, ...). Skipped packages are listed by name and left untouched.

**Q: Chinese details disappear after a plugin upgrade.**
A: npm / pnpm upgrades replace the package directory and lose `meta.detail`. Re-run `node dsh-zh-localizer.js` after upgrading (idempotent), then restart DSH.

**Q: How do I preview or roll back?**
A: `node dsh-zh-localizer.js --dry-run` reports without writing; `node dsh-zh-localizer.js --restore` restores every backed-up locale file from `$DSH_HOME/localization-backup`.

**Q: My DSH home is not the default `~/.dsh`.**
A: Set `DSH_HOME` or `DSH_PROFILE_DIR` to the actual location; every script resolves paths from these environment variables.

**Q: Can I run the `inject-detail*.js` helpers directly?**
A: They are one-off injection helpers for a specific plugin list from the original environment and are kept only for completeness. Use `dsh-zh-localizer.js` for the main flow; read any other script before running it.
