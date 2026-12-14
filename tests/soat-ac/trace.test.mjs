import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRepo } from '../helpers/repo.mjs';
import { main, parsePlanCoverage } from '../../plugins/quy-trinh/scripts/soat-ac.mjs';

const CONFIG = JSON.stringify({
  taskflowProjectId: 3,
  taskflowProjectName: 'Dự án mẫu',
  baseBranch: 'develop',
  automatedChecks: ['API'],
  testFiles: [{ glob: 'tests/**/*.test.mjs', todo: "test.todo('{name}');" }],
  commands: { test: 'npm test' },
});

const PLAN = [
  '# CN-02 · Đặt phòng theo giờ: Plan',
  '',
  '## Phase 1 · TF-211 · Đặt phòng',
  '',
  '### Task P1.1: API đặt phòng',
  '**Phủ:** AC-01',
  '',
  '### Task P1.2: Chặn trùng giờ',
  '**Phủ:** AC-02, AC-03',
  '',
  '## Phase 2 · (chưa có mã) · Màn hình',
  '',
  '### Task P2.1: Màn đặt phòng',
  '**Phủ:** AC-03',
  '',
  '### Task P2.2: Dọn dẹp',
  '**Phủ:** —',
].join('\n');

test('parsePlanCoverage: AC → task và mã task con của phase', () => {
  const coverage = parsePlanCoverage(PLAN);
  assert.deepEqual(Object.fromEntries(coverage), {
    'AC-01': [{ task: 'P1.1', taskKey: 'TF-211' }],
    'AC-02': [{ task: 'P1.2', taskKey: 'TF-211' }],
    'AC-03': [
      { task: 'P1.2', taskKey: 'TF-211' },
      { task: 'P2.1', taskKey: null },
    ],
  });
});

const WIKI = [
  '## 3. Yêu cầu',
  '| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ | Nguồn | Trạng thái |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| YC-01 | "…" | … | Chức năng | Rõ | yeu-cau.pdf · 01-12-2026 | Hiệu lực |',
  '| YC-07 | "…" | … | Chức năng | Rõ | TF-320 · email · 10-12-2026 | Hiệu lực |',
  '',
  '## 4. Chức năng',
  '| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec | Story |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| CN-02 | Đặt phòng theo giờ | YC-01, YC-07 | — | 1 | chuc-nang/CN-02-dat-phong/spec.md | TF-202 |',
].join('\n');

const SPEC = [
  '# CN-02 · Đặt phòng theo giờ: Spec',
  '',
  '> Story: TF-202 · Wiki: ../../wiki.md › CN-02 · Plan: plan.md',
  '',
  '## 3. Case nghiệm thu',
  '| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  '| AC-01 | Chính | a | b | c | YC-01 | API | Pass (12-12-2026) |',
  '| AC-02 | Ngoại lệ | a | b | c | YC-01, BR-01 | API | |',
  '| AC-03 | Quyền | a | b | c | Wiki mục Vai trò | Không (bỏ, TF-320) | |',
].join('\n');

const TESTS = ["test('CN-02/AC-01: đặt', () => {});", "test.todo('CN-02/AC-02: trùng');"].join('\n');

function repo({ wiki = WIKI, plan = PLAN, extra = {} } = {}) {
  const files = {
    '.claude/quy-trinh.json': CONFIG,
    'docs/chuc-nang/CN-02-dat-phong/spec.md': SPEC,
    'tests/a.test.mjs': TESTS,
    ...extra,
  };
  if (wiki !== null) files['docs/wiki.md'] = wiki;
  if (plan !== null) files['docs/chuc-nang/CN-02-dat-phong/plan.md'] = plan;
  return makeRepo(files);
}

function run(argv, cwd) {
  const out = [];
  const err = [];
  const code = main(argv, { out: (s) => out.push(s), err: (s) => err.push(s), cwd });
  return { code, out, err };
}

const TABLE_HEAD = ['| Nguồn | AC | Loại | Kiểm bằng | Task | Test | Kết quả |', '| --- | --- | --- | --- | --- | --- | --- |'];

test('--ma-tran CN-02: bảng AC → task → test → kết quả, YC chưa có AC thành dòng riêng, thoát 0', () => {
  const r = run(['--ma-tran', 'CN-02'], repo());
  assert.equal(r.code, 0);
  assert.deepEqual(r.out, [
    'CN-02 · Đặt phòng theo giờ · story TF-202',
    '',
    ...TABLE_HEAD,
    '| YC-01 | AC-01 | Chính | API | P1.1 · TF-211 | tests/a.test.mjs:1 | Pass (12-12-2026) |',
    '| YC-01, BR-01 | AC-02 | Ngoại lệ | API | P1.2 · TF-211 | todo · tests/a.test.mjs:2 | — |',
    '| Wiki mục Vai trò | AC-03 | Quyền | Không (bỏ, TF-320) | P1.2 · TF-211, P2.1 | — | — |',
    '| YC-07 | — | — | — | — | — | chưa có AC |',
  ]);
});

test('--ma-tran không có plan.md: cột Task là —', () => {
  const r = run(['--ma-tran', 'CN-02'], repo({ plan: null }));
  assert.equal(r.code, 0);
  assert.equal(r.out[4], '| YC-01 | AC-01 | Chính | API | — | tests/a.test.mjs:1 | Pass (12-12-2026) |');
});

test('--ma-tran không có wiki: tên và story lấy từ spec, không có dòng YC', () => {
  const r = run(['--ma-tran', 'CN-02'], repo({ wiki: null }));
  assert.equal(r.out[0], 'CN-02 · Đặt phòng theo giờ · story TF-202');
  assert.ok(!r.out.some((line) => line.includes('chưa có AC')));
});

test('--ma-tran không nêu CN: in mọi CN có spec, kể cả CN chưa có plan; các CN cách nhau một dòng trống', () => {
  const other = ['# CN-03 · Duyệt: Spec', '', '> Story: (chưa giao)', '', '| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |', '| --- | --- | --- | --- | --- | --- | --- | --- |', '| AC-01 | Chính | a | b | c | | API | |'].join('\n');
  const r = run(['--ma-tran'], repo({ extra: { 'docs/chuc-nang/CN-03-duyet/spec.md': other } }));
  assert.equal(r.code, 0);
  const second = r.out.indexOf('CN-03 · Duyệt · story (chưa giao)');
  assert.ok(second > 0, r.out.join('\n'));
  assert.equal(r.out[second - 1], '');
  assert.equal(r.out[second + 4], '| — | AC-01 | Chính | API | — | — | — |');
});
