import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRepo } from '../helpers/repo.mjs';
import { main, scanTestRefs } from '../../plugins/quy-trinh/scripts/soat-ac.mjs';

const CONFIG = JSON.stringify({
  taskflowProjectId: 3,
  taskflowProjectName: 'Dự án mẫu',
  baseBranch: 'develop',
  automatedChecks: ['API'],
  testFiles: [{ glob: 'tests/**/*.test.mjs', todo: "test.todo('{name}');" }],
  commands: { test: 'npm test' },
});
const AC_HEAD = ['| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |', '| --- | --- | --- | --- | --- | --- | --- | --- |'];
const ac = (code, source, check, result = '') => `| ${code} | Chính | a | b | c | ${source} | ${check} | ${result} |`;
const PASS = 'Pass (12-12-2026)';

function repo({ rows, tests = "test('CN-02/AC-01: đặt', () => {});", wiki, extra = {} }) {
  return makeRepo({
    '.claude/quy-trinh.json': CONFIG,
    'docs/chuc-nang/CN-02-dat-phong/spec.md': [...AC_HEAD, ...rows].join('\n'),
    'docs/chuc-nang/CN-02-dat-phong/plan.md': '# plan',
    'tests/a.test.mjs': tests,
    ...(wiki ? { 'docs/wiki.md': wiki } : {}),
    ...extra,
  });
}

function run(argv, cwd) {
  const out = [];
  const err = [];
  const code = main(argv, { out: (s) => out.push(s), err: (s) => err.push(s), cwd });
  return { code, out, err };
}

const skipped = (source) => {
  const root = makeRepo({ 'a.test.mjs': source });
  return scanTestRefs(root, ['a.test.mjs'], 'CN-02').get('AC-01')[0].skip;
};

test('nhận ra mọi cách tắt test: skip, x…, fixme, tùy chọn skip, xuống dòng, describe bọc ngoài', () => {
  for (const source of [
    "it.skip('CN-02/AC-01: a', () => {});",
    "xit('CN-02/AC-01: a', () => {});",
    "test.fixme('CN-02/AC-01: a', () => {});",
    "it.skip.each([1])('CN-02/AC-01: a', () => {});",
    "test('CN-02/AC-01: a', { skip: true }, () => {});",
    "test('CN-02/AC-01: a', { skip: 'hỏng' }, () => {});",
    "it.skip(\n  'CN-02/AC-01: a',\n  () => {},\n);",
    "describe.skip('nhóm', () => {\n  beforeEach(() => {});\n\n  it('CN-02/AC-01: a', () => {});\n});",
    "xdescribe('nhóm', () => {\n  describe('con', () => {\n    it('CN-02/AC-01: a', () => {});\n  });\n});",
  ]) assert.equal(skipped(source), true, source);
});

test('.only ở test khác làm test này không chạy; chính test có .only, hay nằm trong describe.only, thì chạy', () => {
  assert.equal(skipped("it('CN-02/AC-01: a', () => {});\nit.only('khác', () => {});"), true);
  assert.equal(skipped("it.only('CN-02/AC-01: a', () => {});"), false);
  assert.equal(skipped("describe.only('nhóm', () => {\n  it('CN-02/AC-01: a', () => {});\n});"), false);
});

test('không báo nhầm: test bên cạnh bị skip, skip: false, .skip của thứ khác', () => {
  for (const source of [
    "it.skip('khác', () => {});\nit('CN-02/AC-01: a', () => {});",
    "describe.skip('nhóm', () => {\n  it('khác', () => {});\n});\nit('CN-02/AC-01: a', () => {});",
    "test('CN-02/AC-01: a', { skip: false }, () => {});",
    "const rows = query.skip(10);\nit('CN-02/AC-01: a', () => {});",
    "// it.only('ghi chú')\nit('CN-02/AC-01: a', () => {});",
  ]) assert.equal(skipped(source), false, source);
});

test('soát chặt: AC chỉ có test bị skip là lỗi BỎ QUA; bảng truy vết ghi skip', () => {
  const root = repo({ rows: [ac('AC-01', 'YC-01', 'API')], tests: "test.skip('CN-02/AC-01: đặt', () => {});" });
  const r = run([], root);
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, ['BỎ QUA    CN-02/AC-01: test không chạy (skip hoặc .only) ở tests/a.test.mjs:1', 'Soát AC: 1 CN, 1 lỗi']);
  assert.ok(run(['--ma-tran'], root).out.some((line) => line.includes('| skip · tests/a.test.mjs:1 |')));
});

