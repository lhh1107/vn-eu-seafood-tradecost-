import os
import sys
import csv
import json
import ssl
import statistics
import urllib.request
from datetime import datetime, timezone
from collections import defaultdict

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(BASE_DIR, "data_raw")
SNAP_DIR = os.path.join(BASE_DIR, "data_snapshots")
os.makedirs(RAW_DIR, exist_ok=True)
os.makedirs(SNAP_DIR, exist_ok=True)

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
CTX = ssl.create_default_context()


def fetch_bytes(url, extra_headers=None, data=None, timeout=35):
    hdrs = dict(HEADERS)
    if extra_headers:
        hdrs.update(extra_headers)
    req = urllib.request.Request(url, headers=hdrs, data=data)
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as resp:
        return resp.read()


def pull_ecb_eur_usd():
    """Pull latest daily EUR/USD rate from ECB SDMX API (free, no key)."""
    url = "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?format=csvdata&lastNObservations=10"
    raw = fetch_bytes(url).decode("utf-8", errors="ignore").strip().splitlines()
    rows = list(csv.DictReader(raw))
    valid = [(r["TIME_PERIOD"], float(r["OBS_VALUE"])) for r in rows if r.get("OBS_VALUE")]
    valid.sort(key=lambda x: x[0])
    latest_date, latest_rate = valid[-1]
    return {
        "source": "European Central Bank (ECB SDMX API)",
        "date": latest_date,
        "eur_to_usd": latest_rate,
        "usd_to_eur": round(1.0 / latest_rate, 6),
    }


def pull_bls_latest():
    """Pull latest monthly BLS freight PPI values (free public API v1)."""
    year_now = datetime.now().year
    payload = json.dumps({
        "seriesid": ["PCU4831114831115", "PCU4883204883208", "PCU481112481112"],
        "startyear": str(year_now - 1),
        "endyear": str(year_now),
    }).encode("utf-8")
    raw = fetch_bytes(
        "https://api.bls.gov/publicAPI/v1/timeseries/data/",
        extra_headers={"Content-Type": "application/json"},
        data=payload,
    )
    j = json.loads(raw.decode("utf-8"))
    out = {}
    for s in j.get("Results", {}).get("series", []):
        sid = s["seriesID"]
        pts = [
            (f"{d['year']}-{d['period'][1:]}", float(d["value"]))
            for d in s.get("data", [])
            if d["period"].startswith("M") and d["period"] != "M13"
        ]
        pts.sort(key=lambda x: x[0])
        if len(pts) >= 2:
            prev_dt, prev_v = pts[-2]
            cur_dt, cur_v = pts[-1]
            mom_pct = round((cur_v - prev_v) / prev_v * 100.0, 2)
            out[sid] = {"latest_month": cur_dt, "value": cur_v, "mom_pct": mom_pct}
    return out


