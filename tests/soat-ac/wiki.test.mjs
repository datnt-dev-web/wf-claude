import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRepo } from '../helpers/repo.mjs';
import { classifyCheck, main, parseCnTable, parseYcTable } from '../../plugins/quy-trinh/scripts/soat-ac.mjs';

const CONFIG = JSON.stringify({
  taskflowProjectId: 3,
  taskflowProjectName: 'Dự án mẫu',
  baseBranch: 'develop',
  automatedChecks: ['API'],
  testFiles: [{ glob: 'tests/**/*.test.mjs', todo: "test.todo('{name}');" }],
  commands: { test: 'npm test' },
});

const YC_HEAD = ['| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ | Nguồn | Trạng thái |', '| --- | --- | --- | --- | --- | --- | --- |'];
const yc = (code, status) => `| ${code} | "…" | … | Chức năng | Rõ | yeu-cau.pdf · 01-12-2026 | ${status} |`;
const CN_HEAD = ['| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec | Story |', '| --- | --- | --- | --- | --- | --- | --- |'];

const WIKI = [
  '# Wiki: Đặt phòng',
  '',
  '## 3. Yêu cầu',
  ...YC_HEAD,
  yc('YC-01', 'Hiệu lực'),
  yc('YC-02', 'Thay bởi YC-05 (TF-320)'),
  yc('YC-03', 'Bỏ (TF-320)'),
  yc('YC-04', 'Hiệu lực'),
  '| YC-05 | "…" | … | Chức năng | Rõ | TF-320 · email · 10-12-2026 | Hiệu lực |',
  '',
  '## 4. Chức năng',
  ...CN_HEAD,
  '| CN-01 | Nền móng | YC-01 | — | 1 | | |',
  '| CN-02 | Đặt phòng theo giờ | YC-01, YC-04 | CN-01 | 1 | chuc-nang/CN-02-dat-phong/spec.md | TF-202 |',
].join('\n');

const spec = (rows) =>
  ['## 3. Case nghiệm thu', '| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |', '| --- | --- | --- | --- | --- | --- | --- | --- |', ...rows].join('\n');

function repo({ wiki = WIKI, specRows, tests = '' }) {
  const files = {
    '.claude/quy-trinh.json': CONFIG,
    'docs/chuc-nang/CN-02-dat-phong/spec.md': spec(specRows),
    'docs/chuc-nang/CN-02-dat-phong/plan.md': '# plan',
    'tests/a.test.mjs': tests,
  };
  if (wiki !== null) files['docs/wiki.md'] = wiki;
  return makeRepo(files);
}

function run(argv, cwd) {
  const out = [];
  const err = [];
  const code = main(argv, { out: (s) => out.push(s), err: (s) => err.push(s), cwd });
  return { code, out, err };
}

const PASSING_TESTS = ["test('CN-02/AC-01: đặt', () => {});", "test('CN-02/AC-02: nhắc', () => {});"].join('\n');

test('parseYcTable: đọc Hiệu lực, Thay bởi, Bỏ; wiki cũ không có cột Trạng thái thì là hiệu lực', () => {
  assert.deepEqual(parseYcTable(WIKI), [
    { code: 'YC-01', status: 'active', by: null, change: null },
    { code: 'YC-02', status: 'replaced', by: 'YC-05', change: 'TF-320' },
    { code: 'YC-03', status: 'dropped', by: null, change: 'TF-320' },
    { code: 'YC-04', status: 'active', by: null, change: null },
    { code: 'YC-05', status: 'active', by: null, change: null },
  ]);
  const old = ['| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ |', '| --- | --- | --- | --- | --- |', '| YC-01 | "…" | … | Chức năng | Rõ |'].join('\n');
  assert.deepEqual(parseYcTable(old), [{ code: 'YC-01', status: 'active', by: null, change: null }]);
});

test('parseCnTable: tách mã YC và mã story', () => {
  assert.deepEqual(parseCnTable(WIKI), [
    { code: 'CN-01', name: 'Nền móng', yc: ['YC-01'], story: null },
    { code: 'CN-02', name: 'Đặt phòng theo giờ', yc: ['YC-01', 'YC-04'], story: 'TF-202' },
  ]);
});

test('classifyCheck: Không (bỏ, TF-320) là AC đã bỏ; Chờ TF-325 (bỏ) vẫn là chờ', () => {
  assert.deepEqual(classifyCheck('Không (bỏ, TF-320)', ['API']), { type: 'dropped', change: 'TF-320' });
  assert.equal(classifyCheck('Chờ TF-325 (bỏ)', ['API']).type, 'pending');
  assert.equal(classifyCheck('Không (Demo)', ['API']).type, 'skip');
});

