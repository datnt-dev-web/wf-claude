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

const readPlugin = (path) => readFileSync(`plugins/quy-trinh/${path}`, 'utf8');
const laneRow = (lane) => read('claude-md.md').split(/\r?\n/).find((line) => line.startsWith(`| **${lane}**`));

test('quy tắc chung: mục đo phạm vi ảnh hưởng dùng graphify', () => {
  const rules = readPlugin('quy-tac-chung.md');
  assert.ok(rules.includes('## 7. Đo phạm vi ảnh hưởng'));
  for (const s of ['graphify update .', 'graphify affected', 'graphify callers', 'Đo bằng']) assert.ok(rules.includes(s), s);
});
test('mẫu code.md: có mục vùng dùng chung, ghi chú của lead thành mục 7', () => {
  const code = read('code.md');
  assert.ok(code.includes('## 5. Vùng dùng chung'));
  assert.ok(code.includes('## 7. Ghi chú của lead'));
});
test('skill code-md: điền vùng dùng chung từ GRAPH_REPORT.md, đủ 7 mục', () => {
  const skill = readPlugin('skills/code-md/SKILL.md');
  assert.ok(skill.includes('GRAPH_REPORT.md'));
  assert.ok(skill.includes('đủ 7 mục'));
});
test('skill khoi-tao: bỏ graphify-out/ khỏi git, nhắc cài graphify', () => {
  const skill = readPlugin('skills/khoi-tao/SKILL.md');
  assert.ok(skill.includes('graphify-out/'));
  assert.ok(skill.includes('uv tool install graphifyy'));
});
test('skill spec: mục 8 điền theo cách đo chung', () => {
  assert.ok(readPlugin('skills/spec/SKILL.md').includes('`quy-tac-chung.md` mục 7'));
});
test('mẫu mục CLAUDE.md: làn xếp theo phạm vi ảnh hưởng', () => {
  assert.ok(laneRow('Nhỏ').includes('một module'), laneRow('Nhỏ'));
  assert.ok(laneRow('Vừa').includes('vùng dùng chung'), laneRow('Vừa'));
});
test('mẫu PR việc lẻ: có khối phạm vi ảnh hưởng', () => {
  const pr = read('pr-nho-vua.md');
  assert.ok(pr.includes('## Phạm vi ảnh hưởng'));
  assert.ok(pr.includes('Đo bằng'));
});

