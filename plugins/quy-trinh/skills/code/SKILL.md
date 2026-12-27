---
name: code
description: "Làm tiếp plan của story đang làm: viết test theo AC và code từng task, commit mang mã task con, chuyển task con sang xong khi phase qua test, soát AC và mở PR khi xong CN. Cũng làm việc lẻ không cần plan (sửa lỗi, đổi nhỏ) theo làn Nhỏ hoặc Vừa. Dùng khi thành viên nói làm tiếp, code tiếp, sửa lỗi, hoặc nhắn mã việc TF-<id>."
argument-hint: "[TF-<id> | P1.2]"
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
---

# Làm việc: viết test, code, mở PR

**Bước 0, làm trước mọi việc khác:**
1. Dùng tool Read đọc hết `${CLAUDE_PLUGIN_ROOT}/quy-tac-chung.md`. Các bước dưới đây dựa vào nó.
2. Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh <version>`, với `<version>` là trường `version` trong `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

Skill này gọi các skill `superpowers` ở đúng các bước ghi dưới đây, với các điểm phủ lên ghi ngay tại bước đó. Mục "Khi dùng superpowers trong dự án này" của `CLAUDE.md` ghi cùng các điểm đó.

**Không bao giờ merge**, kể cả khi người dùng nhờ: lead merge trên GitHub sau khi review và CI xanh.

## Chế độ
| | Thật | Demo |
| --- | --- | --- |
| Làn Lớn | `superpowers:executing-plans` (kèm TDD, gỡ lỗi, review cả nhánh) | Tự làm từng task theo plan; không dùng `executing-plans`, `test-driven-development` |
| Thứ tự trong task | Test trước, thấy fail đúng lý do, rồi code | Code trước, test luồng chính sau; giá trị mong đợi vẫn lấy từ AC |
| Cuối phase | `commands.lint`, `commands.typecheck`, test của phase, test của module khác mà plan ghi ở bước kiểm cuối phase | `commands.typecheck`, `commands.build`, các test đã có của phase, test của module khác mà plan ghi ở bước kiểm cuối phase |
| Cuối CN | Review cả nhánh, toàn bộ test, checklist kiểm tay, chốt CN | Tự đối chiếu test với Then, toàn bộ test, chạy app và đi tay luồng chính một lượt, chốt CN |

Lệnh nào `.claude/quy-trinh.json` không khai trong `commands` thì bỏ qua và ghi rõ trong báo cáo; Demo không có cả `typecheck` lẫn `build` thì chạy `commands.lint` và `commands.test`.

## 1. Đầu phiên
- So bản lệnh soát AC: `node scripts/quy-trinh/soat-ac.mjs --version` và `node "${CLAUDE_PLUGIN_ROOT}/scripts/soat-ac.mjs" --version`. Khác nhau thì đề nghị chép bản của plugin vào `scripts/quy-trinh/soat-ac.mjs`, commit riêng `TF-<id>: cập nhật soat-ac <bản mới>`.
- Xác định việc:
  - `$ARGUMENTS` là `TF-<id>`: `get_task`.
  - `$ARGUMENTS` là `P<x>.<y>`: task đó trong `plan.md` của branch hiện tại.
  - Trống, branch hiện tại là branch story có `plan.md`: task đầu tiên còn bước `- [ ]`.
  - Trống, không có `plan.md`: hỏi mã việc, hoặc đề nghị tạo việc giao cho chính mình (`get_me`) theo `quy-tac-chung.md` mục 4.
- Mô tả việc (hoặc của story cha) có dòng `Theo: TF-<đổi>` hay `Đổi theo TF-<đổi>`: việc làm theo một lần khách đổi yêu cầu (`quy-tac-chung.md` mục 8). Ghi nhớ `TF-<đổi>`.

