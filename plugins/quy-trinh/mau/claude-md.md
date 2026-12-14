## Quy trình làm việc (plugin `quy-trinh`)

Dự án này giao việc và làm việc theo plugin `quy-trinh` (cài kèm `superpowers`). Không dùng skill `phat-trien-module` cho dự án này.

**Tài liệu**
- `docs/wiki.md`: wiki chung. Dòng `> Chế độ: Thật / Demo` ở đầu áp cho cả dự án.
- `docs/code.md`: bản đồ code, quy ước đặt file, helper dùng lại, lệnh chạy và test.
- `docs/chuc-nang/CN-xx-<slug>/spec.md` và `plan.md`: spec (bảng AC) và plan của từng chức năng.
- `.claude/quy-trinh.json`: dự án TaskFlow, nhánh gốc, loại kiểm tự động, mẫu khung test, lệnh.

**Ai gọi gì**
| Người | Lệnh | Khi nào |
| --- | --- | --- |
| Lead | `/quy-trinh:wiki`, `/quy-trinh:code-md`, `/quy-trinh:spec CN-xx`, `/quy-trinh:giao-viec CN-xx` | Mỗi đợt tài liệu, trên branch tài liệu `feature/TF-<id>-tai-lieu-<dot>` |
| Thành viên | `/quy-trinh:plan TF-<story>` | Nhận story mới, hoặc nhắn mã story chưa có plan |
| Thành viên | `/quy-trinh:code` | Nói "làm tiếp", "code tiếp", hoặc nhắn mã task con `TF-<id>` |

**Quy tắc mã**
- Mỗi chức năng (CN) là một story trên TaskFlow; mỗi phase của plan là một task con.
- Branch mang mã story: `feature/TF-<story>-<slug>` (bugfix thì `bugfix/…`).
- Commit mang mã task con của phase đang làm: dòng đầu `TF-<task con>: <tóm tắt>`, thân có dòng `Phủ: CN-xx P1.2 · AC-02`.
- Tiêu đề PR: `TF-<story>: CN-xx <Tên> (TF-<task con>, …)`.
- Tên test chứa `CN-xx/AC-yy`. Không có AC thì không viết test: thấy thiếu test thì thêm AC vào spec trước (AC thêm sau khi CN đã merge ghi "Kiểm bằng" là `Chờ TF-<id> (<giá trị>)`).
- Soát AC: `node scripts/quy-trinh/soat-ac.mjs [--plan] [CN-xx]`. CI chạy lệnh này trên mọi PR.

### Khi dùng superpowers trong dự án này
Các điểm dưới đây đè lên cách làm mặc định của `superpowers`:
- Plan của CN nằm ở `docs/chuc-nang/CN-xx-<slug>/plan.md`, theo khuôn của `/quy-trinh:plan`; không lưu plan ở `docs/superpowers/plans/`.
- `writing-plans` (gọi trong `/quy-trinh:plan`): task có tiêu đề `### Task P1.2: <việc>` và dòng `**Phủ:** AC-…`; nhóm task theo phase mang mã TF; không hỏi chọn cách thực hiện ở cuối, bước sau là `/quy-trinh:code`.
- `brainstorming` (gọi trong `/quy-trinh:spec` khi CN còn quyết định thiết kế để mở): ghi kết quả vào mục 7 của `spec.md`; không tạo file trong `docs/superpowers/specs/`; không gọi `writing-plans` sau khi lead duyệt, vì plan là việc của người nhận story.
- `executing-plans` hoặc `subagent-driven-development` (gọi trong `/quy-trinh:code`, chế độ Thật): làm ngay trên branch story, không tạo worktree; commit theo quy tắc mã ở trên và đánh dấu `- [x]` trong `plan.md`; hết mỗi phase thì dừng để chuyển task con trên TaskFlow; vẫn chạy lượt review cả nhánh.
- Xong việc thì mở PR theo `/quy-trinh:code`; không merge tại máy, không dùng `finishing-a-development-branch`.
- Chế độ Demo: `/quy-trinh:code` không dùng `executing-plans` và `test-driven-development`; code trước, test luồng chính sau.
- Review Focus hay gỡ lỗi đòi thêm test: thêm AC vào spec trước, rồi mới viết test mang mã AC đó.
