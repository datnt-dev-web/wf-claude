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

const SHELL = /^(?:.*[\\/])?(?:ba|z|da)?sh(?:\.exe)?$/;
const HEREDOC = /^<<(-?)\s*(['"]?)([A-Za-z_]\w*)\2/;
const HERE_STRING = /^@(['"])\r?\n[\s\S]*?\n\1@/;

/** Vị trí ngay sau thân heredoc bắt đầu ở `from`; -1 khi không có dòng kết thúc (không phải heredoc) */
function heredocEnd(command, from, { delimiter, stripTabs }) {
  for (let start = from; start < command.length; ) {
    const newline = command.indexOf('\n', start);
    const end = newline < 0 ? command.length : newline;
    const line = command.slice(start, end).replace(/\r$/, '');
    if ((stripTabs ? line.replace(/^\t+/, '') : line) === delimiter) return end;
    start = end + 1;
  }
  return -1;
}

/**
 * Tách lệnh thành các đoạn (&&, ||, ;, |, xuống dòng) rồi thành token. Chữ trong nháy, chú thích, thân heredoc
 * và here-string là nội dung, không phải lệnh; riêng heredoc đưa vào shell (`bash <<EOF`) thì thân là lệnh.
 * Trả về null khi có nháy không đóng.
 */
function parse(command, powershell) {
  const escape = powershell ? '`' : '\\';
  // Trong nháy kép, bash chỉ coi \ là dấu thoát trước các ký tự này; nhờ vậy "C:\Users" giữ nguyên
  const escapable = powershell ? /[\s\S]/ : /[$`"\\\n]/;
  const parts = [[]];
  let token = null;
  let quote = '';
  let lineStart = 0; // đoạn đầu tiên của dòng đang đọc
  let heredoc = null;
  const endToken = () => {
    if (token !== null) parts.at(-1).push(token);
    token = null;
  };
  const endPart = () => {
    endToken();
    parts.push([]);
  };

  for (let i = 0; i < command.length; i += 1) {
    const char = command[i];
    const rest = () => command.slice(i);
    if (char === '\n' && heredoc) {
      const end = heredocEnd(command, i + 1, heredoc);
      heredoc = null;
      if (!quote) endToken();
      if (end >= 0 && !parts.slice(lineStart).some((part) => SHELL.test(part[0] ?? ''))) {
        i = end - 1;
        continue;
      }
    }
    if (quote !== "'" && !powershell && char === '<') {
      const match = command[i - 1] !== '<' && HEREDOC.exec(rest());
      if (match) heredoc = { delimiter: match[3], stripTabs: match[1] === '-' };
      if (match && !quote) {
        endToken();
        i += match[0].length - 1;
        continue;
      }
    }
    if (quote) {
      if (char === quote) quote = '';
      else if (quote === '"' && char === escape && escapable.test(command[i + 1] ?? '')) token += command[(i += 1)];
      else token += char;
      continue;
    }
    const hereString = powershell && char === '@' && HERE_STRING.exec(rest());
    if (hereString) {
      token = hereString[0];
      i += hereString[0].length - 1;
    } else if (char === '"' || char === "'") {
      quote = char;
      token ??= '';
    } else if (char === escape && /^.(\r?\n)/.test(rest())) {
      i += command[i + 1] === '\r' ? 2 : 1;
    } else if (char === escape && /["'`#]/.test(command[i + 1] ?? '')) {
      token = (token ?? '') + command[(i += 1)];
    } else if (char === '#' && token === null) {
      const newline = command.indexOf('\n', i);
      i = (newline < 0 ? command.length : newline) - 1;
    } else if (char === '\n' || char === ';' || char === '|' || rest().startsWith('&&')) {
      if (char === '&') i += 1;
      endPart();
      if (char === '\n') lineStart = parts.length - 1;
    } else if (/\s/.test(char)) {
      endToken();
    } else {
      token = (token ?? '') + char;
    }
  }
  endToken();
  return quote ? null : parts;
}

/** Cách tách thô, không hiểu nháy và heredoc: thà chặn thừa còn hơn bỏ sót khi `parse` không đọc được lệnh */
function roughParse(command) {
  return command
    .split(/&&|\|\||[;|\n]/)
    .map((part) => [...part.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]));
}

function segments(command, powershell) {
  return (parse(command, powershell) ?? roughParse(command)).flatMap((tokens) => {
    // `bash -c "<lệnh>"`: chuỗi trong nháy cũng là lệnh
    const at = SHELL.test(tokens[0] ?? '') ? tokens.findIndex((t) => /^-\w*c$/.test(t)) : -1;
    return at > 0 && tokens[at + 1] ? segments(tokens[at + 1], false) : [tokens];
  });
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
for (const tokens of segments(command, input.tool_name === 'PowerShell')) {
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
