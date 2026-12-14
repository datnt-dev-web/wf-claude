---
name: spec
description: "Viết spec cho một hoặc nhiều chức năng CN-xx trong wiki: bảng case nghiệm thu AC có cột Kiểm bằng, quy tắc riêng, thiết kế kỹ thuật theo code.md. Dùng khi lead chuẩn bị giao chức năng."
argument-hint: "CN-xx [CN-yy …]"
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
---

# Spec của chức năng

**Bước 0, làm trước mọi việc khác:**
1. Dùng tool Read đọc hết `${CLAUDE_PLUGIN_ROOT}/quy-tac-chung.md`. Các bước dưới đây dựa vào nó.
2. Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh <version>`, với `<version>` là trường `version` trong `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

Sau đó làm theo các bước dưới đây, lần lượt cho từng CN trong `$ARGUMENTS`.

Đầu ra là `docs/chuc-nang/CN-xx-<slug>/spec.md` theo khuôn `${CLAUDE_PLUGIN_ROOT}/mau/spec.md`. Bảng case nghiệm thu là phần quan trọng nhất: người nhận CN sinh test từ bảng này, và lệnh soát AC đọc nó. Tiêu đề bảng giữ đúng nguyên văn:

```
| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
```

## Chế độ

| | Thật | Demo |
| --- | --- | --- |
| Số AC | Đủ: luồng chính, từng ngoại lệ, từng vai trò không được phép, trạng thái rỗng / đang tải / lỗi | Vẫn đủ như Thật, mỗi AC một dòng ngắn: AC là nguồn sinh test khi chuyển sang Thật |
| "Kiểm bằng" | Theo bảng "Test theo rủi ro" trong chú thích mục 3 của khuôn | AC loại `Chính`: `API` (ưu tiên) hoặc `E2E`. Mọi AC khác: `Không (Demo)`, kể cả AC rủi ro cao |

## 1. Chuẩn bị
- Branch tài liệu theo `quy-tac-chung.md` mục 5.
- Tìm dòng của CN trong bảng chức năng của `docs/wiki.md`. Không có dòng đó thì báo lead và bỏ qua CN này.
- Đọc: YC nguồn, BR chung và vai trò trong wiki; các Q-xx đang chặn CN; `docs/code.md`; spec của các CN mà CN này phụ thuộc; code ở những chỗ CN sẽ chạm.
- Thư mục: `docs/chuc-nang/CN-xx-<slug>/`, với `<slug>` là kết quả của `node "${CLAUDE_PLUGIN_ROOT}/scripts/ten-branch.mjs" slug "<Tên CN trong wiki>"`.
- Spec đã có: sửa spec đó, không tạo file mới. Ghi một dòng vào mục 9.
- Thấy CN cần một CN khác mà cột Phụ thuộc trong wiki chưa ghi: sửa cột đó và nêu khi trình lead.

## 2. Bảng case nghiệm thu (mục 3)
- Mỗi AC có cột Nguồn: YC-xx, BR-xx, "Wiki mục Vai trò", Q-xx, hoặc `[Suy luận]`.
- Then ghi giá trị cụ thể kiểm được: mã HTTP, câu thông báo nguyên văn, con số, trạng thái. Test lấy giá trị mong đợi từ đây.
- "Kiểm bằng" theo bảng ở mục Chế độ. Một giá trị kiểm tự động phải nằm trong `automatedChecks` của `.claude/quy-trinh.json`. Repo chưa có công cụ test cho loại đó thì ghi `Tay`, kèm bước kiểm tay ngay dưới bảng, và nêu ra khi trình lead.
- Mã AC đánh từ `AC-01`, liên tục.

## 3. Quyết định thiết kế còn để mở
Trước khi viết mục 7 (thiết kế kỹ thuật), xếp mỗi quyết định CN cần vào một trong hai loại:

| Loại | Là gì | Ví dụ | Ai chốt |
| --- | --- | --- | --- |
| **Phạm vi** | Thêm hành vi mà wiki không nêu cho CN này | Wiki chỉ nói "duyệt" mà định thêm "từ chối"; thêm báo cáo, xuất file | Không bàn ở đây: ghi vào "Không làm" ở mục 1 của spec, và đề nghị lead thêm Q-xx vào wiki nếu nên hỏi khách |
| **Quyết định để mở** | Cách làm một hành vi đã có trong wiki, mà cách đó đổi điều người dùng nhận được hay đổi chi phí, công cụ của dự án; và wiki, `docs/code.md`, code hiện có không chọn sẵn | Kênh thông báo (email hay trong app); thêm thư viện hay dịch vụ ngoài; thêm nơi lưu dữ liệu mới; đổi cách đăng nhập; việc chạy nền theo lịch | Lead, qua `superpowers:brainstorming` |
| **Chi tiết kỹ thuật** | Làm theo quy ước đã có trong code và `docs/code.md` | Hình dạng route, tên hàm, chỗ đặt code, mã lỗi theo kiểu đang dùng, hành vi biên có một lựa chọn an toàn hiển nhiên | Claude tự chốt, ghi `(quyết định của Claude)` ở mục 6 để lead soát |

