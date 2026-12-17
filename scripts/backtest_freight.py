import os
import csv
import json
import math
import statistics
from datetime import datetime
from collections import defaultdict

BASE_DIR = r"F:\Trade Cost\Trade cost _ Supplement website"
RAW_DIR = os.path.join(BASE_DIR, "data_raw")
REP_DIR = os.path.join(BASE_DIR, "reports")
os.makedirs(REP_DIR, exist_ok=True)

def percentile(vals, p):
    if not vals:
        return float("nan")
    s = sorted(vals)
    k = (len(s) - 1) * (p / 100.0)
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return s[int(k)]
    return s[f] + (k - f) * (s[c] - s[f])

def pearson(xs, ys):
    n = len(xs)
    if n < 3:
        return float("nan")
    mx = sum(xs) / n
    my = sum(ys) / n
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    den = math.sqrt(sum((x - mx) ** 2 for x in xs) * sum((y - my) ** 2 for y in ys))
    return num / den if den > 0 else float("nan")

def assign_regime(year):
    if year <= 2019:
        return "1_Normal_PreCOVID (2017-2019)"
    elif year <= 2022:
        return "2_Shock_COVID (2020-2022)"
    elif year == 2023:
        return "3_Correction (2023)"
    elif year == 2024:
        return "4_Shock_RedSea (2024)"
    else:
        return "5_New_Equilibrium (2025-2026)"

# ---------------------------------------------------------------------
# 1. LOAD BLS MONTHLY FREIGHT PPI (2017-2026)
# ---------------------------------------------------------------------
SERIES_NAMES = {
    "PCU4831114831115": "Deep Sea Freight Services (Ocean)",
    "PCU483111483111":  "Deep Sea Freight Total (Ocean)",
    "PCU4883204883208": "Marine Cargo Handling (Containers)",
    "PCU481112481112":  "Scheduled Air Freight (Perishables)",
}

