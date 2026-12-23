# CN-xx · <Tên chức năng>: Spec

> Story: TF-<id> (chưa giao thì ghi `(chưa giao)`) · Wiki: ../../wiki.md › CN-xx · Plan: plan.md
> Loại: Đầy đủ / Gọn (<bằng chứng: không đổi schema, contract, quyền, cấu hình; thứ bị sửa chỉ gọi trong CN; một module; không chạm vùng nhạy cảm; rủi ro mục 8 đều Thấp>)
> Thiết kế UI (nếu có): <link> · màn: <mã màn>

<!--
Nội dung đã có trong wiki (YC, BR chung, vai trò, thuật ngữ): ghi MÃ, không chép lại.
Mỗi mục chỉ chứa đúng thứ ghi dưới tiêu đề của nó.
Loại Gọn: bỏ được mục 2, 5, 7.3–7.7 và 8, nhưng bắt buộc giữ bảng AC ở mục 3.
-->

## 1. Mục tiêu và phạm vi
Xong chức năng này thì ai làm được gì (1–3 câu).
- **Nguồn:** YC-…, BR-…
- **Phụ thuộc:** CN-… (thứ dùng lại)
- **Không làm:** … (để CN-… / ngoài phạm vi)

## 2. Luồng chính
Các bước người dùng đi qua. Dùng mermaid nếu luồng hoặc trạng thái phức tạp.

## 3. Case nghiệm thu
Mỗi dòng là một case kiểm được. **Test chỉ được sinh từ bảng này**, tên test mang mã `CN-xx/AC-yy`. Phải có case cho: luồng chính, từng ngoại lệ, từng vai trò không được phép, và trạng thái rỗng / đang tải / lỗi. Then ghi dữ liệu cụ thể (mã HTTP, câu thông báo, con số), vì test lấy giá trị mong đợi từ đây.

"Kiểm bằng" là một trong: `API` (test tích hợp backend) / `Unit` / `E2E` / `Màn` (test component, màn hình) / `Tay` / `Không (<lý do>)` / `Chờ TF-<id> (<giá trị dự kiến>)` / `Không (bỏ, TF-<lần đổi>)`. Chọn theo bảng "Test theo rủi ro" ngay dưới. "Kết quả" điền khi kiểm thử: `Pass (<DD-MM-YYYY>)` / `Fail`. Mở PR của CN thì mọi AC phải có `Pass`, trừ AC ghi `Không (…)` và AC chờ việc khác.

| Mã | Loại | Given | When | Then | Nguồn | Kiểm bằng | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Chính | … | … | … | YC-… / BR-… | API | |
| AC-02 | Ngoại lệ | … | … | … | | API | |
| AC-03 | Quyền | … | … | … | Wiki mục Vai trò | API (ma trận quyền) | |
| AC-04 | Trạng thái | … | … | … | | Màn | |

**Kiểm tay** (chỉ AC có "Kiểm bằng" là `Tay`):
- AC-xx: vai trò …; dữ liệu …; các bước 1. … 2. …; bằng chứng khi chạy: …

<!--
Test theo rủi ro: chọn "Kiểm bằng" cho TỪNG AC.

| Nhóm | Gồm | Chế độ Thật | Chế độ Demo |
| --- | --- | --- | --- |
| Rủi ro cao | Phân quyền; cách ly dữ liệu giữa đơn vị hay người dùng; quy tắc nghiệp vụ tính toán hay chặn; dữ liệu chỉ ghi thêm; tiền, số lượng; quy tắc wiki hay CLAUDE.md đánh dấu dễ sai | `API` hoặc `Unit`, bắt buộc | `Không (Demo)` |
| Luồng chính (AC loại `Chính`) | Mỗi AC một test đi trọn luồng | `API` (ưu tiên) hoặc `E2E` | `API` (ưu tiên) hoặc `E2E` |
| Còn lại | Câu chữ, bố cục, trạng thái tải, ngoại lệ hiển thị | `Màn` | `Không (Demo)` |