- **Không có quyết định để mở:** viết thẳng mục 7. Không gọi `superpowers:brainstorming`. Ghi trong tin trình lead: "Không có quyết định thiết kế để mở."
- **Có ít nhất một quyết định để mở:** gọi `superpowers:brainstorming` để chốt với lead, chỉ cho các quyết định để mở, với các điểm phủ lên sau (chúng cũng ghi trong `CLAUDE.md` của dự án, mục "Khi dùng superpowers trong dự án này"):
  - Chỉ bàn các quyết định đã liệt kê. Phạm vi và AC đã có trong wiki và bảng AC, không hỏi lại.
  - Quyết định trùng một Q-xx chưa có câu trả lời của khách: nêu Q-xx đó khi bàn. Lead chốt tạm thì ghi `[Giả định] (chờ Q-xx)` ở mục 6 của spec.
  - Kết quả ghi vào mục 7 của `spec.md` (cách đã chọn, và vì sao không chọn các cách kia), không ghi vào file nào khác. Không tạo file trong `docs/superpowers/`. `spec.md` là bản thiết kế: không viết bản thiết kế riêng, không chạy builder check riêng, vì lead duyệt spec ở bước 7.
  - Lead duyệt spec là xong. Không gọi `superpowers:writing-plans`: plan là việc của người nhận CN, qua `/quy-trinh:plan`.

## 4. Viết spec
Theo khuôn, kèm các điều sau:
- Dòng `> Story:` ghi `(chưa giao)`; `/quy-trinh:giao-viec` sẽ điền.
- Dòng `> Loại:` là `Gọn` khi có đủ mọi bằng chứng liệt kê trên dòng đó của khuôn; thiếu một điều thì `Đầy đủ`. Spec Gọn vẫn bắt buộc có bảng AC.
- Mục 8: đo phạm vi ảnh hưởng theo `quy-tac-chung.md` mục 7 cho những file có sẵn mà CN sẽ sửa. Cột "Nơi bị ảnh hưởng" lấy `file:dòng` từ kết quả đo. Mục nào thuộc vùng dùng chung của `docs/code.md` thì rủi ro ít nhất là Vừa. Repo chưa có code thì ghi "Chưa có code".
- Chỗ Claude tự chốt ghi `(quyết định của Claude)` ở mục 6.
- Điền cột Spec của CN trong bảng chức năng của wiki: `chuc-nang/CN-xx-<slug>/spec.md`.

## 5. Kiểm bảng AC
Chạy `node scripts/quy-trinh/soat-ac.mjs CN-xx`:
- Thoát 1, chỉ có các dòng `THIẾU`: đúng như mong đợi, vì chưa có test.
- Thoát 0: đúng khi CN không có AC nào kiểm tự động.
- Thoát 2: bảng AC hoặc tiêu đề cột sai. Sửa spec rồi chạy lại cho tới khi hết thoát 2.

## 6. Chuyển một CN từ Demo sang Thật
Lead gọi `/quy-trinh:spec CN-xx` sau khi đã đổi cờ chế độ trong wiki thành `Thật` và đã có story bổ sung test (`TF-<id>`, do `/quy-trinh:giao-viec` tạo). Chưa biết `<id>` thì hỏi lead.
- Đổi mỗi AC `Không (Demo)` thành `Chờ TF-<id> (<giá trị theo bảng rủi ro>)`, ví dụ `Chờ TF-305 (API)`.
- Không đổi các AC đã có giá trị tự động, không đánh số lại AC.
- Ghi một dòng vào mục 9.

## 7. Trình lead, rồi commit
Gửi lead một tin, mỗi CN một khối:
- đường dẫn spec, loại (Đầy đủ / Gọn);
- số AC theo từng loại, và số AC kiểm tự động / kiểm tay / `Không (Demo)`;
- các chỗ `(quyết định của Claude)` để lead soát;
- quyết định thiết kế: đã chốt qua brainstorming, hoặc "Không có quyết định thiết kế để mở";
- kết quả lệnh soát AC.

Rồi hỏi commit theo `quy-tac-chung.md` mục 5, gồm các `spec.md` và `docs/wiki.md` (cột Spec). Lead đồng ý thì commit với message `TF-<id>: spec CN-xx <Tên>` (nhiều CN thì ghi đủ các mã). Bước kế: `/quy-trinh:giao-viec CN-xx`.
