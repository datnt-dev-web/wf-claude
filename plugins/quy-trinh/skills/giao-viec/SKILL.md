---
name: giao-viec
description: "Giao các chức năng đã có spec: tạo mỗi CN một story trên TaskFlow qua MCP, ghi mã story vào wiki và spec; đổi người làm một story; hoặc tạo, cập nhật việc theo một lần khách đổi yêu cầu. Lead chạy."
argument-hint: "CN-xx [CN-yy …] [--theo TF-<lần đổi>]"
disable-model-invocation: true
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
---

# Giao chức năng qua TaskFlow

**Bước 0, làm trước mọi việc khác:**
1. Dùng tool Read đọc hết `${CLAUDE_PLUGIN_ROOT}/quy-tac-chung.md`. Các bước dưới đây dựa vào nó, nhất là mục 4 (cách ghi lên TaskFlow).
2. Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh <version>`, với `<version>` là trường `version` trong `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

Sau đó làm theo các bước dưới đây. Skill này không gọi skill `superpowers` nào.

Một CN là một story trên TaskFlow, và **mỗi story đúng một người nhận**: người đó lập plan, tạo và sở hữu các task con.

## 1. Chuẩn bị
- Branch tài liệu theo `quy-tac-chung.md` mục 5. Có `--theo TF-<đổi>` thì đó là branch của lần đổi.
- Dự án TaskFlow là `taskflowProjectId` trong `.claude/quy-trinh.json`; kiểm đúng dự án theo `quy-tac-chung.md` mục 4. Gọi `get_project_context` để có thành viên (id, tên, vai trò) và các trạng thái.
- Với mỗi CN trong `$ARGUMENTS`:
  - tìm dòng của CN trong bảng chức năng của `docs/wiki.md`; không có thì báo lead và bỏ qua CN đó;
  - cột Spec trống, hoặc file spec không có: báo lead gọi `/quy-trinh:spec CN-xx` trước và bỏ qua CN đó;
  - gọi `list_project_tasks` với `search: "CN-xx · "` để thấy việc đã có.
- Chia CN theo trường hợp:

| Trường hợp | Dấu hiệu | Làm |
| --- | --- | --- |
| Theo một lần đổi yêu cầu | Có `--theo TF-<đổi>` | Bước 4 |
| Đã giao | Cột Story của CN có mã, hoặc `list_project_tasks` thấy việc `type: story` tiêu đề `CN-xx · <Tên>` | Hỏi lead có đổi người làm không: có thì bước 3; không thì chỉ ghi mã story vào wiki và spec nếu còn thiếu (bước 2.4) |
| Chưa giao | Còn lại | Bước 2 |

## 2. Tạo story
1. **Trình bảng để lead điền và duyệt**, mỗi CN một dòng:

| CN | Tiêu đề | Người nhận | Deadline | Phụ thuộc | Sprint |
| --- | --- | --- | --- | --- | --- |

   - Tiêu đề: `CN-xx · <Tên CN trong wiki>`.
   - Người nhận: đúng một thành viên của dự án. Lead chưa nói thì hỏi; không tự chọn, không giao cho nhiều người.
   - Deadline: dạng `YYYY-MM-DD`, lead điền hoặc để trống.
   - Phụ thuộc: lấy từ cột Phụ thuộc của wiki, đổi sang mã story của CN đó (cột Story, hoặc story tạo trong cùng lượt này). CN phụ thuộc chưa có story thì ghi "chưa có story" và không gắn.
   - Sprint: không bắt buộc; lead muốn thì chọn từ `list_sprints`.
2. **Mô tả** theo khuôn `${CLAUDE_PLUGIN_ROOT}/mau/story.md`:
   - dòng đầu đúng `Spec: docs/chuc-nang/CN-xx-<slug>/spec.md` (đường dẫn từ gốc repo), vì skill `plan` đọc dòng này;
   - chế độ lấy ở dòng `> Chế độ:` của wiki;
   - mỗi AC trong bảng của spec một dòng `- AC-yy (<Kiểm bằng>): <Then>`;
   - dòng `Bắt đầu:` chép nguyên từ khuôn. Mỗi story chỉ ghi một lần bằng `create_task`, không sửa lại để điền mã.
3. **Ghi** theo `quy-tac-chung.md` mục 4. Gọi `create_task` với `type: 'story'`, `projectId`, `title`, `description`, `assigneeIds: [<người nhận>]`, cùng `deadline`, `dependsOnIds`, `sprintId` nếu có. Tạo CN được phụ thuộc trước, để có id gắn vào `dependsOnIds` của CN sau. CN khác đã có story mà cột Phụ thuộc ghi CN vừa tạo (giao sau CN cần nó) thì gắn thêm bằng `add_task_dependency` (`taskId` = story đó, `dependsOnId` = story vừa tạo); đưa các lần gắn này vào bảng duyệt.
4. **Ghi mã story** `TF-<id>` vào cột Story của CN trong wiki, và vào dòng `> Story:` đầu spec (thay `(chưa giao)`).
5. Hỏi commit theo `quy-tac-chung.md` mục 5, gồm `docs/wiki.md` và các `spec.md` vừa sửa. Message `TF-<việc tài liệu>: giao CN-xx, CN-yy`.

