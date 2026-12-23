# CN-xx · <Tên chức năng>: Plan

> Story: TF-<id> · Spec: spec.md · Người làm: <tên> · Chế độ: Thật / Demo
> Thực hiện bằng /quy-trinh:code

<!--
Khuôn này phủ lên superpowers:writing-plans. Giữ cách viết của writing-plans (bản đồ file,
Interfaces, mỗi bước một việc kiểm được, tự soát), với các điểm sau:
- Tối đa 6 phase. Mỗi phase là một phần chạy được và kiểm được, ứng với MỘT task con trên TaskFlow.
  Tiêu đề phase: `## Phase <n> · TF-<mã task con> · <tên>`; chưa có mã thì `(chưa có mã)`.
- Tiêu đề task: `### Task P<phase>.<n>: <việc>`. Chữ "Task" giữ tiếng Anh, vì script lấy task
  của superpowers chỉ nhận dạng này. Ngay dưới tiêu đề là dòng `**Phủ:** AC-…` (task không phủ AC
  nào thì ghi `**Phủ:** —`).
- Chế độ Thật: bước viết test (thay dòng todo của AC bằng test thật) đứng trước bước viết code.
  Chế độ Demo: viết code trước, test chỉ cho AC loại `Chính`, viết sau; cuối phase chạy typecheck, build,
  các test đã có của phase và test của module khác trong vùng ảnh hưởng.
- Giá trị mong đợi trong test lấy từ cột Then của spec, không lấy từ code.
- Không có đoạn hỏi chọn cách thực hiện ở cuối: bước sau luôn là /quy-trinh:code.
-->

**Goal:** <một câu: xong plan này thì CN-xx làm được gì>

**Architecture:** <2–3 câu: cách làm, theo spec mục 7 và docs/code.md>

**Tech Stack:** <thư viện, công cụ chính>

**Spec:** spec.md

## Global Constraints
- <ràng buộc chép nguyên giá trị từ spec và CLAUDE.md: tên, giới hạn, mã lỗi, câu thông báo>

## Review Focus
1. <đầu vào hay tình huống spec ngụ ý nhưng chưa task nào test, và hành vi người dùng mong đợi>

## Phủ AC
| AC | Kiểm bằng | Task | File test |
| --- | --- | --- | --- |
| AC-01 | API | P1.1 | <file test> |
| AC-02 | API | P1.2 | <file test> |
| AC-03 | API (ma trận quyền) | P2.1 | <file test> |
| AC-04 | Màn | P2.2 | <file test> |

## Phase 1 · TF-<id> · <tên phase>

### Task P1.1: <việc>
**Phủ:** AC-01

**Files:**
- Sửa: `<đường dẫn>`
- Mới: `<đường dẫn>`
- Test: `<đường dẫn file test>`

**Interfaces:**
- Dùng: <hàm, kiểu từ task trước, ghi đúng chữ ký>
- Tạo ra: <hàm, kiểu task sau sẽ dùng, ghi đúng chữ ký>

- [ ] **Bước 1: Viết test hỏng.** Thay dòng `test.todo('CN-xx/AC-01: …')` bằng test thật, giá trị mong đợi lấy từ Then của AC-01:

```js
test('CN-xx/AC-01: <Then rút gọn>', async () => {
  // gọi đúng thứ AC mô tả, so với giá trị trong cột Then
});
```

- [ ] **Bước 2: Chạy, thấy fail.** Lệnh: `<lệnh chạy riêng file test>`. Mong đợi: FAIL vì <lý do: chưa có hàm / chưa có endpoint>.
- [ ] **Bước 3: Viết code.** `<chữ ký hàm>` trong `<file>`; <một dòng về cách làm nếu chữ ký chưa đủ rõ>.
- [ ] **Bước 4: Chạy, thấy pass.** Lệnh: `<lệnh>`. Mong đợi: PASS.
- [ ] **Bước 5: Commit.** `TF-<mã task con>: <tóm tắt>`, thân commit có dòng `Phủ: CN-xx P1.1 · AC-01`.

### Task P1.2: <việc> (bản chế độ Demo)
**Phủ:** AC-02

**Files:**
- Sửa: `<đường dẫn>`
- Test: `<đường dẫn file test>` (chỉ khi AC-02 là AC loại `Chính`)

- [ ] **Bước 1: Viết code.** `<chữ ký hàm>` trong `<file>`.
- [ ] **Bước 2: Typecheck.** Lệnh: `<lệnh typecheck>`. Mong đợi: không lỗi.
- [ ] **Bước 3: Viết test luồng chính.** Thay dòng todo của AC-02 bằng test thật, giá trị lấy từ Then của AC-02.
- [ ] **Bước 4: Chạy, thấy pass.** Lệnh: `<lệnh>`. Mong đợi: PASS.
- [ ] **Bước 5: Commit.** `TF-<mã task con>: <tóm tắt>`, thân commit có dòng `Phủ: CN-xx P1.2 · AC-02`.

## Phase 2 · TF-<id> · <tên phase>

### Task P2.1: <việc>
**Phủ:** AC-03

**Files:**
- Sửa: `<đường dẫn>`
- Test: `<đường dẫn file test ma trận quyền>`

- [ ] **Bước 1: Viết test hỏng.** Thêm dòng cho endpoint mới vào test ma trận quyền: mỗi vai trò không được phép → mã HTTP và câu thông báo theo AC-03, cùng một ca đúng vai trò thì qua.
- [ ] **Bước 2: Chạy, thấy fail.** Lệnh: `<lệnh>`. Mong đợi: FAIL ở các dòng mới.
- [ ] **Bước 3: Viết code.** Kiểm quyền ở `<file>`.
- [ ] **Bước 4: Chạy, thấy pass.** Lệnh: `<lệnh>`. Mong đợi: PASS.
- [ ] **Bước 5: Commit.** `TF-<mã task con>: <tóm tắt>`, thân commit có dòng `Phủ: CN-xx P2.1 · AC-03`.

### Task P2.2: <việc>
**Phủ:** AC-04

**Files:**
- Sửa: `<đường dẫn màn hình>`
- Test: `<đường dẫn test màn hình>`

- [ ] **Bước 1: Viết test hỏng.** Thay dòng todo của AC-04 bằng test màn hình theo Then của AC-04.
- [ ] **Bước 2: Chạy, thấy fail.** Lệnh: `<lệnh>`. Mong đợi: FAIL.
- [ ] **Bước 3: Viết code.** `<thành phần>` trong `<file>`.
- [ ] **Bước 4: Chạy, thấy pass.** Lệnh: `<lệnh>`. Mong đợi: PASS.
- [ ] **Bước 5: Commit.** `TF-<mã task con>: <tóm tắt>`, thân commit có dòng `Phủ: CN-xx P2.2 · AC-04`.

## Rủi ro
| Rủi ro | Cách giảm |
| --- | --- |
