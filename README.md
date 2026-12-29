# quy-trinh-claude

Marketplace chứa plugin Claude Code `quy-trinh`: bộ skill dùng chung để lead viết wiki và spec, giao việc qua TaskFlow, và thành viên lập plan, code theo cùng một khuôn. Mã `TF-<id>` đi xuyên suốt từ story tới commit và PR, test bám theo các case nghiệm thu (AC) của spec.

Sơ đồ quy trình và hướng dẫn nhanh cho thành viên: https://datnt-dev-web.github.io/wf-claude/luong-giao-viec.html (GitHub Pages, lấy từ thư mục `docs/` của nhánh `main`).

## Trạng thái

Bản mới nhất: `0.2.3` (30-12-2026). Thay đổi của từng bản: `CHANGELOG.md`.

| Lệnh | Ai gọi | Làm gì | Trạng thái |
| --- | --- | --- | --- |
| `/quy-trinh:khoi-tao` | Lead, một lần mỗi dự án | Tạo `.claude/quy-trinh.json`, khai báo plugin trong `.claude/settings.json`, chép lệnh soát AC và workflow CI vào repo, thêm mục "Quy trình làm việc" vào `CLAUDE.md` | Đã có |
| `/quy-trinh:wiki <file>` | Lead | Phân tích yêu cầu của khách thành `docs/wiki.md`: YC, chức năng CN, quy tắc BR, câu hỏi cho khách Q-xx, lộ trình | Đã có |
| `/quy-trinh:code-md` | Lead | Bản đồ code `docs/code.md`: thư mục, module ↔ CN, helper dùng lại, vùng dùng chung, lệnh chạy | Đã có |
| `/quy-trinh:spec CN-xx` | Lead | Spec của một chức năng: bảng AC có cột "Kiểm bằng", thiết kế kỹ thuật, phạm vi ảnh hưởng | Đã có |
| `/quy-trinh:giao-viec CN-xx [--theo TF-<lần đổi>]` | Lead | Tạo story trên TaskFlow, ghi mã story vào wiki và spec; đổi người làm; tạo hoặc cập nhật việc theo một lần khách đổi yêu cầu | Đã có |
| `/quy-trinh:plan TF-<story>` | Thành viên | Lập `plan.md`, tạo task con cho mỗi phase, sinh khung test theo AC | Đã có |
| `/quy-trinh:code [TF-<id>]` | Thành viên | Viết test theo AC rồi code, commit mang mã task con, mở PR; làm cả việc lẻ không cần plan | Đã có |
| `/quy-trinh:nghiem-thu` | Lead, cuối đợt | Chạy lại toàn bộ test trên nhánh gốc, đối chiếu từng YC, BR, Q của wiki xem đã đủ và đã đạt chưa | Đã có |

**Vai của từng lệnh:** `wiki` là phân tích nghiệp vụ (BA). `spec` là case nghiệm thu (BA) và thiết kế kỹ thuật (tech lead). `giao-viec` là quản lý việc (PM). `plan` và `code` là của người lập trình. `nghiem-thu` là kiểm cuối (QA).

## Đúng và đủ theo yêu cầu gốc

| Chốt | Khi nào | Kiểm gì |
| --- | --- | --- |
| Soát chất lượng spec | Trong `/quy-trinh:spec`, trước khi trình lead | Bảng AC đủ ý của khách, đủ đầu vào sai, biên, quyền, trạng thái; không mơ hồ, không mâu thuẫn |
| Soát AC | Mọi PR, và mỗi lần push vào nhánh gốc | Mỗi YC của CN có AC; mỗi AC tự động có test chạy thật (todo, skip, bị `.only` loại ra đều không tính) |
| Test hồi quy | Cuối phase: phase và module bị ảnh hưởng. Cuối CN, mọi PR, push vào nhánh gốc: toàn bộ | Code mới không làm hỏng chỗ cũ |
| Chốt CN (`soat-ac.mjs --chot CN-xx`) | Trước khi mở PR của CN, hoặc PR làn Vừa có sửa AC; CI chạy lại trên PR đó | Mọi AC, kể cả kiểm tay, đã có `Pass` |
| Nghiệm thu (`soat-ac.mjs --nghiem-thu`) | Cuối đợt, trước khi bàn giao | Mọi YC, BR trong wiki đã đạt; mọi câu hỏi đã được khách trả lời |

