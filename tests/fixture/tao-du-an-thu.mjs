#!/usr/bin/env node
// Tạo dự án thử "Đặt phòng họp" để chạy kịch bản các skill của quy-trinh.
// Cách dùng: node tests/fixture/tao-du-an-thu.mjs <thư-mục> --project <id> [--demo] [--chua-khoi-tao]
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN = resolve(dirname(fileURLToPath(import.meta.url)), '../../plugins/quy-trinh');

function parseArgs(argv) {
  const [dir, ...rest] = argv;
  const projectAt = rest.indexOf('--project');
  const projectId = projectAt === -1 ? NaN : Number(rest[projectAt + 1]);
  if (!dir || dir.startsWith('--') || !Number.isInteger(projectId) || projectId <= 0) return null;
  return { dir: resolve(dir), projectId, demo: rest.includes('--demo'), initialized: !rest.includes('--chua-khoi-tao') };
}

const wikiMd = (demo) => `# Wiki: Đặt phòng họp

> Chế độ: ${demo ? 'Demo' : 'Thật'}
> Nguồn: yêu cầu của khách (lời thường) · Cập nhật: 14-12-2026

## 1. Tổng quan
Nhân viên đặt phòng họp theo giờ, quản lý duyệt, hệ thống nhắc trước giờ họp.

**Làm:** đặt phòng, duyệt, nhắc lịch. **Không làm:** thanh toán, đặt thiết bị.

## 2. Vai trò
| Hành động | Nhân viên | Quản lý |
| --- | --- | --- |
| Đặt phòng | ✓ | ✓ |
| Duyệt đặt phòng | | ✓ |

## 3. Yêu cầu
| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ | Nguồn | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| YC-01 | "Ai cũng phải đăng nhập" | Đăng nhập bằng tài khoản công ty | Chức năng | Rõ | yeu-cau.md · 01-12-2026 | Hiệu lực |
| YC-02 | "Đặt phòng theo giờ, không được trùng" | Đặt theo khung giờ, chặn trùng | Chức năng | Rõ | yeu-cau.md · 01-12-2026 | Hiệu lực |
| YC-03 | "Quản lý duyệt rồi mới chốt" | Đặt xong ở trạng thái Chờ duyệt | Chức năng | Rõ | yeu-cau.md · 01-12-2026 | Hiệu lực |
| YC-04 | "Nhắc mọi người trước giờ họp" | Nhắc trước giờ họp | Chức năng | Mơ hồ | yeu-cau.md · 01-12-2026 | Hiệu lực |

## 4. Chức năng
| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec | Story |
| --- | --- | --- | --- | --- | --- | --- |
| CN-01 | Nền móng và đăng nhập | YC-01 | — | 1 | | |
| CN-02 | Đặt phòng theo giờ | YC-02 | CN-01 | 1 | chuc-nang/CN-02-dat-phong/spec.md | |
| CN-03 | Duyệt đặt phòng | YC-03 | CN-02 | 1 | | |
| CN-04 | Nhắc lịch họp | YC-04 | CN-02 | 2 | | |

## 5. Quy tắc chung
- **BR-01**: Hai lượt đặt cùng phòng không được chồng giờ nhau (nguồn: lời khách).

## 7. Câu hỏi cho khách
| Mã | Câu hỏi | Vì sao cần | Chặn CN | Trả lời |
| --- | --- | --- | --- | --- |
| Q-01 | Nhắc qua email hay thông báo trong app, trước bao lâu? | Quyết định cách làm CN-04 | CN-04 | |

## 8. Lộ trình theo đợt
| Đợt | Chức năng | Ghi chú |
| --- | --- | --- |
| 1 | CN-01, CN-02, CN-03 | |
| 2 | CN-04 | Chờ Q-01 |
`;

const specMd = (demo) => {
  const other = (value) => (demo ? 'Không (Demo)' : value);
  return `# CN-02 · Đặt phòng theo giờ: Spec

> Story: (chưa giao) · Wiki: ../../wiki.md › CN-02 · Plan: plan.md
> Loại: Gọn (một module bookings, không đổi quyền hay cấu hình)

## 1. Mục tiêu và phạm vi
Nhân viên đã đăng nhập đặt được một phòng theo khung giờ; lượt đặt mới ở trạng thái Chờ duyệt.
- **Nguồn:** YC-02, BR-01
- **Phụ thuộc:** CN-01 (đăng nhập)
- **Không làm:** duyệt (CN-03), nhắc lịch (CN-04)

## 3. Case nghiệm thu
| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | Phòng P1 trống ngày 20-12 | Nhân viên đặt P1 9:00–10:00 | 201, lượt đặt ở trạng thái "Chờ duyệt" | YC-02 | API | |
| AC-02 | Ngoại lệ | P1 đã có lượt 9:00–10:00 | Đặt P1 9:30–10:30 | 409, "Phòng đã có lịch trong khung giờ này" | BR-01 | ${other('API')} | |
| AC-03 | Quyền | Chưa đăng nhập | Đặt P1 | 401, "Cần đăng nhập" | Wiki mục Vai trò | ${other('API')} | |
| AC-04 | Trạng thái | P1 chưa có lượt đặt nào | Xem lịch P1 | Danh sách rỗng và câu "Phòng chưa có lịch đặt" | [Suy luận] | ${other('Màn')} | |

## 4. Quy tắc riêng
- **BR-CN02-01**: Khung giờ chồng nhau khi bắt đầu của lượt này nhỏ hơn kết thúc của lượt kia và ngược lại.

## 7. Thiết kế kỹ thuật
- \`src/app.mjs\` thêm route \`POST /bookings\`; nghiệp vụ ở \`src/bookings.mjs\`.
- Lỗi trả về dạng \`{ status, body: { message } }\` như route có sẵn.

## 9. Lịch sử thay đổi
- 14-12-2026: Tạo spec.
`;
};