test('AC có cả test skip lẫn test chạy thật thì đã phủ', () => {
  const tests = "test.skip('CN-02/AC-01: a', () => {});\ntest('CN-02/AC-01: b', () => {});";
  assert.equal(run([], repo({ rows: [ac('AC-01', 'YC-01', 'API')], tests })).code, 0);
});

test('--chot: AC tự động, AC Tay, AC có giá trị ngoài automatedChecks đều phải có Pass; Không (…) chỉ nhắc', () => {
  const root = repo({
    rows: [
      ac('AC-01', 'YC-01', 'API'),
      ac('AC-02', 'YC-01', 'Tay', 'Fail'),
      ac('AC-03', 'YC-01', 'Màn'),
      ac('AC-04', 'YC-01', 'Không (Demo)'),
      ac('AC-05', 'YC-01', 'Không (bỏ, TF-320)'),
      ac('AC-06', 'YC-01', 'Chờ TF-330 (API)'),
      ac('AC-07', 'YC-01', 'Tay', PASS),
    ],
  });
  assert.equal(run(['CN-02'], root).code, 0, 'soát thường không đòi Kết quả');
  const r = run(['--chot', 'CN-02'], root);
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, [
    'CHƯA PASS CN-02/AC-01 (API): cột Kết quả trống, cần Pass (DD-MM-YYYY)',
    'CHƯA PASS CN-02/AC-02 (Tay): cột Kết quả ghi "Fail", cần Pass (DD-MM-YYYY)',
    'CHƯA PASS CN-02/AC-03 (Màn): cột Kết quả trống, cần Pass (DD-MM-YYYY)',
    'KHÔNG KIỂM CN-02/AC-04: Không (Demo)',
    'CHỜ       CN-02/AC-06: chờ TF-330 (API)',
    'Soát AC: 1 CN, 3 lỗi',
  ]);
});

test('--chot: đủ test và đủ Pass thì đạt', () => {
  const r = run(['--chot', 'CN-02'], repo({ rows: [ac('AC-01', 'YC-01', 'API', PASS), ac('AC-02', 'YC-01', 'Tay', PASS)] }));
  assert.equal(r.code, 0);
  assert.deepEqual(r.out, ['Soát AC: 1 CN, đạt']);
});

test('các cờ chế độ không dùng chung được với --chot, --nghiem-thu; --nghiem-thu không nhận CN', () => {
  const root = repo({ rows: [ac('AC-01', 'YC-01', 'API', PASS)] });
  assert.equal(run(['--plan', '--chot'], root).code, 2);
  assert.equal(run(['--ma-tran', '--nghiem-thu'], root).code, 2);
  assert.equal(run(['--nghiem-thu', 'CN-02'], root).code, 2);
});

const WIKI = [
  '# Wiki: Đặt phòng',
  '## 1. Tổng quan',
  '**Làm:** đặt phòng. **Không làm:** báo cáo tháng (YC-04) (lý do: để đợt sau)',
  '',
  '## 3. Yêu cầu',
  '| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ | Nguồn | Trạng thái |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...['YC-01', 'YC-02', 'YC-03', 'YC-04', 'YC-05'].map((code) => `| ${code} | "…" | … | Chức năng | Rõ | x | Hiệu lực |`),
  '| YC-06 | "…" | … | Chức năng | Rõ | x | Bỏ (TF-320) |',
  '',
  '## 4. Chức năng',
  '| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec | Story |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| CN-02 | Đặt phòng | YC-01, YC-02 | — | 1 | | |',
  '| CN-03 | Duyệt | YC-01, YC-05 | — | 2 | | |',
  '',
  '## 5. Quy tắc chung',
  '- **BR-01**: không trùng giờ (nguồn: lời khách)',
  '- **BR-02**: giữ 30 ngày (nguồn: [Giả định])',
  '',
  '## 7. Câu hỏi cho khách',
  '| Mã | Câu hỏi | Vì sao cần | Chặn CN | Trả lời |',
  '| --- | --- | --- | --- | --- |',
  '| Q-01 | Lưu bao lâu? | … | — | |',
  '| Q-02 | Ai duyệt? | … | — | Trưởng phòng |',
].join('\n');