## 2. Xếp làn
| Việc | Làn |
| --- | --- |
| Story có dòng `Spec:` trong mô tả | Lớn. Branch story chưa có `plan.md` thì dừng: "Gọi `/quy-trinh:plan TF-<story>` trước." |
| Task con của một story có dòng `Spec:` | Lớn, làm phase mang mã task con đó |
| Việc thường | Đo rồi xếp theo bảng ba làn ở mục "Quy trình làm việc" của `CLAUDE.md` |

Việc thường:
- Đọc mô tả, `docs/code.md`, và spec của CN liên quan nếu có (dòng `Tài liệu:` trong mô tả, hoặc CN có module bị chạm).
- Đo theo `quy-tac-chung.md` mục 7 (luôn `graphify update .` trước). Nói làn kèm khối "Phạm vi ảnh hưởng", rồi làm tiếp; người làm phản đối thì đổi.
- Việc có `TF-<đổi>`, hay spec có AC `Chờ TF-<id này> (…)`: việc chạm hành vi mà AC mô tả, nên ít nhất là làn Vừa.
- Vượt dấu hiệu làn Vừa (hành vi mới, đổi contract, hơn 3 module, còn quyết định thiết kế để mở): dừng trước khi sửa code, không commit. Nêu dấu hiệu bị vượt kèm khối phạm vi, đề nghị lead chuyển sang làn Lớn (spec, story, plan).
- Giữa chừng phải sửa thêm file ngoài điểm sửa đã đo: đo lại cho file đó. Vượt làn đang làm thì dừng như trên; phần đã sửa để nguyên, không commit thêm.

## 3. Làn Lớn
### 3.1 Branch và task
- Phải đứng trên branch story `feature/TF-<story>-…` (`git branch -r --list "origin/feature/TF-<story>-*"`). Working tree còn thay đổi chưa commit của việc khác thì hỏi trước khi đổi branch. Sau đó `git pull --ff-only`.
- Đọc `plan.md`, spec và `docs/code.md`. Task cần làm: task được chỉ định, hoặc task đầu tiên còn bước `- [ ]`. Mã task con của phase lấy ở tiêu đề `## Phase <n> · TF-<task con> · …`.

### 3.2 Chế độ Thật
Chạy plan bằng `superpowers:executing-plans`. Người làm nói muốn mỗi task có người soát riêng thì dùng `superpowers:subagent-driven-development`. Các điểm phủ lên:
- Làm ngay trên branch story. Không tạo worktree.
- Mỗi task: thay dòng todo của các AC trong task bằng test thật, giá trị mong đợi lấy từ Then của AC; chạy, thấy fail đúng lý do; viết code; chạy lại cho pass.
- Commit theo quy tắc mã: dòng đầu `TF-<task con>: <tóm tắt>`, thân có dòng `Phủ: CN-xx P1.2 · AC-…`. Đánh dấu các bước `- [x]` trong `plan.md` và commit cùng: người nhận lại story trên máy khác chỉ thấy tiến độ qua `plan.md`.
- Hết mỗi phase thì dừng (ghi TaskFlow là một lý do được dừng của `executing-plans`): chạy kiểm cuối phase theo bảng Chế độ. Xanh thì hỏi người làm, rồi `update_task` chuyển task con của phase sang cột đầu tiên thuộc nhóm `done` trong `statuses` của `get_project_context`. Sửa theo review sau đó không kéo task con về lại.
- Lượt review cả nhánh của `executing-plans` vẫn chạy, ở bước 3.4, trước khi chốt CN. Lượt review đối chiếu từng test mang mã AC với Then của AC đó: mã HTTP, câu thông báo, con số phải đúng như spec.
- Không dùng `finishing-a-development-branch`: xong thì sang bước 3.5.

### 3.3 Chế độ Demo
Tự làm từng task theo thứ tự trong plan, không gọi `executing-plans` và `test-driven-development`. Code trước, rồi test cho AC loại `Chính`. Lệnh cho kết quả lạ thì dùng `superpowers:systematic-debugging`; trước khi báo phase xong thì dùng `superpowers:verification-before-completion`. Commit, đánh dấu plan và chuyển task con như chế độ Thật.

