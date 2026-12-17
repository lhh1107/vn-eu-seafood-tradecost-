import os
import re
import csv
import json
import math
import struct
from collections import defaultdict

VER4_DATA = r"F:\Trade Cost\Ver4\Data"
VER4_OUT = r"F:\Trade Cost\Ver4\Output"
OUT_DIR = r"F:\Trade Cost\Trade cost _ Supplement website\data_extracted"
os.makedirs(OUT_DIR, exist_ok=True)


def read_dta_118(path, keep_cols=None, filter_fn=None):
    """Pure-Python read-only parser for Stata .dta release 118 (LSF)."""
    with open(path, "rb") as f:
        # Read header + metadata up to <data>
        # First locate <map> to jump directly to sections
        head = f.read(4096)
        rel = re.search(rb"<release>(\d+)</release>", head).group(1).decode()
        assert rel in ("118", "119"), f"Unsupported release: {rel}"
        k_pos = head.index(b"<K>") + 3
        K = struct.unpack("<H" if rel == "118" else "<I", head[k_pos:k_pos + (2 if rel == "118" else 4)])[0]
        n_pos = head.index(b"<N>") + 3
        N = struct.unpack("<Q", head[n_pos:n_pos + 8])[0]
        map_pos = head.index(b"<map>") + 5
        map_offsets = struct.unpack("<14Q", head[map_pos:map_pos + 112])
        # map_offsets: [0]=stata_dta, [1]=map, [2]=variable_types, [3]=varnames, [4]=sortlist,
        #              [5]=formats, [6]=value_label_names, [7]=variable_labels, [8]=characteristics,
        #              [9]=data, [10]=strls, [11]=value_labels, [12]=/stata_dta, [13]=eof

        # Variable types (K * 2 bytes after <variable_types>)
        f.seek(map_offsets[2] + len(b"<variable_types>"))
        vtypes = struct.unpack(f"<{K}H", f.read(K * 2))

        # Variable names (K * 129 bytes in 118 after <varnames>)
        f.seek(map_offsets[3] + len(b"<varnames>"))
        vn_len = 129
        vnames = []
        for _ in range(K):
            raw_name = f.read(vn_len)
            vnames.append(raw_name.split(b"\x00", 1)[0].decode("utf-8", errors="ignore"))

        # Compute row byte layout
        col_specs = []
        offset = 0
        for idx, (vn, vt) in enumerate(zip(vnames, vtypes)):
            if vt == 65530:    # byte (int8)
                sz, fmt, kind = 1, "<b", "int"
            elif vt == 65529:  # int (int16)
                sz, fmt, kind = 2, "<h", "int"
            elif vt == 65528:  # long (int32)
                sz, fmt, kind = 4, "<i", "int"
            elif vt == 65527:  # float (float32)
                sz, fmt, kind = 4, "<f", "float"
            elif vt == 65526:  # double (float64)
                sz, fmt, kind = 8, "<d", "float"
            elif vt == 32768:  # strL (8-byte ref)
                sz, fmt, kind = 8, None, "strl"
            elif 1 <= vt <= 2045:  # fixed str#
                sz, fmt, kind = vt, None, "str"
            else:
                raise ValueError(f"Unknown Stata type {vt} for {vn}")
            col_specs.append((vn, offset, sz, fmt, kind))
            offset += sz
        row_size = offset

        selected = [c for c in col_specs if keep_cols is None or c[0] in keep_cols]

        f.seek(map_offsets[9] + len(b"<data>"))
        chunk_rows = 50000
        rows_out = []
        remaining = N
        while remaining > 0:
            take = min(remaining, chunk_rows)
            buf = f.read(take * row_size)
            for i in range(take):
                base = i * row_size
                rec = {}
                for vn, off, sz, fmt, kind in selected:
                    sl = buf[base + off:base + off + sz]
                    if kind == "str":
                        rec[vn] = sl.split(b"\x00", 1)[0].decode("utf-8", errors="ignore").strip()
                    elif kind == "strl":
                        rec[vn] = ""
                    else:
                        val = struct.unpack(fmt, sl)[0]
                        if kind == "float" and (math.isnan(val) or val > 8.9e307):
                            val = None
                        rec[vn] = val
                if filter_fn is None or filter_fn(rec):
                    rows_out.append(rec)
            remaining -= take
        return vnames, rows_out


