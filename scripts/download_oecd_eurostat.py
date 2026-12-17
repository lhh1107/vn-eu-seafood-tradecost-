import os
import json
import csv
import urllib.request
import ssl

RAW_DIR = r"F:\Trade Cost\Trade cost _ Supplement website\data_raw"
HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
ctx = ssl.create_default_context()

def fetch(url, out_path, extra_headers=None):
    hdrs = dict(HEADERS)
    if extra_headers:
        hdrs.update(extra_headers)
    req = urllib.request.Request(url, headers=hdrs)
    with urllib.request.urlopen(req, timeout=60, context=ctx) as resp:
        data = resp.read()
        with open(out_path, "wb") as f:
            f.write(data)
        return data

print("=== 1. Eurostat Sea & Coastal Freight SPPI (Quarterly & Monthly) ===")
for ds, period in [("sts_sepp_q", "2017-Q1"), ("sts_sepp_m", "2017-01")]:
    for nace in ["H50", "H502"]:
        url = (
            f"https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{ds}"
            f"?nace_r2={nace}&geo=EU27_2020&geo=NL&geo=DE&geo=ES&geo=BE&geo=FR&geo=IT"
            f"&s_adj=NSA&unit=I21&sinceTimePeriod={period}"
        )
        out = os.path.join(RAW_DIR, f"eurostat_{ds}_{nace}.json")
        try:
            raw = fetch(url, out)
            j = json.loads(raw.decode("utf-8"))
            nvals = len(j.get("value", {}))
            print(f"OK  eurostat_{ds}_{nace}.json: {nvals} obs")
        except Exception as e:
            print(f"ERR eurostat_{ds}_{nace}: {e}")

print("\n=== 2. OECD ITIC (Vietnam -> Major EU Importers, Seafood HS 03 & 16, 2015-2024) ===")
# Query OECD ITIC data structure dimensions first from sti-public or public/rest
# Standard ITIC key: REF_AREA.COUNTERPART_AREA.COMM_HS2017.PRODUCT_TYPE.FREQ or similar
# Let's fetch 1 sample row or datastructure from OECD to know exact key order
try:
    dsd_url = "https://sdmx.oecd.org/public/rest/dataflow/OECD.SDD.TPS/DSD_ITIC@DF_ITIC/1.1?references=all&detail=referencepartial"
    # Easier: query with wildcard filter via ?c[COUNTERPART_AREA]=VNM&c[REF_AREA]=NLD,DEU,ESP,BEL,FRA,ITA,AUT,POL
    itic_url = (
        "https://sdmx.oecd.org/public/rest/data/OECD.SDD.TPS,DSD_ITIC@DF_ITIC,1.1/"
        "all?startPeriod=2015&endPeriod=2024"
        "&c[COUNTERPART_AREA]=VNM"
        "&c[REF_AREA]=NLD,DEU,ESP,BEL,FRA,ITA,AUT,POL,DNK,SWE"
        "&c[COMM_HS2017]=0302,0303,0304,0306,0307,1604,1605"
        "&dimensionAtObservation=AllDimensions&format=csvfilewithlabels"
    )
    raw = fetch(itic_url, os.path.join(RAW_DIR, "oecd_itic_vnm_eu_seafood.csv"))
    lines = raw.decode("utf-8", errors="ignore").strip().splitlines()
    print(f"OK  oecd_itic_vnm_eu_seafood.csv: {len(lines)-1} rows")
    if len(lines) > 1:
        print("Header:", lines[0][:200])
        print("Sample:", lines[1][:200])
except Exception as e:
    print("ERR OECD ITIC query:", e)
