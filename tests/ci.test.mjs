import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeRepo } from './helpers/repo.mjs';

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

// Lấy đoạn run của bước chốt CN, thay lệnh soát bằng echo để xem nó định chốt CN nào
function chotScript() {
  const start = lines.findIndex((line) => line.includes('Chốt CN của PR'));
  const run = lines.findIndex((line, i) => i > start && line.trim() === 'run: |');
  const end = lines.findIndex((line, i) => i > run && line.trim() === '');
  return lines.slice(run + 1, end).join('\n').replace('node scripts/quy-trinh/soat-ac.mjs', 'echo');
}

/** Repo có commit gộp như GitHub checkout cho PR: HEAD^1 là nhánh gốc, HEAD là bản đã gộp `changed` */
function prRepo(changed) {
  const dir = makeRepo({
    'docs/chuc-nang/CN-02-dat-phong/spec.md': 'cũ',
    'docs/chuc-nang/CN-02-dat-phong/plan.md': '# plan',
    'docs/chuc-nang/CN-03-duyet/spec.md': 'cũ',
    'src/a.mjs': 'cũ',
  });
  const git = (...args) => {
    const r = spawnSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  };
  git('init', '-q', '-b', 'develop');
  git('add', '-A');
  git('commit', '-q', '-m', 'gốc');
  git('switch', '-q', '-c', 'pr');
  for (const file of changed) writeFileSync(join(dir, file), 'mới');
  git('commit', '-q', '-am', 'sửa');
  git('switch', '-q', 'develop');
  git('merge', '-q', '--no-ff', '-m', 'gộp', 'pr');
  return dir;
}

test('bước chốt CN: chốt CN ở tiêu đề PR và CN có spec bị sửa mà đã có plan', (t) => {
  if (spawnSync('bash', ['-c', 'true']).error) return t.skip('máy không có bash');
  const SPEC_02 = 'docs/chuc-nang/CN-02-dat-phong/spec.md';
  const SPEC_03 = 'docs/chuc-nang/CN-03-duyet/spec.md';
  const chot = (title, changed) => {
    const r = spawnSync('bash', ['-e', '-s'], { cwd: prRepo(changed), input: `PR_TITLE='${title}'\n${chotScript()}\n`, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  assert.equal(chot('TF-202: CN-02 Đặt phòng (TF-211)', [SPEC_02]), '--chot CN-02', 'PR của story, không chốt hai lần');
  assert.equal(chot('TF-5: sửa lỗi trùng giờ', [SPEC_02, 'src/a.mjs']), '--chot CN-02', 'PR làn Vừa có sửa AC');
  assert.match(chot('TF-5: sửa lỗi CN-02', ['src/a.mjs']), /bỏ qua/, 'PR làn Nhỏ');
  assert.match(chot('TF-310: Tài liệu đợt 1', [SPEC_03]), /bỏ qua/, 'PR tài liệu của CN chưa làm');
});

test('sửa tiêu đề PR thì CI chạy lại; checkout đủ sâu để so với nhánh gốc', () => {
  assert.match(yml, /types: \[opened, synchronize, reopened, edited\]/);
  assert.match(yml, /fetch-depth: 2/);
});

test('hướng dẫn chặn deploy nêu job kiem-tra và needs', () => {
  const md = readFileSync('plugins/quy-trinh/ci/chan-deploy.md', 'utf8');
  assert.match(md, /kiem-tra:/);
  assert.match(md, /needs: kiem-tra/);
  assert.match(md, /soat-ac\.mjs/);
});