- Chế độ lấy ở dòng `> Chế độ:` đầu docs/wiki.md. Demo: CHỈ AC loại `Chính` được kiểm tự động, mọi AC khác ghi `Không (Demo)`, kể cả AC rủi ro cao.
- Quyền (chế độ Thật): mỗi module có MỘT test ma trận có tham số (vai trò × endpoint → mã HTTP và câu thông báo), gồm mọi vai trò không được phép, người chưa đăng nhập, và một ca đối chứng đúng vai trò thì qua. AC quyền ghi `API (ma trận quyền)`.
- Ngoại lệ kiểm dữ liệu (thiếu trường, sai định dạng…): gộp vào một test có tham số, mỗi dòng một AC.
- Repo chưa có công cụ test cho loại đó thì ghi `Tay` và nêu khi trình lead; không tự thêm thư viện.
- AC thêm hoặc sửa trên CN đã merge (sửa lỗi, đổi yêu cầu, chuyển Demo sang Thật): ghi `Chờ TF-<id> (<giá trị dự kiến>)`, với <id> là việc sẽ làm AC đó.
- Đổi yêu cầu (mục 10 của wiki). Không xóa, không đánh số lại AC.
  - AC sửa: giữ mã, sửa Given/When/Then và Nguồn, xóa ô Kết quả.
  - AC bỏ: giữ dòng, "Kiểm bằng" là `Không (bỏ, TF-<lần đổi>)`. CN đã merge thì ghi `Chờ TF-<việc mới> (bỏ)`, việc đó gỡ test rồi đổi thành `Không (bỏ, TF-<lần đổi>)`.
  - Nguồn của AC còn hiệu lực chỉ ghi YC đang hiệu lực.
-->

## 4. Quy tắc riêng
- **BR-CNxx-01**: … (nguồn: lời khách / [Suy luận] / [Giả định])

## 5. Màn hình
| Màn hình | Ai dùng | Nội dung chính | Hành động | Case |
| --- | --- | --- | --- | --- |

## 6. Chốt chỗ còn mơ hồ
| Mã (Q-xx / [Giả định] / BR) | Mơ hồ ở đâu | Chốt |
| --- | --- | --- |

Chốt do Claude tự quyết thì ghi `(quyết định của Claude)` ở cuối ô, để lead soát khi duyệt.

## 7. Thiết kế kỹ thuật
Theo cấu trúc ở `docs/code.md`. CN còn quyết định thiết kế để mở thì chốt với lead (qua `superpowers:brainstorming` trong `/quy-trinh:spec`) và ghi kết quả vào mục này.
### 7.1 Module, tầng, chiều phụ thuộc
### 7.2 API
| Endpoint | Request | Response | Phục vụ (màn / AC) |
| --- | --- | --- | --- |
### 7.3 Mã lỗi
| Mã | HTTP | Trường thêm | Khi nào |
| --- | --- | --- | --- |
### 7.4 Dữ liệu
Migration, bảng, cột, chỉ mục, ràng buộc, cách hoàn tác.
### 7.5 Phân quyền và audit
Chỉ ghi cơ chế (đường dẫn → quyền, kiểm theo đối tượng ở đâu) và danh sách sự kiện audit.
### 7.6 Cấu hình mới
| Biến | Mặc định | Ghi chú |
| --- | --- | --- |
### 7.7 Frontend
Route, thành phần dùng chung, thư viện mới (ghim phiên bản).
### 7.8 Chỗ dễ sai
Transaction, đồng thời, giới hạn thư viện, hiệu năng.

## 8. Hiện trạng code, phạm vi ảnh hưởng và rủi ro
Thứ đã có sẽ dùng lại (file:dòng).

| Thay đổi | Nơi bị ảnh hưởng (file:dòng) | Rủi ro (Thấp / Vừa / Cao) | Cách giảm |
| --- | --- | --- | --- |

## 9. Lịch sử thay đổi
- <DD-MM-YYYY>: Tạo spec.
<!-- Đổi yêu cầu: - <DD-MM-YYYY> · TF-<lần đổi>: thêm AC-05, sửa AC-02, bỏ AC-03 -->
