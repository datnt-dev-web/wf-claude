## Story
TF-<id> · CN-xx · <Tên chức năng> · Chế độ: Thật / Demo

Task con: TF-<id> (P1), TF-<id> (P2)

## Spec
`docs/chuc-nang/CN-xx-<slug>/spec.md` · Plan: `docs/chuc-nang/CN-xx-<slug>/plan.md`

## Truy vết
Kết quả của `node scripts/quy-trinh/soat-ac.mjs --ma-tran CN-xx`, dán nguyên văn:

CN-xx · <Tên chức năng> · story TF-<id>

| Nguồn | AC | Loại | Kiểm bằng | Task | Test | Kết quả |
| --- | --- | --- | --- | --- | --- | --- |
| YC-… | AC-01 | Chính | API | P1.1 · TF-<id> | <file>:<dòng> | Pass (<ngày>) |
| — | AC-04 | Trạng thái | Không (Demo) | P2.2 · TF-<id> | — | — |

## Kiểm tay
- AC-xx: <các bước đã làm, kết quả> (chế độ Demo: một lượt đi tay luồng chính trên giao diện)

## Chưa kiểm
<Các dòng `KHÔNG KIỂM` và `CHỜ` của lệnh chốt CN; code mới chưa có test (khi có `commands.coverage`). Không có thì ghi "Không".>

## Lệnh đã chạy
| Lệnh | Kết quả |
| --- | --- |
| `<lint>` | xanh |
| `<test>` | <số test> pass |
| `node scripts/quy-trinh/soat-ac.mjs --chot CN-xx` | Soát AC: 1 CN, đạt |

## `docs/code.md`
Có đổi / Không đổi (<module mới nếu có>)
