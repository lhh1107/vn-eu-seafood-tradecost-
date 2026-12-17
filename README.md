# Vietnam–EU27 Seafood Trade Cost & IUU Policy Workbench

Công cụ web ước tính cước container lạnh (Reefer 40'HC / 20'RF) & hàng không, tổng chi phí giao hàng (Landed Cost), rủi ro kiểm hóa/lưu bãi tại cảng EU, mô phỏng Cân bằng tổng thể 9 khu vực (Nested GE & MSY/TAC), và thư viện văn bản pháp lý xuất khẩu thủy sản sang EU27.

## Cấu trúc thư mục

- `web/` — Ứng dụng React + Vite + TypeScript + Tailwind CSS.
- `data_snapshots/carrier_quotes_input.csv` — Bảng nhập báo giá cước từ các hãng tàu / forwarder (Maersk, MSC, CMA CGM, Hapag-Lloyd...).
- `data_snapshots/freight_snapshot_latest.json` — Snapshot tổng hợp mới nhất (đồng bộ sang `web/src/data/freight_snapshot_latest.json`).
- `scripts/auto_update_snapshot.py` — Script tự động kéo tỷ giá **ECB EUR/USD**, **BLS Freight PPI**, **Eurostat Sea Freight SPPI** và tính Min/Median/Max từ `carrier_quotes_input.csv`.
- `reports/Methodology_Assumptions_and_Data_Sources.pdf` — Tài liệu chi tiết phương pháp ước tính, giả định và nguồn dữ liệu.
- `.github/workflows/update-rates.yml` — GitHub Actions tự động cập nhật dữ liệu định kỳ ngày **1 và 15 hàng tháng** (09:00 giờ Việt Nam) hoặc ngay khi chỉnh sửa file `carrier_quotes_input.csv`.

## Hướng dẫn đưa lên GitHub & Deploy tự động với Vercel

1. Tạo một repository mới (Public hoặc Private) trên GitHub (không cần tick tạo README).
2. Tại thư mục này, kết nối và đẩy code lên GitHub:
   ```bash
   git remote add origin https://github.com/<TEN_TAI_KHOAN>/<TEN_REPO>.git
   git push -u origin main
   ```
3. Truy cập [vercel.com/new](https://vercel.com/new) → chọn **Import** repository vừa tạo → bấm **Deploy** (không cần chỉnh cài đặt vì `vercel.json` đã cấu hình sẵn `web/` và `web/dist`).

## Cách cập nhật giá cước về sau

- **Tự động 100% (ECB FX + BLS + Eurostat):** GitHub Actions tự chạy lúc **09:00 sáng ngày 1 và 15 hàng tháng**, tự commit snapshot mới và **Vercel tự động cập nhật web sau ~30 giây** (không cần bật máy tính).
- **Cập nhật báo giá hãng tàu mới:** Mở file `data_snapshots/carrier_quotes_input.csv` trực tiếp trên GitHub → bấm biểu tượng cây bút (Edit) → cập nhật dòng giá mới và ngày `snapshot_date` → bấm **Commit changes**. GitHub Actions sẽ lập tức tổng hợp lại JSON và Vercel tự deploy giá mới.
- **Chạy cập nhật tay bất cứ lúc nào:** Vào tab **Actions** trên GitHub → chọn **Update Freight Rates & FX Snapshot** → bấm **Run workflow**.
