import re
import urllib.request

OUTPUT_FILE = "data/latest.csv"
MINH_NGOC_URL = "https://www.minhngoc.net/ket-qua-xo-so/mien-bac.html"

CSV_FIELDS = [
    "date", "special", "prize1",
    "prize2_1", "prize2_2",
    "prize3_1", "prize3_2", "prize3_3", "prize3_4", "prize3_5", "prize3_6",
    "prize4_1", "prize4_2", "prize4_3", "prize4_4",
    "prize5_1", "prize5_2", "prize5_3", "prize5_4", "prize5_5", "prize5_6",
    "prize6_1", "prize6_2", "prize6_3",
    "prize7_1", "prize7_2", "prize7_3", "prize7_4",
]


def get_prize_2digits(table, css_class):
    m = re.search(rf'class="{css_class}"[^>]*>(.*?)</td>', table, re.DOTALL)
    if not m:
        return []
    nums = re.findall(r"\b\d{2,5}\b", re.sub(r"<[^>]+>", " ", m.group(1)))
    return [int(n[-2:]) for n in nums]


def parse_table(table):
    date_match = re.search(r"(\d{2})/(\d{2})/(\d{4})", table)
    if not date_match:
        return None

    day, month, year = date_match.groups()
    db = get_prize_2digits(table, "giaidb")
    g1 = get_prize_2digits(table, "giai1")
    g2 = get_prize_2digits(table, "giai2")
    g3 = get_prize_2digits(table, "giai3")
    g4 = get_prize_2digits(table, "giai4")
    g5 = get_prize_2digits(table, "giai5")
    g6 = get_prize_2digits(table, "giai6")
    g7 = get_prize_2digits(table, "giai7")

    if not (
        len(db) == 1 and len(g1) == 1 and len(g2) == 2 and len(g3) == 6
        and len(g4) == 4 and len(g5) == 6 and len(g6) == 3 and len(g7) == 4
    ):
        return None

    return {
        "date": f"{year}-{month}-{day}",
        "special": db[0],
        "prize1": g1[0],
        "prize2_1": g2[0], "prize2_2": g2[1],
        "prize3_1": g3[0], "prize3_2": g3[1], "prize3_3": g3[2],
        "prize3_4": g3[3], "prize3_5": g3[4], "prize3_6": g3[5],
        "prize4_1": g4[0], "prize4_2": g4[1], "prize4_3": g4[2], "prize4_4": g4[3],
        "prize5_1": g5[0], "prize5_2": g5[1], "prize5_3": g5[2],
        "prize5_4": g5[3], "prize5_5": g5[4], "prize5_6": g5[5],
        "prize6_1": g6[0], "prize6_2": g6[1], "prize6_3": g6[2],
        "prize7_1": g7[0], "prize7_2": g7[1], "prize7_3": g7[2], "prize7_4": g7[3],
    }


def fetch_latest():
    req = urllib.request.Request(
        MINH_NGOC_URL,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
        },
    )
    with urllib.request.urlopen(req, timeout=20) as response:
        html = response.read().decode("utf-8", errors="ignore")

    tables = re.findall(
        r'(?s)<table[^>]*class="bkqtinhmienbac".*?</table>',
        html,
    )
    records = []
    for table in tables:
        record = parse_table(table)
        if record:
            records.append(record)

    if not records:
        raise RuntimeError("Không lấy được kết quả hợp lệ từ Minh Ngọc.")

    records.sort(key=lambda x: x["date"])
    return records[-1]


def write_latest_csv(record):
    line = ",".join(str(record[k]) for k in CSV_FIELDS)
    with open(OUTPUT_FILE, "w", encoding="utf-8", newline="\n") as f:
        f.write(line + "\n")
    return line


if __name__ == "__main__":
    latest = fetch_latest()
    line = write_latest_csv(latest)
    print("Đã ghi", OUTPUT_FILE)
    print(line)
