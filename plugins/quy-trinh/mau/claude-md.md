## Quy trình làm việc (plugin `quy-trinh`)

Dự án này giao việc và làm việc theo plugin `quy-trinh` (cài kèm `superpowers`). Không dùng skill `phat-trien-module` cho dự án này.

**Chọn làn trước khi làm.** Chỉ làn Lớn đi trọn vòng wiki → spec → story → plan.

| Làn | Dấu hiệu | Tài liệu | Lệnh |
| --- | --- | --- | --- |
| **Nhỏ** | Phải đủ hết: việc TF thường (không phải story có dòng `Spec:`); không thêm hành vi mới; không đổi contract (hình dạng request/response, type dùng chung, schema DB, quyền); sửa tối đa 3 file code (không kể test); vùng ảnh hưởng gọn trong một module; không chạm vùng dùng chung của `docs/code.md`; không chạm hành vi mà một AC mô tả | Không có | `/quy-trinh:code TF-<id>` |
| **Vừa** | Như làn Nhỏ về việc thường, hành vi, contract và số file sửa, nhưng có ít nhất một điều: chạm hành vi mà một AC của CN đã có spec mô tả (lỗi làm sai AC, lỗi ở chỗ chưa có AC phủ, lead muốn đổi nhỏ một AC); vùng ảnh hưởng lan sang module khác, tối đa 3 module; chạm vùng dùng chung | Khi chạm AC: sửa hoặc thêm đúng các dòng AC liên quan trong `spec.md`, kèm một dòng ở mục 9, trong cùng PR code | `/quy-trinh:code TF-<id>` |
| **Lớn** | Có ít nhất một điều: CN mới (hành vi mới); đổi contract; vùng ảnh hưởng hơn 3 module; còn quyết định thiết kế để mở | Wiki, spec, story, plan | `/quy-trinh:plan TF-<story>`, rồi `/quy-trinh:code` |

Claude xếp làn theo khối "Phạm vi ảnh hưởng" đo bằng graphify (`graphify update .`, rồi `graphify affected` và `graphify callers` cho từng chỗ sửa, quy ra module theo `docs/code.md`). Khối này đi kèm câu nói làn và vào mô tả PR. Mỗi máy cài graphify một lần: `uv tool install graphifyy`. Máy chưa cài thì Claude đo bằng Grep và ghi rõ.

Việc vượt dấu hiệu của làn đang làm (lúc đầu, hoặc phình ra giữa chừng) thì dừng trước khi sửa tiếp, nêu dấu hiệu bị vượt và đề nghị lead chuyển làn. Giữa chừng phải sửa thêm file ngoài chỗ đã đo thì đo lại cho file đó.

**Tài liệu**
- `docs/wiki.md`: wiki chung. Dòng `> Chế độ: Thật / Demo` ở đầu áp cho cả dự án. Mục 10 ghi mỗi lần khách đổi yêu cầu.
- `docs/code.md`: bản đồ code, quy ước đặt file, helper dùng lại, lệnh chạy và test.
- `docs/chuc-nang/CN-xx-<slug>/spec.md` và `plan.md`: spec (bảng AC) và plan của từng chức năng.
- `.claude/quy-trinh.json`: dự án TaskFlow, nhánh gốc, loại kiểm tự động, mẫu khung test, lệnh.
- `graphify-out/`: đồ thị code để đo phạm vi ảnh hưởng, mỗi máy tự dựng, không commit.

**Ai gọi gì**
| Người | Lệnh | Khi nào |
| --- | --- | --- |
| Lead | `/quy-trinh:wiki`, `/quy-trinh:code-md`, `/quy-trinh:spec CN-xx`, `/quy-trinh:giao-viec CN-xx` | Mỗi đợt tài liệu, trên branch tài liệu `feature/TF-<id>-tai-lieu-<dot>` |
| Lead | `/quy-trinh:wiki <lời khách mới>`, rồi `/quy-trinh:giao-viec CN-xx --theo TF-<lần đổi>` và `/quy-trinh:spec CN-xx` | Khách đổi yêu cầu: một việc `Tài liệu · đổi yêu cầu <tóm tắt>`, lần theo tới CN, AC, test |
| Lead | `/quy-trinh:nghiem-thu` | Cuối đợt, trước khi bàn giao: đối chiếu từng yêu cầu gốc của khách với kết quả kiểm |
| Thành viên | `/quy-trinh:plan TF-<story>` | Nhận story mới, hoặc nhắn mã story chưa có plan |
| Thành viên | `/quy-trinh:code` | Nói "làm tiếp", "code tiếp", hoặc nhắn mã task con `TF-<id>` |
| Thành viên | `/quy-trinh:code TF-<việc lẻ>` | Việc lẻ làn Nhỏ hoặc Vừa (sửa lỗi, đổi nhỏ): không cần spec hay plan |

