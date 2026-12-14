import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { branchName, slugify } from '../plugins/quy-trinh/scripts/ten-branch.mjs';

const CLI = 'plugins/quy-trinh/scripts/ten-branch.mjs';

// Giá trị mong đợi lấy từ branchName thật của TaskFlow (frontend/src/lib/branch-name.ts), chạy 2026-12-14.
test('khớp branch-name.ts của TaskFlow', () => {
  assert.equal(branchName('feature', 202, 'Đặt phòng theo giờ'), 'feature/TF-202-dat-phong-theo-gio');
  assert.equal(branchName('feature', 202, 'Đặt phòng theo giờ cho nhân viên các phòng ban'), 'feature/TF-202-dat-phong-theo-gio-cho-nhan-vien-ca');
  assert.equal(branchName('bugfix', 7, '!!!'), 'bugfix/TF-7');
  assert.equal(branchName('feature', 15, 'Đổi ĐƯỜNG dẫn API v2'), 'feature/TF-15-doi-duong-dan-api-v2');
  assert.equal(branchName('feature', 1234, 'Tài liệu đợt 1 gồm wiki spec giao việc và kiểm'), 'feature/TF-1234-tai-lieu-dot-1-gom-wiki-spec-giao');
  assert.equal(slugify('Đặt phòng'), 'dat-phong');
});

test('CLI in tên branch, sai tham số thì thoát 2', () => {
  const r = spawnSync('node', [CLI, 'feature', '202', 'Đặt', 'phòng'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), 'feature/TF-202-dat-phong');
  assert.equal(spawnSync('node', [CLI, 'hotfix', '1', 'x']).status, 2);
  assert.equal(spawnSync('node', [CLI, 'feature', 'abc', 'x']).status, 2);
  assert.equal(spawnSync('node', [CLI, 'feature', '12']).status, 2);
});

test('CLI slug: in slug của tên, dùng cho thư mục CN-xx-<slug>', () => {
  const r = spawnSync('node', [CLI, 'slug', 'Duyệt', 'đặt phòng'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, 'duyet-dat-phong\n');
  assert.equal(spawnSync('node', [CLI, 'slug']).status, 2);
  assert.equal(spawnSync('node', [CLI, 'slug', '—']).status, 2);
});
