import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const HOOK = 'plugins/quy-trinh/hooks/check-branch-name.mjs';

function runHook(payload) {
  return spawnSync('node', [HOOK], { input: JSON.stringify(payload), encoding: 'utf8' });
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

test('không có lệnh thì cho qua', () => {
  assert.equal(runHook({ tool_input: {} }).status, 0);
});

test('bị chặn thì stderr chỉ cách đặt tên có TF-<id>, không trỏ tới file riêng của TaskFlow', () => {
  const r = runHook({ tool_input: { command: 'git checkout -b feature/dat-phong' } });
  assert.match(r.stderr, /TF-<id>/);
  assert.match(r.stderr, /\/quy-trinh:plan/);
  assert.doesNotMatch(r.stderr, /branch-name\.ts/);
});