test('--nghiem-thu: đi từ từng YC, BR, Q của wiki tới kết quả', () => {
  const r = run(['--nghiem-thu'], repo({
    wiki: WIKI,
    rows: [ac('AC-01', 'YC-02, BR-01', 'API', PASS), ac('AC-02', 'YC-01', 'Tay', PASS), ac('AC-03', 'YC-02', 'Không (Demo)')],
  }));
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, [
    '| Mã | CN | AC đạt | Tình trạng |',
    '| --- | --- | --- | --- |',
    '| YC-01 | CN-02, CN-03 | 1/1 | CN-03 chưa có spec |',
    '| YC-02 | CN-02 | 1/2 | không kiểm CN-02/AC-03 |',
    '| YC-03 | — | 0/0 | chưa thuộc CN nào |',
    '| YC-04 | — | — | Không làm |',
    '| YC-05 | CN-03 | 0/0 | CN-03 chưa có spec |',
    '| BR-01 | CN-02 | 1/1 | Đạt |',
    '| BR-02 | — | 0/0 | chưa có AC nào ghi nguồn |',
    '| Q-01 | — | — | khách chưa trả lời |',
    '| Q-02 | — | — | Đã trả lời |',
    '',
    'Nghiệm thu: 9 mục, 6 chưa đạt',
  ]);
});

test('--nghiem-thu: Pass mà test bị gỡ hay bị skip thì không tính là đạt', () => {
  const wiki = WIKI.replace('YC-01, YC-02 |', 'YC-01 |');
  const row = (tests) => run(['--nghiem-thu'], repo({ wiki, tests, rows: [ac('AC-01', 'BR-01', 'API', PASS)] })).out.find((l) => l.startsWith('| BR-01'));
  assert.equal(row(''), '| BR-01 | CN-02 | 0/1 | chưa đạt CN-02/AC-01 |');
  assert.equal(row("test.skip('CN-02/AC-01: a', () => {});"), '| BR-01 | CN-02 | 0/1 | chưa đạt CN-02/AC-01 |');
});

test('--nghiem-thu: mọi mục đạt thì thoát 0; chưa có wiki thì thoát 2', () => {
  const wiki = [
    '| Mã | Lời khách (trích) | Trạng thái |', '| --- | --- | --- |', '| YC-01 | "…" | Hiệu lực |', '',
    '| Mã | Tên | YC nguồn |', '| --- | --- | --- |', '| CN-02 | Đặt phòng | YC-01 |',
  ].join('\n');
  const rows = [ac('AC-01', 'YC-01', 'API', PASS)];
  const r = run(['--nghiem-thu'], repo({ wiki, rows }));
  assert.equal(r.code, 0);
  assert.equal(r.out.at(-1), 'Nghiệm thu: 1 mục, đạt');
  assert.equal(run(['--nghiem-thu'], repo({ rows })).code, 2);
});

test('--nghiem-thu: AC không ghi nguồn YC hay BR vẫn hiện, gom một dòng cho mỗi CN', () => {
  const wiki = [
    '| Mã | Lời khách (trích) | Trạng thái |', '| --- | --- | --- |', '| YC-01 | "…" | Hiệu lực |', '',
    '| Mã | Tên | YC nguồn |', '| --- | --- | --- |', '| CN-02 | Đặt phòng | YC-01 |',
  ].join('\n');
  const rows = [ac('AC-01', 'YC-01', 'API', PASS), ac('AC-02', 'Wiki mục Vai trò', 'Tay', PASS), ac('AC-03', '[Suy luận]', 'Màn')];
  const r = run(['--nghiem-thu'], repo({ wiki, rows }));
  assert.equal(r.code, 1);
  assert.deepEqual(r.out.slice(2), [
    '| YC-01 | CN-02 | 1/1 | Đạt |',
    '| AC nguồn khác | CN-02 | 1/2 | chưa đạt CN-02/AC-03 |',
    '',
    'Nghiệm thu: 2 mục, 1 chưa đạt',
  ]);
});
