import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseYcTable } from '../plugins/quy-trinh/scripts/soat-ac.mjs';

const SCRIPT = 'tests/fixture/tao-du-an-thu.mjs';

function create(...flags) {
  const dir = join(mkdtempSync(join(tmpdir(), 'qt-thu-')), 'du-an');
  const r = spawnSync('node', [SCRIPT, dir, '--project', '7', ...flags], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return dir;
}

test('dự án thử đã khởi tạo: đủ file, có origin/develop, soát AC chạy được', () => {
  const dir = create();
  for (const file of [
    'package.json',
    'src/bookings.mjs',
    'CLAUDE.md',
    'docs/wiki.md',
    'docs/code.md',
    'docs/chuc-nang/CN-02-dat-phong/spec.md',
    '.claude/settings.json',
    '.claude/quy-trinh.json',
    'scripts/quy-trinh/soat-ac.mjs',
  ]) {
    assert.ok(existsSync(join(dir, file)), `thiếu ${file}`);
  }
  assert.equal(spawnSync('git', ['-C', dir, 'rev-parse', 'origin/develop']).status, 0);
  assert.equal(JSON.parse(readFileSync(join(dir, '.claude/quy-trinh.json'), 'utf8')).taskflowProjectId, 7);
  assert.match(readFileSync(join(dir, 'docs/wiki.md'), 'utf8'), /^> Chế độ: Thật$/m);
  assert.match(readFileSync(join(dir, 'CLAUDE.md'), 'utf8'), /Khi dùng superpowers trong dự án này/);
  assert.match(readFileSync(join(dir, '.gitignore'), 'utf8'), /^graphify-out\/$/m);
  const wiki = readFileSync(join(dir, 'docs/wiki.md'), 'utf8');
  assert.deepEqual(parseYcTable(wiki).map((r) => `${r.code} ${r.status}`), ['YC-01 active', 'YC-02 active', 'YC-03 active', 'YC-04 active']);
  assert.ok(wiki.includes('| Nguồn | Trạng thái |'));

  const soat = spawnSync('node', ['scripts/quy-trinh/soat-ac.mjs'], { cwd: dir, encoding: 'utf8' });
  assert.equal(soat.status, 0, soat.stderr);
  assert.equal(soat.stdout.trim(), 'Soát AC: không có CN nào có plan.md');
  // Bảng AC của spec mẫu đọc được: soát đích danh thì ra 3 dòng THIẾU (AC-01..AC-03 là API, AC-04 là Màn)
  const named = spawnSync('node', ['scripts/quy-trinh/soat-ac.mjs', 'CN-02'], { cwd: dir, encoding: 'utf8' });
  assert.equal(named.status, 1);
  assert.match(named.stdout, /Soát AC: 1 CN, 3 lỗi/);

  const npmTest = spawnSync('npm', ['test'], { cwd: dir, encoding: 'utf8', shell: true });
  assert.equal(npmTest.status, 0, npmTest.stdout + npmTest.stderr);
});

test('--demo: cờ chế độ là Demo, AC không phải Chính ghi Không (Demo)', () => {
  const dir = create('--demo');
  assert.match(readFileSync(join(dir, 'docs/wiki.md'), 'utf8'), /^> Chế độ: Demo$/m);
  const named = spawnSync('node', ['scripts/quy-trinh/soat-ac.mjs', 'CN-02'], { cwd: dir, encoding: 'utf8' });
  assert.match(named.stdout, /Soát AC: 1 CN, 1 lỗi/);
});

test('--chua-khoi-tao: không có cấu hình, docs và mục quy trình trong CLAUDE.md', () => {
  const dir = create('--chua-khoi-tao');
  for (const file of ['.claude/quy-trinh.json', 'scripts/quy-trinh/soat-ac.mjs', 'docs']) {
    assert.ok(!existsSync(join(dir, file)), `không được có ${file}`);
  }
  assert.ok(existsSync(join(dir, '.claude/settings.json')));
  assert.doesNotMatch(readFileSync(join(dir, 'CLAUDE.md'), 'utf8'), /quy-trinh/);
  assert.doesNotMatch(readFileSync(join(dir, '.gitignore'), 'utf8'), /graphify-out/);
});

test('thiếu --project thì thoát 2', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'qt-thu-')), 'du-an');
  assert.equal(spawnSync('node', [SCRIPT, dir]).status, 2);
});

test('--da-merge: CN-02 đã có code, test thật, plan.md trên origin/develop; soát chặt đạt', () => {
  const dir = create('--da-merge');
  const onDevelop = (path) => spawnSync('git', ['-C', dir, 'cat-file', '-e', `origin/develop:${path}`]).status === 0;
  assert.ok(onDevelop('docs/chuc-nang/CN-02-dat-phong/plan.md'));
  assert.ok(onDevelop('tests/bookings.test.mjs'));
  const spec = readFileSync(join(dir, 'docs/chuc-nang/CN-02-dat-phong/spec.md'), 'utf8');
  assert.match(spec, /^> Story: TF-9200 /m);
  assert.match(spec, /\| AC-02 \|.*\| API \| Pass \(14-12-2026\) \|$/m);
  assert.match(readFileSync(join(dir, 'docs/wiki.md'), 'utf8'), /\| CN-02 \|.*\| TF-9200 \|$/m);
  assert.match(readFileSync(join(dir, 'docs/chuc-nang/CN-02-dat-phong/plan.md'), 'utf8'), /^## Phase 1 · TF-9201 · /m);

  const soat = spawnSync('node', ['scripts/quy-trinh/soat-ac.mjs'], { cwd: dir, encoding: 'utf8' });
  assert.equal(soat.status, 0, soat.stdout);
  assert.match(soat.stdout, /Soát AC: 1 CN, đạt/);
  // node --test lồng trong node --test báo kết quả qua tiến trình cha (NODE_TEST_CONTEXT), không ra stdout
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const npmTest = spawnSync('npm', ['test'], { cwd: dir, encoding: 'utf8', shell: true, env });
  assert.equal(npmTest.status, 0, npmTest.stdout + npmTest.stderr);
  assert.match(npmTest.stdout, /✔ CN-02\/AC-02/);
});
