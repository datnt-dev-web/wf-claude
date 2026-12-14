# Wiki: <Tên dự án>

> Chế độ: Thật
> Nguồn: <file yêu cầu của khách, ngày nhận> · Cập nhật: <DD-MM-YYYY>

<!--
Dòng "Chế độ" áp cho cả dự án: `Thật` hoặc `Demo`. Thiếu dòng này thì các skill coi là Thật.
Demo: làm nhanh cho khách xem, chỉ test luồng chính. Đổi sang Thật thì đi qua một đợt tài liệu (xem /quy-trinh:spec).
Wiki giữ phần dùng chung cho nhiều chức năng. Chi tiết từng chức năng nằm ở docs/chuc-nang/CN-xx-<slug>/spec.md.
-->

## 1. Tổng quan
<2–4 câu: khách cần gì, để giải quyết vấn đề gì, ai hưởng lợi.>

**Làm:** …

**Không làm:** … (lý do)

## 2. Vai trò
| Hành động | <Vai trò 1> | <Vai trò 2> | … |
| --- | --- | --- | --- |
| Xem … | ✓ | ✓ | |

## 3. Yêu cầu
| Mã | Lời khách (trích) | Hiểu theo kỹ thuật | Loại | Độ rõ |
| --- | --- | --- | --- | --- |
| YC-01 | "…" | … | Chức năng / Phi chức năng / Ràng buộc / Mong muốn ngầm | Rõ / Mơ hồ / Thiếu |

## 4. Chức năng
Mỗi chức năng là một phần trọn vẹn người dùng nhìn thấy và kiểm được, cỡ 2–8 ngày công. Cột Spec và Story do `/quy-trinh:spec` và `/quy-trinh:giao-viec` điền.

| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec | Story |
| --- | --- | --- | --- | --- | --- | --- |
| CN-01 | Nền móng | YC-… | — | 1 | | |

## 5. Quy tắc chung
Chỉ ghi quy tắc dùng cho nhiều chức năng. Quy tắc riêng của một chức năng nằm trong spec của chức năng đó.
- **BR-01**: … (nguồn: lời khách / [Suy luận] / [Giả định])

## 6. Dữ liệu chính và phi chức năng
| Thực thể | Trường quan trọng | Ghi chú (nguồn, thời gian lưu, nhạy cảm?) |
| --- | --- | --- |

Hiệu năng, số lượng, thiết bị, bảo mật, nhật ký, ngôn ngữ, múi giờ: …

## 7. Câu hỏi cho khách
| Mã | Câu hỏi | Vì sao cần | Chặn CN | Trả lời |
| --- | --- | --- | --- | --- |
| Q-01 | … | … | CN-… | |

## 8. Lộ trình theo đợt
| Đợt | Chức năng | Ghi chú |
| --- | --- | --- |
| 1. Nền móng | CN-01 | |
| 2. … | CN-02, CN-03 | Làm song song được |
| Chờ xác nhận | CN-… | Bị chặn bởi Q-… |

## 9. Lịch sử thay đổi
- <DD-MM-YYYY>: Bản đầu.
