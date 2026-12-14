import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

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
