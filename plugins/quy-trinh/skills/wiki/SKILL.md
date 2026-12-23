---
name: wiki
description: "Lập hoặc cập nhật wiki chung của dự án (docs/wiki.md) từ yêu cầu của khách: chế độ Demo/Thật, YC, bảng chức năng CN, quy tắc BR, câu hỏi cho khách Q-xx, lộ trình theo đợt. Dùng khi lead đưa file yêu cầu của khách, khi khách đổi yêu cầu, hoặc khi muốn sửa wiki."
argument-hint: "[file yêu cầu]"
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
---

# Wiki chung của dự án

**Bước 0, làm trước mọi việc khác:**
1. Dùng tool Read đọc hết `${CLAUDE_PLUGIN_ROOT}/quy-tac-chung.md`. Các bước dưới đây dựa vào nó.
2. Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh <version>`, với `<version>` là trường `version` trong `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

Sau đó làm theo các bước dưới đây. Skill này không gọi skill `superpowers` nào: nó phân tích yêu cầu của khách và đặt câu hỏi gửi khách, còn `brainstorming` hỏi ý của chính người gọi và tự dẫn sang plan.

Vai của bạn là BA. Lead là người quyết phạm vi, ưu tiên, chế độ và hạn. Câu hỏi nghiệp vụ chỉ khách trả lời được thì **không hỏi lead**: ghi thành Q-xx trong wiki và đặt `[Giả định]` tạm.

Đầu ra là `docs/wiki.md` theo khuôn `${CLAUDE_PLUGIN_ROOT}/mau/wiki.md`. Giữ đúng thứ tự mục, và giữ đúng nguyên văn tiêu đề bảng chức năng, vì các skill khác đọc bảng này:

```
| Mã | Tên | YC nguồn | Phụ thuộc | Đợt | Spec | Story |
```

## 1. Đọc đầu vào
- Đầu vào là file trong `$ARGUMENTS`, hoặc lời thường trong tin nhắn. File `.pdf` thì dùng skill `pdf`; file `.docx` thì dùng skill `docx`. Đọc hết, không đọc lướt.
- Đọc `CLAUDE.md`, README và `docs/code.md` (nếu có) để biết stack và những module đã có, tránh đặt chức năng làm lại thứ đã có.
- Đã có `docs/wiki.md`: chuyển sang chế độ cập nhật ở bước 6.

## 2. Hỏi chế độ (chỉ khi lập wiki lần đầu)
Chưa có `docs/wiki.md` thì hỏi lead **một câu riêng**, trước mọi việc khác của skill, trừ khi tin nhắn của lead đã nói rõ "Demo" hay "Thật":

> Dự án này làm ở chế độ nào?
> - **Thật**: test đầy đủ theo từng case nghiệm thu AC.
> - **Demo**: làm nhanh cho khách xem, chỉ test luồng chính. Chuyển sang Thật sau được.

Không suy chế độ từ file của khách: chữ "demo" trong yêu cầu thường là buổi trình diễn cho khách. Buổi đó ghi vào lộ trình (bước 4), không quyết định chế độ. Ghi câu trả lời vào dòng `> Chế độ:` ở đầu wiki.

## 3. Branch tài liệu
Theo `quy-tac-chung.md` mục 5.