print("1. Reading product_mapping_hs6.dta (read-only)...")
pm_cols, pm_rows = read_dta_118(os.path.join(VER4_DATA, "product_mapping_hs6.dta"))
print("   Columns:", pm_cols, "| Rows:", len(pm_rows))
print("   Sample:", pm_rows[:3])

print("\n2. Reading tariff_clean_hs6.dta (read-only, filtering VNM)...")
# Inspect columns first
tf_cols, _ = read_dta_118(os.path.join(VER4_DATA, "tariff_clean_hs6.dta"), filter_fn=lambda r: False)
print("   Tariff columns:", tf_cols)
_, tf_vnm_rows = read_dta_118(
    os.path.join(VER4_DATA, "tariff_clean_hs6.dta"),
    filter_fn=lambda r: r.get("exporter_iso") == "VNM" or r.get("iso3") == "VNM" or r.get("iso_o") == "VNM"
)
print("   VNM tariff rows:", len(tf_vnm_rows))
if tf_vnm_rows:
    print("   Sample VNM tariff:", tf_vnm_rows[0])

print("\n3. Reading baci_model_ready_global_v3.dta (read-only, 2023 wild_caught + VNM->EU27 tariffs)...")
baci_cols, _ = read_dta_118(os.path.join(VER4_DATA, "baci_model_ready_global_v3.dta"), filter_fn=lambda r: False)
print("   BACI columns:", baci_cols)

need_cols = [c for c in ["year", "exporter_iso", "importer_iso", "hs6", "wild_caught", "eu27", "trade_value", "tariff", "species_group", "is_vnm"] if c in baci_cols]
_, baci_2023 = read_dta_118(
    os.path.join(VER4_DATA, "baci_model_ready_global_v3.dta"),
    keep_cols=need_cols,
    filter_fn=lambda r: (r["year"] == 2023 and r["wild_caught"] == 1) or (r["exporter_iso"] == "VNM" and r["eu27"] == 1 and r["year"] in (2019, 2020, 2021, 2022, 2023))
)
print("   Filtered BACI rows:", len(baci_2023))

# Extract VNM -> EU27 HS6 tariffs (2019 GSP vs 2020-2023 EVFTA) and 2023 exports by HS6
hs6_tariffs = defaultdict(lambda: {"gsp_2019": None, "evfta_2020": None, "evfta_2021": None, "evfta_2022": None, "evfta_2023": None, "eu27_exp_2023_musd": 0.0, "wild_caught": None, "species_group": ""})
for r in baci_2023:
    if r["exporter_iso"] == "VNM" and r["eu27"] == 1:
        hs = str(r["hs6"]).zfill(6)
        entry = hs6_tariffs[hs]
        entry["wild_caught"] = int(r["wild_caught"])
        if "species_group" in r and r["species_group"]:
            entry["species_group"] = r["species_group"]
        y = int(r["year"])
        tval = r.get("tariff")
        if tval is not None:
            if y == 2019:
                entry["gsp_2019"] = round(float(tval), 2)
            elif y == 2020:
                entry["evfta_2020"] = round(float(tval), 2)
            elif y == 2021:
                entry["evfta_2021"] = round(float(tval), 2)
            elif y == 2022:
                entry["evfta_2022"] = round(float(tval), 2)
            elif y == 2023:
                entry["evfta_2023"] = round(float(tval), 2)
        if y == 2023 and r.get("trade_value"):
            entry["eu27_exp_2023_musd"] += float(r["trade_value"]) / 1e3  # trade_value in thousand USD

