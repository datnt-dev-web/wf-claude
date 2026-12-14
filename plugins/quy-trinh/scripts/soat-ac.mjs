// quy-trinh 0.1.0: chép từ plugin, đừng sửa tay trong repo dự án
// Soát AC: mỗi AC kiểm tự động trong spec phải có test mang mã CN-xx/AC-yy.
// Cách gọi: node scripts/quy-trinh/soat-ac.mjs [--plan] [CN-xx …]   (--version: in phiên bản)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const VERSION = '0.1.0';

const CONFIG_PATH = join('.claude', 'quy-trinh.json');

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

/** Thư mục gần nhất (đi ngược lên) có `.claude/quy-trinh.json`, để chạy được từ thư mục con như `backend/` */
export function findRepoRoot(startDir) {
  let dir = resolve(startDir);
  for (;;) {
    if (existsSync(join(dir, CONFIG_PATH))) return dir;
    const parent = dirname(dir);
    if (parent === dir) {
      throw new ConfigError(`Không thấy ${CONFIG_PATH.replace(/\\/g, '/')}: dự án chưa được thiết lập, lead chạy /quy-trinh:khoi-tao trước.`);
    }
    dir = parent;
  }
}

function fail(message) {
  throw new ConfigError(`quy-trinh.json: ${message}`);
}

const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

export function loadConfig(rootDir) {
  let config;
  try {
    config = JSON.parse(readFileSync(join(rootDir, CONFIG_PATH), 'utf8'));
  } catch (error) {
    fail(`không đọc được (${error.message})`);
  }
  if (!config || typeof config !== 'object') fail('phải là một đối tượng JSON');

  if (!Number.isInteger(config.taskflowProjectId) || config.taskflowProjectId <= 0) {
    fail('"taskflowProjectId" phải là số nguyên dương');
  }
  if (!isNonEmptyString(config.baseBranch)) fail('thiếu "baseBranch"');
  if (!Array.isArray(config.automatedChecks) || config.automatedChecks.length === 0 || !config.automatedChecks.every(isNonEmptyString)) {
    fail('"automatedChecks" phải là mảng chuỗi, không rỗng');
  }
  if (!Array.isArray(config.testFiles) || config.testFiles.length === 0) fail('thiếu "testFiles"');
  config.testFiles.forEach((entry, i) => {
    if (!isNonEmptyString(entry?.glob)) fail(`"testFiles[${i}].glob" phải là chuỗi không rỗng`);
    if (!isNonEmptyString(entry.todo) || !entry.todo.includes('{name}')) {
      fail(`"testFiles[${i}].todo" phải chứa {name}`);
    }
  });
  if (!isNonEmptyString(config.commands?.test)) fail('thiếu "commands.test"');
  return config;
}

export class SpecError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SpecError';
  }
}

const AC_CODE = /^AC-\d{2,}$/;
const PENDING = /^Chờ (TF-\d+) \((.+)\)$/;

/** Tách một dòng bảng markdown thành ô; `\|` là dấu gạch đứng trong ô, không phải ranh giới cột */
function splitRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  return trimmed.split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, '|').trim());
}

export function parseAcTable(markdown) {
  // NFC để so được tên cột dù spec lưu ở dạng tách dấu
  const lines = markdown.normalize('NFC').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith('|')) continue;
    const header = splitRow(lines[i]);
    const codeCol = header.indexOf('Mã');
    const checkCol = header.indexOf('Kiểm bằng');
    if (codeCol === -1 || checkCol === -1) continue;
    const kindCol = header.indexOf('Loại');
    const rows = [];
    for (let j = i + 1; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const cells = splitRow(lines[j]);
      if (!AC_CODE.test(cells[codeCol] ?? '')) continue;
      rows.push({ code: cells[codeCol], kind: cells[kindCol] ?? '', check: cells[checkCol] ?? '' });
    }
    return rows;
  }
  throw new SpecError('Không thấy bảng AC (bảng có cột "Mã" và "Kiểm bằng")');
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function classifyCheck(check, automatedChecks) {
  const value = check.trim();
  const pending = PENDING.exec(value);
  if (pending) return { type: 'pending', taskKey: pending[1], planned: pending[2] };
  if (/^(Không|Tay)/.test(value)) return { type: 'skip' };
  // Khớp trọn chữ: "API (ma trận quyền)" là API, còn "APIX" thì không
  const auto = automatedChecks.some((name) => new RegExp(`^${escapeRegExp(name)}(\\s|\\(|$)`).test(value));
  return auto ? { type: 'auto' } : { type: 'skip' };
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build']);

// Glob kiểu posix tính từ gốc repo: "**/" là không hoặc nhiều thư mục, "*" và "?" không vượt qua "/"
export function globToRegExp(glob) {
  let source = '';
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (glob.startsWith('**/', i)) {
      source += '(?:.*/)?';
      i += 2;
    } else if (glob.startsWith('**', i)) {
      source += '.*';
      i += 1;
    } else if (char === '*') {
      source += '[^/]*';
    } else if (char === '?') {
      source += '[^/]';
    } else {
      source += escapeRegExp(char);
    }
  }
  return new RegExp(`^${source}$`);
}

/** Tự duyệt thư mục để cắt hẳn node_modules: duyệt đệ quy cả cây rồi mới lọc thì rất chậm ở repo lớn */
function walk(rootDir, relDir, out) {
  for (const entry of readdirSync(join(rootDir, relDir), { withFileTypes: true })) {
    const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(rootDir, rel, out);
    } else if (entry.isFile()) {
      out.push(rel);
    }
  }
  return out;
}