## 4. Phân tích
- **Không bịa nghiệp vụ.** Mỗi điều ghi vào wiki thuộc một trong ba loại: lời khách (trích nguyên văn), `[Suy luận]` (bạn rút ra, có lý do), `[Giả định]` (tạm, luôn kèm một Q-xx).
- **YC** (mục 3): tách từng ý của khách thành một YC. Một câu của khách có thể thành nhiều YC; nhiều câu cùng một ý thì gộp lại. Mỗi YC ghi trích lời khách, nghĩa kỹ thuật, loại, độ rõ, Nguồn (`<file hoặc kênh> · <ngày nhận>`) và Trạng thái `Hiệu lực`.
- **Q-xx** (mục 7): mỗi chỗ Mơ hồ hoặc Thiếu thành một câu hỏi đóng. Câu hỏi nêu 2–3 phương án và phương án đề xuất, viết bằng lời của khách, không dùng thuật ngữ kỹ thuật. Cột "Chặn CN" chỉ ghi các CN không làm được khi chưa có câu trả lời; câu hỏi mà phương án đề xuất dùng tạm được thì ghi `—` ở cột này, và CN liên quan vẫn xếp đợt bình thường. Rà qua những điều khách hay bỏ sót: ai được làm gì; dữ liệu nhập từ đâu; lưu bao lâu; báo cáo, xuất file; thông báo cho ai, qua kênh nào; lỗi, mất mạng; số lượng; máy tính hay điện thoại; ngôn ngữ, múi giờ; dữ liệu nhạy cảm, nhật ký.
- **CN** (mục 4): mỗi CN là một phần trọn vẹn người dùng hoặc QA nhìn thấy và kiểm được, gồm đủ các tầng (dữ liệu, API, màn hình), cỡ 2–8 ngày công.
  - Không tách theo tầng.
  - Quá 8 ngày thì tách theo luồng nghiệp vụ.
  - Dưới 2 ngày thì gộp vào CN gần nhất.
  - Repo chưa có khung và đăng nhập thì có CN nền móng.
  - Kiểm thử nằm trong từng CN; chỉ thêm CN kiểm thử riêng cho thứ xuyên nhiều CN (phân quyền chung, hiệu năng).
  - Cột Phụ thuộc ghi đủ. Cột Spec và Story để trống.
- **BR** (mục 5): chỉ quy tắc dùng cho nhiều CN, kèm nguồn.
- **Lộ trình** (mục 8): nền móng trước; CN không phụ thuộc nhau thì làm song song; CN bị chặn bởi Q-xx đưa vào dòng "Chờ xác nhận". Khách có buổi trình diễn hay nghiệm thu thì ghi vào cột Ghi chú của đợt cần xong trước buổi đó.

## 5. Tự rà trước khi trình lead
- [ ] Mọi YC hiệu lực thuộc ít nhất một CN, hoặc nằm ở "Không làm" kèm mã YC và lý do. Kiểm bằng `node scripts/quy-trinh/soat-ac.mjs --nghiem-thu`: không còn dòng `chưa thuộc CN nào` (các tình trạng khác là bình thường khi chưa làm). YC đã thay hoặc đã bỏ không còn trong cột YC nguồn.
- [ ] Mọi CN có YC nguồn; CN không có YC nguồn thì ghi lý do.
- [ ] Mọi `[Giả định]` có Q-xx tương ứng.
- [ ] Phụ thuộc giữa các CN không tạo vòng.
- [ ] Tiêu đề bảng CN đúng nguyên văn ở trên; dòng `> Chế độ:` có giá trị `Thật` hoặc `Demo`.

## 6. Cập nhật wiki đã có
Khi khách trả lời câu hỏi, hoặc gửi yêu cầu mới:
- Mã YC, CN, BR, Q đánh tiếp số cũ. Không xóa, không đánh lại số.
- Wiki chưa có cột Nguồn, Trạng thái ở bảng YC, hay chưa có mục 10: thêm theo khuôn. YC cũ ghi Nguồn theo dòng `> Nguồn:` đầu wiki, Trạng thái `Hiệu lực`.
- CN đã có Story thì giữ mã và giữ ý nghĩa.
- Lời khách mới thêm, sửa hay bỏ một YC đã có trong wiki: làm theo 6a. Khách trả lời Q-xx đúng phương án đề xuất đã ghi thì không phải đổi yêu cầu.
- Q đã có câu trả lời: điền cột Trả lời, bỏ các `[Giả định]` đã chốt, chuyển CN hết bị chặn ra khỏi dòng "Chờ xác nhận".
- Không đổi dòng `> Chế độ:` trong lúc cập nhật. Chuyển Demo sang Thật là việc riêng do lead quyết (xem `/quy-trinh:spec`).
- Ghi một dòng vào mục 9 "Lịch sử thay đổi".

### 6a. Khách đổi yêu cầu
Làm theo `quy-tac-chung.md` mục 8. Dưới đây `TF-<đổi>` là mã lần đổi.