test('đủ AC cho mọi YC hiệu lực thì đạt', () => {
  const r = run([], repo({ specRows: ['| AC-01 | Chính | a | b | c | YC-01 | API | |', '| AC-02 | Chính | a | b | c | YC-04, BR-01 | API | |'], tests: PASSING_TESTS }));
  assert.equal(r.code, 0);
  assert.equal(r.out.at(-1), 'Soát AC: 1 CN, đạt');
});

test('YC THIẾU: YC hiệu lực của CN không có AC nào ghi nguồn', () => {
  const r = run([], repo({ specRows: ['| AC-01 | Chính | a | b | c | YC-01 | API | |'], tests: PASSING_TESTS.split('\n')[0] }));
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, ['YC THIẾU  CN-02/YC-04: chưa có AC nào ghi nguồn YC-04', 'Soát AC: 1 CN, 1 lỗi']);
});

test('YC THIẾU: AC đã bỏ không tính là phủ YC', () => {
  const r = run([], repo({ specRows: ['| AC-01 | Chính | a | b | c | YC-01 | API | |', '| AC-02 | Chính | a | b | c | YC-04 | Không (bỏ, TF-320) | |'], tests: PASSING_TESTS.split('\n')[0] }));
  assert.ok(r.out.includes('YC THIẾU  CN-02/YC-04: chưa có AC nào ghi nguồn YC-04'));
});

test('YC CŨ: AC chưa bỏ ghi nguồn YC đã thay', () => {
  const r = run([], repo({ specRows: ['| AC-01 | Chính | a | b | c | YC-01, YC-02 | API | |', '| AC-02 | Chính | a | b | c | YC-04 | API | |'], tests: PASSING_TESTS }));
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, ['YC CŨ     CN-02/AC-01: nguồn YC-02 đã thay bởi YC-05 (TF-320)', 'Soát AC: 1 CN, 1 lỗi']);
});

test('YC CŨ: cột YC nguồn còn ghi YC đã bỏ', () => {
  const wiki = WIKI.replace('| YC-01, YC-04 |', '| YC-01, YC-03, YC-04 |');
  const r = run([], repo({ wiki, specRows: ['| AC-01 | Chính | a | b | c | YC-01 | API | |', '| AC-02 | Chính | a | b | c | YC-04 | API | |'], tests: PASSING_TESTS }));
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, ['YC CŨ     CN-02/YC-03: bảng chức năng còn ghi YC-03, đã bỏ (TF-320)', 'Soát AC: 1 CN, 1 lỗi']);
});

test('YC CŨ: AC sắp bỏ (Chờ … (bỏ)) hay đã bỏ thì được ghi nguồn YC cũ', () => {
  const r = run([], repo({
    specRows: [
      '| AC-01 | Chính | a | b | c | YC-01 | API | |',
      '| AC-02 | Chính | a | b | c | YC-04 | API | |',
      '| AC-03 | Chính | a | b | c | YC-02 | Chờ TF-325 (bỏ) | |',
      '| AC-04 | Chính | a | b | c | YC-03 | Không (bỏ, TF-320) | |',
    ],
    tests: PASSING_TESTS,
  }));
  assert.equal(r.code, 0);
  assert.ok(!r.out.some((line) => line.startsWith('YC CŨ')));
});

test('ĐÃ BỎ: AC Không (bỏ, TF-320) còn test thì lỗi; AC Chờ TF-325 (bỏ) còn test thì chỉ nhắc', () => {
  const tests = [...PASSING_TESTS.split('\n'), "test('CN-02/AC-03: cũ', () => {});", "test('CN-02/AC-04: sắp bỏ', () => {});"].join('\n');
  const r = run([], repo({
    specRows: [
      '| AC-01 | Chính | a | b | c | YC-01 | API | |',
      '| AC-02 | Chính | a | b | c | YC-04 | API | |',
      '| AC-03 | Chính | a | b | c | YC-01 | Không (bỏ, TF-320) | |',
      '| AC-04 | Chính | a | b | c | YC-01 | Chờ TF-325 (bỏ) | |',
    ],
    tests,
  }));
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, [
    'ĐÃ BỎ     CN-02/AC-03: AC đã bỏ (TF-320) nhưng còn test ở tests/a.test.mjs:3',
    'CHỜ       CN-02/AC-04: chờ TF-325 (bỏ)',
    'Soát AC: 1 CN, 1 lỗi',
  ]);
});

test('không có docs/wiki.md, hoặc CN không có trong bảng chức năng: bỏ các kiểm YC', () => {
  const specRows = ['| AC-01 | Chính | a | b | c | YC-02 | API | |'];
  const tests = PASSING_TESTS.split('\n')[0];
  assert.deepEqual(run([], repo({ wiki: null, specRows, tests })).out, ['Soát AC: 1 CN, đạt']);
  const noRow = WIKI.split('\n').filter((line) => !line.startsWith('| CN-02 ')).join('\n');
  assert.deepEqual(run([], repo({ wiki: noRow, specRows, tests })).out, ['Soát AC: 1 CN, đạt']);
});
