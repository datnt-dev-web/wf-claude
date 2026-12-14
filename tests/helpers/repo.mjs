import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

// Tạo một thư mục tạm chứa các file cho sẵn (đường dẫn tương đối → nội dung).
export function makeRepo(files) {
  const root = mkdtempSync(join(tmpdir(), 'qt-'));
  for (const [path, content] of Object.entries(files)) {
    const full = join(root, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return root;
}
