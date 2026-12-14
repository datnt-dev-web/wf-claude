import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { makeRepo } from '../helpers/repo.mjs';
import { VERSION, main } from '../../plugins/quy-trinh/scripts/soat-ac.mjs';

const SCRIPT = resolve('plugins/quy-trinh/scripts/soat-ac.mjs');

const CONFIG = JSON.stringify({
  taskflowProjectId: 3,
  taskflowProjectName: 'Dự án mẫu',
  baseBranch: 'develop',
  automatedChecks: ['API'],
  testFiles: [{ glob: 'tests/**/*.test.mjs', todo: "test.todo('{name}');" }],
  commands: { test: 'npm test' },
});

const table = (rows) =>
  ['## 3. Case nghiệm thu', '| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |', '| --- | --- | --- | --- | --- | --- | --- | --- |', ...rows].join('\n');

const SPEC_02 = table([
  '| AC-01 | Chính | a | b | c | YC-01 | API | |',
  '| AC-02 | Ngoại lệ | a | b | c | BR-01 | API | |',
  '| AC-03 | Quyền | a | b | c | | Chờ TF-305 (API) | |',
  '| AC-04 | Trạng thái | a | b | c | | Không (Demo) | |',
]);
const SPEC_03 = table(['| AC-01 | Chính | a | b | c | YC-02 | API | |']);
const TESTS = ["test.todo('CN-02/AC-01: đặt phòng');", '', "test('CN-02/AC-09: AC đã bỏ', () => {});"].join('\n');

function fixture(extra = {}) {
  return makeRepo({
    '.claude/quy-trinh.json': CONFIG,
    'docs/chuc-nang/CN-02-dat-phong/spec.md': SPEC_02,
    'docs/chuc-nang/CN-02-dat-phong/plan.md': '# plan',
    'docs/chuc-nang/CN-03-duyet/spec.md': SPEC_03,
    'tests/a.test.mjs': TESTS,
    ...extra,
  });
}

function run(argv, cwd) {
  const out = [];
  const err = [];
  const code = main(argv, { out: (s) => out.push(s), err: (s) => err.push(s), cwd });
  return { code, out, err };
}

test('--plan: todo tính là đã phủ; báo THIẾU, THỪA và ghi chú CHỜ', () => {
  const r = run(['--plan'], fixture());
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, [
    'THIẾU     CN-02/AC-02 (API): chưa có test',
    'THỪA      CN-02/AC-09: có test ở tests/a.test.mjs:3 nhưng spec không có AC này',
    'CHỜ       CN-02/AC-03: chờ TF-305 (API)',
    'Soát AC: 1 CN, 2 lỗi',
  ]);
});

test('chế độ chặt: còn todo là lỗi', () => {
  const r = run([], fixture());
  assert.equal(r.code, 1);
  assert.ok(r.out.includes('CÒN TODO  CN-02/AC-01: còn todo ở tests/a.test.mjs:1'));
  assert.ok(r.out.includes('THIẾU     CN-02/AC-02 (API): chưa có test'));
  assert.equal(r.out.at(-1), 'Soát AC: 1 CN, 3 lỗi');
});

test('mặc định bỏ qua CN chưa có plan; gọi đích danh thì vẫn soát', () => {
  const root = fixture();
  assert.ok(!run([], root).out.some((line) => line.includes('CN-03')));
  const r = run(['CN-03'], root);
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, ['THIẾU     CN-03/AC-01 (API): chưa có test', 'Soát AC: 1 CN, 1 lỗi']);
});

test('đủ test thật thì đạt', () => {
  const tests = ["test('CN-02/AC-01: đặt', () => {});", "test('CN-02/AC-02: trùng', () => {});"].join('\n');
  const r = run([], fixture({ 'tests/a.test.mjs': tests }));
  assert.equal(r.code, 0);
  assert.equal(r.out.at(-1), 'Soát AC: 1 CN, đạt');
});

test('không có CN nào có plan thì thoát 0', () => {
  const root = makeRepo({ '.claude/quy-trinh.json': CONFIG, 'docs/chuc-nang/CN-03-duyet/spec.md': SPEC_03 });
  const r = run([], root);
  assert.equal(r.code, 0);
  assert.deepEqual(r.out, ['Soát AC: không có CN nào có plan.md']);
});

test('thiếu cấu hình thì thoát 2 và bảo chạy khoi-tao', () => {
  const r = run([], makeRepo({ 'README.md': '# x' }));
  assert.equal(r.code, 2);
  assert.match(r.err.join('\n'), /quy-trinh:khoi-tao/);
});

test('CN được gọi không có thư mục, hoặc tham số lạ, thì thoát 2', () => {
  const root = fixture();
  assert.equal(run(['CN-09'], root).code, 2);
  assert.equal(run(['--lạ'], root).code, 2);
  assert.equal(run(['cn-02'], root).code, 2);
});

test('CN có plan mà thiếu spec thì thoát 2', () => {
  const root = makeRepo({ '.claude/quy-trinh.json': CONFIG, 'docs/chuc-nang/CN-05-x/plan.md': '# plan' });
  const r = run([], root);
  assert.equal(r.code, 2);
  assert.match(r.err.join('\n'), /CN-05/);
});

test('--version in ra VERSION, khớp version của plugin', () => {
  const plugin = JSON.parse(readFileSync('plugins/quy-trinh/.claude-plugin/plugin.json', 'utf8'));
  assert.equal(VERSION, plugin.version);
  const r = run(['--version'], fixture());
  assert.equal(r.code, 0);
  assert.deepEqual(r.out, [VERSION]);
});

test('chạy như lệnh từ thư mục con: in ra stdout và trả mã thoát', () => {
  const root = fixture();
  const r = spawnSync('node', [SCRIPT, '--plan'], { cwd: join(root, 'docs'), encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Soát AC: 1 CN, 2 lỗi/);
});