**Quy tắc mã**
- Mỗi chức năng (CN) là một story trên TaskFlow; mỗi phase của plan là một task con.
- Branch mang mã story: `feature/TF-<story>-<slug>` (bugfix thì `bugfix/…`).
- Commit mang mã task con của phase đang làm: dòng đầu `TF-<task con>: <tóm tắt>`, thân có dòng `Phủ: CN-xx P1.2 · AC-02`.
- Tiêu đề PR: `TF-<story>: CN-xx <Tên> (TF-<task con>, …)`.
- Việc lẻ dùng một mã cho mọi chỗ: branch `bugfix/TF-<id>-<slug>` khi sửa lỗi, `feature/TF-<id>-<slug>` khi còn lại; commit `TF-<id>: <tóm tắt>` (làn Vừa thêm dòng `Phủ: CN-xx · AC-yy`); tiêu đề PR `TF-<id>: <tóm tắt>`. Không có task con.
- Làn Vừa và Lớn: tên test chứa `CN-xx/AC-yy`. Không có AC thì không viết test (làn Vừa, Lớn): thấy thiếu test thì thêm AC vào spec trước. AC thêm qua PR tài liệu sau khi CN đã merge ghi "Kiểm bằng" là `Chờ TF-<id> (<giá trị>)`; AC thêm trong PR làn Vừa ghi giá trị thật.
- Làn Nhỏ: test tái hiện lỗi đặt tên theo hành vi, không mang mã AC.
- Khách đổi yêu cầu: mã lần đổi là mã việc `Tài liệu · đổi yêu cầu …`. Commit code làm theo lần đổi (mô tả việc có dòng `Theo: TF-<lần đổi>` hay `Đổi theo TF-<lần đổi>`) thêm dòng `Theo: TF-<lần đổi>` vào thân commit. Không ghi mã đó vào tiêu đề PR hay tên branch, vì merge sẽ đóng nhầm việc đó. YC và AC không xóa, không đánh lại số.
- Làn Vừa chạy thêm test của mọi module trong vùng ảnh hưởng. Sửa một mục của vùng dùng chung thì hỏi người làm trước.
- Soát AC: `node scripts/quy-trinh/soat-ac.mjs [--plan] [CN-xx]`. CI chạy lệnh này trên mọi PR và khi push vào nhánh gốc. Lệnh kiểm cả YC → AC theo wiki, AC đã bỏ không còn test, và test bị skip không tính là đã phủ.
- Chốt CN: `node scripts/quy-trinh/soat-ac.mjs --chot CN-xx`. Mọi AC phải kiểm (tự động hay tay) phải có `Pass (<DD-MM-YYYY>)`. CI chạy lệnh này trên PR có tiêu đề `TF-<story>: CN-xx …`, và trên PR sửa `spec.md` của CN đã có `plan.md` (làn Vừa).
- Nghiệm thu cả dự án: `node scripts/quy-trinh/soat-ac.mjs --nghiem-thu` đi từ từng YC, BR, Q của wiki tới kết quả.
- Bảng truy vết YC → AC → task → test → kết quả: `node scripts/quy-trinh/soat-ac.mjs --ma-tran [CN-xx]`. Mô tả PR của story dán bảng này.

### Khi dùng superpowers trong dự án này
Các điểm dưới đây đè lên cách làm mặc định của `superpowers`:
- Plan của CN nằm ở `docs/chuc-nang/CN-xx-<slug>/plan.md`, theo khuôn của `/quy-trinh:plan`; không lưu plan ở `docs/superpowers/plans/`.
- `writing-plans` (gọi trong `/quy-trinh:plan`): task có tiêu đề `### Task P1.2: <việc>` và dòng `**Phủ:** AC-…`; nhóm task theo phase mang mã TF; không hỏi chọn cách thực hiện ở cuối, bước sau là `/quy-trinh:code`.
- `brainstorming` (gọi trong `/quy-trinh:spec` khi CN còn quyết định thiết kế để mở): ghi kết quả vào mục 7 của `spec.md`; không tạo file trong `docs/superpowers/specs/`; không gọi `writing-plans` sau khi lead duyệt, vì plan là việc của người nhận story.
- `executing-plans` hoặc `subagent-driven-development` (gọi trong `/quy-trinh:code`, chế độ Thật): làm ngay trên branch story, không tạo worktree; commit theo quy tắc mã ở trên và đánh dấu `- [x]` trong `plan.md`; hết mỗi phase thì dừng để chuyển task con trên TaskFlow; vẫn chạy lượt review cả nhánh. Lượt review đối chiếu từng test mang mã AC với Then của AC đó: giá trị mong đợi phải đúng mã HTTP, câu thông báo, con số ghi trong spec.
- Làn Nhỏ, Vừa: không dùng `writing-plans`, `executing-plans` và lượt review cả nhánh. Chỉ dùng `systematic-debugging` khi là lỗi, `test-driven-development` cho test tái hiện (chế độ Thật) và `verification-before-completion`.
- Xong việc thì mở PR theo `/quy-trinh:code`; không merge tại máy, không dùng `finishing-a-development-branch`.
- Chế độ Demo: `/quy-trinh:code` không dùng `executing-plans` và `test-driven-development`; code trước, test luồng chính sau.
- Review Focus hay gỡ lỗi đòi thêm test (làn Vừa, Lớn): thêm AC vào spec trước, rồi mới viết test mang mã AC đó.
