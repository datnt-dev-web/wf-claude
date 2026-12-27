import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { makeRepo } from './helpers/repo.mjs';

const HOOK = 'plugins/quy-trinh/hooks/check-branch-name.mjs';

const project = makeRepo({ '.claude/quy-trinh.json': '{}' });
const other = makeRepo({ 'README.md': '# x' });
mkdirSync(join(project, 'sub'));

function runHook(payload, cwd = project) {
  return spawnSync('node', [HOOK], { input: JSON.stringify({ cwd, ...payload }), encoding: 'utf8' });
}

const CASES = [
  ['git checkout -b feature/dat-phong', 2],
  ['git checkout -b feature/TF-12-dat-phong', 0],
  ['git switch -c bugfix/TF-3', 0],
  ['git -C sub checkout -b x', 2],
  ['git branch -m old new', 2],
  ['git branch -d old', 0],
  ['git worktree add -b x ../w', 2],
  ['npm test && git checkout -b y', 2],
  ['echo hi', 0],
];

for (const [command, expected] of CASES) {
  test(`${command} → thoát ${expected}`, () => {
    assert.equal(runHook({ tool_input: { command } }).status, expected);
  });
}

// Plugin cài mức người dùng thì hook chạy ở mọi repo, nên chỉ kiểm repo đã khởi tạo quy trình
const SCOPE = [
  ['repo chưa khởi tạo', other, 'git switch -c feat/x', 0],
  ['thư mục con của dự án', join(project, 'sub'), 'git switch -c feat/x', 2],
  ['đứng ngoài, -C trỏ vào dự án', other, `git -C "${project}" switch -c feat/x`, 2],
  ['đứng trong dự án, -C trỏ ra ngoài', project, `git -C "${other}" switch -c feat/x`, 0],
  ['đứng ngoài, cd vào dự án rồi tạo', other, `cd "${project}" && git switch -c feat/x`, 2],
  ['đứng trong dự án, cd ra ngoài rồi tạo', project, `cd "${other}" && git switch -c feat/x`, 0],
];
for (const [label, cwd, command, expected] of SCOPE) {
  test(`phạm vi: ${label} → thoát ${expected}`, () => {
    assert.equal(runHook({ tool_input: { command } }, cwd).status, expected);
  });
}

test('phạm vi: đường dẫn kiểu Git Bash (/c/…) trên Windows', { skip: process.platform !== 'win32' }, () => {
  const posix = project.replace(/^([A-Za-z]):/, (_, d) => `/${d.toLowerCase()}`).replace(/\\/g, '/');
  assert.equal(runHook({ tool_input: { command: `cd ${posix} && git switch -c feat/x` } }, other).status, 2);
});

test('không có lệnh thì cho qua', () => {
  assert.equal(runHook({ tool_input: {} }).status, 0);
});

test('bị chặn thì stderr chỉ cách đặt tên có TF-<id>, không trỏ tới file riêng của TaskFlow', () => {
  const r = runHook({ tool_input: { command: 'git checkout -b feature/dat-phong' } });
  assert.match(r.stderr, /TF-<id>/);
  assert.match(r.stderr, /\/quy-trinh:plan/);
  assert.doesNotMatch(r.stderr, /branch-name\.ts/);
});