Máy kiểm được mã và kết quả, không hiểu nội dung. Ba chỗ vẫn cần người đọc: lead duyệt AC có đúng ý khách, review đối chiếu test với Then, và người làm xác nhận phần kiểm tay.

Đi kèm plugin:
- `scripts/soat-ac.mjs`: soát mỗi AC kiểm tự động đã có test mang mã `CN-xx/AC-yy`, chốt CN, nghiệm thu cả dự án. `khoi-tao` chép file này vào repo dự án để CI chạy trên mọi PR.
- `ci/kiem-tra-pr.yml`: workflow CI mẫu. `khoi-tao` điền các lệnh của dự án (cài, lint, test) vào; sau đó là soát AC, chốt CN và kiểm tiêu đề PR có mã TF.
- Hook kiểm tên branch, chỉ ở repo có `.claude/quy-trinh.json`: chặn Claude Code tạo branch thiếu mã `TF-<id>`, vì webhook của TaskFlow chỉ gắn branch, commit, PR vào việc qua mã này.

Đã thiết kế, chưa làm: chuyển một CN đã làm ở chế độ Demo sang Thật bằng một story "Bổ sung test". Hiện lead tạo story đó bằng tay trên TaskFlow, và thành viên thêm phase mới vào `plan.md` có sẵn.

## Cài cho thành viên

Dự án khởi tạo từ bản 0.2.3: pull repo, mở Claude Code ở gốc repo rồi nhắn một câu bất kỳ. Claude theo mục "Thiết lập máy" trong `CLAUDE.md` để tự cài plugin và graphify, và đưa lệnh cài MCP `taskflow` cho bạn tự nhập mật khẩu. Các bước dưới đây dùng khi cài tay.

1. **MCP `taskflow`**, để Claude đọc story và tạo task con: chạy lệnh `claude mcp add …` ở mục MCP trong README của TaskFlow.
2. **graphify**, một lần mỗi máy, để Claude đo phạm vi ảnh hưởng của một việc (sửa chỗ này kéo theo file và module nào). Cần có `uv`:
   ```bash
   uv tool install graphifyy
   ```
   Máy chưa có graphify thì skill vẫn chạy, đo bằng Grep và ghi rõ điều đó.
3. **Plugin `quy-trinh`**, một lần cho mỗi bản clone của repo dự án đã chạy `khoi-tao`. Khai báo trong `.claude/settings.json` không tự cài plugin, nên phải chạy lệnh (`superpowers` được cài kèm):
   ```bash
   claude plugin marketplace add anthropics/claude-plugins-official
   claude plugin marketplace add datnt-dev-web/wf-claude
   claude plugin install quy-trinh@quy-trinh-claude --scope project
   ```
   Lệnh đầu cần vì `superpowers` nằm ở marketplace chính thức, và marketplace này không tự có khi cài bằng lệnh.
4. **Kiểm**: gõ `/quy-trinh:` trong Claude Code thấy danh sách lệnh là được. Câu trả lời đầu tiên của mỗi skill bắt đầu bằng dòng phiên bản, ví dụ `quy-trinh 0.2.3`.

Các lệnh ở bước 3 đã thử ngày 15-12-2026 trên cấu hình Claude Code trống (`CLAUDE_CONFIG_DIR` mới): `quy-trinh` 0.1.0 cài kèm `superpowers` 7.0.2.

Bản `superpowers` đã chạy thử cùng plugin: 7.0.2. Khi `superpowers` lên bản lớn, người giữ plugin chạy lại các kịch bản của `plan` và `code` (mục Phát triển) trước khi báo nhóm cập nhật.

## Cập nhật

Dự án có `"autoUpdate": true` trong `.claude/settings.json` thì plugin tự cập nhật. Cập nhật tay: chạy trong thư mục repo dự án, rồi mở lại Claude Code:

```bash
claude plugin marketplace update quy-trinh-claude
claude plugin update quy-trinh@quy-trinh-claude
```

## Lead: bắt đầu một dự án

