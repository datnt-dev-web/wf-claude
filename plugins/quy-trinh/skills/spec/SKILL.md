---
name: spec
description: "Viết spec cho một hoặc nhiều chức năng CN-xx trong wiki: bảng case nghiệm thu AC có cột Kiểm bằng, quy tắc riêng, thiết kế kỹ thuật theo code.md. Dùng khi lead chuẩn bị giao chức năng, hoặc sửa spec theo một lần khách đổi yêu cầu."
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
- Spec đã có: sửa spec đó, không tạo file mới. Ghi một dòng vào mục 9. Mục 10 của wiki có dòng đổi yêu cầu chạm CN này mà mục 9 của spec chưa có mã lần đổi đó: làm theo bước 7.
- Thấy CN cần một CN khác mà cột Phụ thuộc trong wiki chưa ghi: sửa cột đó và nêu khi trình lead.

## 2. Bảng case nghiệm thu (mục 3)
- Mỗi AC có cột Nguồn: YC-xx, BR-xx, "Wiki mục Vai trò", Q-xx, hoặc `[Suy luận]`. YC ghi ở Nguồn phải đang hiệu lực; mỗi YC hiệu lực trong cột YC nguồn của CN có ít nhất một AC ghi nó.
- Then ghi giá trị cụ thể kiểm được: mã HTTP, câu thông báo nguyên văn, con số, trạng thái. Test lấy giá trị mong đợi từ đây.
- "Kiểm bằng" theo bảng ở mục Chế độ. Một giá trị kiểm tự động phải nằm trong `automatedChecks` của `.claude/quy-trinh.json`. Repo chưa có công cụ test cho loại đó thì ghi `Tay`, kèm bước kiểm tay ngay dưới bảng, và nêu ra khi trình lead. Cuối CN mọi AC đều phải có `Pass`, trừ AC ghi `Không (<lý do>)`: chỉ dùng `Không` khi lead chấp nhận AC đó không ai kiểm.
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
  - Kết quả ghi vào mục 7 của `spec.md` (cách đã chọn, và vì sao không chọn các cách kia), không ghi vào file nào khác. Không tạo file trong `docs/superpowers/`. `spec.md` là bản thiết kế: không viết bản thiết kế riêng, không chạy builder check riêng, vì lead duyệt spec ở bước 8.
  - Lead duyệt spec là xong. Không gọi `superpowers:writing-plans`: plan là việc của người nhận CN, qua `/quy-trinh:plan`.

## 4. Viết spec
Theo khuôn, kèm các điều sau:
- Dòng `> Story:` ghi `(chưa giao)`; `/quy-trinh:giao-viec` sẽ điền.
- Dòng `> Loại:` là `Gọn` khi có đủ mọi bằng chứng liệt kê trên dòng đó của khuôn; thiếu một điều thì `Đầy đủ`. Spec Gọn vẫn bắt buộc có bảng AC.
- Mục 8: đo phạm vi ảnh hưởng theo `quy-tac-chung.md` mục 7 cho những file có sẵn mà CN sẽ sửa. Cột "Nơi bị ảnh hưởng" lấy `file:dòng` từ kết quả đo. Mục nào thuộc vùng dùng chung của `docs/code.md` thì rủi ro ít nhất là Vừa. Repo chưa có code thì ghi "Chưa có code".
- Chỗ Claude tự chốt ghi `(quyết định của Claude)` ở mục 6.
- Điền cột Spec của CN trong bảng chức năng của wiki: `chuc-nang/CN-xx-<slug>/spec.md`.

## 5. Kiểm bảng AC
### 5a. Soát mã
Chạy `node scripts/quy-trinh/soat-ac.mjs CN-xx`:
- Thoát 1, chỉ có các dòng `THIẾU`: đúng như mong đợi, vì chưa có test.
- Có `YC THIẾU` hoặc `YC CŨ`: bảng AC chưa khớp wiki. Thêm AC cho YC còn thiếu, sửa Nguồn khỏi YC đã thay hoặc đã bỏ (hoặc báo lead sửa cột YC nguồn của wiki), rồi chạy lại cho tới khi hết hai loại này.
- `ĐÃ BỎ`: AC đã bỏ mà còn test. Chỉ gặp ở CN đã có code; ghi AC đó là `Chờ TF-<việc mới> (bỏ)` theo bước 7.
- Thoát 0: đúng khi CN không có AC nào kiểm tự động.
- Thoát 2: bảng AC hoặc tiêu đề cột sai. Sửa spec rồi chạy lại cho tới khi hết thoát 2.

### 5b. Soát chất lượng
Lệnh trên chỉ soát mã, không biết AC viết đủ ý hay chưa. AC thiếu ở đây thì code thiếu mà mọi chốt phía sau vẫn báo đạt. Đọc lại spec như người chưa biết CN này, đi từng nhóm:

| Nhóm | Hỏi gì |
| --- | --- |
| **Lời khách** | Mỗi ý trong cột "Lời khách (trích)" của các YC nguồn có AC nào kiểm chưa? Một YC có thể gồm nhiều ý |
| **Đầu vào** | Mỗi trường người dùng nhập hay API nhận: thiếu, sai dạng, ngoài khoảng, hai trường trái nhau (giờ kết thúc trước giờ bắt đầu) thì sao? |
| **Biên** | Đúng bằng giới hạn, vừa quá giới hạn, trùng, rỗng, sát nhau |
| **Quyền** | Mỗi hành động: từng vai trò ở mục 2 của wiki, người chưa đăng nhập, dữ liệu của người khác |
| **Trạng thái** | Làm lại lần hai, làm khi đối tượng đã đổi trạng thái hoặc đã bị xóa, hai người làm cùng lúc |
| **Đo được** | Then còn chữ không kiểm được ("nhanh", "hợp lệ", "phù hợp", "báo lỗi") mà thiếu mã, câu chữ hay con số |
| **Mâu thuẫn** | Hai AC cùng Given và When mà khác Then; AC trái với BR, với wiki, hay với spec của CN phụ thuộc; một thứ mang hai tên |