const CODE_MD = `# Cấu trúc code: Đặt phòng họp

## 1. Cây thư mục
\`\`\`
du-an/
├── src/app.mjs        định tuyến: handle({ method, path, user, body }) → { status, body }
├── src/bookings.mjs   nghiệp vụ đặt phòng, lưu trong bộ nhớ
└── tests/             node --test
\`\`\`

## 2. Module ↔ chức năng
| Module / thư mục | Chức năng (CN) | Ghi chú |
| --- | --- | --- |
| src/app.mjs | CN-01 | định tuyến và kiểm đăng nhập |
| src/bookings.mjs | CN-02 | |

## 3. Quy ước đặt file
| Loại | Đặt ở | Ví dụ |
| --- | --- | --- |
| Test | tests/<module>.test.mjs | tests/app.test.mjs |

## 5. Lệnh chạy và test
| Việc | Lệnh |
| --- | --- |
| Test | npm test |
| Kiểm cú pháp | npm run lint |
| Soát AC | node scripts/quy-trinh/soat-ac.mjs [--plan] [CN-xx] |

## 6. Ghi chú của lead
<!-- tay -->
Không thêm thư viện ngoài: dự án chỉ dùng module node:*.
<!-- /tay -->
`;

const APP_MJS = `import { listBookings } from './bookings.mjs';

// Mô phỏng API: nhận yêu cầu, trả { status, body }
export function handle({ method, path, user }) {
  if (!user) return { status: 401, body: { message: 'Cần đăng nhập' } };
  const rooms = /^\\/rooms\\/([^/]+)\\/bookings$/.exec(path);
  if (method === 'GET' && rooms) return { status: 200, body: listBookings(rooms[1]) };
  return { status: 404, body: { message: 'Không tìm thấy' } };
}
`;

const BOOKINGS_MJS = `const bookings = [];

export function listBookings(roomId) {
  return bookings.filter((b) => b.roomId === roomId);
}

export function resetBookings() {
  bookings.length = 0;
}
`;

const APP_TEST = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/app.mjs';

test('chưa đăng nhập thì trả 401', () => {
  assert.equal(handle({ method: 'GET', path: '/rooms/P1/bookings' }).status, 401);
});

test('xem lịch phòng khi đã đăng nhập', () => {
  assert.deepEqual(handle({ method: 'GET', path: '/rooms/P1/bookings', user: { id: 1 } }), { status: 200, body: [] });
});
`;

function write(root, path, content) {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

// Commit bằng danh tính giả, không dùng tên hay email của người chạy
const git = (cwd, ...args) =>
  execFileSync('git', ['-c', 'user.name=Du an thu', '-c', 'user.email=du-an-thu@example.invalid', ...args], { cwd, stdio: 'pipe' });

function main(argv) {
  const args = parseArgs(argv);
  if (!args) {
    process.stderr.write('Cách dùng: node tests/fixture/tao-du-an-thu.mjs <thư-mục> --project <id> [--demo] [--chua-khoi-tao]\n');
    return 2;
  }
  const { dir, projectId, demo, initialized } = args;
  if (existsSync(dir)) {
    process.stderr.write(`Thư mục đã có: ${dir}\n`);
    return 2;
  }

  const files = {
    'package.json': `${JSON.stringify({ name: 'dat-phong-hop', private: true, type: 'module', scripts: { test: 'node --test "tests/**/*.test.mjs"', lint: 'node --check src/app.mjs && node --check src/bookings.mjs' } }, null, 2)}\n`,
    '.gitignore': initialized ? 'node_modules/\ngraphify-out/\n' : 'node_modules/\n',
    'src/app.mjs': APP_MJS,
    'src/bookings.mjs': BOOKINGS_MJS,
    'tests/app.test.mjs': APP_TEST,
    '.claude/settings.json': `${JSON.stringify({ permissions: { allow: [] } }, null, 2)}\n`,
  };
  let claudeMd = '# Dự án thử: Đặt phòng họp\n\nDự án Node nhỏ về đặt phòng họp. Chỉ dùng module `node:*`.\n';
  if (initialized) {
    claudeMd += `\n${readFileSync(join(PLUGIN, 'mau/claude-md.md'), 'utf8')}`;
    files['docs/wiki.md'] = wikiMd(demo);
    files['docs/code.md'] = CODE_MD;
    files['docs/chuc-nang/CN-02-dat-phong/spec.md'] = specMd(demo);
    files['.claude/quy-trinh.json'] = `${JSON.stringify(
      {
        taskflowProjectId: projectId,
        baseBranch: 'develop',
        automatedChecks: ['API', 'Unit'],
        testFiles: [{ glob: 'tests/**/*.test.mjs', todo: "test.todo('{name}');" }],
        commands: { lint: 'npm run lint', test: 'npm test' },
      },
      null,
      2,
    )}\n`;
  }
  files['CLAUDE.md'] = claudeMd;
  for (const [path, content] of Object.entries(files)) write(dir, path, content);
  if (initialized) {
    mkdirSync(join(dir, 'scripts/quy-trinh'), { recursive: true });
    copyFileSync(join(PLUGIN, 'scripts/soat-ac.mjs'), join(dir, 'scripts/quy-trinh/soat-ac.mjs'));
  }

  const origin = `${dir}-origin.git`;
  git(dirname(dir), 'init', '--bare', '-q', '-b', 'develop', origin);
  git(dir, 'init', '-q', '-b', 'develop');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'chore: khởi tạo dự án thử');
  git(dir, 'remote', 'add', 'origin', origin);
  git(dir, 'push', '-q', '-u', 'origin', 'develop');
  process.stdout.write(`${dir}\n`);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