1. `/quy-trinh:khoi-tao`: chọn dự án TaskFlow, nhánh gốc, lệnh test. Skill ghi file trên một branch tài liệu `feature/TF-<id>-tai-lieu-<đợt>`.
2. `/quy-trinh:wiki <file yêu cầu của khách>`: lần đầu skill hỏi làm chế độ Thật hay Demo.
3. `/quy-trinh:code-md`: khi repo đã có code.
4. `/quy-trinh:spec CN-xx`: cho các chức năng của đợt đầu.
5. Nói "xong đợt" để skill đẩy branch và mở PR tài liệu, rồi review và merge.
6. `/quy-trinh:nghiem-thu`: khi các CN của đợt đã merge, trước khi bàn giao.

## Chọn làn trước khi làm

Không phải việc nào cũng đi trọn vòng wiki → spec → story → plan. Claude đo phạm vi ảnh hưởng bằng graphify rồi xếp làn:

| Làn | Khi nào | Tài liệu |
| --- | --- | --- |
| Nhỏ | Phải đủ hết: việc TF thường; không thêm hành vi mới; không đổi contract; sửa tối đa 3 file code; ảnh hưởng gọn trong một module; không chạm vùng dùng chung; không chạm hành vi mà một AC mô tả | Không có |
| Vừa | Như Nhỏ, nhưng có ít nhất một điều: chạm hành vi mà một AC mô tả; ảnh hưởng lan sang module khác (tối đa 3 module); chạm vùng dùng chung | Khi chạm AC: sửa đúng các dòng AC trong `spec.md`, trong cùng PR code |
| Lớn | Có ít nhất một điều: chức năng mới; đổi contract; ảnh hưởng hơn 3 module; còn quyết định thiết kế để mở | Wiki, spec, story, plan |

Chi tiết nằm ở mục "Quy trình làm việc" mà `khoi-tao` thêm vào `CLAUDE.md` của dự án.

## Cấu trúc repo

```
.claude-plugin/marketplace.json   marketplace "quy-trinh-claude"
plugins/quy-trinh/
├── .claude-plugin/plugin.json    phiên bản, phụ thuộc superpowers
├── quy-tac-chung.md              quy tắc mọi skill đọc trước: cấu hình, chế độ, TaskFlow, branch tài liệu, đo phạm vi ảnh hưởng
├── skills/<tên>/SKILL.md         từng skill
├── mau/                          khuôn wiki, spec, plan, code.md, story, PR, mục CLAUDE.md
├── scripts/                      soat-ac.mjs, ten-branch.mjs
├── ci/                           workflow CI mẫu, đoạn chặn deploy
└── hooks/                        hook kiểm tên branch
docs/luong-giao-viec.html         trang sơ đồ (GitHub Pages)
tests/                            node --test; tests/fixture/ dựng dự án thử
```

## Phát triển

- Chạy test: `npm test` (Node 22 trở lên).
- Kiểm cấu trúc: `claude plugin validate .` và `claude plugin validate ./plugins/quy-trinh`.
- Dựng dự án thử để chạy skill thật: `node tests/fixture/tao-du-an-thu.mjs <thư mục> --project <id> [--demo] [--chua-khoi-tao | --da-merge]`. Dự án thử có `origin` git giả nằm cạnh nó và không đụng tới TaskFlow.
- Chạy skill ghi TaskFlow (`giao-viec`, `plan`, `code`) với MCP `taskflow` giả, không ghi gì lên TaskFlow thật: `node tests/fixture/taskflow-gia.mjs init <state.json> --project <id>`, rồi chạy `claude -p` kèm `--mcp-config <file> --strict-mcp-config`, trong đó file cấu hình khai báo server `taskflow` là `node tests/fixture/taskflow-gia.mjs serve <state.json>`. Mọi lần gọi tool được ghi vào `calls` của file trạng thái.
- Chạy skill từ mã nguồn: mở dự án thử bằng `claude --plugin-dir <đường dẫn tới plugins/quy-trinh>`; sửa skill xong thì gõ `/reload-plugins`.
- Sửa skill thì viết test hoặc kịch bản chạy thật trước, thấy nó fail, rồi mới sửa.

## Phát hành

1. Tăng `version` trong `plugins/quy-trinh/.claude-plugin/plugin.json` và `VERSION` trong `plugins/quy-trinh/scripts/soat-ac.mjs` cho bằng nhau. Bản `soat-ac.mjs` đã chép vào repo dự án mang số này ở dòng đầu, để biết khi nào cần chép lại.
2. Ghi `CHANGELOG.md`.
3. Chạy `npm test` và hai lệnh `claude plugin validate`.
4. Commit, gắn tag `v<version>`, push nhánh `main` và tag.