## 3. Đổi người làm
- `get_task` story để có các task con.
- Trình bảng: story và từng task con, người nhận cũ → người mới. Lead đồng ý thì `update_task` với `assigneeIds: [<người mới>]` cho story và từng task con.
- Không sửa wiki và spec. Báo lead nhắn người mới gọi `/quy-trinh:plan TF-<story>`: skill `plan` lấy branch và `plan.md` đang có để làm tiếp.

## 4. Theo một lần đổi yêu cầu (`--theo TF-<đổi>`)
Đọc dòng `TF-<đổi>` ở mục 10 của wiki. Không có dòng đó thì dừng và báo: "Chạy `/quy-trinh:wiki` cho lần đổi này trước." Với mỗi CN trong `$ARGUMENTS`, xác định tình trạng theo bảng ở `quy-tac-chung.md` mục 8, rồi:

- **`chưa spec`, `đã spec, chưa giao`:** không cần việc nào trên TaskFlow. Báo lead: spec sửa thẳng bằng `/quy-trinh:spec CN-xx`, rồi giao như thường.
- **`đang làm`:** AC đổi được làm luôn trong story đang mở, không tạo việc mới.
  - `get_task` story. Mô tả đã có dòng `Đổi theo TF-<đổi>` thì bỏ qua, để chạy lại không ghi trùng.
  - Trình mô tả mới: chèn ngay dưới dòng `Spec:` một dòng `Đổi theo TF-<đổi>: <các AC bị ảnh hưởng theo mục 10, ví dụ AC-02, AC-05 (thêm), AC-03 (bỏ)>`. Lead đồng ý thì `update_task` với `description` mới.
- **`đã merge`:** tạo một việc mới.
  - Lấy các AC bị ảnh hưởng ở mục 10, chạy `node scripts/quy-trinh/soat-ac.mjs --ma-tran CN-xx` để có file test của chúng, rồi đo phạm vi ảnh hưởng theo `quy-tac-chung.md` mục 7. Xếp làn theo bảng ba làn trong mục "Quy trình làm việc" của `CLAUDE.md`: Nhỏ hoặc Vừa thì việc lẻ (`type: 'task'`), Lớn thì story (`type: 'story'`).
  - Tìm việc đã tạo cho lần đổi này: `list_project_tasks` với `search: "(đổi yêu cầu)"`, rồi `get_task` từng việc tìm được. Việc có dòng `Theo: TF-<đổi>` và cùng CN thì dùng lại mã đó, không tạo mới.
  - Trình bảng duyệt: tiêu đề, loại (việc lẻ hay story, kèm khối "Phạm vi ảnh hưởng"), người nhận (mặc định là người nhận của story cũ), deadline.
    - Tiêu đề: `<tóm tắt ngắn> (đổi yêu cầu)`; story thì `CN-xx · <tóm tắt ngắn> (đổi yêu cầu)`. **Không ghi mã TF nào vào tiêu đề** (`quy-tac-chung.md` mục 8): tên branch gợi ý lấy slug từ tiêu đề.
  - Mô tả:
    - story: dòng đầu `Spec: docs/chuc-nang/CN-xx-<slug>/spec.md`, dòng hai `Theo: TF-<đổi>`, rồi danh sách AC cần làm;
    - việc lẻ: dòng đầu `Theo: TF-<đổi>`, rồi `Tài liệu: docs/chuc-nang/CN-xx-<slug>/spec.md`, rồi danh sách AC cần làm. Không có dòng nào bắt đầu bằng `Spec:`, vì dòng đó đánh dấu story.
    - Mỗi AC một dòng: `- AC-yy (<thêm / sửa / bỏ>): <Then>`.
  - Ghi theo `quy-tac-chung.md` mục 4: `create_task` với `dependsOnIds: [<id của TF-<đổi>>]`.
  - Ghi mã việc mới vào cột "Việc tiếp" của dòng `TF-<đổi>` ở mục 10. Cột "CN · tình trạng" của dòng đó lệch với tình trạng vừa xác định thì sửa luôn.
  - Story cũ của CN còn dòng `Đổi theo TF-<đổi>` (ghi lúc CN còn đang làm) thì đưa vào bảng duyệt việc gỡ dòng đó bằng `update_task`: phần đổi giờ thuộc việc mới, giữ lại dễ làm hai lần.
- Hỏi commit theo `quy-tac-chung.md` mục 5, message `TF-<đổi>: giao việc theo đổi yêu cầu CN-xx`. Bước kế của lead: `/quy-trinh:spec CN-xx` (ghi `Chờ TF-<việc mới> (…)` cho CN đã merge).

## 5. Báo lead
- Mỗi CN một dòng: mã việc, tiêu đề, người nhận, deadline; hoặc "đã có, bỏ qua"; hoặc lý do bỏ qua.
- Wiki và spec đã ghi mã chưa, đã commit chưa.
- Bước kế:
  - giao thường: lead nói "xong đợt" để mở PR tài liệu. Người nhận chỉ bắt đầu (`/quy-trinh:plan TF-<story>`) sau khi PR tài liệu merge;
  - theo lần đổi: `/quy-trinh:spec CN-xx`, rồi PR tài liệu của lần đổi. Người làm story đang làm thì sau khi PR đó merge, kéo nhánh gốc vào branch story và gọi lại `/quy-trinh:plan TF-<story>`.
