---
name: plan
description: "Lập plan cho một story TF-<id> đã được giao: đọc spec, tạo branch, viết plan.md theo khuôn chung, tạo mỗi phase một task con trên TaskFlow, sinh khung test it.todo cho các AC. Dùng khi thành viên nhận việc mới hoặc nhắn mã story chưa có plan."
argument-hint: "TF-<id>"
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
---

# Lập plan cho một story

**Bước 0, làm trước mọi việc khác:**
1. Dùng tool Read đọc hết `${CLAUDE_PLUGIN_ROOT}/quy-tac-chung.md`. Các bước dưới đây dựa vào nó.
2. Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh <version>`, với `<version>` là trường `version` trong `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

Skill này gọi `superpowers:writing-plans` ở bước 3, với các điểm phủ lên ghi ngay tại bước đó.

Một story là một CN. Người nhận story lập plan, tạo và sở hữu các task con (mỗi phase một task con), rồi làm bằng `/quy-trinh:code`.

## Chế độ
| | Thật | Demo |
| --- | --- | --- |
| Thứ tự bước trong task | Test trước (thấy fail), rồi code | Code trước, rồi test |
| AC có khung test | Mọi AC có "Kiểm bằng" thuộc `automatedChecks` | Chỉ AC loại `Chính` có "Kiểm bằng" thuộc `automatedChecks` |
| Kiểm cuối phase | `commands.lint`, `commands.typecheck`, test của phase, test của module khác trong vùng ảnh hưởng | `commands.typecheck`, `commands.build`, các test đã có của phase, test của module khác trong vùng ảnh hưởng |

## 1. Đọc story
- Mã việc lấy từ `$ARGUMENTS`. Không có thì lấy từ tên branch hiện tại (`feature/TF-<id>-…`); vẫn không có thì hỏi.
- `get_task TF-<id>`. Tìm trong mô tả một dòng bắt đầu bằng `Spec: `: đó là đường dẫn spec, tính từ gốc repo.
  - **Không có dòng `Spec:`**: đây là việc lẻ, không cần plan. Dừng, không tạo branch, file hay task con nào, và báo: "TF-<id> là việc lẻ: làm bằng `/quy-trinh:code TF-<id>`."
  - Có dòng `Theo: TF-<đổi>` hoặc `Đổi theo TF-<đổi>`: story làm theo một lần khách đổi yêu cầu (`quy-tac-chung.md` mục 8). Ghi nhớ `TF-<đổi>` cho bước 3 và bước 9.
- `get_me`. Bạn không có trong người nhận của story thì hỏi có làm tiếp không: thường lead phải đổi người nhận trước bằng `/quy-trinh:giao-viec`.
- Story có phụ thuộc chưa ở nhóm `done`: nhắc tên và trạng thái của chúng, nhưng không chặn.
- `git fetch origin`, rồi `git show origin/<baseBranch>:<đường dẫn spec>`.
  - Lệnh lỗi (spec chưa có trên nhánh gốc): dừng, không tạo gì, và báo "PR tài liệu chưa merge: spec `<đường dẫn>` chưa có trên `origin/<baseBranch>`. Chờ lead merge PR tài liệu rồi gọi lại."
  - Story có `TF-<đổi>` mà mục 9 của spec trên nhánh gốc chưa có dòng mang `TF-<đổi>`: dừng như trên, báo "PR tài liệu của lần đổi TF-<đổi> chưa merge".
- Đọc spec (bản trên nhánh gốc), `docs/code.md`, các BR ở mục 5 của `docs/wiki.md`, và chế độ theo `quy-tac-chung.md` mục 3.

