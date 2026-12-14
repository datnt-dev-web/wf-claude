# Quy tắc chung của các skill `quy-trinh`

Mọi skill `/quy-trinh:*` đọc file này trước bước đầu tiên của mình. Mỗi quy tắc dưới đây áp dụng khi điều kiện của nó đúng.

## 1. Dòng đầu tiên
Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh <version>`. `<version>` là trường `version` trong `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

## 2. Cấu hình dự án
- Đọc `.claude/quy-trinh.json` ở gốc repo (`git rev-parse --show-toplevel`).
- Không có file này: dừng và báo "Repo chưa thiết lập quy trình: lead chạy `/quy-trinh:khoi-tao` trước." Quy tắc này không áp cho skill `khoi-tao`.
- `baseBranch` là nhánh gốc. `commands` là các lệnh lint, typecheck, test, build. `automatedChecks` là các giá trị "Kiểm bằng" được kiểm tự động.

## 3. Chế độ Thật / Demo
- Cờ chế độ là dòng `> Chế độ: Thật` hoặc `> Chế độ: Demo` ở đầu `docs/wiki.md`. Thiếu dòng này, hoặc chưa có wiki, thì coi là Thật.
- Skill làm theo cột của chế độ đó trong bảng ở mục "Chế độ" của skill.

## 4. TaskFlow
- Đọc hay ghi TaskFlow đều qua MCP `taskflow` (tool `mcp__taskflow__*`). Không thấy các tool đó thì dừng và báo: "Chưa có MCP `taskflow`. Cài bằng lệnh `claude mcp add …` ở mục MCP trong README của TaskFlow, rồi mở lại phiên."
- Dự án TaskFlow là `taskflowProjectId` trong `.claude/quy-trinh.json`.
- **Ghi** (`create_task`, `update_task`, `add_task_dependency`), theo đúng thứ tự:
  1. Gọi `list_project_tasks` và bỏ những mục đã có (cùng tiêu đề, hoặc cùng cha và cùng tiêu đề). Nhờ vậy chạy lại skill không tạo trùng.
  2. Trình bảng những gì sẽ ghi (tiêu đề, người nhận, deadline, cha, phụ thuộc), rồi hỏi người dùng có đồng ý không.
  3. Ghi sau khi người dùng đồng ý.
  4. Gặp lỗi mạng mà không rõ đã ghi được chưa: gọi lại `list_project_tasks` để kiểm, rồi mới thử lại.

## 5. Branch tài liệu (skill của lead: `khoi-tao`, `wiki`, `code-md`, `spec`, `giao-viec`)
- Branch hiện tại khớp `feature/TF-<id>-tai-lieu-…`: làm luôn trên branch đó; mã việc tài liệu là `TF-<id>`.
- Branch hiện tại không khớp:
  1. Hỏi người dùng: "Mã việc tài liệu của đợt này là gì (TF-…)? Chưa có thì mình tạo việc `Tài liệu · <đợt>` giao cho bạn." Chọn tạo thì làm theo quy tắc ghi ở mục 4 (`create_task`, người nhận là `get_me`).
  2. Working tree còn thay đổi chưa commit thì hỏi người dùng xử lý trước, rồi mới đổi branch.
  3. `git fetch origin`. Lấy tên branch bằng `node "${CLAUDE_PLUGIN_ROOT}/scripts/ten-branch.mjs" feature <id> "Tài liệu <đợt>"`. Branch đó đã có trên `origin` thì checkout nó; chưa có thì tạo bằng `git switch --no-track -c <branch> origin/<baseBranch>`. Phải có `--no-track`: thiếu nó, branch mới theo dõi `origin/<baseBranch>`, và một lệnh `git push` trơn sẽ đẩy thẳng vào nhánh gốc.
- Làm các bước trên trước khi tạo hay sửa file nào của skill.
- Commit chỉ gồm các file skill vừa tạo hoặc sửa. Message là `TF-<id>: <việc>`, ví dụ `TF-310: wiki đợt 1`.
- Trước khi commit: liệt kê file kèm tóm tắt thay đổi, rồi hỏi "Commit các file này vào `<branch>`?". Người dùng đồng ý mới commit.
- Người dùng nói xong đợt thì hỏi trước khi push. Đồng ý thì `git push -u origin <branch>`, rồi `gh pr create --base <baseBranch> --title "TF-<id>: Tài liệu <đợt>"`; thân PR liệt kê các file tài liệu và các CN đã có spec. Không merge.

## 6. Skill `superpowers`
- Chỉ gọi skill `superpowers` ở bước mà `SKILL.md` của skill đang chạy ghi rõ, và gọi bằng tên đầy đủ (`superpowers:<tên>`).
- Khi gọi, áp các điểm phủ lên ghi ngay tại bước đó. Mục "Khi dùng superpowers trong dự án này" trong `CLAUDE.md` của dự án ghi cùng các điểm đó.
- Không thấy skill `superpowers:<tên>` trong danh sách skill: dừng và báo "Thiếu plugin superpowers: chạy `claude plugin install superpowers@claude-plugins-official`, rồi mở lại phiên."
