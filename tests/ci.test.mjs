import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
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

test('chạy cả khi push vào nhánh gốc; các bước đọc tiêu đề PR chỉ chạy với PR', () => {
  assert.match(yml, /^  push:\r?\n    branches: \[__BASE_BRANCH__\]/m);
  for (const [i, line] of lines.entries()) {
    if (!line.includes('PR_TITLE: ')) continue;
    assert.ok(lines.slice(i - 3, i).some((l) => l.trim() === "if: github.event_name == 'pull_request'"), `dòng ${i + 1}`);
  }
});

test('bước chốt CN: lấy mã CN từ tiêu đề PR của story, bỏ qua PR khác', (t) => {
  const start = lines.findIndex((line) => line.includes('Chốt CN của PR'));
  const run = lines.findIndex((line, i) => i > start && line.trim() === 'run: |');
  const end = lines.findIndex((line, i) => i > run && line.trim() === '');
  const script = lines.slice(run + 1, end).join('\n').replace('node scripts/quy-trinh/soat-ac.mjs', 'echo');
  const bash = (title) => spawnSync('bash', ['-s'], { input: `PR_TITLE='${title}'\n${script}\n`, encoding: 'utf8' });
  if (bash('x').error) return t.skip('máy không có bash');
  assert.equal(bash('TF-202: CN-02 Đặt phòng (TF-211)').stdout.trim(), '--chot CN-02');
  for (const title of ['TF-310: Tài liệu đợt 1', 'TF-5: sửa lỗi CN-02']) assert.match(bash(title).stdout, /bỏ qua/);
});

test('hướng dẫn chặn deploy nêu job kiem-tra và needs', () => {
  const md = readFileSync('plugins/quy-trinh/ci/chan-deploy.md', 'utf8');
  assert.match(md, /kiem-tra:/);
  assert.match(md, /needs: kiem-tra/);
  assert.match(md, /soat-ac\.mjs/);
});
