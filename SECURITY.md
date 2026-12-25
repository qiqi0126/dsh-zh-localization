# Security Policy · 安全策略

## 支持范围 / Supported versions

| 版本 / Version | 支持 / Supported |
| --- | --- |
| 1.0.0（最新 / latest） | ✅ |
| 更早版本 / Older versions | ❌ |

## 安全模型 / Security model

主工具只新增 `meta.detail` 字段，不删除或覆盖已有 `title`/`description`，不改代码与 `package.json`；修改前自动备份到 `$DSH_HOME/localization-backup/`，可用 `--restore` 还原。所有脚本只读本机 DSH profile，不发起网络请求。部分历史注入脚本（`inject-detail*.js`）是原环境的一次性辅助脚本，运行前请先阅读代码。

The main tool only adds a `meta.detail` field; it never deletes or overwrites existing `title`/`description` and never edits code or `package.json`. Originals are backed up to `$DSH_HOME/localization-backup/` and can be restored with `--restore`. All scripts operate on the local DSH profile only and make no network requests. Some historical injection helpers (`inject-detail*.js`) are one-off scripts from the original environment — read them before running.

## 报告漏洞 / Reporting a vulnerability

请使用 GitHub 的私密漏洞报告渠道（Security → Report a vulnerability），不要为安全问题开公开 Issue，也不要在 Issue 中粘贴真实凭据、主机地址、会话 ID 或日志。

Please use GitHub private vulnerability reporting (Security → Report a vulnerability). Do not open a public issue for security problems and never paste real credentials, host addresses, session IDs or logs into an issue.

请尽量包含：受影响版本、复现步骤、影响范围、最小化脱敏后的证据，以及你希望的修复方向。

Include the affected version, reproduction steps, impact, minimized redacted evidence and any suggested fix.

## 不在范围内的内容 / Out of scope

- 需要本机已被入侵、管理员权限已丢失或恶意插件已安装才能触发的场景 / Scenarios that require an already-compromised machine, admin access or a malicious plugin
- 社会工程、物理访问或第三方软件（DSH、ToDesk、SSH 服务器、pnpm 等）自身漏洞 / Social engineering, physical access or vulnerabilities in third-party software
- 未按 README 提示配置导致的误操作 / Misuse caused by ignoring README guidance
