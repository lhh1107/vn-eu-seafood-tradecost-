import os
import json
import csv
import urllib.request
import urllib.error
import ssl

RAW_DIR = r"F:\Trade Cost\Trade cost _ Supplement website\data_raw"
os.makedirs(RAW_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}
ctx = ssl.create_default_context()

def fetch_url(url, out_path, extra_headers=None, data=None):
    hdrs = dict(HEADERS)
    if extra_headers:
        hdrs.update(extra_headers)
    req = urllib.request.Request(url, headers=hdrs, data=data)
    with urllib.request.urlopen(req, timeout=45, context=ctx) as resp:
        content = resp.read()
        with open(out_path, "wb") as f:
            f.write(content)
        return content

print("=== 1. BLS Public API (Deep Sea Freight, Container Handling, Air Freight PPI, 2017-2026) ===")
bls_series = [
    "PCU4831114831115",  # Deep sea freight transportation services
    "PCU483111483111",   # Deep sea freight transportation (total)
    "PCU4883204883208",  # Marine cargo handling - movement of containers
    "PCU481112481112",   # Scheduled freight air transportation
]
try:
    payload = json.dumps({
        "seriesid": bls_series,
        "startyear": "2017",
        "endyear": "2026"
    }).encode("utf-8")
    raw = fetch_url(
        "https://api.bls.gov/publicAPI/v1/timeseries/data/",
        os.path.join(RAW_DIR, "bls_freight_ppi_raw.json"),
        extra_headers={"Content-Type": "application/json"},
        data=payload,
    )
    j = json.loads(raw.decode("utf-8"))
    print("BLS status:", j.get("status"), j.get("message"))
    rows = []
    for s in j.get("Results", {}).get("series", []):
        sid = s["seriesID"]
        for d in s.get("data", []):
            p = d["period"]
            if p.startswith("M") and p != "M13":
                rows.append({
                    "series_id": sid,
                    "year": int(d["year"]),
                    "month": int(p[1:]),
                    "date": f"{d['year']}-{p[1:]}-01",
                    "value": float(d["value"]),
                })
    rows.sort(key=lambda r: (r["series_id"], r["date"]))
    csv_path = os.path.join(RAW_DIR, "bls_freight_ppi_monthly.csv")
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["series_id", "year", "month", "date", "value"])
        w.writeheader()
        w.writerows(rows)
    print(f"OK  bls_freight_ppi_monthly.csv: {len(rows)} rows")
except Exception as e:
    print("ERR BLS:", e)

print("\n=== 2. ECB Daily EUR/USD Exchange Rate (2019-2026) ===")
try:
    raw = fetch_url(
        "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?format=csvdata&startPeriod=2019-01-01",
        os.path.join(RAW_DIR, "ecb_eur_usd_daily.csv"),
    )
    lines = raw.decode("utf-8", errors="ignore").strip().splitlines()
    print(f"OK  ecb_eur_usd_daily.csv: {len(lines)-1} rows")
except Exception as e:
    print("ERR ECB:", e)

print("\n=== 3. Eurostat Sea & Coastal Freight Water Transport SPPI (H502, EU27/NL/DE/ES/BE, Quarterly) ===")
try:
    # Eurostat Statistics API (JSON-stat) for sts_sepp_q (Services Producer Price Index, NACE H502 = Sea and coastal freight water transport)
    eurostat_url = (
        "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/sts_sepp_q/"
        "Q.I21.H502.NSA.EU27_2020+NL+DE+ES+BE+FR+IT?format=SDMX-CSV&startPeriod=2017-Q1"
    )
    raw = fetch_url(eurostat_url, os.path.join(RAW_DIR, "eurostat_sea_freight_sppi_quarterly.csv"))
    lines = raw.decode("utf-8", errors="ignore").strip().splitlines()
    print(f"OK  eurostat_sea_freight_sppi_quarterly.csv: {len(lines)-1} rows")
except Exception as e:
    print("ERR Eurostat H502:", e)

print("\n=== 4. Eurostat Sea & Coastal Freight Water Transport (H50, broader fallback) ===")
try:
    eurostat_url2 = (
        "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/sts_sepp_q/"
        "Q.I21.H50.NSA.EU27_2020+NL+DE+ES+BE+FR+IT?format=SDMX-CSV&startPeriod=2017-Q1"
    )
    raw = fetch_url(eurostat_url2, os.path.join(RAW_DIR, "eurostat_water_transport_sppi_quarterly.csv"))
    lines = raw.decode("utf-8", errors="ignore").strip().splitlines()
    print(f"OK  eurostat_water_transport_sppi_quarterly.csv: {len(lines)-1} rows")
except Exception as e:
    print("ERR Eurostat H50:", e)

print("\n=== 5. OECD ITIC (CIF-FOB Transport Margins for Vietnam -> EU Seafood, HS 03 & 16) ===")
try:
    # Check data structure first to get exact dimension order
    struct_url = "https://sdmx.oecd.org/public/rest/dataflow/OECD.SDD.TPS/DSD_ITIC@DF_ITIC/?references=datastructure"
    raw = fetch_url(struct_url, os.path.join(RAW_DIR, "oecd_itic_structure.xml"))
    print(f"OK  oecd_itic_structure.xml: {len(raw)} bytes")
except Exception as e:
    print("ERR OECD ITIC structure:", e)

print("\n=== 6. NY Fed Global Supply Chain Pressure Index (GSCPI, Monthly) ===")
try:
    gscpi_url = "https://www.newyorkfed.org/medialibrary/research/interactives/gscpi/downloads/gscpi_data.xlsx"
    raw = fetch_url(gscpi_url, os.path.join(RAW_DIR, "nyfed_gscpi_monthly.xlsx"))
    print(f"OK  nyfed_gscpi_monthly.xlsx: {len(raw)} bytes")
except Exception as e:
    print("ERR NY Fed GSCPI:", e)

print("\n=== 7. Retry FRED Brent Crude Weekly (for BAF volatility check) ===")
try:
    raw = fetch_url(
        "https://fred.stlouisfed.org/graph/fredgraph.csv?id=WCOILBRENTEU",
        os.path.join(RAW_DIR, "fred_brent_weekly.csv"),
    )
    lines = raw.decode("utf-8", errors="ignore").strip().splitlines()
    print(f"OK  fred_brent_weekly.csv: {len(lines)-1} rows")
except Exception as e:
    print("ERR FRED Brent:", e)
