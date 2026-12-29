# Changelog

## 0.2.3 (30-12-2026)

- Mẫu `CLAUDE.md`: thêm mục "Thiết lập máy". Thành viên pull repo rồi mở Claude Code thì Claude tự cài plugin `quy-trinh`, `superpowers` và graphify; MCP `taskflow` thì Claude đưa lệnh để thành viên tự nhập mật khẩu.
- `khoi-tao`: hỏi địa chỉ TaskFlow và gói MCP để điền vào mục trên; bật `autoUpdate` cho marketplace trong `.claude/settings.json`.
- Sửa hướng dẫn: khai báo trong `.claude/settings.json` không tự cài plugin, mỗi bản clone phải cài một lần.
- Dự án đã khởi tạo: gọi lại `/quy-trinh:khoi-tao` để nhận mục mới.

## 0.2.2 (27-12-2026)

- Hook tên branch: chữ `git switch -c …` nằm trong nội dung (heredoc, here-string, chuỗi trong nháy, chú thích) không còn bị coi là lệnh tạo branch. Trước đó ghi một file hướng dẫn hay một message có chữ này bằng lệnh shell thì bị chặn nhầm.

## 0.2.1 (27-12-2026)

- `spec`: thêm bước soát chất lượng bảng AC trước khi trình lead (ý trong lời khách, đầu vào sai, biên, quyền, trạng thái, Then đo được, mâu thuẫn). Chỗ khách phải chọn thì thành Q-xx, không tự chốt.
- Hook tên branch chỉ kiểm ở repo đã khởi tạo quy trình (có `.claude/quy-trinh.json`). Trước đó, cài plugin mức người dùng thì mọi repo trên máy đều bị chặn tạo branch thiếu mã TF.
- CI mẫu: sửa tiêu đề PR thì chạy lại; PR làn Vừa có sửa spec của một CN đã có plan cũng phải chốt CN.
- `code`: làn Vừa chạm AC thì chạy `soat-ac.mjs --chot CN-xx` trước khi mở PR.
- Dự án đã khởi tạo: gọi lại `/quy-trinh:khoi-tao` để nhận CI mới. CN làm từ trước 0.2.0 mà cột Kết quả còn trống thì PR đầu tiên sửa spec của CN đó sẽ đỏ tới khi kiểm nốt.

## 0.2.0 (23-12-2026)

"Đạt" giờ nghĩa là đúng và đủ theo yêu cầu gốc, không chỉ là có test mang mã AC.

- `soat-ac.mjs`: test bị skip (`.skip`, `xit`, `.fixme`, `{ skip: … }`, nằm trong `describe.skip`) hoặc bị `.only` của test khác loại ra thì không tính là đã phủ, báo `BỎ QUA`.
- `soat-ac.mjs --chot CN-xx`: soát cuối CN, mọi AC phải kiểm (tự động hay tay) phải có `Pass (<DD-MM-YYYY>)`; AC ghi `Không (…)` được liệt kê ở `KHÔNG KIỂM`.
- `soat-ac.mjs --nghiem-thu` và skill `/quy-trinh:nghiem-thu`: đối chiếu cả dự án từ từng YC, BR, Q của wiki tới kết quả; AC không có nguồn YC, BR cũng được liệt kê.
- CI mẫu: chạy cả khi push vào nhánh gốc; PR của story phải qua chốt CN.
- `code`: cuối CN chạy toàn bộ test ở cả hai chế độ, soát hành vi mới không thuộc AC nào, và dùng `commands.coverage` (tùy chọn) để tìm code mới chưa có test. Demo chạy cả test hồi quy cuối phase.
- Dự án đã khởi tạo bằng bản cũ: chép lại `scripts/quy-trinh/soat-ac.mjs`, sinh lại `.github/workflows/kiem-tra-pr.yml` và thay mục quy trình trong `CLAUDE.md` theo mẫu mới (gọi lại `/quy-trinh:khoi-tao`). PR đang mở của một CN sẽ đỏ nếu cột Kết quả chưa điền đủ.

## 0.1.1 (15-12-2026)

- Chống ghi nhầm dự án TaskFlow: `.claude/quy-trinh.json` thêm khóa bắt buộc `taskflowProjectName`. Trước lần đọc hay ghi đầu tiên, skill so tên dự án MCP trả về với tên này (MCP trỏ nhầm máy chủ hay tài khoản thì dừng). Mỗi task đọc bằng `get_task` phải thuộc đúng dự án, khác thì dừng. Bảng duyệt trước khi ghi có dòng `Dự án: …`.
- Dự án đã khởi tạo bằng 0.1.0: thêm `"taskflowProjectName": "<tên dự án đúng như trên TaskFlow>"` vào `.claude/quy-trinh.json` và chép lại `scripts/quy-trinh/soat-ac.mjs`.

## 0.1.0 (15-12-2026)

Bản đầu. Chạy thử với `superpowers` 7.0.2.

- Lead: `khoi-tao` (cấu hình dự án, CLAUDE.md, CI, hook tên branch), `wiki` (yêu cầu khách → YC, CN, câu hỏi mở), `code-md` (bản đồ code, vùng dùng chung), `spec` (bảng AC Given/When/Then cho một CN), `giao-viec` (story trên TaskFlow, đổi người làm, việc theo lần đổi yêu cầu).
- Thành viên: `plan` (plan.md theo khuôn `superpowers:writing-plans`, task con mỗi phase, khung test theo AC), `code` (ba làn Nhỏ / Vừa / Lớn, xếp làn theo phạm vi ảnh hưởng đo bằng graphify hoặc Grep; làn Lớn chạy `superpowers:executing-plans`; không bao giờ merge).
- Đổi yêu cầu theo mã TF: mỗi lần khách đổi là một việc tài liệu `TF-<id>`; YC/AC không xóa mà ghi Thay bởi / Bỏ; commit code có dòng `Theo: TF-<id>`.
- `scripts/soat-ac.mjs`: soát YC → AC → test, AC đã bỏ, `--plan`, `--ma-tran` (bảng truy vết cho thân PR), `--version`.
- `scripts/ten-branch.mjs`: tên branch theo mã TF, khớp quy tắc của TaskFlow.
- `ci/kiem-tra-pr.yml`: CI báo kết quả soát AC trên PR.
- Chưa có: chuyển CN từ Demo sang Thật (thiết kế 5.9), để 0.2.0.
- Kiểm thử: `npm test`, dự án thử `tests/fixture/tao-du-an-thu.mjs` (`--demo`, `--chua-khoi-tao`, `--da-merge`) và MCP `taskflow` giả `tests/fixture/taskflow-gia.mjs`.
