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
- Đọc hay ghi TaskFlow đều qua MCP `taskflow` (tool `mcp__taskflow__*`). Không thấy các tool đó thì dừng và báo: "Chưa có MCP `taskflow`. Cài theo mục "Thiết lập máy" trong `CLAUDE.md` của dự án (không có mục đó thì theo README của TaskFlow), rồi mở lại phiên." Kèm luôn khối lệnh ở mục đó, để người dùng tự chạy vì lệnh cần mật khẩu.
- Dự án TaskFlow là `taskflowProjectId` trong `.claude/quy-trinh.json`, tên của nó là `taskflowProjectName`.
- **Kiểm đúng dự án** trước lần đọc hay ghi TaskFlow đầu tiên của phiên: gọi `get_project_context` với `taskflowProjectId`. Tên dự án trả về khác `taskflowProjectName`, hoặc gọi lỗi, thì dừng, không đọc hay ghi gì thêm, và báo: "MCP `taskflow` đang trỏ tới dự án <id> · <tên trả về>, còn cấu hình ghi <taskflowProjectName>. Kiểm lại MCP (đúng máy chủ TaskFlow, đúng tài khoản) hoặc `.claude/quy-trinh.json`." Mã `TF-` đánh số chung cho mọi dự án và cùng một id có thể là hai dự án khác nhau ở hai máy chủ, nên chỉ so id là không đủ.
- **Task phải thuộc dự án này:** mỗi task đọc bằng `get_task` (mã người dùng đưa, story, task con, việc tìm được) phải có `project.id` bằng `taskflowProjectId`. Khác thì dừng, không ghi gì, và báo: "TF-<id> thuộc dự án <project.name>, không phải <taskflowProjectName>. Kiểm lại mã việc."
- Chỉ ghi vào task có sẵn (`update_task`, `add_task_dependency`, làm `parentId` hay `dependsOnIds` của `create_task`) khi task đó đã qua bước kiểm trên trong phiên này. Mọi `create_task` đều truyền `projectId` = `taskflowProjectId`.
- Bảng trình trước khi ghi có dòng đầu `Dự án: <taskflowProjectName> (id <taskflowProjectId>)`, để người duyệt thấy việc sẽ ghi vào đâu.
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

## 7. Đo phạm vi ảnh hưởng (khi skill đang chạy ghi bước đo)
Cỡ của một việc đo bằng phạm vi ảnh hưởng, không bằng số dòng sửa: một dòng sửa trong hàm dùng chung có thể làm hỏng nhiều module. Skill `code` dùng mục này để xếp làn, `plan` để lập bản đồ file và chọn test hồi quy, `spec` để điền mục 8 của spec.

1. **Công cụ.** Chạy `graphify --version`. Có lệnh thì dùng graphify. Không có thì dùng GitNexus nếu repo đã có index và có skill `gitnexus-impact-analysis`. Không có cả hai thì dùng Grep theo tên symbol và đọc nơi gọi. Không tự cài công cụ. Không chạy `/graphify` đầy đủ: bước đọc tài liệu của nó gọi model, tốn token.
2. **Làm mới đồ thị.** Trước mỗi lần đo, chạy `graphify update .` ở gốc repo. Chạy trọn lệnh, không cắt output bằng `head`: lệnh bị ngắt giữa chừng thì không ghi đồ thị. Lệnh này chỉ đọc cấu trúc code, không gọi model, mất vài giây. Đồ thị cũ thiếu các lời gọi mới, nên đo sai. `graphify-out/` không commit; thấy nó trong `git status` thì báo người dùng thêm vào `.gitignore`.
3. **Tìm điểm sửa.** Dùng `graphify query "<mô tả việc>"` và `graphify def <tên>`, rồi đọc đúng các dòng chúng trỏ tới. Điểm sửa là các file và hàm sẽ đổi.
4. **Đo.**
   - Mỗi file sẽ sửa: `graphify affected <file> --depth 2`.
   - Mỗi hàm sẽ đổi chữ ký hay hành vi: `graphify callers <file>:<tên> --depth 2`. Tính cả các dòng lệnh này báo "graph-miss" (rg thấy mà đồ thị thiếu). Lệnh báo "ambiguous" thì chạy lại với đúng `<file>:<tên>` nó liệt kê.