### 3.4 Cuối CN
- **Đúng.** Chế độ Thật: lượt review cả nhánh. Chế độ Demo: tự đối chiếu từng test mang mã AC với Then của AC đó (mã HTTP, câu thông báo, con số). Lỗi nặng thì sửa xong mới đi tiếp.
- **Đủ, không thừa.** Đọc `git diff origin/<baseBranch>...HEAD`: mỗi hành vi mới trong code phải về được một AC. Hành vi không thuộc AC nào thì nêu cho người làm chọn: gỡ ra, hoặc nhờ lead thêm AC. Có `commands.coverage` thì chạy, và chỉ xem các dòng, nhánh vừa thêm mà chưa test nào chạy qua: thuộc một AC tự động thì bổ sung test cho AC đó; còn lại thì liệt kê trong PR.
- AC còn ghi `Chờ TF-<story hoặc một task con của nó> (X)` mà đã có test: đổi "Kiểm bằng" thành `X`.
- Toàn bộ test (`commands.test`), cả hai chế độ: đây là lượt hồi quy trước khi mở PR.
- Đi qua checklist kiểm tay của spec cùng người làm (chế độ Demo: chạy app, đi tay luồng chính trên giao diện).
- Ghi `Pass (<DD-MM-YYYY>)` vào cột Kết quả của spec cho từng AC đã kiểm (tự động hay tay). AC tự động: chỉ ghi khi test của nó vừa pass. AC kiểm tay: chỉ ghi khi người làm xác nhận đã đi đủ các bước và thấy đúng Then. Kiểm không đạt thì ghi `Fail`, sửa code rồi kiểm lại.
- **Chốt CN:** `node scripts/quy-trinh/soat-ac.mjs --chot CN-xx` phải thoát 0. `CÒN TODO`, `BỎ QUA` (test bị skip, hoặc bị `.only` của test khác loại ra) và `CHƯA PASS` đều là lỗi: làm nốt phần kiểm, không ghi Pass cho qua. Kết quả còn dòng `CHỜ` nhắc mã story hoặc task con của nó thì chưa xong. Dòng `KHÔNG KIỂM` thì chép vào PR để lead biết. CI chạy lại lệnh này trên PR của CN.
- Thêm module mới thì sửa `docs/code.md`. Commit các thay đổi này với mã task con của phase cuối.

### 3.5 Mở PR
- `get_task` story: mọi task con phải ở nhóm `done`. Còn task con chưa xong thì hỏi người làm và chuyển nốt, vì merge sẽ không đóng story khi còn việc con dở.
- `gh repo view` không chạy được (remote không phải GitHub, hoặc chưa đăng nhập `gh`): in tiêu đề và thân PR để người làm tự mở, rồi dừng.
- `git push`, rồi `gh pr create --base <baseBranch>`:
  - tiêu đề `TF-<story>: CN-xx <Tên> (TF-<task con 1>, TF-<task con 2>, …)`;
  - thân theo `${CLAUDE_PLUGIN_ROOT}/mau/pr.md`, mục Truy vết dán nguyên văn kết quả của `node scripts/quy-trinh/soat-ac.mjs --ma-tran CN-xx`.
- Báo người làm link PR. Không merge.

