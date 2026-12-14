# Chặn deploy khi test hoặc soát AC đỏ

Trên GitHub Free với repo riêng tư, CI trên PR chỉ báo đỏ, không chặn được merge, và ai có quyền push vẫn đẩy thẳng được vào nhánh gốc. Nếu dự án tự deploy khi push vào nhánh gốc, thêm một job kiểm tra đứng trước job deploy: job này đỏ thì không deploy.

`/quy-trinh:khoi-tao` chỉ đề xuất thay đổi này, và **chỉ sửa khi lead đồng ý**, vì đây là cấu hình deploy.

## Cách thêm

1. Trong workflow deploy (thường là `.github/workflows/deploy.yml`), thêm job `kiem-tra` trước job deploy. Các bước cài, build và test chép **giống hệt** `kiem-tra-pr.yml`, để PR xanh thì deploy cũng xanh:

```yaml
jobs:
  kiem-tra:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      # các bước run giống hệt kiem-tra-pr.yml (cài, lint, typecheck, build, test)
      - name: Soát AC
        run: node scripts/quy-trinh/soat-ac.mjs
```

2. Thêm vào job deploy dòng:

```yaml
  deploy:
    needs: kiem-tra
```

3. Giữ nguyên các phần khác của workflow deploy: điều kiện kích hoạt (`on`, `paths-ignore`), `concurrency`, `workflow_dispatch`, secret.

## Kiểm lại

- Cú pháp YAML hợp lệ (ví dụ `python -c "import yaml,sys; yaml.safe_load(open(sys.argv[1], encoding='utf-8'))" <file>`).
- Lần deploy kế tiếp: tab Actions phải thấy job `kiem-tra` chạy trước, xanh rồi mới tới deploy.
