---
name: nghiem-thu
description: "Nghiệm thu cả dự án hoặc cuối một đợt: chạy lại toàn bộ test trên nhánh gốc, rồi đối chiếu từng YC, BR, câu hỏi Q trong wiki xem đã làm đủ và đã kiểm đạt chưa. Dùng khi lead hỏi còn thiếu gì so với yêu cầu của khách, hoặc trước khi bàn giao cho khách."
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
---

# Nghiệm thu theo yêu cầu gốc

**Bước 0, làm trước mọi việc khác:**
1. Dùng tool Read đọc hết `${CLAUDE_PLUGIN_ROOT}/quy-tac-chung.md`. Các bước dưới đây dựa vào nó.
2. Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh <version>`, với `<version>` là trường `version` trong `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

Sau đó làm theo các bước dưới đây. Skill này không gọi skill `superpowers` nào.

**Skill này chỉ đọc và báo cáo.** Không sửa code, spec, wiki hay TaskFlow, và không tự ghi `Pass`: chỗ chưa đạt thì chỉ ra lệnh để xử lý.

## 1. Lấy đúng bản cần nghiệm thu
- Working tree còn thay đổi chưa commit: hỏi người dùng xử lý trước.
- `git fetch origin`, rồi `git switch --detach origin/<baseBranch>`. Ghi lại branch cũ và mã commit đang nghiệm thu. Xong bước 3 thì quay lại branch cũ.

## 2. Đúng: chạy lại toàn bộ kiểm
- Chạy mọi lệnh có trong `commands`, theo thứ tự `install`, `lint`, `typecheck`, `build`, `test`. Đây là lượt hồi quy của cả dự án: các CN đã merge riêng lẻ giờ chạy cùng nhau.
- `node scripts/quy-trinh/soat-ac.mjs`.
- Lệnh nào đỏ thì vẫn chạy tiếp các lệnh sau, để báo đủ một lượt.

## 3. Đủ: đối chiếu với yêu cầu gốc
Chạy `node scripts/quy-trinh/soat-ac.mjs --nghiem-thu`. Báo `Tham số lạ` thì bản chép trong repo đã cũ: chạy bản `${CLAUDE_PLUGIN_ROOT}/scripts/soat-ac.mjs` và nhắc lead chép lại.

Mỗi dòng chưa đạt ứng với một việc tiếp:

| Tình trạng | Nghĩa | Việc tiếp |
| --- | --- | --- |
| `chưa thuộc CN nào` | Yêu cầu của khách bị bỏ sót | `/quy-trinh:wiki`: xếp vào một CN, hoặc ghi mã YC vào "Không làm" kèm lý do |
| `chưa có spec`, `chưa có AC nào ghi nguồn` | Chưa có case nghiệm thu | `/quy-trinh:spec CN-xx` |
| `chưa đạt` | AC chưa có Pass, còn chờ việc khác, hoặc có Pass mà test không còn chạy | CN đang làm: `/quy-trinh:code TF-<story>`. CN đã merge: tạo việc cho AC đó |
| `không kiểm` | AC ghi `Không (…)`, chưa ai kiểm | Lead chấp nhận, hoặc chuyển sang kiểm (`/quy-trinh:spec` bước 6) |
| `khách chưa trả lời` | Đang làm theo `[Giả định]` | Gửi câu hỏi cho khách, rồi `/quy-trinh:wiki <câu trả lời>` |

Dòng `AC nguồn khác` gom các AC không ghi nguồn YC hay BR (vai trò, `[Suy luận]`) của một CN; đọc cột Tình trạng như các dòng khác.

Lệnh chỉ đối chiếu mã. Đọc thêm phần nó không thấy được: với mỗi YC báo `Đạt`, so cột "Lời khách (trích)" trong wiki với Then của các AC ghi nguồn YC đó. Ý nào trong lời khách mà không AC nào kiểm thì ghi vào mục "Nghi thiếu" của báo cáo.

## 4. Báo cáo
Gửi người dùng một tin:
1. Kết luận một dòng: `Đạt`, hoặc `Chưa đạt: <n> mục`. Chỉ ghi `Đạt` khi mọi lệnh ở bước 2 xanh, lệnh ở bước 3 thoát 0 và không có mục "Nghi thiếu".
2. Commit đã nghiệm thu, chế độ Thật hay Demo, và kết quả từng lệnh. Lệnh không có trong `commands` thì ghi "không khai".
3. Các mục chưa đạt: mã, lời khách, thiếu gì, lệnh xử lý.
4. "Nghi thiếu": YC, ý chưa được kiểm, AC gần nhất.
5. Bảng đầy đủ mà lệnh in ra.

Nghiệm thu một đợt: YC của các CN thuộc đợt sau vẫn hiện là chưa đạt. Tách chúng thành nhóm riêng "Thuộc đợt sau" (theo mục 8 của wiki), và kết luận riêng cho đợt đang xét.