## 4. Làn Nhỏ, Vừa (việc lẻ)
1. Branch từ `origin/<baseBranch>`: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ten-branch.mjs" <bugfix|feature> <id> "<tiêu đề việc>"`, `bugfix` khi việc là sửa lỗi. Đã có trên origin thì checkout; chưa có thì `git switch --no-track -c <branch> origin/<baseBranch>`. Working tree còn thay đổi chưa commit thì hỏi trước.
2. Lỗi: tìm nguyên nhân gốc bằng `superpowers:systematic-debugging` trước khi sửa.
3. Test, chế độ Thật (`superpowers:test-driven-development`):
   - Nhỏ, sửa lỗi: một test tái hiện, đặt tên theo hành vi (không mang mã AC), chạy thấy fail rồi mới sửa.
   - Nhỏ, đổi chữ, giao diện, cấu hình: không bắt viết test mới; chạy lệnh kiểm của dự án.
   - Vừa: test mang mã AC (`CN-xx/AC-yy: …`), thấy fail trước khi sửa. AC chưa có thì thêm vào bảng của spec trước (đánh tiếp số, "Kiểm bằng" là giá trị thật, không dùng `Chờ`) và một dòng ở mục 9 `- <DD-MM-YYYY> · TF-<id>: thêm AC-yy`.
   - Việc theo lần đổi: AC `Chờ TF-<id này> (X)` đổi "Kiểm bằng" thành X và có test thấy fail trước; test cũ của AC sửa thì sửa theo Then mới; AC `Chờ TF-<id này> (bỏ)` thì gỡ test mang mã đó rồi ghi `Không (bỏ, TF-<đổi>)`.
4. Chế độ Demo: chỉ viết test khi việc chạm một AC loại `Chính`; còn lại chạy app và đi tay đúng luồng bị lỗi. Code trước, test sau.
5. Chạy `commands` (lint, typecheck, test). Làn Vừa chạy thêm "test sẽ chạy" của khối phạm vi. Khi chạm AC: các AC vừa thêm, sửa đã kiểm đạt thì ghi `Pass (<DD-MM-YYYY>)` vào cột Kết quả theo cùng điều kiện ở bước 3.4, rồi `node scripts/quy-trinh/soat-ac.mjs --chot CN-xx` phải thoát 0. CI chạy lại lệnh này trên PR có sửa spec. AC cũ của CN chưa có Pass (CN làm từ bản trước) thì cũng phải kiểm nốt, hoặc hỏi lead. Sửa một mục của "Vùng dùng chung" thì hỏi người làm trước khi sửa. Trước khi báo xong: `superpowers:verification-before-completion`.
6. Commit `TF-<id>: <tóm tắt>`; làn Vừa thêm dòng `Phủ: CN-xx · AC-yy` vào thân. Thêm module mới thì sửa `docs/code.md`.
7. Mở PR (bước 3.5 về `gh repo view`, push, không merge): tiêu đề `TF-<id>: <tóm tắt>`, thân theo `${CLAUDE_PLUGIN_ROOT}/mau/pr-nho-vua.md`. Làn Vừa có chạm AC thì thêm mục Truy vết, kết quả của `soat-ac.mjs --ma-tran CN-xx`.

## 5. Theo một lần đổi yêu cầu
Áp cho cả hai làn khi đã ghi nhớ `TF-<đổi>` ở bước 1:
- Mọi commit chạm các AC của lần đổi thêm dòng `Theo: TF-<đổi>` vào thân (webhook gắn commit vào lần đổi).
- Không ghi `TF-<đổi>` vào tiêu đề PR hay tên branch: merge sẽ đóng nhầm việc đổi yêu cầu.
- AC `Chờ TF-<id đang làm> (X)`: đổi thành X, có test thấy fail trước. `(bỏ)`: gỡ test, rồi ghi `Không (bỏ, TF-<đổi>)`.
- Mô tả PR có mục Truy vết (`soat-ac.mjs --ma-tran CN-xx`).

## 6. Góp ý review và CI
- Người làm dán góp ý, hoặc `gh pr view --comments` có góp ý chưa xử lý: dùng `superpowers:receiving-code-review` để kiểm từng ý với code và spec trước khi sửa. Ý trái với spec thì nêu ra kèm lý do, không sửa theo.
- CI đỏ: đọc log (`gh pr checks`, `gh run view --log-failed`), tìm nguyên nhân bằng `superpowers:systematic-debugging`.
- Mỗi lần sửa là một commit mới mang mã task con liên quan (việc lẻ: mã việc), rồi push. Không sửa lịch sử đã push.
