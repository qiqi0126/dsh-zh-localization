import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const localizer = join(root, 'dsh-zh-localizer.js')

function run(args, env) {
  return spawnSync(process.execPath, [localizer, ...args], { env: { ...process.env, ...env }, encoding: 'utf8' })
}

test('localizer injects meta.detail, backs up locale files, and restores them', () => {
  const home = mkdtempSync(join(tmpdir(), 'dsh-zh-localizer-test-'))
  try {
    const profile = join(home, 'profiles', 'desktop')
    const pkgDir = join(profile, 'node_modules', 'demo-plugin')
    mkdirSync(join(pkgDir, 'locale'), { recursive: true })
    writeFileSync(join(pkgDir, 'cordis.patch.yml'), '- insert: []\n')
    writeFileSync(join(pkgDir, 'README.md'), '# Demo Plugin\n\nEnglish README.\n')
    writeFileSync(join(pkgDir, 'README.zh.md'), '# 演示插件\n\n这是一个用于验证中文化工具的中文说明文档。它包含足够多的中文字符，满足占比与长度阈值要求，应当被工具识别并写入详情指向。\n')
    writeFileSync(join(pkgDir, 'locale', 'zh.json'), JSON.stringify({ meta: { title: '演示插件', description: '演示' } }, null, 2) + '\n')
    writeFileSync(join(pkgDir, 'locale', 'en.json'), JSON.stringify({ meta: { title: 'Demo Plugin', description: 'Demo' } }, null, 2) + '\n')

    const env = { DSH_HOME: home, DSH_PROFILE_DIR: profile }
    const dry = run(['--dry-run'], env)
    assert.equal(dry.status, 0, dry.stderr)
    assert.match(dry.stdout, /将注入：1/)
    assert.equal(JSON.parse(readFileSync(join(pkgDir, 'locale', 'zh.json'), 'utf8')).meta.detail, undefined)

    const applied = run([], env)
    assert.equal(applied.status, 0, applied.stderr)
    assert.match(applied.stdout, /已注入：1/)
    for (const f of ['zh.json', 'en.json']) {
      const data = JSON.parse(readFileSync(join(pkgDir, 'locale', f), 'utf8'))
      assert.equal(data.meta.detail, 'README.zh.md')
      assert.ok(data.meta.title)
    }
    const backup = join(home, 'localization-backup', 'demo-plugin', 'locale', 'zh.json')
    assert.ok(existsSync(backup), 'original locale file should be backed up')

    const again = run([], env)
    assert.equal(again.status, 0, again.stderr)
    assert.match(again.stdout, /已是目标（无需改动）：1/)

    const restored = run(['--restore'], env)
    assert.equal(restored.status, 0, restored.stderr)
    assert.equal(JSON.parse(readFileSync(join(pkgDir, 'locale', 'zh.json'), 'utf8')).meta.detail, undefined)
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

test('localizer skips plugins without a qualified Chinese document', () => {
  const home = mkdtempSync(join(tmpdir(), 'dsh-zh-localizer-test-'))
  try {
    const profile = join(home, 'profiles', 'desktop')
    const pkgDir = join(profile, 'node_modules', 'english-only')
    mkdirSync(join(pkgDir, 'locale'), { recursive: true })
    writeFileSync(join(pkgDir, 'package.json'), JSON.stringify({ name: 'english-only', dsh: {} }))
    writeFileSync(join(pkgDir, 'README.md'), '# English only\n')
    writeFileSync(join(pkgDir, 'locale', 'zh.json'), JSON.stringify({ meta: { title: 'English only' } }) + '\n')
    const res = run([], { DSH_HOME: home, DSH_PROFILE_DIR: profile })
    assert.equal(res.status, 0, res.stderr)
    assert.match(res.stdout, /缺合格中文文档（跳过）：1/)
    assert.equal(JSON.parse(readFileSync(join(pkgDir, 'locale', 'zh.json'), 'utf8')).meta.detail, undefined)
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})