Xử lý mỗi chỗ tìm được:
- Wiki, BR, `docs/code.md` hay code hiện có đã trả lời, hoặc chỉ có một cách an toàn hiển nhiên: thêm hoặc sửa AC, Nguồn ghi đúng nơi đó hoặc `[Suy luận]`. Điều Claude tự chốt thì ghi ở mục 6 kèm `(quyết định của Claude)`.
- Phải chọn giữa các cách mà khách sẽ thấy khác nhau: không tự chốt. Thêm một Q-xx vào mục 7 của wiki theo cách viết câu hỏi của skill `wiki`; AC làm theo phương án đề xuất, mục 6 ghi `[Giả định] (chờ Q-xx)`.
- Là hành vi wiki không nêu: theo dòng "Phạm vi" ở bước 3, không thêm AC.

Không thêm AC cho đủ nhóm: nhóm không áp dụng cho CN thì bỏ qua. Nhiều đầu vào sai cho cùng một kết quả thì gộp vào một AC. Chế độ Demo vẫn soát đủ; "Kiểm bằng" theo bảng ở mục Chế độ. Có thêm hay sửa AC thì chạy lại 5a.

## 6. Chuyển một CN từ Demo sang Thật
Lead gọi `/quy-trinh:spec CN-xx` sau khi đã đổi cờ chế độ trong wiki thành `Thật` và đã có story bổ sung test (`TF-<id>`, do `/quy-trinh:giao-viec` tạo). Chưa biết `<id>` thì hỏi lead.
- Đổi mỗi AC `Không (Demo)` thành `Chờ TF-<id> (<giá trị theo bảng rủi ro>)`, ví dụ `Chờ TF-305 (API)`.
- Không đổi các AC đã có giá trị tự động, không đánh số lại AC.
- Ghi một dòng vào mục 9.

## 7. Sửa spec theo một lần đổi yêu cầu
Dưới đây `TF-<đổi>` là mã lần đổi, lấy ở dòng của nó trong mục 10 của wiki (`quy-tac-chung.md` mục 8).
1. Đọc dòng đó: YC thêm, sửa, bỏ. Xác định lại tình trạng CN theo `quy-tac-chung.md` mục 8, không chép từ mục 10.
2. Sửa bảng AC. Không xóa dòng, không đánh lại số:
   - AC có Nguồn là YC bị sửa: sửa Given/When/Then cho khớp YC mới, đổi Nguồn sang YC mới, xóa ô Kết quả.
   - YC mới chưa có AC: thêm AC, đánh tiếp số.
   - AC chỉ phục vụ YC bị bỏ: bỏ AC đó.
3. "Kiểm bằng" của các AC vừa thêm, sửa, bỏ:

| Tình trạng CN | AC thêm hoặc sửa | AC bỏ |
| --- | --- | --- |
| `đã spec, chưa giao`, `đang làm` | Giá trị thật theo mục Chế độ. CN chưa merge nên CI trên nhánh gốc chưa soát CN này | `Không (bỏ, TF-<đổi>)` |
| `đã merge` | `Chờ TF-<việc mới> (<giá trị>)` | `Chờ TF-<việc mới> (bỏ)`. Việc mới gỡ test rồi đổi thành `Không (bỏ, TF-<đổi>)` |

   `<việc mới>` lấy ở cột "Việc tiếp" của mục 10. Chưa có thì hỏi lead; việc mới do `/quy-trinh:giao-viec CN-xx --theo TF-<đổi>` tạo.
4. Mục 9: `- <DD-MM-YYYY> · TF-<đổi>: thêm AC-05, sửa AC-02, bỏ AC-03`.
5. Sửa cột "AC bị ảnh hưởng" của dòng `TF-<đổi>` ở mục 10 trong wiki cho khớp đúng danh sách ở bước 4. Lúc chạy `wiki` cột này chỉ là dự đoán; spec mới là bản chốt.
6. Kiểm theo bước 5: không còn `YC THIẾU`, `YC CŨ`.

## 8. Trình lead, rồi commit
Gửi lead một tin, mỗi CN một khối:
- đường dẫn spec, loại (Đầy đủ / Gọn);
- số AC theo từng loại, và số AC kiểm tự động / kiểm tay / `Không (Demo)`;
- các chỗ `(quyết định của Claude)` để lead soát;
- quyết định thiết kế: đã chốt qua brainstorming, hoặc "Không có quyết định thiết kế để mở";
- kết quả lệnh soát AC;
- kết quả soát chất lượng (5b): AC đã thêm hoặc sửa vì nhóm nào, Q-xx mới, nhóm nào không áp dụng;
- khi sửa theo một lần đổi yêu cầu: AC thêm, sửa, bỏ kèm "Kiểm bằng" mới, và việc người làm cần làm tiếp (bảng ở bước 6a của skill `wiki`).

Rồi hỏi commit theo `quy-tac-chung.md` mục 5, gồm các `spec.md` và `docs/wiki.md` (cột Spec; mục 7 khi có Q-xx mới; mục 10 khi sửa theo lần đổi). Lead đồng ý thì commit với message `TF-<id>: spec CN-xx <Tên>` (nhiều CN thì ghi đủ các mã). Bước kế: `/quy-trinh:giao-viec CN-xx`; sửa theo lần đổi thì lead nói "xong đợt" để mở PR tài liệu của lần đổi.
