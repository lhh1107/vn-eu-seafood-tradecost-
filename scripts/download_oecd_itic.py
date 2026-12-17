import os
import urllib.request
import xml.etree.ElementTree as ET
import ssl

RAW_DIR = r"F:\Trade Cost\Trade cost _ Supplement website\data_raw"
HEADERS = {"User-Agent": "Mozilla/5.0"}
ctx = ssl.create_default_context()

# 1. Get exact dimension order from sti-public datastructure
url = "https://sdmx.oecd.org/sti-public/rest/dataflow/OECD.SDD.TPS/DSD_ITIC@DF_ITIC/1.1?references=datastructure"
req = urllib.request.Request(url, headers=HEADERS)
with urllib.request.urlopen(req, timeout=30, context=ctx) as resp:
    xml_data = resp.read()

root = ET.fromstring(xml_data)
dims = []
for d in root.iter():
    if d.tag.endswith("Dimension") and "id" in d.attrib:
        pos = int(d.attrib.get("position", 99))
        dims.append((pos, d.attrib["id"]))
dims.sort()
print("ITIC Dimensions:", dims)

# Build SDMX key based on dimension order
# Typical values: REF_AREA, COUNTERPART_AREA, COMM_HS2017, PRODUCT_TYPE, FREQ
val_map = {
    "REF_AREA": "NLD+DEU+ESP+BEL+FRA+ITA+AUT+POL+DNK+SWE",
    "COUNTERPART_AREA": "VNM",
    "COMM_HS2017": "0302+0303+0304+0306+0307+1604+1605",
    "PRODUCT_TYPE": "C",
    "FREQ": "A",
}
key = ".".join(val_map.get(dim_id, "") for _, dim_id in dims if dim_id != "TIME_PERIOD")
print("Constructed SDMX key:", key)

data_url = (
    f"https://sdmx.oecd.org/public/rest/data/OECD.SDD.TPS,DSD_ITIC@DF_ITIC,1.1/{key}"
    "?startPeriod=2015&endPeriod=2024&dimensionAtObservation=AllDimensions&format=csvfilewithlabels"
)
print("Fetching:", data_url)
req2 = urllib.request.Request(data_url, headers=HEADERS)
with urllib.request.urlopen(req2, timeout=60, context=ctx) as resp2:
    csv_bytes = resp2.read()
out_path = os.path.join(RAW_DIR, "oecd_itic_vnm_eu_seafood.csv")
with open(out_path, "wb") as f:
    f.write(csv_bytes)
lines = csv_bytes.decode("utf-8", errors="ignore").strip().splitlines()
print(f"OK  oecd_itic_vnm_eu_seafood.csv: {len(lines)-1} rows")
if len(lines) > 1:
    print("Header:", lines[0][:250])
    print("Row 1 :", lines[1][:250])