## 2. Branch
- Tên branch: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ten-branch.mjs" feature <id> "<tiêu đề story bỏ tiền tố CN-xx · >"`.
- Working tree còn thay đổi chưa commit: hỏi người dùng xử lý trước, rồi mới đổi branch.
- Tìm branch của story trên origin: `git branch -r --list "origin/feature/TF-<id>-*"`.
  - Đã có (gọi lại, hoặc đổi người làm): `git switch <branch>` (tạo branch local theo dõi branch trên origin nếu máy chưa có), `git pull --ff-only`, rồi làm tiếp từ `plan.md` đang có. Story có `TF-<đổi>` thì thêm `git merge origin/<baseBranch>` để lấy spec mới; xung đột thì dừng và báo người dùng.
  - Chưa có: `git switch --no-track -c <branch> origin/<baseBranch>`. Phải có `--no-track`, để một lệnh `git push` trơn không đẩy thẳng vào nhánh gốc.

## 3. Viết `plan.md`
Đường dẫn: `docs/chuc-nang/CN-xx-<slug>/plan.md`, cùng thư mục với spec.

**Đã có `plan.md`:** không viết lại. So plan với spec:
- AC kiểm tự động chưa có task nào trong bảng "Phủ AC" thì thêm task cho nó.
- Story có `TF-<đổi>`: đọc dòng `TF-<đổi>` ở mục 9 của spec để biết AC thêm, sửa, bỏ. Thêm **một phase mới** gồm các task cho đúng các AC đó, không sửa phase đã có. AC sửa: task sửa test đang có cho khớp Then mới (giá trị mong đợi lấy từ spec). AC thêm: task như AC thường. AC thêm hoặc sửa đang ghi `Chờ TF-<story này> (X)`: bước cuối của task là đổi "Kiểm bằng" thành `X`, để CI soát AC đó từ khi merge. AC bỏ (`Chờ TF-<story này> (bỏ)`): task gỡ test mang mã đó rồi đổi "Kiểm bằng" thành `Không (bỏ, TF-<đổi>)`. Story là story mới trên CN đã merge (dòng `Theo:`): phase mới thêm vào `plan.md` sẵn có, và dòng `> Story:` đầu plan thêm mã story này.
- Sau đó sang bước 4.

**Chưa có `plan.md`:** gọi `superpowers:writing-plans` để viết, với các điểm phủ lên sau (mục "Khi dùng superpowers trong dự án này" của `CLAUDE.md` ghi cùng các điểm này):
- Lưu ở `docs/chuc-nang/CN-xx-<slug>/plan.md`. Không tạo file nào trong `docs/superpowers/`.
- Theo khuôn `${CLAUDE_PLUGIN_ROOT}/mau/plan.md`: dòng đầu là story, spec, người làm, chế độ; câu "For agentic workers" đổi thành "Thực hiện bằng `/quy-trinh:code`".
- Chia **tối đa 6 phase**. Mỗi phase là một phần chạy được và kiểm được, ứng với một task con. Tiêu đề phase: `## Phase <n> · (chưa có mã) · <tên>`; bước 6 thay `(chưa có mã)` bằng mã task con.
- Mỗi task có tiêu đề `### Task P<phase>.<n>: <việc>` (chữ `Task` giữ tiếng Anh, script của `superpowers` chỉ nhận dạng này), ngay dưới là dòng `**Phủ:** AC-…` (không phủ AC nào thì `**Phủ:** —`), rồi Files, Interfaces và các bước `- [ ]`.
- Thứ tự bước theo bảng Chế độ. Giá trị mong đợi trong test lấy từ cột Then của spec, không lấy từ code.
- Bảng "Phủ AC": mỗi AC kiểm tự động có ít nhất một task. AC ghi `Chờ TF-<story này> (X)` tính như AC có "Kiểm bằng" là X. AC `Chờ` của việc khác, và AC `Không (…)`, không đưa vào. AC kiểm tay ghi "kiểm tay cuối CN".
- Đo phạm vi ảnh hưởng theo `quy-tac-chung.md` mục 7 cho các file plan sẽ sửa. Test của module khác trong vùng ảnh hưởng đưa vào bước kiểm cuối phase chạm module đó. Khối kết quả ghi vào mục "Rủi ro" của plan.
- Global Constraints chép nguyên giá trị từ spec (mã lỗi, câu thông báo, giới hạn). Review Focus theo `writing-plans`. Mục nào cần test mà chưa có AC thì thêm AC vào bảng của spec (đánh tiếp số, ô Kết quả trống) và một dòng ở mục 9 `- <DD-MM-YYYY> · TF-<story>: thêm AC-yy (Review Focus khi lập plan)`, rồi mới cho task test AC đó. Không viết test không mang mã AC.
- Bỏ đoạn hỏi chọn cách thực hiện (Subagent-driven hay Native) ở cuối `writing-plans`: bước sau luôn là `/quy-trinh:code`.

