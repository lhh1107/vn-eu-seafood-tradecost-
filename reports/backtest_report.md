# Báo cáo Backtest Dữ liệu Cước Vận Chuyển Nhiều Năm (2017–2026)

*Thư mục lưu trữ:* `F:\Trade Cost\Trade cost _ Supplement website\` (tách biệt hoàn toàn, không chỉnh sửa `F:\Trade Cost\Ver4`).

## 1. Dữ liệu chính thức đã tải về (`data_raw/`)
1. **BLS Freight PPI (Hàng tháng, 2017-01 → 2026-11, 119 tháng/chuỗi):**
   - `PCU4831114831115`: Deep Sea Freight Transportation Services (Cước biển viễn dương)
   - `PCU4883204883208`: Marine Cargo Handling — Movement of Containers (Phí xếp dỡ container tại cảng)
   - `PCU481112481112`: Scheduled Freight Air Transportation (Cước hàng không)
2. **Eurostat Sea & Coastal Freight SPPI (`sts_sepp_q`, NACE H50, Hàng quý, 2017–2026):**
   - Chỉ số giá dịch vụ vận tải biển tại `EU27`, `NL` (Rotterdam), `DE` (Hamburg), `BE` (Antwerp), `ES` (Vigo/Algeciras), `IT` (Genoa), `FR`.
3. **ECB Daily EUR/USD Exchange Rate (Hàng ngày, 2019–2026, 2.039 ngày giao dịch).**
4. **NY Fed Global Supply Chain Pressure Index (`nyfed_gscpi_monthly.xlsx`).**

## 2. Kết quả Backtest Độ tin cậy theo Tần suất Cập nhật

| Cấu phần chi phí | Nguồn kiểm định | Cập nhật Tháng (MAPE / P90) | Cập nhật Quý (MAPE / P90) | Cập nhật 6 tháng (MAPE / P90) | Khuyến nghị tần suất |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Phí xếp dỡ & cảng (THC/Handling)** | BLS Container Handling (2017–2026) | 0.28% / 0.91% | **0.37% / 1.32%** | 0.84% / 2.01% | **Theo Quý / 6 tháng** (rất ổn định) |
| **Tỷ giá EUR/USD** | ECB Daily (2019–2026) | **1.15% / 2.44%** | 1.92% / 4.70% | — | **Theo Tháng** (hoặc kéo live ECB API miễn phí) |
| **Cước hàng không (Air Freight)** | BLS Air Freight (2017–2026) | **1.70% / 3.79%** | 1.74% / 3.79% | 2.53% / 6.25% | **Theo Tháng** |
| **Cước biển (Hợp đồng/Index dài hạn)** | BLS Deep Sea Freight (2017–2026) | **2.37% / 5.48%** | 2.78% / 6.43% | 4.25% / 10.96% | **Theo Tháng** |
| **Cước biển tại các cảng cửa ngõ EU** | Eurostat SPPI H50 (2021–2026) | — | **EU27: 8.46% / 15.42%**<br>DE: 9.67% / 20.63%<br>BE: 15.43% / 29.44%<br>NL: 4.44% / 9.41%<br>ES: 1.63% / 3.60% | — | **KHÔNG dùng báo giá Quý** cho cước spot biển EU; bắt buộc **Theo Tháng (hoặc 2 tuần)** + lấy **Median 3–5 hãng tàu** |

## 3. Kiểm định Pattern Mùa vụ (12 tháng) & Cross-check giữa các nước EU
- **Pattern mùa vụ (Ocean Freight, loại trừ 2021–2022):** Có nhịp thấp điểm nhẹ vào **Tháng 3–4** (index `97.3–98.0`, sau Tết) và cao điểm nhẹ vào **Tháng 7–8** (`101.0–101.3`) và **Tháng 1** (`101.5`). **Tuy nhiên**, độ lệch chuẩn giữa các năm (`±2.5% – ±4.0%`) lớn hơn biên độ mùa vụ (`±2%`). Do đó **không nên áp cứng hệ số mùa vụ tĩnh** vào công thức dự báo.
- **Cross-check giữa các nước EU:** Tương quan giữa các nước cửa ngõ EU rất phân hóa (ví dụ `DE` vs `ES` có `r = -0.468`; `DE` dẫn dắt `EU27` với `r = 0.967`; `NL–FR–IT–ES` cùng nhịp hơn với `r = 0.65–0.87`), và tương quan giữa BLS (Mỹ) vs Eurostat (EU27) chỉ là `r = 0.153`.
  → **Bắt buộc phải tách riêng bảng cước theo cụm cảng EU** (Bắc Âu vs. Địa Trung Hải) và **đối chiếu nhiều hãng tàu** (Maersk, Hapag-Lloyd, CMA CGM, MSC) thay vì dùng 1 nguồn/chỉ số duy nhất.
