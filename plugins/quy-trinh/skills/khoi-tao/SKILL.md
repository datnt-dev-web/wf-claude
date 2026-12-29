---
name: khoi-tao
description: "Thiết lập quy trình quy-trinh cho repo dự án: tạo .claude/quy-trinh.json, khai báo plugin trong .claude/settings.json, chép lệnh soát AC và workflow CI, tạo khung docs/ và mục Quy trình trong CLAUDE.md. Lead chạy một lần cho mỗi dự án."
disable-model-invocation: true
allowed-tools: Read(${CLAUDE_PLUGIN_ROOT}/**)
---

# Khởi tạo quy trình cho repo dự án

**Bước 0, làm trước mọi việc khác:**
1. Dùng tool Read đọc hết `${CLAUDE_PLUGIN_ROOT}/quy-tac-chung.md`. Các bước dưới đây dựa vào nó.
2. Câu trả lời đầu tiên gửi người dùng bắt đầu bằng dòng `quy-trinh <version>`, với `<version>` là trường `version` trong `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`.

Sau đó làm theo các bước dưới đây. Skill này không gọi skill `superpowers` nào.

Kết quả là các file sau, đều nằm trong repo dự án và được commit:

| File | Mới / sửa | Lấy từ |
| --- | --- | --- |
| `.claude/quy-trinh.json` | mới | câu trả lời của lead ở bước 2 |
| `.claude/settings.json` | gộp vào file cũ, hoặc tạo mới | bước 3b |
| `scripts/quy-trinh/soat-ac.mjs` | mới | chép nguyên `${CLAUDE_PLUGIN_ROOT}/scripts/soat-ac.mjs` |
| `.github/workflows/kiem-tra-pr.yml` | mới | mẫu `${CLAUDE_PLUGIN_ROOT}/ci/kiem-tra-pr.yml` |
| `docs/chuc-nang/.gitkeep` | mới | khung thư mục spec |
| `CLAUDE.md` | thêm mục, hoặc tạo mới | `${CLAUDE_PLUGIN_ROOT}/mau/claude-md.md` |
| `.gitignore` | thêm dòng `graphify-out/`, hoặc tạo mới | bước 3g |

## 1. Xem repo
- Đọc `CLAUDE.md`, README, `package.json` (và `package.json` của từng thư mục con nếu là monorepo), Makefile, `.github/workflows/*`.
- Đã có `.claude/quy-trinh.json`: báo repo đã khởi tạo, rồi hỏi lead muốn làm gì: chép lại `soat-ac.mjs` bản mới (kèm sinh lại `kiem-tra-pr.yml` theo mẫu mới, giữ các bước lệnh của dự án, và thay mục quy trình trong `CLAUDE.md` như bước 3f), hay sửa một mục cấu hình. Chỉ làm phần lead chọn.

## 2. Hỏi lead một lần, gộp trong một tin
1. **Dự án TaskFlow:** gọi `list_projects`, trình bảng `id · tên` và hỏi lead chọn dự án. Không tự chọn, kể cả khi lead nói "dự án đầu tiên": trình bảng để lead xác nhận đúng tên. Ghi id vào `taskflowProjectId` và tên đúng như `list_projects` trả về vào `taskflowProjectName`; các skill khác so tên này để chắc MCP đang trỏ đúng dự án.
2. **Nhánh gốc** (`baseBranch`): đề xuất `develop` nếu `origin/develop` có, không thì nhánh mặc định của `origin`.
3. **Lệnh** (`commands`): đề xuất lệnh lấy từ scripts trong `package.json`, Makefile hoặc CI có sẵn, gồm `install`, `lint`, `typecheck`, `build`, `test`. Lệnh nào repo không có thì bỏ khóa đó, không bịa. Riêng `test` là bắt buộc: repo chưa có lệnh test thì hỏi lead lệnh sẽ dùng. Repo có dependency trong `package.json` thì `install` là `npm ci` (có `package-lock.json`) hoặc lệnh cài của trình quản lý gói đang dùng; không có dependency thì bỏ `install`. Repo đã có lệnh đo coverage thì thêm khóa `coverage` (tùy chọn): `/quy-trinh:code` dùng nó để tìm code mới chưa có test, không đặt ngưỡng phần trăm. Không cài thêm công cụ để có lệnh này.
4. **Kiểm tự động** (`automatedChecks`) và **file test** (`testFiles`): đề xuất theo công cụ test đang có:

   | Repo có | Thêm vào `automatedChecks` | `todo` trong `testFiles` |
   | --- | --- | --- |
   | Test chạy được hàm hay API ở backend (jest, vitest, `node --test`) | `API`, `Unit` | jest, vitest: `it.todo('{name}');` · `node --test`: `test.todo('{name}');` |
   | Playwright, Cypress | `E2E` | `test.todo('{name}');` |
   | Test component (Testing Library…) | `Màn` | theo runner của nó |

   `glob` của mỗi `testFiles` khớp đúng nơi repo đang đặt file test.
5. **Mã việc tài liệu:** theo `quy-tac-chung.md` mục 5.
6. **MCP TaskFlow cho thành viên:** địa chỉ máy chủ TaskFlow và gói MCP (URL file `.tgz` hoặc tên gói npm), lấy ở mục MCP trong README của TaskFlow. Không đọc cấu hình MCP trên máy lead để lấy hai giá trị này, vì ở đó có mật khẩu.

## 3. Tạo file
Chuyển sang branch tài liệu (`quy-tac-chung.md` mục 5) trước, rồi mới tạo các file dưới đây.

**a. `.claude/quy-trinh.json`**, đúng các khóa sau:

```json
{
  "taskflowProjectId": 12,
  "taskflowProjectName": "Đặt phòng họp",
  "baseBranch": "develop",
  "automatedChecks": ["API", "Unit"],
  "testFiles": [{ "glob": "tests/**/*.test.mjs", "todo": "test.todo('{name}');" }],
  "commands": { "install": "npm ci", "lint": "npm run lint", "test": "npm test" }
}
```

**b. `.claude/settings.json`**: đọc file cũ (không có thì bắt đầu từ `{}`), thêm hai khóa dưới đây, giữ nguyên mọi khóa khác (`permissions`, `hooks`…), ghi lại JSON thụt 2 dấu cách:

```json
"extraKnownMarketplaces": { "quy-trinh-claude": { "source": { "source": "github", "repo": "datnt-dev-web/wf-claude" }, "autoUpdate": true } },
"enabledPlugins": { "quy-trinh@quy-trinh-claude": true }
```

**c. `scripts/quy-trinh/soat-ac.mjs`**: chép nguyên file bằng lệnh `cp` (không sửa chữ nào). Dòng đầu của nó ghi phiên bản, để skill `code` biết khi nào cần chép lại.

**d. `.github/workflows/kiem-tra-pr.yml`**: chép mẫu rồi thay đúng các chỗ sau:
- cả hai `__BASE_BRANCH__` (ở `pull_request` và `push`) thành `baseBranch`;
- dòng `# __LENH__` thành một bước `run` cho mỗi lệnh trong `commands`, theo thứ tự `install`, `lint`, `typecheck`, `build`, `test`, thụt lề như các bước khác:

