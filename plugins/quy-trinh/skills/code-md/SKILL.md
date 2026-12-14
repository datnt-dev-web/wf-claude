---
name: code-md
description: "Tạo hoặc làm mới docs/code.md: bản đồ thư mục của repo, module nào thuộc CN nào, quy ước đặt file, helper dùng lại, lệnh chạy và test. Dùng sau khi dựng khung dự án hoặc khi thêm module."
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
---

# Bản đồ code `docs/code.md`

**Bước 0, làm trước mọi việc khác:**
1. Dùng tool Read đọc hết `${CLAUDE_PLUGIN_ROOT}/quy-tac-chung.md`. Các bước dưới đây dựa vào nó.
2. Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh <version>`, với `<version>` là trường `version` trong `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

Sau đó làm theo các bước dưới đây. Skill này không gọi skill `superpowers` nào.

`docs/code.md` là chỗ các skill `spec`, `plan` và `code` tra để biết code nằm đâu và nên đặt file mới ở đâu. Mọi dòng trong đó phải đúng với code thật: chỉ ghi điều đã thấy trong file, không ghi điều đoán.

## 1. Branch tài liệu
Theo `quy-tac-chung.md` mục 5. Thành viên thêm module trong lúc làm một CN thì sửa `docs/code.md` ngay trên branch story của mình (skill `code` nhắc việc này); khi đó bỏ qua bước này và không commit riêng.

## 2. Đọc code
- Danh sách file: `git ls-files`. Bỏ file sinh ra và file khóa: `dist/`, `build/`, `coverage/`, `node_modules/`, `*.lock`, `package-lock.json`, file `.min.*`.
- Gom thành cây thư mục sâu 2–3 cấp, mỗi thư mục có ý nghĩa ghi một dòng vai trò.
- Mỗi tầng (route, controller, service, component, hook, test…) đọc 1–2 file tiêu biểu, để rút ra quy ước đặt tên và đặt file.
- Tìm helper dùng lại được: hàm hay component dùng chung, được import từ nhiều nơi (đếm bằng Grep theo tên).
- Vùng dùng chung (mục 5): code mà sửa một chỗ thì nhiều module bị ảnh hưởng. Chọn công cụ theo `quy-tac-chung.md` mục 7 bước 1.
  - Ứng viên:
    - có graphify: chạy `graphify update .` (chạy trọn, không cắt output bằng `head`), lấy mục "God Nodes" trong `graphify-out/GRAPH_REPORT.md`;
    - các helper ở mục 4;
    - không có graphify: dùng Grep tìm các symbol được import từ nhiều file.
  - Lọc: `graphify def <tên>` (hoặc Grep) để biết file của ứng viên. Bỏ ứng viên không có file trong repo (thư viện ngoài như `react`, `@nestjs/common`), nằm trong file tài liệu (`*.md`), file test hay `scripts/quy-trinh/` (công cụ của plugin).
  - Giữ: ứng viên được dùng từ 2 module trở lên, không kể module chứa nó, theo bảng ở mục 2. Kiểm bằng `graphify affected <file> --depth 1` hoặc Grep nơi import.
  - Cộng các contract mà phía khác đọc, nếu thấy trong code: file type API dùng chung giữa backend và frontend, schema DB, guard hay hàm kiểm quyền, API mà client ngoài (extension, MCP, app di động) đọc.
  - Cột "Vì sao chung": các module dùng nó, hoặc `contract: <ai đọc>`.
- Lệnh lấy từ `commands` trong `.claude/quy-trinh.json`. Lệnh chạy app lấy từ `package.json`, Makefile hoặc README.
- Cột "Chức năng (CN)": lấy từ bảng CN trong `docs/wiki.md` và từ mục thiết kế kỹ thuật của các `spec.md`. Module không khớp CN nào thì ghi `(chưa có CN)` và nêu lý do ở cột Ghi chú. Không gán CN theo phỏng đoán.

## 3a. Chưa có `docs/code.md`: tạo mới
Viết theo khuôn `${CLAUDE_PLUGIN_ROOT}/mau/code.md`, đủ 7 mục. Khối tay ở mục 7 (giữa dòng `<!-- tay -->` và dòng `<!-- /tay -->`) để chữ mẫu cho lead viết.

## 3b. Đã có `docs/code.md`: làm mới
Mục tiêu: `git diff docs/code.md` chỉ chạm những dòng lệch với code.
1. So từng mục với kết quả bước 2, liệt kê các điểm lệch: thư mục mới hay đã xóa, module mới, CN đổi, lệnh đổi, helper mới, vùng dùng chung đổi.
2. Sửa từng điểm bằng Edit trên đúng dòng đó. Không viết lại cả file, không sắp lại thứ tự dòng, không sửa câu chữ của dòng vẫn còn đúng.
3. Dòng mới thêm vào cuối bảng của nó; với cây thư mục thì đặt đúng vị trí theo tên.
4. Khối tay, từ dòng `<!-- tay -->` tới dòng `<!-- /tay -->`, giữ nguyên từng byte. Thấy trong đó có điều đã sai với code thì báo lead, không tự sửa.
5. Sửa dòng `> Cập nhật:` thành ngày hôm nay.
6. Khuôn có mục mà file chưa có (ví dụ mục 5 "Vùng dùng chung" ở `code.md` lập bằng bản plugin cũ): thêm mục đó đúng vị trí theo khuôn và đánh lại số các mục sau nó; khối tay vẫn giữ nguyên.
7. Không có điểm lệch nào thì báo "docs/code.md đã khớp code", không sửa gì, không commit.

## 4. Trình lead, rồi commit
- Gửi danh sách điểm lệch đã sửa, cùng `git diff --stat docs/code.md` (file mới tạo thì ghi số dòng của file).
- Có module không gán được CN thì nêu ra để lead quyết.
- Ghi mục 5 đã lập bằng graphify hay Grep. Nhắc lead soát mục này: skill `code` dựa vào nó để xếp làn.
- Hỏi commit theo `quy-tac-chung.md` mục 5. Lead đồng ý thì commit với message `TF-<id>: làm mới docs/code.md` (lần đầu: `TF-<id>: tạo docs/code.md`).
