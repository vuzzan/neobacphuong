const PRIZE_KEYS = [
  "special", "prize1",
  "prize2_1", "prize2_2",
  "prize3_1", "prize3_2", "prize3_3", "prize3_4", "prize3_5", "prize3_6",
  "prize4_1", "prize4_2", "prize4_3", "prize4_4",
  "prize5_1", "prize5_2", "prize5_3", "prize5_4", "prize5_5", "prize5_6",
  "prize6_1", "prize6_2", "prize6_3",
  "prize7_1", "prize7_2", "prize7_3", "prize7_4"
];

const PRIZE_ROWS = [
  { name: "ĐB", keys: ["special"] },
  { name: "G1", keys: ["prize1"] },
  { name: "G2", keys: ["prize2_1", "prize2_2"] },
  { name: "G3", keys: ["prize3_1", "prize3_2", "prize3_3", "prize3_4", "prize3_5", "prize3_6"] },
  { name: "G4", keys: ["prize4_1", "prize4_2", "prize4_3", "prize4_4"] },
  { name: "G5", keys: ["prize5_1", "prize5_2", "prize5_3", "prize5_4", "prize5_5", "prize5_6"] },
  { name: "G6", keys: ["prize6_1", "prize6_2", "prize6_3"] },
  { name: "G7", keys: ["prize7_1", "prize7_2", "prize7_3", "prize7_4"] }
];

const LO_COST = 23000;
const LO_WIN = 80000;
const DE_WIN = 70000;

let draws = [];
let statsDays = 30;
let btMode = "lo";
let btScope = "year";

function pad2(n) {
  return String(n).padStart(2, "0");
}

function dateKey(draw) {
  return String(draw.date).slice(0, 10);
}

function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return d + "/" + m + "/" + y;
}

function money(n) {
  return Math.round(n).toLocaleString("vi-VN") + " đ";
}

function loNumbers(draw) {
  return PRIZE_KEYS.map((key) => Number(draw[key]));
}

function hitCounts(draw) {
  const counts = Array(100).fill(0);
  loNumbers(draw).forEach((n) => {
    if (n >= 0 && n <= 99) counts[n] += 1;
  });
  return counts;
}

function ganUntil(endIdx, num) {
  let gan = 0;
  for (let i = endIdx; i >= 0; i--) {
    if (hitCounts(draws[i])[num] > 0) return gan;
    gan += 1;
  }
  return gan;
}

function currentGans() {
  const gans = [];
  const last = draws.length - 1;
  for (let n = 0; n < 100; n++) gans[n] = ganUntil(last, n);
  return gans;
}

function freqInRange(days) {
  const freq = Array(100).fill(0);
  const start = Math.max(0, draws.length - days);
  for (let i = start; i < draws.length; i++) {
    const counts = hitCounts(draws[i]);
    for (let n = 0; n < 100; n++) freq[n] += counts[n];
  }
  return freq;
}

function findDrawByDate(iso) {
  return draws.find((d) => dateKey(d) === iso) || null;
}

function renderPrizeBoard(draw) {
  const box = document.getElementById("prize-board");
  box.innerHTML = PRIZE_ROWS.map((row) => {
    const nums = row.keys.map((key) => "<span>" + pad2(draw[key]) + "</span>").join("");
    return '<div class="prize-row"><div class="prize-name">' + row.name + '</div><div class="prize-nums">' + nums + "</div></div>";
  }).join("");
}

function renderKetQuaBoard(draw) {
  const counts = hitCounts(draw);
  const box = document.getElementById("board-ketqua");
  let html = "";
  for (let n = 0; n < 100; n++) {
    const hit = counts[n] > 0;
    html += '<div class="cell' + (hit ? " hit" : "") + '"><span class="n">' + pad2(n) + '</span><span class="s">' + (hit ? counts[n] + " nháy" : "") + "</span></div>";
  }
  box.innerHTML = html;
}

function renderKetQua(iso) {
  const draw = findDrawByDate(iso) || draws[draws.length - 1];
  document.getElementById("result-date").textContent = formatDate(dateKey(draw));
  document.getElementById("result-de").textContent = pad2(draw.special);
  document.getElementById("date-picker").value = dateKey(draw);
  renderPrizeBoard(draw);
  renderKetQuaBoard(draw);
}