test('mẫu wiki: bảng YC có cột Nguồn, Trạng thái; có mục 10 Thay đổi yêu cầu', () => {
  const wiki = read('wiki.md');
  assert.ok(wiki.includes('| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ | Nguồn | Trạng thái |'));
  assert.match(wiki, /^## 10\. Thay đổi yêu cầu$/m);
  assert.ok(wiki.includes('| Việc | Ngày | Lời khách (trích) | YC | CN · tình trạng | AC bị ảnh hưởng | Việc tiếp |'));
});

test('mẫu spec: có cách ghi AC bỏ và dòng lịch sử mang mã lần đổi', () => {
  const spec = read('spec.md');
  assert.ok(spec.includes('Không (bỏ, TF-'));
  assert.ok(spec.includes('(bỏ)'));
});

test('mẫu PR: mục Truy vết lấy từ soat-ac --ma-tran, bỏ bảng AC đã phủ', () => {
  const pr = read('pr.md');
  assert.ok(pr.includes('soat-ac.mjs --ma-tran CN-xx'));
  assert.ok(!pr.includes('## AC đã phủ'));
});

const readSkill = (name) => readFileSync(`plugins/quy-trinh/skills/${name}/SKILL.md`, 'utf8');

test('quy tắc chung: mục 8 mã TF khi đổi yêu cầu, commit có dòng Theo', () => {
  const rules = readFileSync('plugins/quy-trinh/quy-tac-chung.md', 'utf8');
  assert.match(rules, /^## 8\. Mã TF khi đổi yêu cầu$/m);
  assert.ok(rules.includes('Theo: TF-'));
  assert.ok(rules.includes('Tài liệu · đổi yêu cầu'));
});

test('skill wiki: luồng đổi yêu cầu theo mã TF, lần theo bằng --ma-tran', () => {
  const wiki = readSkill('wiki');
  for (const text of ['Tài liệu · đổi yêu cầu', '--ma-tran', 'Thay bởi', 'giao-viec CN-xx --theo']) assert.ok(wiki.includes(text), text);
});

test('skill spec: sửa AC theo lần đổi, AC bỏ ghi Không (bỏ, TF-…)', () => {
  const spec = readSkill('spec');
  assert.ok(spec.includes('Không (bỏ, TF-'));
  assert.ok(spec.includes('Chờ TF-<việc mới> (bỏ)'));
  assert.ok(spec.includes('YC THIẾU'));
});

test('mẫu mục CLAUDE.md: commit làm theo lần đổi có dòng Theo, review đối chiếu Then', () => {
  const section = read('claude-md.md');
  assert.ok(section.includes('Theo: TF-'));
  assert.ok(section.includes('--ma-tran'));
  assert.ok(section.includes('Then'));
});

test('skill giao-viec: chỉ lead gọi, story có dòng Spec, không tạo trùng, đổi yêu cầu theo mã TF', () => {
  const skill = readSkill('giao-viec');
  assert.match(skill, /^disable-model-invocation: true$/m);
  assert.match(skill, /^argument-hint: ".*--theo TF-/m);
  for (const text of [
    'get_project_context',
    'list_project_tasks',
    "type: 'story'",
    'Spec: docs/chuc-nang/CN-xx-<slug>/spec.md',
    'đúng một người nhận',
    'update_task',
    'Đổi theo TF-<đổi>',
    'Theo: TF-<đổi>',
    '(đổi yêu cầu)',
    'Việc tiếp',
  ]) assert.ok(skill.includes(text), text);
});

test('mẫu story: dòng Bắt đầu không cần điền mã của chính story (tạo một lần, không sửa lại)', () => {
  const line = read('story.md').split('\n').find((l) => l.startsWith('Bắt đầu:'));
  assert.ok(line && !line.includes('<'), line);
});

test('skill spec: sửa xong theo lần đổi thì cập nhật cột AC bị ảnh hưởng ở mục 10 của wiki', () => {
  assert.ok(readSkill('spec').includes('cột "AC bị ảnh hưởng"'));
});

test('skill plan: đọc dòng Spec của story, phủ lên writing-plans, task con và khung test theo AC', () => {
  const skill = readSkill('plan');
  assert.match(skill, /^argument-hint: "TF-<id>"$/m);
  for (const text of [
    'bước cuối của task là đổi "Kiểm bằng" thành `X`',
    'PR tài liệu chưa merge',
    'scripts/ten-branch.mjs',
    '--no-track',
    'superpowers:writing-plans',
    'docs/chuc-nang/CN-xx-<slug>/plan.md',
    '### Task P<phase>.<n>: ',
    '**Phủ:**',
    'tối đa 6 phase',
    'parentId',
    'get_me',
    '`CN-xx · P<n> · <tên phase>`',
    'testFiles[].todo',
    'soat-ac.mjs --plan CN-xx',
    'TF-<story>: lập plan CN-xx',
    '/quy-trinh:code TF-<id>',
    'docs/superpowers/',
  ]) assert.ok(skill.includes(text), text);
});

test('skill code: xếp làn trước, phủ lên executing-plans, mã TF trong commit và PR, không merge', () => {
  const skill = readSkill('code');
  assert.match(skill, /^argument-hint: "\[TF-<id> \| P1\.2\]"$/m);
  for (const text of [
    'còn dòng `CHỜ` nhắc mã story hoặc task con của nó thì chưa xong',
    'quy-tac-chung.md` mục 7',
    'superpowers:executing-plans',
    'superpowers:subagent-driven-development',
    'superpowers:systematic-debugging',
    'superpowers:verification-before-completion',
    'superpowers:receiving-code-review',
    'finishing-a-development-branch',
    'worktree',
    'Phủ: CN-xx P1.2 · AC-',
    'Theo: TF-<đổi>',
    'Không (bỏ, TF-<đổi>)',
    'soat-ac.mjs --ma-tran CN-xx',
    'soat-ac.mjs --version',
    'mau/pr-nho-vua.md',
    'ten-branch.mjs',
    'Pass (<DD-MM-YYYY>)',
    'gh repo view',
    'không khai trong `commands` thì bỏ qua và ghi rõ',
    'Không bao giờ merge',
  ]) assert.ok(skill.includes(text), text);
});

test('quy tắc chung: kiểm đúng dự án TaskFlow trước khi đọc, ghi', () => {
  const rules = readPlugin('quy-tac-chung.md');
  for (const text of [
    '`taskflowProjectName`',
    'gọi `get_project_context` với `taskflowProjectId`',
    'phải có `project.id` bằng `taskflowProjectId`',
    'đã qua bước kiểm trên trong phiên này',
    'Dự án: <taskflowProjectName> (id <taskflowProjectId>)',
  ]) {
    assert.ok(rules.includes(text), `thiếu: ${text}`);
  }
  assert.ok(readPlugin('skills/khoi-tao/SKILL.md').includes('`taskflowProjectName`'));
  assert.match(readPlugin('skills/khoi-tao/SKILL.md'), /"taskflowProjectName": "/);
});

test('skill nghiem-thu: chạy trên nhánh gốc, đối chiếu yêu cầu gốc, chỉ đọc', () => {
  const skill = readSkill('nghiem-thu');
  for (const text of ['origin/<baseBranch>', 'soat-ac.mjs --nghiem-thu', 'chỉ đọc và báo cáo', 'Nghi thiếu']) assert.ok(skill.includes(text), text);
});

test('skill spec: soát chất lượng bảng AC trước khi trình lead, không tự chốt nghiệp vụ của khách', () => {
  const skill = readSkill('spec');
  for (const text of ['### 5b. Soát chất lượng', '| **Đầu vào** |', '| **Mâu thuẫn** |', 'Q-xx', 'kết quả soát chất lượng']) assert.ok(skill.includes(text), text);
});

test('cuối CN: skill code, mẫu PR và mẫu CLAUDE.md cùng dùng lệnh chốt', () => {
  for (const text of [readSkill('code'), read('pr.md'), read('claude-md.md')]) assert.ok(text.includes('soat-ac.mjs --chot CN-xx'));
});

test('mẫu CLAUDE.md: mục Thiết lập máy đủ bốn thứ, không lộ địa chỉ nội bộ, khoi-tao điền chỗ trống', () => {
  const section = read('claude-md.md');
  assert.match(section, /^## Thiết lập máy \(Claude tự làm\)$/m);
  for (const text of [
    'claude plugin install quy-trinh@quy-trinh-claude --scope project',
    'superpowers@claude-plugins-official',
    'uv tool install graphifyy',
    'claude mcp add taskflow',
    'Không hỏi mật khẩu trong khung chat',
    '__TASKFLOW_URL__',
    '__TASKFLOW_MCP__',
  ]) assert.ok(section.includes(text), text);
  assert.ok(!/https?:\/\//.test(section), 'mẫu nằm ở repo công khai, không ghi URL');
  const skill = readSkill('khoi-tao');
  for (const text of ['__TASKFLOW_URL__', '__TASKFLOW_MCP__', '"autoUpdate": true']) assert.ok(skill.includes(text), text);
});