# Check unit_div (check total VNM->EU27 wild 2023 exports; manuscript says 169.91 M USD)
tot_vnm_eu_wild_23 = sum(v["eu27_exp_2023_musd"] for v in hs6_tariffs.values() if v["wild_caught"] == 1)
print(f"   Check VNM->EU27 wild 2023 (div 1e3): {tot_vnm_eu_wild_23:.4f} M USD")
unit_div = 1e3 if 100 < tot_vnm_eu_wild_23 < 300 else 1e6
if unit_div == 1e6:
    for v in hs6_tariffs.values():
        v["eu27_exp_2023_musd"] /= 1e3
    tot_vnm_eu_wild_23 = sum(v["eu27_exp_2023_musd"] for v in hs6_tariffs.values() if v["wild_caught"] == 1)
    print(f"   Adjusted (div 1e6): {tot_vnm_eu_wild_23:.4f} M USD")

# Build 9-region 2023 wild-caught matrix X (exact mirror of do-file 07)
REGS = ["VNM", "EU27", "CHN", "USA", "JPN", "IDN", "THA", "NOR", "ROW"]
CORE = {"VNM", "CHN", "USA", "JPN", "IDN", "THA", "NOR"}
EU27 = {"AUT", "BEL", "BGR", "HRV", "CYP", "CZE", "DNK", "EST", "FIN", "FRA", "DEU", "GRC", "HUN", "IRL", "ITA", "LVA", "LTU", "LUX", "MLT", "NLD", "POL", "PRT", "ROU", "SVK", "SVN", "ESP", "SWE"}
S_I = {"VNM": 0.5705, "EU27": 0.3810, "CHN": 0.7200, "USA": 0.2500, "JPN": 0.5200, "IDN": 0.7800, "THA": 0.4200, "NOR": 0.1800, "ROW": 0.6000}
ALPHA = [0.0085, 0.0018, 0.0035, 0.0012, 0.0030, 0.0090, 0.0065, 0.0120, 0.0025]

def map_reg(iso):
    if iso in CORE:
        return iso
    if iso in EU27:
        return "EU27"
    return "ROW"

bilat = defaultdict(float)
for r in baci_2023:
    if r["year"] == 2023 and r["wild_caught"] == 1 and r.get("trade_value"):
        ro = map_reg(r["exporter_iso"])
        rd = map_reg(r["importer_iso"])
        bilat[(ro, rd)] += float(r["trade_value"]) / unit_div

# Total exports per region (including intra-bloc, matching do-file 07 line 352)
tot_exp = {reg: sum(v for (ro, rd), v in bilat.items() if ro == reg) for reg in REGS}
intra = {reg: bilat.get((reg, reg), 0.0) for reg in REGS}

X = [[0.0] * 9 for _ in range(9)]
for i, ro in enumerate(REGS):
    for j, rd in enumerate(REGS):
        if i == j:
            s = S_I[ro]
            X[i][j] = tot_exp[ro] * (s / (1.0 - s)) + intra[ro]
        else:
            X[i][j] = bilat.get((ro, rd), 0.0)

print(f"\n4. Verifying 9x9 GE matrix: X[VNM, EU27]={X[0][1]:.4f} (expect 169.9091), X[VNM, VNM]={X[0][0]:.2f} (expect 1853.71)")