```yaml
      - name: Cài đặt
        run: npm ci
      - name: Lint
        run: npm run lint
```

  Monorepo có lệnh riêng cho từng thư mục thì thêm `working-directory:` cho bước đó. Repo có `.nvmrc` hoặc `engines.node` thì đổi `node-version: 24` theo đó. Phần còn lại của mẫu giữ nguyên, kể cả bước chốt CN và bước kiểm tiêu đề PR. `commands.coverage` không đưa vào CI.

**e. `docs/chuc-nang/.gitkeep`**: file rỗng. `docs/wiki.md` và `docs/code.md` do `/quy-trinh:wiki` và `/quy-trinh:code-md` tạo sau.

**f. `CLAUDE.md`**: thêm toàn bộ nội dung `${CLAUDE_PLUGIN_ROOT}/mau/claude-md.md` vào cuối file, giữ nguyên chữ, kể cả mục "Khi dùng superpowers trong dự án này". `CLAUDE.md` đã có mục `## Quy trình làm việc (plugin \`quy-trinh\`)` thì thay mục đó, không thêm lần hai; mục `## Thiết lập máy (Claude tự làm)` cũng vậy. Thay mọi `__TASKFLOW_URL__` và `__TASKFLOW_MCP__` bằng hai giá trị lead đưa ở bước 2 (khởi tạo lại thì giữ giá trị đang có trong `CLAUDE.md`). Repo dự án công khai thì hỏi lead trước khi ghi địa chỉ nội bộ vào đó. Phần `CLAUDE.md` có từ trước (ngoài mục vừa thêm) còn chỗ nào bảo dùng `phat-trien-module` thì chỉ ra cho lead, không tự xóa.

**g. `.gitignore`**: thêm dòng `graphify-out/` (đồ thị code mà các skill dùng để đo phạm vi ảnh hưởng; mỗi máy tự dựng). File đã có dòng này thì không thêm; chưa có file thì tạo.

## 4. Workflow deploy
Tìm trong `.github/workflows/` workflow chạy khi `push` vào `baseBranch` và có bước deploy. Có thì đọc `${CLAUDE_PLUGIN_ROOT}/ci/chan-deploy.md`, trình đoạn sẽ thêm (job `kiem-tra` và dòng `needs: kiem-tra`), rồi hỏi lead. Chỉ sửa khi lead đồng ý, vì đây là cấu hình deploy. Không có workflow như vậy thì bỏ qua bước này.

## 5. Kiểm
- `node scripts/quy-trinh/soat-ac.mjs` phải in `Soát AC: không có CN nào có plan.md` và thoát 0. Thoát khác 0 thì đọc lỗi, sửa `.claude/quy-trinh.json`, chạy lại.
- `graphify --version`: chạy được thì ghi phiên bản để báo lead; không chạy được thì ghi "chưa cài graphify". Không tự cài.
- `.claude/settings.json` và `.claude/quy-trinh.json` parse được bằng `node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`.

## 6. Báo lead, rồi commit
Gửi lead một tin gồm:
1. Bảng file mới và file sửa (như bảng đầu skill), cùng các lệnh đã chọn cho CI.
2. Việc lead làm tay trên TaskFlow: gắn repo GitHub vào dự án, và đặt **nhánh xong** (`doneBranch`) đúng bằng `baseBranch`. Hai nhánh lệch nhau thì PR merge xong không đóng được việc. MCP không đọc được cài đặt này, nên skill chỉ nhắc được.
3. Việc của mỗi thành viên: pull repo, mở Claude Code ở gốc repo, tin cậy thư mục và nhắn một câu bất kỳ. Claude đọc mục "Thiết lập máy" trong `CLAUDE.md`, tự cài plugin `quy-trinh`, `superpowers` và graphify (`uv tool install graphifyy`), rồi đưa lệnh cài MCP `taskflow` để thành viên tự nhập mật khẩu. Máy lead chưa có graphify thì nói luôn ở đây.
4. Bước kế: `/quy-trinh:wiki <file yêu cầu của khách>`, và `/quy-trinh:code-md` nếu repo đã có code.
5. Câu hỏi: "Commit các file trên vào `<branch>`?"

Lead đồng ý mới commit, message `TF-<id>: khởi tạo quy trình quy-trinh`. Lead chưa trả lời thì để nguyên các file trong working tree.