function renderThongKe() {
  const freq = freqInRange(statsDays);
  const gans = currentGans();
  const box = document.getElementById("board-thongke");
  let html = "";
  for (let n = 0; n < 100; n++) {
    html += '<div class="cell"><span class="n">' + pad2(n) + '</span><span class="s">' + freq[n] + " / " + gans[n] + "</span></div>";
  }
  box.innerHTML = html;

  const ranked = gans.map((gan, n) => ({ n, gan })).sort((a, b) => b.gan - a.gan || a.n - b.n).slice(0, 10);
  document.getElementById("top-gan").innerHTML = ranked.map((item) =>
    "<li><b>" + pad2(item.n) + "</b> — gan " + item.gan + " ngày</li>"
  ).join("");
}

function parseDan(text) {
  const parts = String(text).split(",").map((s) => s.trim()).filter(Boolean);
  const nums = [];
  for (const p of parts) {
    if (!/^\d{1,2}$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 99) return null;
    if (!nums.includes(n)) nums.push(n);
  }
  return nums;
}

function testRange() {
  const end = draws.length - 1;
  let start = 0;
  if (btScope === "year") start = Math.max(0, draws.length - 365);
  return { start, end };
}

function runLoGan(X, Y, Z) {
  const { start, end } = testRange();
  const khung = Array(100).fill(0);
  const logs = [];
  let tongKy = 0;
  let kyTrung = 0;
  let tongDanh = 0;
  let tongAn = 0;

  for (let d = start; d <= end; d++) {
    if (d === 0) continue;
    const bets = [];
    for (let n = 0; n < 100; n++) {
      if (khung[n] > 0) {
        bets.push(n);
      } else if (ganUntil(d - 1, n) >= X) {
        bets.push(n);
        khung[n] = Z;
      }
    }

    const counts = hitCounts(draws[d]);
    const hits = [];
    let dayAn = 0;
    bets.forEach((n) => {
      if (counts[n] > 0) {
        hits.push(pad2(n) + "x" + counts[n]);
        dayAn += counts[n] * Y * LO_WIN;
      }
      if (khung[n] > 0) khung[n] -= 1;
    });

    const dayDanh = bets.length * Y * LO_COST;
    tongKy += 1;
    if (hits.length) kyTrung += 1;
    tongDanh += dayDanh;
    tongAn += dayAn;
    logs.push({
      date: dateKey(draws[d]),
      danh: bets.map(pad2).join(" ") || "-",
      trung: hits.join(" ") || "-",
      tienDanh: dayDanh,
      tienAn: dayAn
    });
  }

  return { tongKy, kyTrung, tongDanh, tongAn, logs };
}

function runDeDan(dan, Ynghin) {
  const { start, end } = testRange();
  const logs = [];
  let tongKy = 0;
  let kyTrung = 0;
  let tongDanh = 0;
  let tongAn = 0;
  const dayDanh = dan.length * Ynghin * 1000;

  for (let d = start; d <= end; d++) {
    const de = Number(draws[d].special);
    const hit = dan.includes(de);
    const dayAn = hit ? Ynghin * DE_WIN : 0;
    tongKy += 1;
    if (hit) kyTrung += 1;
    tongDanh += dayDanh;
    tongAn += dayAn;
    logs.push({
      date: dateKey(draws[d]),
      danh: dan.map(pad2).join(" "),
      trung: hit ? pad2(de) : "-",
      tienDanh: dayDanh,
      tienAn: dayAn
    });
  }

  return { tongKy, kyTrung, tongDanh, tongAn, logs };
}

function showBacktest(result) {
  const laiLo = result.tongAn - result.tongDanh;
  const tyle = result.tongKy ? ((result.kyTrung / result.tongKy) * 100).toFixed(1) : "0.0";
  document.getElementById("bt-result").classList.remove("hidden");
  document.getElementById("bt-log-card").classList.remove("hidden");
  document.getElementById("bt-tongky").textContent = result.tongKy;
  document.getElementById("bt-kytrung").textContent = result.kyTrung;
  document.getElementById("bt-tyle").textContent = tyle + "%";
  document.getElementById("bt-danh").textContent = money(result.tongDanh);
  document.getElementById("bt-an").textContent = money(result.tongAn);
  const laiEl = document.getElementById("bt-lailo");
  laiEl.textContent = money(laiLo);
  laiEl.className = laiLo >= 0 ? "lai" : "lo";

  const last50 = result.logs.slice(-50).reverse();
  document.getElementById("bt-log").innerHTML = last50.map((row) => {
    const pl = row.tienAn - row.tienDanh;
    return "<tr><td>" + formatDate(row.date) + "</td><td>" + row.danh + "</td><td>" + row.trung + "</td><td>" + money(row.tienDanh) + "</td><td>" + money(row.tienAn) + "</td><td>" + money(pl) + "</td></tr>";
  }).join("");
}

