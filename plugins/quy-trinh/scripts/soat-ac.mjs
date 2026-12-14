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
