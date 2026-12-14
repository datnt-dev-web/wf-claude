import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const yml = readFileSync('plugins/quy-trinh/ci/kiem-tra-pr.yml', 'utf8');
const lines = yml.split(/\r?\n/);

test('template CI có chỗ để khoi-tao điền nhánh gốc và các lệnh', () => {
  assert.match(yml, /^on:\s*$/m);
  assert.match(yml, /pull_request:/);
  assert.match(yml, /branches: \[__BASE_BRANCH__\]/);
  assert.ok(lines.some((line) => line.trim() === '# __LENH__'), 'thiếu dòng # __LENH__');
  assert.match(yml, /node-version: 24/);
});

test('soát AC chạy sau các lệnh của dự án', () => {
  const lenh = lines.findIndex((line) => line.trim() === '# __LENH__');
  const soat = lines.findIndex((line) => line.includes('node scripts/quy-trinh/soat-ac.mjs'));
  assert.ok(soat > lenh, 'bước soát AC phải đứng sau # __LENH__');
});

test('tiêu đề PR chỉ đi vào lệnh qua biến môi trường, không chèn thẳng vào run', () => {
  const uses = lines.filter((line) => line.includes('github.event.pull_request.title'));
  assert.ok(uses.length > 0);
  for (const line of uses) assert.match(line, /^\s*PR_TITLE: \$\{\{ github\.event\.pull_request\.title \}\}\s*$/);
  assert.match(yml, /"\$PR_TITLE" =~ TF-\[0-9\]\+/);
});

test('hướng dẫn chặn deploy nêu job kiem-tra và needs', () => {
  const md = readFileSync('plugins/quy-trinh/ci/chan-deploy.md', 'utf8');
  assert.match(md, /kiem-tra:/);
  assert.match(md, /needs: kiem-tra/);
  assert.match(md, /soat-ac\.mjs/);
});
