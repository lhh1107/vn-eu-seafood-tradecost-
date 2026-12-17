import os
import json
import subprocess

BASE_DIR = r"F:\Trade Cost\Trade cost _ Supplement website"
SNAP_PATH = os.path.join(BASE_DIR, "data_snapshots", "freight_snapshot_latest.json")
REP_DIR = os.path.join(BASE_DIR, "reports")
os.makedirs(REP_DIR, exist_ok=True)

with open(SNAP_PATH, "r", encoding="utf-8") as f:
    snap = json.load(f)

fx_date = snap["fx_ecb"]["date"]
fx_rate = snap["fx_ecb"]["eur_to_usd"]
quote_date = snap["reefer_routes"]["latest_quote_date"]
wci_date = snap["public_indices_reference"]["as_of"]
bls_latest = snap.get("bls_ppi_latest", {}).get("PCU4831114831115", {}).get("latest_month", "2026-11")
eu_latest = snap.get("eurostat_sppi_latest", {}).get("NL", {}).get("latest_quarter", "2026-Q3")

html_content = f"""<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Tài liệu Phương pháp luận, Giả định &amp; Nguồn Dữ liệu — VNM–EU Seafood Trade Cost</title>
<style>
  @page {{
    size: A4;
    margin: 18mm 16mm 18mm 16mm;
  }}
  body {{
    font-family: "Segoe UI", "Be Vietnam Pro", Arial, sans-serif;
    color: #111820;
    line-height: 1.55;
    font-size: 10.5pt;
    margin: 0;
  }}
  .header {{
    border-bottom: 2.5px solid #102a43;
    padding-bottom: 12px;
    margin-bottom: 18px;
  }}
  .eyebrow {{
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #c84b31;
    margin-bottom: 4px;
  }}
  h1 {{
    font-family: Georgia, "Times New Roman", serif;
    font-size: 20pt;
    color: #102a43;
    margin: 0 0 6px 0;
  }}
  .meta {{
    font-size: 9pt;
    color: #52606d;
  }}
  h2 {{
    font-family: Georgia, "Times New Roman", serif;
    font-size: 13.5pt;
    color: #102a43;
    border-left: 4px solid #c84b31;
    padding-left: 10px;
    margin-top: 22px;
    margin-bottom: 10px;
    page-break-after: avoid;
  }}
  h3 {{
    font-size: 11pt;
    color: #0d6e5b;
    margin-top: 14px;
    margin-bottom: 6px;
    page-break-after: avoid;
  }}
  p, li {{
    margin: 4px 0;
  }}
  ul {{
    padding-left: 18px;
    margin: 6px 0;
  }}
  table {{
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0 14px 0;
    font-size: 9pt;
  }}
  th {{
    background-color: #102a43;
    color: #ffffff;
    text-align: left;
    padding: 6px 8px;
    font-weight: 600;
  }}
  td {{
    border-bottom: 1px solid #d9d3c7;
    padding: 6px 8px;
    vertical-align: top;
  }}
  tr:nth-child(even) td {{
    background-color: #f8f6f1;
  }}
  .formula {{
    font-family: Consolas, "Courier New", monospace;
    background: #f4f1ea;
    border: 1px solid #e0d9cb;
    border-radius: 5px;
    padding: 8px 10px;
    font-size: 9pt;
    margin: 8px 0;
    white-space: pre-wrap;
  }}
  .callout {{
    background: #fef8f6;
    border-left: 3.5px solid #c84b31;
    padding: 9px 12px;
    margin: 10px 0;
    font-size: 9.5pt;
  }}
  .callout-teal {{
    background: #f2fbf9;
    border-left: 3.5px solid #0d6e5b;
    padding: 9px 12px;
    margin: 10px 0;
    font-size: 9.5pt;
  }}
  .mono {{
    font-family: Consolas, "Courier New", monospace;
    font-size: 8.8pt;
  }}
  .page-break {{
    page-break-before: always;
  }}
</style>
</head>
<body>

<div class="header">
  <div class="eyebrow">Technical Methodology &amp; Data Audit Documentation</div>
  <h1>Phương pháp Ước tính Cước vận chuyển, Landed Cost &amp; Mô phỏng Chính sách IUU–EVFTA (Thủy sản VN → EU27)</h1>
  <div class="meta">
    Ngày xuất bản tài liệu: <strong>18/12/2026</strong> &nbsp;|&nbsp;
    Phiên bản nền tảng: <strong>V1.0 (Supplement Website)</strong> &nbsp;|&nbsp;
    Nền tảng kinh tế lượng: <strong>Nghiên cứu Ver4 (PPML-DDD &amp; 9-Region Nested Sectoral GE)</strong>
  </div>
</div>

<h2>1. Kiến trúc Mô hình Chi phí 2 Lớp (Chống Tính trùng — Zero Double-Counting)</h2>
<p>Để phục vụ đồng thời doanh nghiệp xuất khẩu/logistics (cần dòng tiền thực tế trên hóa đơn) và phân tích kinh tế – chính sách (cần đo tổng rào cản phi thuế quan), mô hình tách bạch tuyệt đối thành <strong>2 lớp độc lập</strong>:</p>
<ul>
  <li><strong>Lớp 1 — Chi phí Hữu hình Trực tiếp chi trả (Out-of-Pocket Landed Cost):</strong> Cộng dồn toàn bộ các khoản chi phí tiền mặt trả cho nhà vận tải, cảng biển/sân bay, bảo hiểm, cơ quan kiểm dịch BCP và hải quan EU.</li>
  <li><strong>Lớp 2 — Chi phí Kinh tế Ẩn &amp; Rủi ro IUU (Econometric AVE Benchmark từ Ver4):</strong> Hiển thị riêng biệt, <strong>không bao giờ cộng thêm vào Lớp 1</strong>. Phản ánh tổng rào cản quy đổi theo tỷ lệ % giá trị hàng (hao hụt hạn sử dụng, đọng vốn lưu động, chiết khấu giá bán, xác suất bị từ chối nhập khẩu).</li>
</ul>

<h2>2. Chi tiết Công thức Ước tính Lớp 1 (Shipment Landed Cost Engine)</h2>

<h3>2.1. Chi phí đầu Việt Nam (Origin VN Compliance &amp; Cold-Chain)</h3>
<div class="formula">Origin_VN_USD = Origin_Local_THC_BL + Cert_Admin_USD + Temp_Data_Logger + VN_Inland_Reefer</div>
<ul>
  <li><strong>Phí địa phương cảng VN:</strong> THC container lạnh, B/L, Seal, cắm điện chờ tàu tại bãi CY (mặc định ~$300–$550 cho 40'HRF; ~$250–$400 cho 20'RF; ~$260 cho hàng không).</li>
  <li><strong>Phí chứng từ tuân thủ:</strong> $185/lô hàng khai thác (Xác nhận S/C, Chứng nhận C/C, Chứng thư sức khỏe NAFIQPM trên TRACES NT, C/O EUR.1 qua eCoSys) hoặc $110/lô hàng nuôi trồng (miễn C/C IUU).</li>
  <li><strong>Thiết bị ghi nhiệt độ (Data Logger):</strong> $95/container biển (IoT/USB theo dõi nhiệt độ liên tục phòng RASFF) hoặc $45/lô hàng không.</li>
  <li><strong>Vận tải lạnh nội địa VN (tùy chọn):</strong> $390 (40'HRF), $310 (20'RF), $140 (Air) từ nhà máy đến cảng/sân bay.</li>
</ul>

<h3>2.2. Cước vận chuyển Chính (Ocean Reefer / Air Perishable) &amp; Phụ phí Carbon EU ETS 2026</h3>
<ul>
  <li><strong>Đường biển (`20'RF`, `40'HRF`):</strong> Lấy theo cụm cảng cửa ngõ EU (Bắc Âu: Rotterdam/Hamburg/Bremerhaven/Antwerp; Tây Địa Trung Hải: Vigo/Valencia/Barcelona/Algeciras; Trung &amp; Đông Med: Genoa/Trieste/Koper/Piraeus). Các cảng vệ tinh VN cộng thêm chặng feeder/sà lan: Hải Phòng (+$200), Quy Nhơn (+$190), Đà Nẵng (+$180), Cần Thơ (+$160).</li>
  <li><strong>Đường hàng không lạnh (`AIR` — tuyến SGN/HAN/DAD/CXR → AMS/FRA/CDG/MAD/MXP/VIE...):</strong> Tính theo trọng lượng tịnh theo bậc: $7.1/kg (&lt;500kg), $6.2/kg (500–999kg), $5.6/kg (≥1.000kg), nhân hệ số biên độ thị trường (Thấp 0.85×, Trung vị 1.0×, Cao điểm 1.2×).</li>
  <li><strong>Phụ phí Carbon EU ETS &amp; FuelEU Maritime (2026 — 100% phase-in):</strong> Mặc định tách dòng riêng (~$240–$275/40'HRF, ~$135/20'RF; hệ số 1.5×–2× container khô do máy lạnh chạy điện suốt 30–45 ngày). <strong>Cơ chế chống tính trùng:</strong> Khi người dùng nhập báo giá forwarder và bật tùy chọn <em>"Báo giá All-in"</em>, dòng EU ETS tự động đặt về $0.</li>
  <li><strong>Bảo hiểm hàng lạnh (Institute Frozen Food Clauses A):</strong> <span class="mono">Insurance = 0.55% × 1.10 × (FOB + Freight + EU_ETS)</span>. Hệ thống ghi chú rõ điều khoản <em>Delay Exclusion</em> (không bồi thường thiệt hại do hải quan giữ hàng chậm thông quan).</li>
</ul>

<h3>2.3. Thuế nhập khẩu EU (EVFTA / MFN / TRQ / Quy tắc Xuất xứ Track A–B)</h3>
<div class="formula">CIF_USD = FOB + Freight + EU_ETS + Insurance
Import_Duty_USD = CIF_USD × Applied_Tariff_Pct / 100</div>
<ul>
  <li><strong>Track A (Khai thác nội địa có C/C &amp; EUR.1 hợp lệ):</strong> Hưởng thuế suất EVFTA 2026 (phần lớn 0%; riêng cá ngừ đóng hộp `160414` hưởng 0% trong hạn ngạch TRQ 11.500 tấn/năm, vượt hạn ngạch chịu mức trần dự phòng GSP 20.5% đến 31/07/2027 rồi 24% MFN).</li>
  <li><strong>Track B (Nguyên liệu nhập khẩu nước thứ 3 — Annex IV):</strong> Không đạt quy tắc "xuất xứ thuần túy" (EVFTA Protocol 1) → mất EUR.1 và chịu thuế MFN/trần dự phòng (trừ ngoại lệ cộng gộp ASEAN cho mực &amp; bạch tuộc chế biến `160554`, `160555` theo Protocol 1 Điều 3).</li>
  <li><strong>Hết Standard GSP từ 01/01/2023 (Reg. EU 2021/114):</strong> Nếu bị bác EUR.1 do sai lệch C/C IUU, lô hàng rơi thẳng về thuế suất MFN.</li>
  <li><strong>Thủy sản nuôi trồng (Tôm, Cá tra, Rô phi):</strong> Miễn C/C IUU theo Điều 2 &amp; Phụ lục I Quy định (EC) 1005/2008.</li>
</ul>

<h3>2.4. Phí cảng EU, Kiểm dịch BCP (NVWA), Demurrage Lũy tiến &amp; Nội địa EU</h3>
<div class="formula">BCP_Vet_Fee_EUR = clamp(Net_Weight_kg × 0.01377, min = 82.62, max = 633.42)
Demurrage_EUR   = Σ (d = F+1 → D) Rate_Tier(d) × Equip_Scale   (40'HRF = 1.0, 20'RF = 0.82)
   • Ngày 4–7  : €110 / ngày  |  Ngày 8–14 : €155 / ngày  |  Từ ngày 15+ : €190 / ngày</div>
<div class="callout-teal">
  <strong>Điểm kiểm chứng quan trọng chống tính trùng (Audit Finding):</strong> Theo biểu phí chính thức của <strong>Maersk &amp; Hapag-Lloyd</strong> tại cảng biển Rotterdam, biểu phí <em>Reefer Demurrage</em> <strong>đã bao gồm phí cắm điện (plug-in), điện năng và giám sát nhiệt độ</strong>. Do đó mặc định hệ thống <strong>không cộng thêm</strong> phí điện riêng (chỉ bật thêm €65/ngày khi người dùng chọn trường hợp lưu container tại cảng cạn nội địa).
</div>
<ul>
  <li><strong>Kiểm thực tế &amp; xét nghiệm Lab BCP (nếu bị chỉ định):</strong> Đảo chuyển container (€350) + Dỡ/đóng kiểm hóa (€280) + Xét nghiệm Lab (€380) + 2 giờ thanh tra tăng cường NVWA (€300, đơn giá ~€150/giờ) + Phí đại lý xử lý hồ sơ IUU (€220) = €1.530/container (hàng không: €680/lô).</li>
  <li><strong>Vận tải xe lạnh nội địa EU (Inland Reefer Trucking):</strong> Áp dụng cho 5 nước EU không có biển (Áo, Séc, Hungary, Slovakia, Luxembourg) khi đi đường biển, hoặc điều kiện giao hàng `DAP`/`DDP`: <span class="mono">€240 + Distance_km × €2.05/km</span>. Khi đi đường hàng không thẳng tới sân bay nội địa (`VIE`, `PRG`, `BUD`, `LUX`), tự động loại bỏ chặng xe đường dài từ cảng biển.</li>
  <li><strong>VAT nhập khẩu DDP:</strong> Tính theo thuế suất VAT thực phẩm của từng nước EU (3%–25%), hiển thị tách biệt dưới dạng <em>dòng tiền tạm ứng được khấu trừ</em>, không cộng vào giá vốn Landed Cost.</li>
  <li><strong>Phân bổ trách nhiệm Incoterms 2020:</strong> Tự động tách Bên Bán (VN) và Bên Mua (EU) theo `FOB / CIF / DAP / DDP`, kèm cảnh báo rủi ro Bên Mua gửi <em>Debit Note / Claim ngược</em> nếu chậm thông quan do lỗi chứng từ C/C từ phía VN.</li>
</ul>

<div class="page-break"></div>

<h2>3. Phương pháp Lớp 2 (Ver4 Econometric AVE), GE 9 Vùng &amp; Giới hạn MSY</h2>
<ul>
  <li><strong>Ad-Valorem Equivalent (AVE<sub>IUU</sub>) từ mô hình PPML-DDD (Ver4, 900.456 quan sát BACI 2012–2023):</strong>
    Tổng thể ngành khai thác: <strong>+20.87%</strong> (tại độ co giãn nội sinh θ = 3.5550); theo nhóm loài (θ<sub>het</sub> = 3.7419): Cá ngừ <strong>+20.57%</strong>, Cua biển <strong>+21.19%</strong>, Mực/Bạch tuộc <strong>+10.78%</strong>, Thủy sản nuôi trồng <strong>0.00%</strong>.</li>
  <li><strong>Chi phí đọng vốn lưu động:</strong> <span class="mono">FOB × (7.5% / 365) × max(0, D − 3)</span>.</li>
  <li><strong>Stress-Test Điều 18 (Từ chối nhập khẩu):</strong> Tiêu hủy tại EU = 100% giá trị FOB + toàn bộ chi phí Lớp 1 + €4.200 phí tiêu hủy công nghiệp; Tái xuất = 1.15× cước vận chuyển + Demurrage + €1.800 thủ tục + 25% chiết khấu thanh lý.</li>
  <li><strong>Bộ giải Cân bằng Tổng thể 9 vùng (Nested Sectoral Exact Hat Algebra):</strong> Chạy trực tiếp trên trình duyệt (hội tụ &lt; 10<sup>-9</sup> trong &lt; 2ms, khớp 4 chữ số thập phân với Stata Ver4: Kịch bản 3 TAC đạt $472.04M, phúc lợi ngành +0.8426%; Open Access đạt $487.12M, phúc lợi giảm 24.7% xuống +0.6341% và đẩy tổng khai thác lên 3.746M tấn = 152.89% MSY sinh học 2.45M tấn).</li>
</ul>

<h2>4. Các Giả định Cốt lõi &amp; Biên độ Độ chính xác (từ Backtest 2017–2026)</h2>
<div class="callout">
  <strong>Kiểm định độ tin cậy (Backtest thực nghiệm trên dữ liệu 2017–2026):</strong>
  <ul>
    <li><strong>Thuế quan EVFTA/MFN/TRQ &amp; Phí BCP NVWA:</strong> Độ chính xác <strong>~95–100%</strong> (quy định pháp lý chuẩn hóa).</li>
    <li><strong>Phí xếp dỡ cảng (BLS Container Handling 2017–2026):</strong> Rất ổn định — sai số cập nhật theo Quý chỉ <strong>0.37% MAPE</strong> (P90: 1.32%) → cập nhật theo Quý/6 tháng là đáng tin cậy.</li>
    <li><strong>Tỷ giá EUR/USD (ECB Daily 2019–2026):</strong> Sai số cập nhật theo Tháng <strong>1.15% MAPE</strong> (P90: 2.44%); hiện kéo tự động từ API ECB (sai số ~0%).</li>
    <li><strong>Cước biển Spot tại các cảng EU (Eurostat SPPI H50 2021–2026):</strong> Dao động trung bình giữa các quý lên tới <strong>8.46% (EU27)</strong>, <strong>9.67% (Đức)</strong> và <strong>15.43% (Bỉ, P90: 29.44%)</strong>. Do đó <strong>không dùng báo giá Quý</strong> cho cước spot; khuyến nghị cập nhật <strong>2 tuần/lần hoặc theo Tháng</strong> + lấy trung vị 3–5 hãng tàu.</li>
    <li><strong>Biên độ sai số hiển thị trên Web:</strong> Khi dùng bảng cước benchmark mặc định: <strong>±15–25%</strong>. Khi doanh nghiệp nhập báo giá thực tế từ Forwarder (Override): thu hẹp còn <strong>±5–8%</strong>.</li>
    <li><strong>Giả định cho mã HS mở rộng (ngoài 33 mã Ver4):</strong> Áp biểu thuế thực tế của từng mã HS6 và AVE trung bình ngành (+20.87%) cho hàng khai thác; riêng nhuyễn thể 2 mảnh vỏ (`030779`, `160556`) gắn cảnh báo SPS đặc thù (EU Reg. 2019/627) và không áp AVE IUU.</li>
  </ul>
</div>

<h2>5. Bảng Tổng hợp Nguồn Dữ liệu &amp; Ngày Cập nhật (Data Provenance Ledger)</h2>
<table>
  <thead>
    <tr>
      <th style="width:22%">Loại dữ liệu</th>
      <th style="width:36%">Nguồn chính thức</th>
      <th style="width:15%">Ngày / Kỳ cập nhật</th>
      <th style="width:27%">Cơ chế &amp; Tần suất cập nhật</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Tỷ giá EUR / USD</strong></td>
      <td>European Central Bank (ECB SDMX Public API) — Mốc hiện tại: <strong>1 EUR = ${fx_rate} USD</strong></td>
      <td class="mono"><strong>{fx_date}</strong></td>
      <td>Tự động 100% qua <span class="mono">auto_update_snapshot.py</span> (2 tuần / 1 tháng)</td>
    </tr>
    <tr>
      <td><strong>Cước Reefer VN → EU (20'RF / 40'HRF)</strong></td>
      <td>Tổng hợp báo giá công khai tuyến HCM/HP → Bắc Âu &amp; Med (<span class="mono">carrier_quotes_input.csv</span>)</td>
      <td class="mono"><strong>{quote_date}</strong></td>
      <td>Bán tự động (dán báo giá 3–5 hãng vào CSV, script tự tính Min/Median/Max, cảnh báo cũ &gt;30 ngày)</td>
    </tr>
    <tr>
      <td><strong>Chỉ số thị trường Spot (WCI &amp; FBX)</strong></td>
      <td>Drewry WCI (SHA–RTM $4,244; SHA–GOA $5,793) &amp; Freightos FBX11 ($4,450) / FBX13 ($7,030)</td>
      <td class="mono"><strong>{wci_date}</strong></td>
      <td>Đối chiếu định kỳ hàng tháng/2 tuần</td>
    </tr>
    <tr>
      <td><strong>Phụ phí Carbon EU ETS 2026</strong></td>
      <td>Biểu phí Maersk EMS/ESS 2026 (€222–255/40'HRF), Hapag-Lloyd, CMA CGM (100% phase-in)</td>
      <td class="mono"><strong>Q4/2026</strong></td>
      <td>Cập nhật theo quý theo giá tín chỉ EUA</td>
    </tr>
    <tr>
      <td><strong>Biểu phí Demurrage Cảng EU</strong></td>
      <td>Biểu phí Sea Terminal Maersk &amp; Hapag-Lloyd tại Rotterdam (đã gộp điện &amp; giám sát)</td>
      <td class="mono"><strong>2026</strong></td>
      <td>Cập nhật định kỳ 6 tháng / 1 năm (độ ổn định cao)</td>
    </tr>
    <tr>
      <td><strong>Phí kiểm dịch BCP EU</strong></td>
      <td>NVWA Hà Lan theo Quy định (EU) 2017/625 (€0.01377/kg, sàn €82.62, trần €633.42, €150/h)</td>
      <td class="mono"><strong>2026</strong></td>
      <td>Cập nhật hàng năm theo biểu phí NVWA</td>
    </tr>
    <tr>
      <td><strong>Chỉ số giá vận tải biển &amp; cảng (Backtest)</strong></td>
      <td>BLS Public API (Ocean/Air/Handling PPI) &amp; Eurostat SPPI H50 (EU27, NL, DE, BE, ES, IT)</td>
      <td class="mono"><strong>BLS {bls_latest}<br/>EU {eu_latest}</strong></td>
      <td>Tự động 100% qua API công khai</td>
    </tr>
    <tr>
      <td><strong>Mô hình Kinh tế lượng, AVE &amp; GE 9 vùng</strong></td>
      <td>Nghiên cứu <strong>Ver4</strong>: CEPII BACI (900.456 obs, 2012–2023), UNCTAD TRAINS/WITS, EVFTA Annex 2-A, GSO (3.644M t), RIMF/NSO MSY</td>
      <td class="mono"><strong>2012–2023<br/>(Val. 2024–8M/26)</strong></td>
      <td>Trích xuất chỉ đọc (read-only) từ <span class="mono">Ver4</span> sang <span class="mono">ver4_model_data.json</span></td>
    </tr>
    <tr>
      <td><strong>Kho Văn bản Pháp lý (24 PDF gốc + Mở rộng)</strong></td>
      <td>EUR-Lex Cellar, Chính phủ VN, MOIT, MAE, NOAA SIMP, Japan CDS, IATA PCR, EU ICS2</td>
      <td class="mono"><strong>Hiệu lực 2026<br/>(CATCH 10/01/2026)</strong></td>
      <td>Đọc trực tiếp (read-only) từ <span class="mono">Ver4/Legal_Documents</span> + cho phép người dùng bổ sung</td>
    </tr>
  </tbody>
</table>

</body>
</html>
"""

html_path = os.path.join(REP_DIR, "Methodology_Assumptions_and_Data_Sources.html")
pdf_path = os.path.join(REP_DIR, "Methodology_Assumptions_and_Data_Sources.pdf")

with open(html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

browser_exe = None
for candidate in [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
]:
    if os.path.exists(candidate):
        browser_exe = candidate
        break

assert browser_exe is not None, "Neither Edge nor Chrome found for PDF rendering"

cmd = [
    browser_exe,
    "--headless=new",
    "--disable-gpu",
    "--no-pdf-header-footer",
    f"--print-to-pdf={pdf_path}",
    f"file:///{html_path.replace(os.sep, '/')}",
]
res = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
print("Renderer:", os.path.basename(browser_exe), "| Return code:", res.returncode)
assert os.path.exists(pdf_path) and os.path.getsize(pdf_path) > 10000, f"PDF failed: {res.stderr}"
print(f"OK PDF created -> {pdf_path} ({os.path.getsize(pdf_path):,} bytes)")
