import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRepo } from '../helpers/repo.mjs';
import { globToRegExp, listTestFiles, scanTestRefs } from '../../plugins/quy-trinh/scripts/soat-ac.mjs';

test('glob ** khớp mọi tầng thư mục con, không khớp thư mục khác', () => {
  const re = globToRegExp('backend/src/**/*.spec.ts');
  assert.ok(re.test('backend/src/x.spec.ts'));
  assert.ok(re.test('backend/src/a/b/x.spec.ts'));
  assert.ok(!re.test('backend/test/x.spec.ts'));
  assert.ok(!re.test('backend/src/x.spec.tsx'));
});

test('liệt kê file test theo glob, bỏ qua node_modules, .git, dist, build', () => {
  const root = makeRepo({
    'tests/b.test.mjs': '',
    'tests/sub/a.test.mjs': '',
    'tests/helper.mjs': '',
    'node_modules/x/tests/a.test.mjs': '',
    'dist/tests/a.test.mjs': '',
  });
  const files = listTestFiles(root, [{ glob: '**/tests/**/*.test.mjs', todo: '{name}' }]);
  assert.deepEqual(files, ['tests/b.test.mjs', 'tests/sub/a.test.mjs']);
});

test('quét mã CN/AC trong tên test: phân biệt hoa thường, đủ số 0, đúng CN', () => {
  const SRC = [
    "test.todo('CN-02/AC-01: đặt phòng');",
    "test('CN-02/AC-02: trùng giờ', () => {});",
    "test('cn-02/ac-03: sai dạng', () => {});",
    "test('CN-2/AC-4: thiếu số 0', () => {});",
    "test('CN-03/AC-01: CN khác', () => {});",
    "test('CN-02/AC-05 CN-02/AC-06: tham số', () => {});",
  ].join('\n');
  const root = makeRepo({ 'tests/a.test.mjs': SRC });
  const refs = scanTestRefs(root, ['tests/a.test.mjs'], 'CN-02');
  assert.deepEqual([...refs.keys()].sort(), ['AC-01', 'AC-02', 'AC-05', 'AC-06']);
  assert.deepEqual(refs.get('AC-01'), [{ file: 'tests/a.test.mjs', line: 1, todo: true, skip: false }]);
  assert.equal(refs.get('AC-02')[0].todo, false);
});

test('todo xuống dòng vẫn là todo; mã AC trong chú thích không tính là test', () => {
  const SRC = [
    'it.todo(',
    "  'CN-02/AC-01: todo bị formatter xuống dòng',",
    ');',
    '// CN-02/AC-03 chưa viết test, chỉ là chú thích',
    ' * CN-02/AC-04 trong khối chú thích',
    "# CN-02/AC-05 chú thích kiểu python",
    "it('CN-02/AC-02: test thật', () => {});",
  ].join('\n');
  const root = makeRepo({ 'a.spec.ts': SRC });
  const refs = scanTestRefs(root, ['a.spec.ts'], 'CN-02');
  assert.deepEqual(refs.get('AC-01'), [{ file: 'a.spec.ts', line: 2, todo: true, skip: false }]);
  assert.deepEqual(refs.get('AC-02'), [{ file: 'a.spec.ts', line: 7, todo: false, skip: false }]);
  assert.equal(refs.has('AC-03'), false);
  assert.equal(refs.has('AC-04'), false);
  assert.equal(refs.has('AC-05'), false);
});
