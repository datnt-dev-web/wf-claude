#!/usr/bin/env node
// Tên branch theo mã việc TaskFlow: `<feature|bugfix>/TF-<id>-<slug>`, tối đa 50 ký tự.
// Phải đồng bộ với `frontend/src/lib/branch-name.ts` của TaskFlow (và bản trong extension VS Code):
// webhook chỉ gắn branch vào việc qua mã TF-<id>, còn slug lệch thì tab Phát triển gợi ý tên khác.
import { pathToFileURL } from 'node:url';

const TASK_KEY_PREFIX = 'TF';
const MAX_BRANCH_LENGTH = 50;
const PREFIXES = ['feature', 'bugfix'];

/** Bỏ dấu tiếng Việt, chữ thường, ký tự lạ thành "-" */
export function slugify(title) {
  return title
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function branchName(prefix, taskId, title) {
  const base = `${prefix}/${TASK_KEY_PREFIX}-${taskId}`;
  const slug = slugify(title);
  if (!slug) return base;
  return `${base}-${slug}`.slice(0, MAX_BRANCH_LENGTH).replace(/-+$/, '');
}

const USAGE = 'Cách dùng: node ten-branch.mjs <feature|bugfix> <id> <tiêu đề…>\n           node ten-branch.mjs slug <tên…>\n';

function main(argv) {
  if (argv[0] === 'slug') {
    const slug = slugify(argv.slice(1).join(' '));
    if (!slug) {
      process.stderr.write(USAGE);
      return 2;
    }
    process.stdout.write(`${slug}\n`);
    return 0;
  }
  const [prefix, id, ...words] = argv;
  if (!PREFIXES.includes(prefix) || !/^[1-9]\d*$/.test(id ?? '') || words.length === 0) {
    process.stderr.write(USAGE);
    return 2;
  }
  process.stdout.write(`${branchName(prefix, Number(id), words.join(' '))}\n`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2)));
}
