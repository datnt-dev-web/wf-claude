Việc: TF-<id> · Làn: Nhỏ / Vừa · Chế độ: Thật / Demo

<!-- Mẫu mô tả PR cho việc lẻ (làn Nhỏ, Vừa). Tiêu đề PR: `TF-<id>: <tóm tắt>`. Bỏ mục không áp dụng. -->

## Phạm vi ảnh hưởng
<Chép khối "Phạm vi ảnh hưởng" Claude đã đo khi xếp làn; đo lại nếu đã sửa thêm file.>
- Điểm sửa: <file:dòng, tên hàm>
- Vùng ảnh hưởng: <N> file, <M> module (<tên module>)
- CN bị ảnh hưởng: <CN-xx, …> / không
- Vùng dùng chung: <mục bị chạm> / không
- Contract: không đổi
- Test sẽ chạy: <file test> / không có
- Đo bằng: graphify / GitNexus / Grep

## Nguyên nhân
<Khi sửa lỗi: nguyên nhân gốc, ở file:dòng nào. Việc đổi nhỏ thì bỏ mục này.>

## Đã sửa
- `<file>`: <đổi gì, vì sao>

## Test
| Test | Kiểm gì | AC |
| --- | --- | --- |
| `<tên test>` | <hành vi được kiểm; với lỗi: test fail trước khi sửa> | <làn Vừa: `CN-xx/AC-yy`; làn Nhỏ: —> |

## AC đã thêm hoặc sửa
<Chỉ làn Vừa: các dòng AC trong `docs/chuc-nang/CN-xx-<slug>/spec.md` đã thêm hoặc sửa, và dòng mục 9 đi kèm. Lead duyệt các dòng này khi review.>

## Lệnh đã chạy
- `<lệnh>` → <kết quả>

## `code.md`
Có đổi / Không đổi
