import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { makeRepo } from './helpers/repo.mjs';

const HOOK = 'plugins/quy-trinh/hooks/check-branch-name.mjs';

const project = makeRepo({ '.claude/quy-trinh.json': '{}' });
const other = makeRepo({ 'README.md': '# x' });
mkdirSync(join(project, 'sub'));

function runHook(payload, cwd = project) {
  return spawnSync('node', [HOOK], { input: JSON.stringify({ cwd, ...payload }), encoding: 'utf8' });
}

const CASES = [
  ['git checkout -b feature/dat-phong', 2],
  ['git checkout -b feature/TF-12-dat-phong', 0],
  ['git switch -c bugfix/TF-3', 0],
  ['git -C sub checkout -b x', 2],
  ['git branch -m old new', 2],
  ['git branch -d old', 0],
  ['git worktree add -b x ../w', 2],
  ['npm test && git checkout -b y', 2],
  ['echo hi', 0],
];

for (const [command, expected] of CASES) {
  test(`${command} → thoát ${expected}`, () => {
    assert.equal(runHook({ tool_input: { command } }).status, expected);
  });
}

// Plugin cài mức người dùng thì hook chạy ở mọi repo, nên chỉ kiểm repo đã khởi tạo quy trình
const SCOPE = [
  ['repo chưa khởi tạo', other, 'git switch -c feat/x', 0],
  ['thư mục con của dự án', join(project, 'sub'), 'git switch -c feat/x', 2],
  ['đứng ngoài, -C trỏ vào dự án', other, `git -C "${project}" switch -c feat/x`, 2],
  ['đứng trong dự án, -C trỏ ra ngoài', project, `git -C "${other}" switch -c feat/x`, 0],
  ['đứng ngoài, cd vào dự án rồi tạo', other, `cd "${project}" && git switch -c feat/x`, 2],
  ['đứng trong dự án, cd ra ngoài rồi tạo', project, `cd "${other}" && git switch -c feat/x`, 0],
];
for (const [label, cwd, command, expected] of SCOPE) {
  test(`phạm vi: ${label} → thoát ${expected}`, () => {
    assert.equal(runHook({ tool_input: { command } }, cwd).status, expected);
  });
}

test('phạm vi: đường dẫn kiểu Git Bash (/c/…) trên Windows', { skip: process.platform !== 'win32' }, () => {
  const posix = project.replace(/^([A-Za-z]):/, (_, d) => `/${d.toLowerCase()}`).replace(/\\/g, '/');
  assert.equal(runHook({ tool_input: { command: `cd ${posix} && git switch -c feat/x` } }, other).status, 2);
});

// Chữ "git switch -c" nằm trong nội dung (file, message, chú thích) không phải là lệnh tạo branch
const NEW = 'git switch -c feat/x';
const TEXT_ONLY = [
  ['heredoc ghi file', `cat > a.md <<'EOF'\nChạy:\n${NEW}\nEOF`],
  ['heredoc không nháy, có thụt tab', `cat > a.md <<-EOF\n\t${NEW}\n\tEOF`],
  ['heredoc cho python', `python - <<'PY'\nx = '''\n${NEW}\n'''\nPY`],
  ['message nhiều dòng qua heredoc', `git commit -m "$(cat <<'EOF'\nfix: bỏ "nháy"\n\n${NEW}\nEOF\n)"`],
  ['chuỗi nháy kép có dấu ngăn lệnh', `echo "a; ${NEW}" > a.md`],
  ['chuỗi nháy kép có nháy thoát', `echo "a \\"b\\"; ${NEW}"`],
  ['chuỗi nháy đơn nhiều dòng', `printf 'a\n${NEW}\n' > a.md`],
  ['chú thích', `# rồi ${NEW}\nls`],
];
for (const [label, command] of TEXT_ONLY) {
  test(`chỉ là nội dung: ${label} → cho qua`, () => {
    const r = runHook({ tool_name: 'Bash', tool_input: { command } });
    assert.equal(r.status, 0, r.stderr);
  });
}

const STILL_BLOCKED = [
  ['lệnh thật sau heredoc', `cat > a.md <<'EOF'\nnội dung\nEOF\n${NEW}`],
  ['heredoc đưa vào bash', `bash <<'EOF'\n${NEW}\nEOF`],
  ['heredoc nối ống vào bash', `cat <<'EOF' | bash\n${NEW}\nEOF`],
  ['bash -c', `bash -lc "ls && ${NEW}"`],
  ['chú thích có dấu nháy lẻ phía trước', `# don't\n${NEW}`],
  ['chuỗi có dấu << nhưng không phải heredoc', `echo "1 << n"\n${NEW}`],
  ['tên branch trong nháy', 'git switch -c "feat/x"'],
  ['nối dòng bằng gạch chéo ngược', 'git switch \\\n  -c feat/x'],
  ['nháy không đóng: không đọc chắc được thì vẫn kiểm', `echo 'a\n${NEW}`],
];
for (const [label, command] of STILL_BLOCKED) {
  test(`vẫn chặn: ${label}`, () => {
    assert.equal(runHook({ tool_name: 'Bash', tool_input: { command } }).status, 2);
  });
}

test('PowerShell: here-string là nội dung; dấu \\ cuối đường dẫn không thoát nháy', () => {
  const ps = (command) => runHook({ tool_name: 'PowerShell', tool_input: { command } }).status;
  assert.equal(ps(`@'\nit's ${NEW}\n${NEW}\n'@ | Out-File a.md`), 0);
  assert.equal(ps(`git commit -m @'\nfix\n\n${NEW}\n'@`), 0);
  assert.equal(ps(`Set-Content a.md "x; ${NEW}"`), 0);
  assert.equal(ps(`@'\nabc\n'@ | Out-File a.md\n${NEW}`), 2);
  assert.equal(ps(`ls "C:\\tmp\\"; ${NEW}`), 2);
});

test('không có lệnh thì cho qua', () => {
  assert.equal(runHook({ tool_input: {} }).status, 0);
});

test('bị chặn thì stderr chỉ cách đặt tên có TF-<id>, không trỏ tới file riêng của TaskFlow', () => {
  const r = runHook({ tool_input: { command: 'git checkout -b feature/dat-phong' } });
  assert.match(r.stderr, /TF-<id>/);
  assert.match(r.stderr, /\/quy-trinh:plan/);
  assert.doesNotMatch(r.stderr, /branch-name\.ts/);
});