# Verify Exact Hat Algebra solver matches Stata Table 5
def solve_ge(X_base, d_tau_vnm_eu, theta, alpha_v, eta_s):
    N = 9
    E_base = [sum(X_base[i][j] for i in range(N)) for j in range(N)]
    Y_base = [sum(X_base[i][j] for j in range(N)) for i in range(N)]
    pi_base = [[X_base[i][j] / E_base[j] for j in range(N)] for i in range(N)]
    d_tau = [[1.0] * N for _ in range(N)]
    d_tau[0][1] = d_tau_vnm_eu

    w_hat = [1.0] * N
    for _ in range(10000):
        num = [[pi_base[i][j] * ((w_hat[i] * d_tau[i][j]) ** (-theta)) for j in range(N)] for i in range(N)]
        denom = [sum(num[i][j] for i in range(N)) for j in range(N)]
        pi_prime = [[num[i][j] / denom[j] for j in range(N)] for i in range(N)]
        E_new = [(1.0 + alpha_v[j] * (w_hat[j] - 1.0)) * E_base[j] for j in range(N)]
        Y_new = [sum(pi_prime[i][j] * E_new[j] for j in range(N)) for i in range(N)]
        w_new = [w_hat[i] * ((Y_new[i] / ((w_hat[i] ** (1.0 + eta_s)) * Y_base[i])) ** (1.0 / (1.0 + theta + eta_s))) for i in range(N)]
        numeraire = w_new[3]  # USA
        w_new = [w / numeraire for w in w_new]
        diff = max(abs(w_new[i] - w_hat[i]) for i in range(N))
        w_hat = w_new
        if diff < 1e-9:
            break
    X_prime = [[pi_prime[i][j] * E_new[j] for j in range(N)] for i in range(N)]
    wsec = [((pi_prime[i][i] / pi_base[i][i]) ** (-1.0 / theta) - 1.0) * 100.0 for i in range(N)]
    return X_prime[0][1], wsec[0], wsec[1], w_hat[0]

theta_0 = 3.5550
sh_sc1 = 0.8253  # -( -0.9023 + 4.7452 * 0.01623 )
sh_sc3 = 1.133834920190448 + theta_0 * 0.01623
sc1_A = solve_ge(X, math.exp(sh_sc1) ** (-1.0 / theta_0), theta_0, ALPHA, 0.0)
sc3_A = solve_ge(X, math.exp(sh_sc3) ** (-1.0 / theta_0), theta_0, ALPHA, 0.0)
sc3_B = solve_ge(X, math.exp(sh_sc3) ** (-1.0 / theta_0), theta_0, ALPHA, 1.0)
print(f"   Verify Sc1 Panel A: EU={sc1_A[0]:.2f} (Stata 350.60), Wsec={sc1_A[1]:.4f}% (Stata 0.4907%)")
print(f"   Verify Sc3 Panel A: EU={sc3_A[0]:.2f} (Stata 472.04), Wsec={sc3_A[1]:.4f}% (Stata 0.8426%)")
print(f"   Verify Sc3 Panel B: EU={sc3_B[0]:.2f} (Stata 487.12), Wsec={sc3_B[1]:.4f}% (Stata 0.6341%)")

# Load CSV outputs from Ver4/Output (read-only)
def load_csv(fname):
    with open(os.path.join(VER4_OUT, fname), "r", encoding="utf-8") as f:
        return list(csv.DictReader(f))

event_study = load_csv("event_study_coefs_base1415_v4.csv")
table3 = load_csv("Table3_Counterfactual_Trade_Losses_2017_2023_v4.csv")
table4 = load_csv("Table4_Species_and_GE_Decomposition_v4.csv")
table5 = load_csv("Table5_Nested_GE_Results_v4.csv")
table7 = load_csv("Table7_Sensitivity_Analysis_v4.csv")

# Round matrix to 6 decimals for clean JSON
X_rounded = [[round(val, 6) for val in row] for row in X]

