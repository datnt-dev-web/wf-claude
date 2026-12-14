import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseAcTable } from '../plugins/quy-trinh/scripts/soat-ac.mjs';

const read = (name) => readFileSync(`plugins/quy-trinh/mau/${name}`, 'utf8');

test('mẫu spec: bảng AC đọc được, đủ 4 dòng ví dụ', () => {
  assert.deepEqual(
    parseAcTable(read('spec.md')).map((r) => [r.code, r.check]),
    [
      ['AC-01', 'API'],
      ['AC-02', 'API'],
      ['AC-03', 'API (ma trận quyền)'],
      ['AC-04', 'Màn'],
    ],
  );
});

test('mẫu story: dòng đầu là đường dẫn spec', () => {
  const firstLine = read('story.md').split(/\r?\n/).find((line) => line.trim() !== '');
  assert.match(firstLine, /^Spec: /);
});

test('mẫu wiki: có cờ chế độ và tiêu đề bảng CN đúng nguyên văn', () => {
  const wiki = read('wiki.md');
  assert.match(wiki, /^> Chế độ: /m);
  assert.ok(wiki.includes('| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec | Story |'));
});

// Dạng mã task mà superpowers nhận, chép từ skills/subagent-driven-development/scripts/task-brief
// của superpowers 7.0.2: chữ "Task" tiếng Anh, rồi mã gồm chữ, số, dấu chấm, có ít nhất một chữ số.
const SUPERPOWERS_TASK_ID = /^[A-Za-z0-9]+(\.[A-Za-z0-9]+)*$/;

test('mẫu plan: phase mang mã TF, task theo dạng superpowers đọc được, task nào cũng có dòng Phủ', () => {
  const lines = read('plan.md').split(/\r?\n/);
  assert.ok(lines.some((line) => /^## Phase 1 · TF-<id> · /.test(line)));
  const taskLines = lines.map((line, i) => [line, i]).filter(([line]) => /^#+\s+Task\s/.test(line));
  assert.ok(taskLines.length >= 4, 'cần ít nhất 4 task mẫu');
  for (const [line, i] of taskLines) {
    const match = /^### Task (P\d+\.\d+): /.exec(line);
    assert.ok(match, `sai dạng tiêu đề task: ${line}`);
    assert.ok(SUPERPOWERS_TASK_ID.test(match[1]) && /\d/.test(match[1]));
    const next = lines.slice(i + 1).find((l) => l.trim() !== '');
    assert.match(next, /^\*\*Phủ:\*\* /, `task ${match[1]} thiếu dòng Phủ ngay dưới tiêu đề`);
  }
});

test('mẫu mục CLAUDE.md: ghi các điểm phủ lên superpowers', () => {
  const section = read('claude-md.md');
  assert.ok(section.includes('docs/superpowers/plans/'));
  assert.ok(section.includes('finishing-a-development-branch'));
});

test('mẫu mục CLAUDE.md: có bảng ba làn và lệnh cho việc lẻ', () => {
  const section = read('claude-md.md');
  assert.ok(section.includes('| Làn | Dấu hiệu | Tài liệu | Lệnh |'));
  for (const lane of ['**Nhỏ**', '**Vừa**', '**Lớn**']) assert.ok(section.includes(lane), lane);
  assert.ok(section.includes('/quy-trinh:code TF-'));
});

test('mẫu mục CLAUDE.md: quy tắc "không có AC" chỉ áp cho làn Vừa, Lớn', () => {
  const lines = read('claude-md.md').split(/\r?\n/).filter((line) => line.includes('Không có AC'));
  assert.ok(lines.length > 0);
  for (const line of lines) assert.ok(line.includes('Vừa'), line);
});

test('mẫu PR việc lẻ: dòng đầu ghi mã việc và làn', () => {
  const firstLine = read('pr-nho-vua.md').split(/\r?\n/).find((line) => line.trim() !== '');
  assert.match(firstLine, /^Việc: TF-<id> · Làn: /);
});
