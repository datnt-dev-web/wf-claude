import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { makeRepo } from '../helpers/repo.mjs';
import { findRepoRoot, loadConfig } from '../../plugins/quy-trinh/scripts/soat-ac.mjs';

const VALID = {
  taskflowProjectId: 3,
  taskflowProjectName: 'Dự án mẫu',
  baseBranch: 'develop',
  automatedChecks: ['API', 'Unit'],
  testFiles: [{ glob: 'tests/**/*.test.mjs', todo: "test.todo('{name}');" }],
  commands: { test: 'npm test' },
};

function repoWith(config) {
  return makeRepo({ '.claude/quy-trinh.json': JSON.stringify(config) });
}

test('cấu hình hợp lệ thì đọc ra đủ trường', () => {
  const config = loadConfig(repoWith(VALID));
  assert.deepEqual(config.automatedChecks, ['API', 'Unit']);
  assert.equal(config.baseBranch, 'develop');
});

test('thiếu testFiles thì báo đúng tên trường', () => {
  const { testFiles, ...rest } = VALID;
  assert.throws(() => loadConfig(repoWith(rest)), { name: 'ConfigError', message: /testFiles/ });
});

test('todo không có {name} thì báo lỗi', () => {
  const config = { ...VALID, testFiles: [{ glob: 'tests/**/*.test.mjs', todo: 'test.todo();' }] };
  assert.throws(() => loadConfig(repoWith(config)), { name: 'ConfigError', message: /\{name\}/ });
});

test('taskflowProjectId phải là số nguyên dương', () => {
  assert.throws(() => loadConfig(repoWith({ ...VALID, taskflowProjectId: 0 })), {
    name: 'ConfigError',
    message: /taskflowProjectId/,
  });
});

test('thiếu commands.test thì báo lỗi', () => {
  assert.throws(() => loadConfig(repoWith({ ...VALID, commands: {} })), {
    name: 'ConfigError',
    message: /commands\.test/,
  });
});

test('JSON hỏng thì báo lỗi cấu hình', () => {
  const root = makeRepo({ '.claude/quy-trinh.json': '{ hỏng' });
  assert.throws(() => loadConfig(root), { name: 'ConfigError', message: /quy-trinh\.json/ });
});

test('chạy từ thư mục con vẫn tìm được gốc repo', () => {
  const root = repoWith(VALID);
  const sub = join(root, 'backend', 'src');
  mkdirSync(sub, { recursive: true });
  assert.equal(findRepoRoot(sub), root);
});

test('không có cấu hình thì bảo chạy khoi-tao', () => {
  const root = makeRepo({ 'README.md': '# x' });
  assert.throws(() => findRepoRoot(root), { name: 'ConfigError', message: /quy-trinh:khoi-tao/ });
});

test('thiếu tên dự án TaskFlow thì báo lỗi: tên dùng để chắc MCP đang trỏ đúng dự án', () => {
  const { taskflowProjectName, ...rest } = VALID;
  assert.throws(() => loadConfig(repoWith(rest)), { name: 'ConfigError', message: /taskflowProjectName/ });
  assert.throws(() => loadConfig(repoWith({ ...VALID, taskflowProjectName: '  ' })), { name: 'ConfigError', message: /taskflowProjectName/ });
});