bls_data = defaultdict(list)
with open(os.path.join(RAW_DIR, "bls_freight_ppi_monthly.csv"), "r", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        bls_data[r["series_id"]].append((int(r["year"]), int(r["month"]), r["date"], float(r["value"])))

for sid in bls_data:
    bls_data[sid].sort(key=lambda x: (x[0], x[1]))

print("=== 1. BLS DATA COVERAGE ===")
for sid, label in SERIES_NAMES.items():
    pts = bls_data.get(sid, [])
    if pts:
        print(f"  {sid:18s} | {label:36s} | {len(pts):3d} mos | {pts[0][2][:7]} -> {pts[-1][2][:7]}")

# ---------------------------------------------------------------------
# 2. BACKTEST: MONTHLY vs QUARTERLY vs SEMI-ANNUAL STALE-QUOTE ERROR
# ---------------------------------------------------------------------
bt_rows = []

for sid, label in SERIES_NAMES.items():
    pts = bls_data.get(sid, [])
    if not pts:
        continue
    # Map (year, quarter) -> first value, (year, half) -> first value
    q_first = {}
    h_first = {}
    for y, m, dt, v in pts:
        q = (m - 1) // 3 + 1
        h = 1 if m <= 6 else 2
        if (y, q) not in q_first:
            q_first[(y, q)] = v
        if (y, h) not in h_first:
            h_first[(y, h)] = v

    errs = defaultdict(lambda: defaultdict(list))
    for i, (y, m, dt, v) in enumerate(pts):
        reg = assign_regime(y)
        # Monthly lag-1
        if i > 0:
            prev_v = pts[i - 1][3]
            e_m = abs(v - prev_v) / v * 100.0
            errs["ALL (2017-2026)"]["Monthly (1-mo lag)"].append(e_m)
            errs[reg]["Monthly (1-mo lag)"].append(e_m)
        # Quarterly (months 2 & 3 vs month 1 of quarter)
        if m not in (1, 4, 7, 10):
            q = (m - 1) // 3 + 1
            e_q = abs(v - q_first[(y, q)]) / v * 100.0
            errs["ALL (2017-2026)"]["Quarterly (M2-M3 vs M1)"].append(e_q)
            errs[reg]["Quarterly (M2-M3 vs M1)"].append(e_q)
        # Semi-annual (months 2..6 vs Jan, 8..12 vs Jul)
        if m not in (1, 7):
            h = 1 if m <= 6 else 2
            e_h = abs(v - h_first[(y, h)]) / v * 100.0
            errs["ALL (2017-2026)"]["Semi-Annual (M2-M6 vs M1)"].append(e_h)
            errs[reg]["Semi-Annual (M2-M6 vs M1)"].append(e_h)

    for reg in sorted(errs.keys()):
        for freq in ["Monthly (1-mo lag)", "Quarterly (M2-M3 vs M1)", "Semi-Annual (M2-M6 vs M1)"]:
            vals = errs[reg][freq]
            if not vals:
                continue
            bt_rows.append({
                "Series": label,
                "Regime": reg,
                "Update_Freq": freq,
                "N_obs": len(vals),
                "MAPE_pct": round(sum(vals) / len(vals), 2),
                "Median_AE_pct": round(statistics.median(vals), 2),
                "P90_Err_pct": round(percentile(vals, 90), 2),
                "Max_Err_pct": round(max(vals), 2),
            })

# ---------------------------------------------------------------------
# 3. ECB DAILY EUR/USD BACKTEST (WEEKLY vs MONTHLY vs QUARTERLY)
# ---------------------------------------------------------------------
ecb_pts = []
with open(os.path.join(RAW_DIR, "ecb_eur_usd_daily.csv"), "r", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        if r.get("OBS_VALUE"):
            dt = datetime.strptime(r["TIME_PERIOD"], "%Y-%m-%d")
            ecb_pts.append((dt, float(r["OBS_VALUE"])))
ecb_pts.sort(key=lambda x: x[0])

for freq_name, key_fn in [
    ("Weekly snapshot", lambda d: (d.isocalendar()[0], d.isocalendar()[1])),
    ("Monthly snapshot", lambda d: (d.year, d.month)),
    ("Quarterly snapshot", lambda d: (d.year, (d.month - 1) // 3 + 1)),
]:
    first_in_p = {}
    vals = []
    for dt, fx in ecb_pts:
        pk = key_fn(dt)
        if pk not in first_in_p:
            first_in_p[pk] = fx
        else:
            vals.append(abs(fx - first_in_p[pk]) / fx * 100.0)
    bt_rows.append({
        "Series": "ECB EUR/USD Exchange Rate (Daily 2019-2026)",
        "Regime": "ALL (2019-2026)",
        "Update_Freq": freq_name,
        "N_obs": len(vals),
        "MAPE_pct": round(sum(vals) / len(vals), 2),
        "Median_AE_pct": round(statistics.median(vals), 2),
        "P90_Err_pct": round(percentile(vals, 90), 2),
        "Max_Err_pct": round(max(vals), 2),
    })

bt_csv = os.path.join(REP_DIR, "backtest_accuracy_summary.csv")
with open(bt_csv, "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["Series", "Regime", "Update_Freq", "N_obs", "MAPE_pct", "Median_AE_pct", "P90_Err_pct", "Max_Err_pct"])
    w.writeheader()
    w.writerows(bt_rows)

print("\n=== 2. BACKTEST: DEEP SEA FREIGHT SERVICES (OCEAN) BY REGIME ===")
print(f"{'Regime':32s} | {'Frequency':26s} | {'N':3s} | {'MAPE':6s} | {'MedAE':6s} | {'P90':6s} | {'Max':6s}")
print("-" * 100)
for r in bt_rows:
    if r["Series"] == "Deep Sea Freight Services (Ocean)":
        print(f"{r['Regime']:32s} | {r['Update_Freq']:26s} | {r['N_obs']:3d} | {r['MAPE_pct']:5.2f}% | {r['Median_AE_pct']:5.2f}% | {r['P90_Err_pct']:5.2f}% | {r['Max_Err_pct']:5.2f}%")

print("\n=== 3. BACKTEST: ALL SERIES (FULL SAMPLE) ===")
print(f"{'Series':42s} | {'Frequency':26s} | {'MAPE':6s} | {'P90':6s} | {'Max':6s}")
print("-" * 98)
for r in bt_rows:
    if r["Regime"].startswith("ALL"):
        print(f"{r['Series']:42s} | {r['Update_Freq']:26s} | {r['MAPE_pct']:5.2f}% | {r['P90_Err_pct']:5.2f}% | {r['Max_Err_pct']:5.2f}%")

# ---------------------------------------------------------------------
# 4. SEASONALITY 12-MONTH INDEX (RATIO TO 12M CENTERED MOVING AVERAGE)
# ---------------------------------------------------------------------
season_rows = []
for sid in ["PCU4831114831115", "PCU481112481112", "PCU4883204883208"]:
    pts = bls_data.get(sid, [])
    vals = [x[3] for x in pts]
    ratios_all = defaultdict(list)
    ratios_ex = defaultdict(list)
    for i in range(6, len(pts) - 6):
        # Centered 12-month moving average
        ma12 = (0.5 * vals[i - 6] + sum(vals[i - 5:i + 6]) + 0.5 * vals[i + 6]) / 12.0
        ratio = vals[i] / ma12 * 100.0
        y, m = pts[i][0], pts[i][1]
        ratios_all[m].append(ratio)
        if y not in (2021, 2022):
            ratios_ex[m].append(ratio)
    for m in range(1, 13):
        ra = ratios_all[m]
        re = ratios_ex[m]
        season_rows.append({
            "Series": SERIES_NAMES[sid],
            "Month": m,
            "Seasonal_Idx_All": round(sum(ra) / len(ra), 2) if ra else None,
            "Std_All": round(statistics.stdev(ra), 2) if len(ra) > 1 else None,
            "Seasonal_Idx_ExclCOVID": round(sum(re) / len(re), 2) if re else None,
            "Std_ExclCOVID": round(statistics.stdev(re), 2) if len(re) > 1 else None,
        })

with open(os.path.join(REP_DIR, "seasonality_12m_index.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["Series", "Month", "Seasonal_Idx_All", "Std_All", "Seasonal_Idx_ExclCOVID", "Std_ExclCOVID"])
    w.writeheader()
    w.writerows(season_rows)

print("\n=== 4. 12-MONTH SEASONALITY INDEX (DEEP SEA FREIGHT, 100 = TREND) ===")
print("Month | All Years (SD)     | Excl. 2021-22 (SD)")
for r in season_rows:
    if r["Series"] == "Deep Sea Freight Services (Ocean)":
        print(f"  M{r['Month']:02d} | {r['Seasonal_Idx_All']:6.2f} (±{r['Std_All']:5.2f}) | {r['Seasonal_Idx_ExclCOVID']:6.2f} (±{r['Std_ExclCOVID']:5.2f})")

# ---------------------------------------------------------------------
# 5. EUROSTAT EU27 & GATEWAY PORTS CROSS-CHECK (sts_sepp_q H50)
# ---------------------------------------------------------------------
with open(os.path.join(RAW_DIR, "eurostat_sts_sepp_q_H50.json"), "r", encoding="utf-8") as f:
    ej = json.load(f)

dims = ej["id"]
sizes = ej["size"]
geo_rev = {v: k for k, v in ej["dimension"]["geo"]["category"]["index"].items()}
time_rev = {v: k for k, v in ej["dimension"]["time"]["category"]["index"].items()}

strides = []
acc = 1
for sz in reversed(sizes):
    strides.append(acc)
    acc *= sz
strides = list(reversed(strides))
pos_geo = dims.index("geo")
pos_time = dims.index("time")

eu_by_geo = defaultdict(dict)
all_quarters = set()
for flat_k, val in ej["value"].items():
    k = int(flat_k)
    coords = [(k // strides[i]) % sizes[i] for i in range(len(sizes))]
    g = geo_rev[coords[pos_geo]]
    q = time_rev[coords[pos_time]]
    eu_by_geo[g][q] = float(val)
    all_quarters.add(q)

sorted_q = sorted(all_quarters)
geos = sorted(eu_by_geo.keys())

with open(os.path.join(REP_DIR, "eurostat_eu_sea_freight_sppi_quarterly.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["quarter"] + geos)
    for q in sorted_q:
        w.writerow([q] + [eu_by_geo[g].get(q, "") for g in geos])

print("\n=== 5. EUROSTAT SEA FREIGHT SPPI (2021=100) BY EU GATEWAY COUNTRY ===")
print(f"{'Country':10s} | {'Qtrs':4s} | {'Range':17s} | {'Mean |QoQ|':10s} | {'P90 |QoQ|':9s} | {'Max |QoQ|':9s}")
print("-" * 74)
for g in geos:
    qs = sorted(eu_by_geo[g].keys())
    qoq = []
    for i in range(1, len(qs)):
        v0, v1 = eu_by_geo[g][qs[i - 1]], eu_by_geo[g][qs[i]]
        if v0 > 0:
            qoq.append(abs(v1 - v0) / v0 * 100.0)
    print(f"{g:10s} | {len(qs):4d} | {qs[0]}->{qs[-1]} | {sum(qoq)/len(qoq):9.2f}% | {percentile(qoq, 90):8.2f}% | {max(qoq):8.2f}%")

print("\n=== 6. CORRELATION MATRIX ACROSS EU GATEWAY COUNTRIES ===")
header_c = "          " + "".join(f"{g:>10s}" for g in geos)
print(header_c)
for g1 in geos:
    line = f"{g1:10s}"
    for g2 in geos:
        common = [q for q in sorted_q if q in eu_by_geo[g1] and q in eu_by_geo[g2]]
        r = pearson([eu_by_geo[g1][q] for q in common], [eu_by_geo[g2][q] for q in common])
        line += f"{r:10.3f}" if not math.isnan(r) else f"{'N/A':>10s}"
    print(line)

# Cross-check BLS Deep Sea Freight (Quarterly Avg) vs Eurostat EU27
bls_q = defaultdict(list)
for y, m, dt, v in bls_data["PCU4831114831115"]:
    q = f"{y}-Q{(m - 1)//3 + 1}"
    bls_q[q].append(v)
bls_q_avg = {q: sum(vs)/len(vs) for q, vs in bls_q.items()}
if "EU27_2020" in eu_by_geo:
    common_q = [q for q in sorted_q if q in eu_by_geo["EU27_2020"] and q in bls_q_avg]
    r_cross = pearson([eu_by_geo["EU27_2020"][q] for q in common_q], [bls_q_avg[q] for q in common_q])
    print(f"\n=== 7. CROSS-CHECK CORRELATION: BLS Deep Sea Freight vs Eurostat EU27 (N={len(common_q)} quarters) ===")
    print(f"  Pearson r = {r_cross:.4f}")

print("\nALL CSV REPORTS SAVED TO:", REP_DIR)