export function listTestFiles(rootDir, testFiles) {
  const patterns = testFiles.map((entry) => globToRegExp(entry.glob));
  return walk(rootDir, '', [])
    .filter((file) => patterns.some((re) => re.test(file)))
    .sort();
}

export function scanTestRefs(rootDir, files, cn) {
  const pattern = new RegExp(`\\b${escapeRegExp(cn)}/(AC-\\d{2,})\\b`, 'g');
  const refs = new Map();
  for (const file of files) {
    const lines = readFileSync(join(rootDir, file), 'utf8').normalize('NFC').split(/\r?\n/);
    lines.forEach((text, index) => {
      for (const match of text.matchAll(pattern)) {
        const list = refs.get(match[1]) ?? [];
        list.push({ file, line: index + 1, todo: text.includes('.todo(') });
        refs.set(match[1], list);
      }
    });
  }
  return refs;
}

const CN_DIR = /^(CN-\d{2,})(-|$)/;
const CN_ARG = /^CN-\d{2,}$/;
const CN_ROOT = join('docs', 'chuc-nang');

export function listCnDirs(rootDir) {
  const base = join(rootDir, CN_ROOT);
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && CN_DIR.test(entry.name))
    .map((entry) => {
      const dir = join(base, entry.name);
      return { cn: CN_DIR.exec(entry.name)[1], dir, hasPlan: existsSync(join(dir, 'plan.md')) };
    })
    .sort((a, b) => a.cn.localeCompare(b.cn));
}

export function checkCn({ rootDir, dir, cn, config, planMode }) {
  const specPath = join(dir, 'spec.md');
  if (!existsSync(specPath)) throw new SpecError(`${cn}: không có spec.md trong ${dir}`);
  let acs;
  try {
    acs = parseAcTable(readFileSync(specPath, 'utf8'));
  } catch (error) {
    if (error instanceof SpecError) throw new SpecError(`${cn}: ${error.message}`);
    throw error;
  }
  const refs = scanTestRefs(rootDir, listTestFiles(rootDir, config.testFiles), cn);
  const errors = [];
  const notes = [];
  const finding = (kind, ac, text) => ({ kind, ac, text });

  for (const { code, check } of acs) {
    const kind = classifyCheck(check, config.automatedChecks);
    const found = refs.get(code) ?? [];
    if (kind.type === 'pending') {
      notes.push(finding('CHỜ', code, `: chờ ${kind.taskKey} (${kind.planned})`));
    } else if (kind.type === 'auto') {
      if (found.length === 0) {
        errors.push(finding('THIẾU', code, ` (${check}): chưa có test`));
      } else if (!planMode && found.every((ref) => ref.todo)) {
        for (const ref of found) errors.push(finding('CÒN TODO', code, `: còn todo ở ${ref.file}:${ref.line}`));
      }
    }
  }
  const known = new Set(acs.map((ac) => ac.code));
  for (const [code, found] of refs) {
    if (!known.has(code)) {
      errors.push(finding('THỪA', code, `: có test ở ${found[0].file}:${found[0].line} nhưng spec không có AC này`));
    }
  }
  return { cn, errors, notes };
}

function formatFinding(cn, { kind, ac, text }) {
  // text bắt đầu bằng ": …" hoặc " (API): …", nối thẳng sau mã
  return `${kind.padEnd(9)} ${cn}/${ac}${text}`;
}

export function main(argv, io) {
  const planMode = argv.includes('--plan');
  if (argv.includes('--version')) {
    io.out(VERSION);
    return 0;
  }
  const wanted = argv.filter((arg) => arg !== '--plan');
  const bad = wanted.find((arg) => !CN_ARG.test(arg));
  if (bad) {
    io.err(`Tham số lạ: ${bad}. Cách gọi: node scripts/quy-trinh/soat-ac.mjs [--plan] [CN-xx …]`);
    return 2;
  }
  try {
    const rootDir = findRepoRoot(io.cwd);
    const config = loadConfig(rootDir);
    const dirs = listCnDirs(rootDir);
    let targets;
    if (wanted.length > 0) {
      targets = wanted.map((cn) => {
        const target = dirs.find((d) => d.cn === cn);
        if (!target) throw new SpecError(`${cn}: không có thư mục ${CN_ROOT.replace(/\\/g, '/')}/${cn}-…`);
        return target;
      });
    } else {
      targets = dirs.filter((d) => d.hasPlan);
      if (targets.length === 0) {
        io.out('Soát AC: không có CN nào có plan.md');
        return 0;
      }
    }
    let errorCount = 0;
    for (const target of targets) {
      const result = checkCn({ rootDir, dir: target.dir, cn: target.cn, config, planMode });
      for (const f of result.errors) io.out(formatFinding(result.cn, f));
      for (const f of result.notes) io.out(formatFinding(result.cn, f));
      errorCount += result.errors.length;
    }
    io.out(`Soát AC: ${targets.length} CN, ${errorCount === 0 ? 'đạt' : `${errorCount} lỗi`}`);
    return errorCount === 0 ? 0 : 1;
  } catch (error) {
    if (error instanceof ConfigError || error instanceof SpecError) {
      io.err(error.message);
      return 2;
    }
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2), {
    out: (line) => process.stdout.write(`${line}\n`),
    err: (line) => process.stderr.write(`${line}\n`),
    cwd: process.cwd(),
  });
}
