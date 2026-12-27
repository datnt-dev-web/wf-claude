// PreToolUse (Bash|PowerShell): chặn Claude Code tạo/đổi tên branch không có mã việc TF-<id>.
// Webhook GitHub chỉ gắn branch/commit/PR vào việc qua mã trong tên (backend task-keys.ts),
// nên branch thiếu mã thì tab Phát triển không bao giờ thấy.
// Chỉ kiểm repo đã khởi tạo quy trình (có .claude/quy-trinh.json): plugin cài mức người dùng thì hook chạy ở mọi repo.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const TASK_KEY = /\bTF-\d+\b/i;
// Global option của git có kèm giá trị: `git -C dir checkout -b x`
const GLOBAL_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace']);
// `git branch` với các cờ này là xem/xóa/cấu hình, không tạo tên mới
const BRANCH_NON_CREATE = /^(-d|-D|--delete|-l|--list|-a|--all|-r|--remotes|-v|-vv|--verbose|--show-current|--contains|--no-contains|--merged|--no-merged|--points-at|-u|--set-upstream-to|--unset-upstream|--edit-description|--format|--sort)(=|$)/;

/** Tách lệnh thành các đoạn (&&, ||, ;, |, xuống dòng) rồi thành token, giữ chuỗi trong nháy */
function segments(command) {
  return command
    .split(/&&|\|\||[;|\n]/)
    .map((part) => [...part.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]));
}

const positionals = (args) => args.filter((a) => !a.startsWith('-'));
const valueAfter = (args, flags) => {
  const i = args.findIndex((a) => flags.includes(a));
  return i >= 0 ? args[i + 1] : undefined;
};

/** Đường dẫn trong lệnh, tính từ `from`; Git Bash trên Windows viết ổ đĩa là /c/… */
function toPath(from, path) {
  const native = process.platform === 'win32' ? path.replace(/^\/([A-Za-z])(?=\/|$)/, '$1:/') : path;
  return resolve(from, native);
}

function usesQuyTrinh(startDir) {
  for (let dir = startDir; ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.claude', 'quy-trinh.json'))) return true;
    if (dirname(dir) === dir) return false;
  }
}

/** Tên branch mà đoạn lệnh git sẽ tạo hoặc đổi thành, kèm thư mục của -C; undefined nếu không tạo */
function createdBranch(tokens) {
  const gitAt = tokens.findIndex((t) => t === 'git' || t.endsWith('/git') || t.endsWith('\\git') || t === 'git.exe');
  if (gitAt < 0) return undefined;
  let i = gitAt + 1;
  let dir = '.';
  while (i < tokens.length && tokens[i].startsWith('-')) {
    if (tokens[i] === '-C' && tokens[i + 1]) dir = tokens[i + 1];
    i += GLOBAL_WITH_VALUE.has(tokens[i]) ? 2 : 1;
  }
  const name = branchName(tokens[i], tokens.slice(i + 1));
  return name && { name, dir };
}

function branchName(sub, args) {
  if (sub === 'checkout') return valueAfter(args, ['-b', '-B']);
  if (sub === 'switch') return valueAfter(args, ['-c', '-C', '--create', '--force-create']);
  if (sub === 'worktree' && args[0] === 'add') return valueAfter(args, ['-b', '-B']);
  if (sub === 'branch') {
    if (args.some((a) => BRANCH_NON_CREATE.test(a))) return undefined;
    const names = positionals(args.filter((a, k) => !['-t', '--track'].includes(args[k - 1] ?? '')));
    // `git branch -m [cũ] mới`: tên mới là đối số cuối; `git branch tên [điểm-bắt-đầu]`: đối số đầu
    if (args.some((a) => ['-m', '-M', '--move', '-c', '-C', '--copy'].includes(a))) return names.at(-1);
    return names[0];
  }
  return undefined;
}

const input = JSON.parse(readFileSync(0, 'utf8'));
const command = input?.tool_input?.command;
if (typeof command !== 'string') process.exit(0);

let cwd = input.cwd ?? process.cwd();
for (const tokens of segments(command)) {
  if (tokens[0] === 'cd' && tokens[1]) cwd = toPath(cwd, tokens[1]);
  const created = createdBranch(tokens);
  if (created && !TASK_KEY.test(created.name) && usesQuyTrinh(toPath(cwd, created.dir))) {
    process.stderr.write(
      `Tên branch "${created.name}" thiếu mã việc TF-<id>, nên TaskFlow không gắn được branch/commit/PR vào việc.\n` +
        'Đặt tên dạng feature/TF-<id>-<tieu-de-khong-dau> hoặc bugfix/TF-<id>-<...> (skill /quy-trinh:plan tự đặt).\n' +
        'Chưa biết mã việc thì hỏi người dùng (hoặc nhờ họ tạo việc trên TaskFlow) trước khi tạo branch.\n',
    );
    process.exit(2);
  }
}