1. **Việc của lần đổi.** Branch tài liệu theo `quy-tac-chung.md` mục 5, với việc tên `Tài liệu · đổi yêu cầu <tóm tắt>`. Đang ở branch tài liệu của một đợt khác thì hỏi lead: gộp vào đợt đó, hay tách việc riêng. Gộp thì mã đợt đó là mã lần đổi.
2. **Sửa YC** (mục 3):
   - Thêm: YC mới, Nguồn `TF-<đổi> · <kênh> · <DD-MM-YYYY>`, Trạng thái `Hiệu lực`.
   - Sửa: giữ dòng cũ, Trạng thái `Thay bởi YC-<mới> (TF-<đổi>)`, rồi thêm YC mới như trên.
   - Bỏ: Trạng thái `Bỏ (TF-<đổi>)`.
   - Cột YC nguồn của mục 4: YC sửa thì đổi sang YC mới; YC bỏ thì gỡ ra. CN không còn YC nào thì báo lead chọn: chuyển CN sang "Không làm", hay giữ. YC mới chưa thuộc CN nào thì xếp vào CN có sẵn hoặc CN mới như bước 4.
3. **Lần theo**, cho mỗi CN có YC nguồn bị đổi:
   - Tình trạng CN theo bảng ở `quy-tac-chung.md` mục 8.
   - CN có spec: chạy `node scripts/quy-trinh/soat-ac.mjs --ma-tran CN-xx`, lấy các AC có cột Nguồn chứa YC bị đổi, cùng task và file test của chúng.
   - CN `đang làm` hoặc `đã merge`: đo phạm vi ảnh hưởng của các file code, test đó theo `quy-tac-chung.md` mục 7. Dòng "CN bị ảnh hưởng" có thể kéo thêm CN khác: đưa cả chúng vào mục 10.
   - CN có story: `get_task` story đó để ghi người làm và cột hiện tại. Gọi lỗi thì bỏ qua.
4. **Mục 10:** thêm một dòng `| TF-<đổi> | <ngày> | "<lời khách>" | <YC thêm, sửa, bỏ> | <CN-xx · tình trạng>, … | <AC bị ảnh hưởng> | <việc tiếp> |`. Cột "Việc tiếp" ghi lệnh kế cho từng CN theo bảng dưới; mã việc mới điền sau khi `giao-viec --theo` tạo.
5. **Việc tiếp theo tình trạng CN.** Lead làm trên branch `TF-<đổi>`, đúng thứ tự trong cột: `giao-viec --theo` trước để có mã việc mới, rồi mới `spec`.

| Tình trạng | Lead | Người làm |
| --- | --- | --- |
| `chưa spec` | Không cần gì; spec viết sau theo wiki mới | — |
| `đã spec, chưa giao` | `/quy-trinh:spec CN-xx` | — |
| `đang làm` | `/quy-trinh:giao-viec CN-xx --theo TF-<đổi>` (thêm dòng `Đổi theo` vào story), rồi `/quy-trinh:spec CN-xx` | Sau khi PR của `TF-<đổi>` merge: kéo nhánh gốc vào branch story, gọi lại `/quy-trinh:plan TF-<story>` |
| `đã merge` | `/quy-trinh:giao-viec CN-xx --theo TF-<đổi>` (tạo việc mới), rồi `/quy-trinh:spec CN-xx` | `/quy-trinh:code TF-<việc mới>`; việc mới là story thì qua `/quy-trinh:plan` trước |

6. Không tự gọi `giao-viec` hay `spec`: báo lead ở bước 7.

## 7. Trình lead, rồi commit
Gửi lead một tin gồm:
- số YC, số CN, số Q-xx, và các CN đang bị chặn;
- 3 rủi ro lớn nhất;
- đường dẫn `docs/wiki.md`;
- bước kế: `/quy-trinh:code-md` nếu chưa có `docs/code.md`, rồi `/quy-trinh:spec CN-xx` cho các CN của đợt đầu (CN không bị chặn);
- khi khách đổi yêu cầu (6a): mã lần đổi; YC thêm, sửa, bỏ; mỗi CN bị ảnh hưởng một dòng gồm tình trạng, AC, file test bị chạm, người làm, và các lệnh lead gọi tiếp theo đúng thứ tự ở bảng 6a;
- câu hỏi commit theo `quy-tac-chung.md` mục 5. Lead đồng ý thì commit với message `TF-<id>: wiki <tóm tắt>` (đổi yêu cầu: `TF-<đổi>: wiki đổi yêu cầu <tóm tắt>`).