5. **Quy đổi.**
   - Đếm theo file, bỏ trùng: kết quả `affected` có cả dòng file lẫn dòng hàm của cùng một file.
   - File test trong kết quả thành danh sách "test sẽ chạy", không tính vào vùng ảnh hưởng.
   - Mỗi file còn lại gán vào một module theo bảng "Module ↔ chức năng" của `docs/code.md`. File không thuộc dòng nào tính là một module riêng, ghi "chưa có trong code.md".
   - CN bị ảnh hưởng lấy từ cột CN của các module đó.
   - Đối chiếu mục "Vùng dùng chung" của `docs/code.md` với điểm sửa và vùng ảnh hưởng.
   - Contract: việc có đổi hình dạng request/response, type dùng chung, schema DB hay quyền không.
6. **Kết quả.** Một khối đúng các dòng sau. Dòng nào không có gì thì ghi "không", không bỏ dòng:

```
Phạm vi ảnh hưởng
- Điểm sửa: <file:dòng, tên hàm>
- Vùng ảnh hưởng: <N> file, <M> module (<tên module>)
- CN bị ảnh hưởng: <CN-xx, …> / không
- Vùng dùng chung: <mục bị chạm> / không
- Contract: không đổi / đổi <gì>
- Test sẽ chạy: <file test> / không có
- Đo bằng: graphify / GitNexus / Grep
```

Đo bằng Grep thì kết quả kém chắc hơn đồ thị: nói rõ điều đó với người dùng.

## 8. Mã TF khi đổi yêu cầu
Webhook của TaskFlow gắn branch, commit, PR vào việc qua mã `TF-<id>`: tối đa 10 mã mỗi lần, chỉ mã thuộc dự án.
- **Commit:** webhook đọc mọi dòng của message và tên branch. Commit hiện ở tab Phát triển của mọi việc có mã trong đó; việc đang ở cột "cần làm" chuyển sang "đang làm".
- **PR:** webhook chỉ đọc tiêu đề và tên branch, không đọc thân PR. PR merge vào nhánh gốc thì việc có mã ở hai chỗ đó sang "xong", trừ khi việc còn việc con chưa xong.
- Việc đã "xong" không bị kéo lại khi có commit mới nhắc mã của nó.

Vì vậy:
- **Mỗi lần khách đổi yêu cầu là một việc tài liệu**, tên `Tài liệu · đổi yêu cầu <tóm tắt>`, tạo và dùng như mục 5. Branch lấy bằng `node "${CLAUDE_PLUGIN_ROOT}/scripts/ten-branch.mjs" feature <id> "Tài liệu đổi yêu cầu <tóm tắt>"`. Mã việc này là mã lần đổi, dùng ở mọi chỗ: cột Nguồn và Trạng thái của YC, mục 10 của wiki, "Kiểm bằng" và mục 9 của spec. Không đặt mã riêng kiểu CR-xx. Merge PR tài liệu thì việc này sang "xong".
- **Commit code làm theo một lần đổi** thêm dòng `Theo: TF-<lần đổi>` vào thân commit, để tab Phát triển của lần đổi hiện commit đó. Mô tả của việc mới có dòng `Theo: TF-…`, mô tả story đang làm có dòng `Đổi theo TF-…`: lấy mã từ đó.
- **Không ghi mã lần đổi vào tiêu đề PR hay tên branch code.** Hai chỗ đó quyết định việc nào sang "xong" khi merge. Cũng không ghi nó vào tiêu đề việc mới (dùng hậu tố `(đổi yêu cầu)`): TaskFlow lấy slug branch từ tiêu đề, và webhook so mã không phân biệt hoa thường, nên `…-doi-theo-tf-320` cũng bị gắn vào lần đổi.
- **Tình trạng một CN** lấy từ repo, không từ cột trên TaskFlow. Chạy `git fetch origin` trước, rồi:

| Tình trạng | Dấu hiệu |
| --- | --- |
| `chưa spec` | Cột Spec của CN trong bảng chức năng trống |
| `đã spec, chưa giao` | Cột Story trống |
| `đang làm` | Có story; `git cat-file -e origin/<baseBranch>:docs/chuc-nang/CN-xx-<slug>/plan.md` báo không có |
| `đã merge` | `plan.md` đã có trên `origin/<baseBranch>` (plan merge cùng PR code của story) |