## 4. Tự soát, trình người làm
- Tự soát theo `writing-plans`, kiểm thêm:
  - mỗi AC kiểm tự động có task;
  - mọi file trong khối Files có thật, hoặc là file mới đặt đúng quy ước của `docs/code.md`;
  - không quá 6 phase. Gọi lại sau lần đổi mà vượt 6 thì báo người làm: tiêu đề PR sẽ quá 10 mã TF mà webhook đọc.
- Trình tóm tắt: số phase, mỗi phase một dòng (tên, các task, AC phủ), khối "Phạm vi ảnh hưởng", AC thêm vào spec (nếu có). Hỏi người làm có duyệt plan không. Người làm sửa thì sửa rồi trình lại.

## 5. Task con trên TaskFlow
Ghi theo `quy-tac-chung.md` mục 4.
- `get_task` story để có các task con hiện có. Phase đã có task con (cùng tiêu đề) thì bỏ qua; chỉ tạo cho phase còn thiếu.
- Trình bảng: mỗi phase thiếu một dòng, gồm tiêu đề `CN-xx · P<n> · <tên phase>`, người nhận là chính mình (`get_me`), deadline (đề xuất chia đều tới deadline của story, không quá deadline đó), cha là story.
- Đồng ý thì `create_task` cho từng dòng: `projectId`, `parentId` = id story, `title`, `assigneeIds: [<id của get_me>]`, `deadline`, `description` = danh sách task của phase, mỗi dòng `P1.1: <việc> (Phủ: AC-01)`.

## 6. Ghi mã vào plan
Thay `(chưa có mã)` trong tiêu đề mỗi phase bằng mã task con: `## Phase 1 · TF-211 · <tên>`.

## 7. Khung test
- Với mỗi AC có khung test theo bảng Chế độ (kể cả `Chờ TF-<story này> (X)`), mà file test chưa có tên mang `CN-xx/AC-yy`: thêm một dòng theo mẫu `testFiles[].todo` của `.claude/quy-trinh.json`, thay `{name}` bằng `CN-xx/AC-yy: <Then rút gọn>`.
- Thêm vào file test mà task phủ AC đó ghi ở khối Files. File chưa có thì tạo, đường dẫn phải khớp `glob` của mẫu, phần import chép theo một file test cùng loại đã có trong repo.
- AC sửa đã có test: không thêm todo, task ở bước 3 sửa test đó.

## 8. Soát
Chạy `node scripts/quy-trinh/soat-ac.mjs --plan CN-xx` (todo tính là đã phủ). Phải thoát 0, không có dòng `THIẾU`, `THỪA`, `ĐÃ BỎ`, `YC THIẾU`, `YC CŨ`; dòng `CHỜ` của việc khác là nhắc, không phải lỗi. Có lỗi thì sửa plan hoặc khung test rồi chạy lại.

## 9. Commit và push
- Liệt kê file (plan, khung test, spec nếu đã thêm AC) kèm tóm tắt, rồi hỏi "Commit và push các file này lên `<branch>`?".
- Đồng ý thì commit với message `TF-<story>: lập plan CN-xx` (gọi lại: `TF-<story>: cập nhật plan CN-xx`). Story có `TF-<đổi>` thì thân commit thêm dòng `Theo: TF-<đổi>`. Rồi `git push -u origin <branch>`. TaskFlow tự chuyển story sang "đang làm" khi thấy commit.
- Báo người làm: branch, số phase, mã các task con, số dòng todo, kết quả soát. Bước sau: `/quy-trinh:code` để làm task đầu tiên.
