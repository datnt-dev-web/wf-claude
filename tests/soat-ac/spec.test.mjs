import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyCheck, parseAcTable } from '../../plugins/quy-trinh/scripts/soat-ac.mjs';

// Ghép bằng CRLF như file lưu trên Windows; ô Then của AC-02 có dấu gạch đứng đã thoát.
const SPEC = [
  '## 3. Case nghiệm thu',
  '| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  '| AC-01 | Chính | phòng trống | đặt 9–10h | Chờ duyệt | YC-02 | API | |',
  '| AC-02 | Ngoại lệ | có 9–10h | đặt 9:30 | 409 \\| báo trùng | BR-01 | API (ma trận quyền) | |',
  '| AC-03 | Quyền | chưa đăng nhập | đặt | 401 | | Chờ TF-305 (API) | |',
  '| AC-04 | Trạng thái | chưa có lịch | mở màn | báo | | Không (Demo) | |',
  '| AC-05 | Trạng thái | … | … | … | | Màn | |',
].join('\r\n');

const A = ['API', 'Unit'];

test('đọc bảng AC: CRLF, dấu gạch đứng đã thoát, tìm cột theo tên', () => {
  assert.deepEqual(
    parseAcTable(SPEC).map((r) => [r.code, r.kind, r.check]),
    [
      ['AC-01', 'Chính', 'API'],
      ['AC-02', 'Ngoại lệ', 'API (ma trận quyền)'],
      ['AC-03', 'Quyền', 'Chờ TF-305 (API)'],
      ['AC-04', 'Trạng thái', 'Không (Demo)'],
      ['AC-05', 'Trạng thái', 'Màn'],
    ],
  );
});

test('spec lưu ở dạng Unicode tách dấu (NFD) vẫn tìm được cột "Kiểm bằng"', () => {
  assert.equal(parseAcTable(SPEC.normalize('NFD')).length, 5);
});

test('bỏ qua bảng không phải bảng AC đứng trước', () => {
  const md = ['| Mã | Tên |', '| --- | --- |', '| YC-01 | x |', '', SPEC].join('\n');
  assert.equal(parseAcTable(md)[0].code, 'AC-01');
});

test('không có bảng AC thì báo lỗi spec', () => {
  assert.throws(() => parseAcTable('# không có bảng'), { name: 'SpecError', message: /bảng AC/ });
});

test('xếp loại "Kiểm bằng"', () => {
  assert.deepEqual(classifyCheck('API', A), { type: 'auto' });
  assert.deepEqual(classifyCheck('API (ma trận quyền)', A), { type: 'auto' });
  assert.deepEqual(classifyCheck('Chờ TF-305 (API)', A), { type: 'pending', taskKey: 'TF-305', planned: 'API' });
  assert.deepEqual(classifyCheck('Không (Demo)', A), { type: 'skip' });
  assert.deepEqual(classifyCheck('Tay', A), { type: 'skip' });
  assert.deepEqual(classifyCheck('Màn', A), { type: 'skip' });
});

test('giá trị chỉ trùng phần đầu chữ thì không tính là tự động', () => {
  assert.deepEqual(classifyCheck('APIX', A), { type: 'skip' });
});