out_payload = {
    "source": "Extracted read-only from F:/Trade Cost/Ver4 (Manuscript Ver4)",
    "econometric_params": {
        "theta_endo": 3.5550,
        "sigma_endo": 4.5550,
        "theta_het": 3.7419,
        "b_ddd_m1": -0.9023,
        "b_ero_m1": 4.7452,
        "b_att_m1": -0.6739,
        "ave_overall_pct": 20.87,
        "ave_by_species": {
            "tuna": {"att_log": -0.6999, "drop_pct": -50.34, "ave_pct": 20.57},
            "ceph": {"att_log": -0.3832, "drop_pct": -31.83, "ave_pct": 10.78},
            "crab": {"att_log": -0.7192, "drop_pct": -51.29, "ave_pct": 21.19},
            "aquaculture": {"att_log": 0.0, "drop_pct": 0.0, "ave_pct": 0.0},
            "other_wild": {"att_log": -0.6739, "drop_pct": -49.03, "ave_pct": 20.87},
        },
        "b_es_2023": -1.133834920190448,
        "lntar_vnm_2023": 0.01623,
        "shock_log_sc1": 0.8253,
        "shock_log_sc3": 1.1915,
        "p_product_usd_t": 6546.11,
        "lwe_default": 2.10,
        "base_catch_mt": 3.644,
        "msy_ceilings_mt": {
            "rimf_bio_msy_mean": 2.45,
            "rimf_bio_msy_upper": 2.63,
            "policy_tac_2030": 2.80,
            "historical_peak_cap": 3.80,
        },
    },
    "ge_9region": {
        "regions": REGS,
        "alpha_vec": ALPHA,
        "s_i": S_I,
        "vnm_tot_exp_2023_musd": round(tot_exp["VNM"], 6),
        "X_base_2023_musd": X_rounded,
    },
    "ver4_hs6_tariffs": {k: {kk: (round(vv, 4) if isinstance(vv, float) else vv) for kk, vv in v.items()} for k, v in sorted(hs6_tariffs.items())},
    "event_study": [
        {
            "year": int(r["year"]),
            "coef": round(float(r["coef"]), 4),
            "se": round(float(r["se"]), 4),
            "ci_low": round(float(r["ci_low"]), 4),
            "ci_high": round(float(r["ci_high"]), 4),
        }
        for r in event_study
    ],
    "table3_counterfactual": [
        {
            "year": int(r["year"]),
            "actual_wild": round(float(r["actual_wild_musd"]), 2),
            "actual_farmed": round(float(r["actual_farmed_musd"]), 2),
            "cf_static": round(float(r["cf_static_3way"]), 2),
            "loss_static": round(float(r["loss_static_3way"]), 2),
            "cf_dynamic": round(float(r["cf_dynamic"]), 2),
            "loss_dynamic": round(float(r["loss_dynamic"]), 2),
            "evfta_eroded": round(float(r["evfta_eroded_musd"]), 2),
            "mean_tariff_wild": round(float(r["mean_tariff_wild"]), 2),
            "pct_shortfall_dyn": round(float(r["pct_shortfall_dyn"]), 2),
        }
        for r in table3
    ],
    "deflection_results": [
        {"market": "EU27 (Sanctioned)", "code": "EU27", "coef": -1.0061, "se": 0.2076, "sig": "***", "block": "Sanction"},
        {"market": "South Korea", "code": "KOR", "coef": -0.4669, "se": 0.2256, "sig": "**", "block": "Strict/Regional"},
        {"market": "Japan (CDS)", "code": "JPN", "coef": -0.1826, "se": 0.1895, "sig": "", "block": "Strict OECD"},
        {"market": "United States (SIMP)", "code": "USA", "coef": -0.0104, "se": 0.1794, "sig": "", "block": "Strict OECD"},
        {"market": "ASEAN-5", "code": "ASEAN5", "coef": 0.0012, "se": 0.2329, "sig": "", "block": "Regional"},
        {"market": "China & Hong Kong", "code": "CHN_HKG", "coef": 0.4745, "se": 0.3151, "sig": "", "block": "Flexible"},
    ],
}

out_file = os.path.join(OUT_DIR, "ver4_model_data.json")
with open(out_file, "w", encoding="utf-8") as f:
    json.dump(out_payload, f, indent=2, ensure_ascii=False)
print(f"\nSAVED -> {out_file} ({os.path.getsize(out_file)} bytes)")
