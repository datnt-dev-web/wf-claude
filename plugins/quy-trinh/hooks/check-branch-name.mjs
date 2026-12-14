// PreToolUse (Bash|PowerShell): chặn Claude Code tạo/đổi tên branch không có mã việc TF-<id>.
// Webhook GitHub chỉ gắn branch/commit/PR vào việc qua mã trong tên (backend task-keys.ts),
// nên branch thiếu mã thì tab Phát triển không bao giờ thấy.
import { readFileSync } from 'node:fs';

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

/** Tên branch mà đoạn lệnh git sẽ tạo hoặc đổi thành; undefined nếu không tạo */
function createdBranch(tokens) {
  const gitAt = tokens.findIndex((t) => t === 'git' || t.endsWith('/git') || t.endsWith('\\git') || t === 'git.exe');
  if (gitAt < 0) return undefined;
  let i = gitAt + 1;
  while (i < tokens.length && tokens[i].startsWith('-')) i += GLOBAL_WITH_VALUE.has(tokens[i]) ? 2 : 1;
  const sub = tokens[i];
  const args = tokens.slice(i + 1);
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

for (const tokens of segments(command)) {
  const name = createdBranch(tokens);
  if (name && !TASK_KEY.test(name)) {
    process.stderr.write(
      `Tên branch "${name}" thiếu mã việc TF-<id>, nên TaskFlow không gắn được branch/commit/PR vào việc.\n` +
        'Đặt tên dạng feature/TF-<id>-<tieu-de-khong-dau> hoặc bugfix/TF-<id>-<...> (skill /quy-trinh:plan tự đặt).\n' +
        'Chưa biết mã việc thì hỏi người dùng (hoặc nhờ họ tạo việc trên TaskFlow) trước khi tạo branch.\n',
    );
    process.exit(2);
  }
}