function showError(msg) {
  const el = document.getElementById("bt-error");
  el.textContent = msg;
  el.classList.toggle("hidden", !msg);
}

function onRunBacktest() {
  showError("");
  if (btMode === "lo") {
    const X = Number(document.getElementById("lo-gan").value);
    const Y = Number(document.getElementById("lo-diem").value);
    const Z = Number(document.getElementById("lo-khung").value);
    if (!(X >= 1 && Y >= 1 && Z >= 1)) {
      showError("Nhập gan, điểm và khung hợp lệ.");
      return;
    }
    showBacktest(runLoGan(X, Y, Z));
    return;
  }

  const dan = parseDan(document.getElementById("de-dan").value);
  const Y = Number(document.getElementById("de-nghin").value);
  if (!dan || !dan.length) {
    showError("Nhập dàn đề hợp lệ, cách nhau dấu phẩy.");
    return;
  }
  if (!(Y >= 1)) {
    showError("Nhập số nghìn hợp lệ.");
    return;
  }
  showBacktest(runDeDan(dan, Y));
}

function bindTabs() {
  document.querySelectorAll(".tabbar button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tabbar button").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });
}

function bindThongKe() {
  document.querySelectorAll("#range-seg button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#range-seg button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      statsDays = Number(btn.dataset.days);
      renderThongKe();
    });
  });
}

function bindBacktest() {
  document.querySelectorAll("#mode-seg button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#mode-seg button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      btMode = btn.dataset.mode;
      document.getElementById("form-lo").classList.toggle("hidden", btMode !== "lo");
      document.getElementById("form-de").classList.toggle("hidden", btMode !== "de");
    });
  });
  document.querySelectorAll("#scope-seg button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#scope-seg button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      btScope = btn.dataset.scope;
    });
  });
  document.getElementById("btn-backtest").addEventListener("click", onRunBacktest);
}

const HISTORY_CSV = "data/bp-2-digits.csv";
const LOCAL_LATEST_CSV = "data/latest.csv";
const GITHUB_LATEST_CSV = "https://raw.githubusercontent.com/vuzzan/neobacphuong/main/data/latest.csv";

function todayVN() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}

function parseCsvLine(line) {
  const parts = String(line).trim().split(",");
  if (parts.length < 28 || parts[0] === "date") return null;
  const draw = { date: parts[0] };
  PRIZE_KEYS.forEach((key, i) => {
    draw[key] = Number(parts[i + 1]);
  });
  return draw;
}

function parseCsv(text) {
  return String(text)
    .split(/\r?\n/)
    .map(parseCsvLine)
    .filter(Boolean);
}

function mergeDraws(base, extra) {
  const map = new Map();
  base.concat(extra).forEach((draw) => {
    map.set(dateKey(draw), draw);
  });
  return Array.from(map.values()).sort((a, b) => dateKey(a).localeCompare(dateKey(b)));
}

async function fetchText(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Không tải được " + url);
  return res.text();
}

async function loadData() {
  const history = parseCsv(await fetchText(HISTORY_CSV));
  let latestLocal = [];
  try {
    latestLocal = parseCsv(await fetchText(LOCAL_LATEST_CSV));
  } catch (e) {}

  draws = mergeDraws(history, latestLocal);

  const today = todayVN();
  const hasToday = draws.some((d) => dateKey(d) === today);
  if (!hasToday) {
    try {
      const remote = parseCsv(await fetchText(GITHUB_LATEST_CSV + "?t=" + Date.now()));
      draws = mergeDraws(draws, remote);
    } catch (e) {}
  }

  if (!draws.length) throw new Error("Không có dữ liệu");

  const picker = document.getElementById("date-picker");
  picker.min = dateKey(draws[0]);
  picker.max = dateKey(draws[draws.length - 1]);
  picker.addEventListener("change", () => {
    if (findDrawByDate(picker.value)) renderKetQua(picker.value);
    else picker.value = dateKey(draws[draws.length - 1]);
  });
  renderKetQua(dateKey(draws[draws.length - 1]));
  renderThongKe();
}

bindTabs();
bindThongKe();
bindBacktest();
loadData().catch(() => {
  document.getElementById("result-date").textContent = "Không tải được dữ liệu";
});