def pull_eurostat_latest():
    """Pull latest quarterly Eurostat EU27/NL/DE/BE/ES/IT Sea Freight SPPI (NACE H50)."""
    url = (
        "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sts_sepp_q"
        "?nace_r2=H50&geo=EU27_2020&geo=NL&geo=DE&geo=ES&geo=BE&geo=IT"
        "&s_adj=NSA&unit=I21&sinceTimePeriod=2025-Q1"
    )
    raw = fetch_bytes(url)
    ej = json.loads(raw.decode("utf-8"))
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

    by_geo = defaultdict(list)
    for flat_k, val in ej["value"].items():
        k = int(flat_k)
        coords = [(k // strides[i]) % sizes[i] for i in range(len(sizes))]
        by_geo[geo_rev[coords[pos_geo]]].append((time_rev[coords[pos_time]], float(val)))

    out = {}
    for g, pts in by_geo.items():
        pts.sort(key=lambda x: x[0])
        cur_q, cur_v = pts[-1]
        qoq = round((cur_v - pts[-2][1]) / pts[-2][1] * 100.0, 2) if len(pts) >= 2 else None
        out[g] = {"latest_quarter": cur_q, "index_2021_100": cur_v, "qoq_pct": qoq}
    return out


def aggregate_carrier_quotes():
    """Aggregate multi-carrier CSV quotes into Min / Median / Max / Spread% by route & equipment."""
    csv_path = os.path.join(SNAP_DIR, "carrier_quotes_input.csv")
    groups = defaultdict(list)
    latest_quote_date = ""
    with open(csv_path, "r", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            if not r or not (r.get("snapshot_date") or "").strip():
                continue
            dt = r["snapshot_date"].strip()
            if dt > latest_quote_date:
                latest_quote_date = dt
            key = (r["origin_port"].strip(), r["dest_cluster"].strip(), r["equipment"].strip())
            groups[key].append({
                "snapshot_date": dt,
                "dest_ports": r["dest_ports"].strip(),
                "carrier": r["carrier_or_source"].strip(),
                "ocean_freight_usd": float(r["ocean_freight_usd"]),
                "eu_ets_usd": float(r["eu_ets_usd"]),
                "origin_local_usd": float(r["origin_local_usd"]),
                "dest_local_eur": float(r["dest_local_eur"]),
                "transit_days_min": int(r["transit_days_min"]),
                "transit_days_max": int(r["transit_days_max"]),
                "is_all_in": r["is_all_in"].strip().lower() == "true",
                "source_type": r["source_type"].strip(),
            })

    today = datetime.now().date()
    age_days = (today - datetime.strptime(latest_quote_date, "%Y-%m-%d").date()).days if latest_quote_date else 999

    routes = []
    for (orig, cluster, equip), items in sorted(groups.items()):
        oceans = [x["ocean_freight_usd"] for x in items]
        ets = [x["eu_ets_usd"] for x in items]
        orig_loc = [x["origin_local_usd"] for x in items]
        dest_loc = [x["dest_local_eur"] for x in items]
        med = statistics.median(oceans)
        spread_pct = round((max(oceans) - min(oceans)) / med * 100.0, 1) if med > 0 else 0.0
        routes.append({
            "origin_port": orig,
            "dest_cluster": cluster,
            "dest_ports": items[0]["dest_ports"],
            "equipment": equip,
            "n_quotes": len(items),
            "ocean_freight_usd": {
                "min": round(min(oceans), 2),
                "median": round(med, 2),
                "max": round(max(oceans), 2),
                "spread_pct": spread_pct,
            },
            "eu_ets_usd_median": round(statistics.median(ets), 2),
            "origin_local_usd_median": round(statistics.median(orig_loc), 2),
            "dest_local_eur_median": round(statistics.median(dest_loc), 2),
            "transit_days": [min(x["transit_days_min"] for x in items), max(x["transit_days_max"] for x in items)],
            "sources": [x["carrier"] for x in items],
        })

    return {
        "latest_quote_date": latest_quote_date,
        "quote_age_days": age_days,
        "stale_warning": age_days > 30,
        "routes": routes,
    }


def load_previous_snapshot(path):
    """Load previous snapshot so transient API errors never blank out live data."""
    if not os.path.isfile(path):
        return {}
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def main():
    skip_dated_copy = "--no-dated-copy" in sys.argv
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    today_tag = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    latest_path = os.path.join(SNAP_DIR, "freight_snapshot_latest.json")
    prev = load_previous_snapshot(latest_path)

    snapshot = {
        "generated_at_utc": now_str,
        "update_cadence_recommended": "biweekly_or_monthly",
        "fx_ecb": prev.get("fx_ecb"),
        "bls_ppi_latest": prev.get("bls_ppi_latest"),
        "eurostat_sppi_latest": prev.get("eurostat_sppi_latest"),
        "public_indices_reference": prev.get("public_indices_reference", {
            "as_of": "2026-12-10",
            "drewry_wci_shanghai_rotterdam_40dry_usd": 4244,
            "drewry_wci_shanghai_genoa_40dry_usd": 5793,
            "fbx11_asia_north_europe_40dry_usd": 4450,
            "fbx13_asia_med_40dry_usd": 7030,
        }),
        "eu_port_regulatory_tariffs": {
            "rotterdam_reefer_demurrage_eur_per_day": {
                "plug_in_electricity_included": True,
                "free_time_days_default": 3,
                "tiers": [
                    {"from_day": 4, "to_day": 7, "eur_per_day": 110},
                    {"from_day": 8, "to_day": 14, "eur_per_day": 155},
                    {"from_day": 15, "to_day": 999, "eur_per_day": 190},
                ],
                "source": "Maersk & Hapag-Lloyd Netherlands Sea Terminal Reefer Tariff reference",
            },
            "nvwa_bcp_veterinary_fee_eur": {
                "weekday_per_kg": 0.01377,
                "night_weekend_per_kg": 0.01788,
                "min_eur": 82.62,
                "max_eur": 633.42,
                "extra_inspection_per_hour_eur": 150.0,
                "high_risk_iuu_intervention_eur": 676.76,
                "source": "NVWA Netherlands Official Controls Tariff (EU Reg. 2017/625)",
            },
        },
        "reefer_routes": aggregate_carrier_quotes(),
        "errors": [],
    }

    for key, fn in [
        ("fx_ecb", pull_ecb_eur_usd),
        ("bls_ppi_latest", pull_bls_latest),
        ("eurostat_sppi_latest", pull_eurostat_latest),
    ]:
        try:
            res = fn()
            if res:
                snapshot[key] = res
                print(f"OK  {key}")
            else:
                snapshot["errors"].append(f"{key}: empty response (kept previous cached value)")
                print(f"WARN {key}: empty response, kept cached")
        except Exception as e:
            snapshot["errors"].append(f"{key}: {e} (kept previous cached value)")
            print(f"ERR {key}: {e} (kept cached)")

    dated_path = os.path.join(SNAP_DIR, f"freight_snapshot_{today_tag}.json")
    web_data_path = os.path.join(BASE_DIR, "web", "src", "data", "freight_snapshot_latest.json")
    out_paths = [latest_path]
    if not skip_dated_copy:
        out_paths.append(dated_path)
    if os.path.isdir(os.path.dirname(web_data_path)):
        out_paths.append(web_data_path)
    for p in out_paths:
        with open(p, "w", encoding="utf-8") as f:
            json.dump(snapshot, f, indent=2, ensure_ascii=False)
            f.write("\n")

    print(f"\nSnapshot saved -> {latest_path}")
    if snapshot["fx_ecb"]:
        print(f"Latest ECB EUR/USD ({snapshot['fx_ecb']['date']}): {snapshot['fx_ecb']['eur_to_usd']}")
    print(f"Routes aggregated: {len(snapshot['reefer_routes']['routes'])} | Stale warning: {snapshot['reefer_routes']['stale_warning']}")


if __name__ == "__main__":
    main()
