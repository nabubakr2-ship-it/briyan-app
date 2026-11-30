const STORAGE_KEY = "completedWorks";

function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function formatNum(n) {
  const v = parseFloat(n) || 0;
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
}

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("ckb-u-nu-latn", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  }[c]));
}

function agreementInfo(r) {
  if (r.jobType === "شکان") {
    return r.price ? ` — بڕی پارە (${r.price})` : "";
  }
  if (!r.agreementType) return "";
  if (r.agreementType === "مەتر تووڵ و مرەبەح") {
    return ` — ${r.agreementType} (کۆی پارە: ${r.grandTotal || "-"})`;
  }
  return ` — ${r.agreementType}${r.total ? ` (کۆی پارە: ${r.total})` : r.price ? ` (${r.price})` : ""}`;
}

function locLinkHtml(r) {
  if (r.lat != null && r.lng != null) {
    return `<a class="loc-link" href="https://www.google.com/maps?q=${r.lat},${r.lng}" target="_blank" rel="noopener">🗺 گۆگڵ ماپ</a>`;
  }
  if (r.address) {
    return `<a class="loc-link" href="https://www.google.com/maps?q=${encodeURIComponent(r.address)}" target="_blank" rel="noopener">🗺 گۆگڵ ماپ</a>`;
  }
  return "";
}

function infoRow(k, v) {
  return v ? `<div class="info-row"><span>${k}</span><span>${escapeHtml(String(v))}</span></div>` : "";
}

function num(v) {
  return parseFloat(v) || 0;
}

function iqdAmt(r) {
  if (r.totalIqd !== undefined && r.totalIqd !== "" && r.totalIqd !== null) {
    return num(r.totalIqd);
  }
  const raw = num(r.grandTotal || r.total);
  if (r.jobType !== "محالەجە") return raw;
  const rate = num(r.dollarRate) || num(localStorage.getItem("lastDollarRate"));
  return rate ? raw * rate : raw;
}

function loadWorkerEntries() {
  try {
    return JSON.parse(localStorage.getItem("workerEntries")) || [];
  } catch {
    return [];
  }
}

function loadMyExpenses() {
  try {
    return JSON.parse(localStorage.getItem("myExpenses")) || [];
  } catch {
    return [];
  }
}

function openInfo(r) {
  const h = r.history || {};
  const v = h.viewing || {};
  const p = h.promise || {};
  const s = h.started || {};
  let html = "";
  html += `<h3 class="info-section">زانیارییەکان</h3>`;
  html += infoRow("ناوی خاوەن ماڵ", r.ownerName);
  html += infoRow("ژمارە مۆبایل", r.mobile);
  html += infoRow("جۆری ئیش", r.jobType);
  html += infoRow("جۆری پارەدان", r.paymentType);
  if (r.lat != null || r.address) {
    const hasCoords = r.lat != null && r.lng != null;
    const q = hasCoords ? `${r.lat},${r.lng}` : encodeURIComponent(r.address);
    html += `<div class="info-row"><span>شوێن</span><span><a class="loc-link" href="https://www.google.com/maps?q=${q}" target="_blank" rel="noopener">🗺 گۆگڵ ماپ</a>${r.address ? " — " + escapeHtml(r.address) : ""}</span></div>`;
  }
  html += `<h3 class="info-section">بەروارەکان</h3>`;
  html += infoRow("بەرواری تەماشاکردن", v.viewDate ? formatDate(v.viewDate) : "");
  html += infoRow("بەرواری بەڵێن", p.promiseDate ? formatDate(p.promiseDate) : "");
  html += infoRow("بەرواری دەستپێکردن", s.startDate ? formatDate(s.startDate) : "");
  html += infoRow("بەرواری تەواوکردن", r.completeDate ? formatDate(r.completeDate) : "");
  html += `<h3 class="info-section">ڕێک کەوتن و نرخ</h3>`;
  html += infoRow("جۆری ڕێک کەوتن", r.agreementType);
  html += infoRow("نرخ", r.price);
  html += infoRow("بڕی مەتر", r.meter);
  html += infoRow("کۆی پارە", r.total);
  html += infoRow("نرخی تووڵ", r.priceWool);
  html += infoRow("نرخی مرەبەح", r.priceMarble);
  html += infoRow("بڕی مەتر تووڵ", r.meterWool);
  html += infoRow("بڕی مەتر مرەبەح", r.meterMarble);
  html += infoRow("کۆی پارە تووڵ", r.totalWool);
  html += infoRow("کۆی پارە مرەبەح", r.totalMarble);
  html += infoRow("کۆی پارە گشتی", r.grandTotal);
  const items = s.items || [];
  if (items.length) {
    html += `<h3 class="info-section">خەرجی / مەسرەف</h3>`;
    items.forEach((it) => {
      html += `<div class="info-row"><span>${escapeHtml(it.type)}</span><span>${escapeHtml(String(it.amount))}</span></div>`;
    });
  }

  const entries = loadWorkerEntries().filter(
    (e) => e.ownerMobile === r.mobile || (r.ownerName && e.ownerName === r.ownerName)
  );
  const workerRate = entries.reduce((sum, e) => sum + num(e.dailyRate), 0);
  const workerExp = entries.reduce(
    (sum, e) => sum + (e.items || []).reduce((x, it) => x + num(it.amount), 0),
    0
  );
  const expAll = items.reduce((sum, it) => sum + num(it.amount), 0) + workerExp;

  if (entries.length) {
    html += `<h3 class="info-section">زانیاری کرێکار</h3><table class="summary-table"><thead><tr>
      <th>کرێکار</th><th>بەروار</th><th>ڕۆژانە</th><th>مەسروفات</th><th>کۆی پارە</th>
    </tr></thead><tbody>`;
    entries.slice().reverse().forEach((e) => {
      const wExp = (e.items || []).reduce((x, it) => x + num(it.amount), 0);
      const itemNames = (e.items || [])
        .map((it) => [it.type, it.amount].filter(Boolean).join(": "))
        .filter(Boolean)
        .join("، ");
      const rate = num(e.dailyRate);
      html += `<tr>
        <td>${escapeHtml(e.workerName || "—")}${e.archived ? " (ئەرشیف)" : ""}</td>
        <td>${formatDate(e.entryDate)}</td>
        <td>${formatNum(rate)}</td>
        <td>${escapeHtml(itemNames || "—")}</td>
        <td>${formatNum(rate + wExp)}</td>
      </tr>`;
    });
    html += "</tbody></table>";
  }

  html += `<h3 class="info-section">کۆی گشتی</h3>`;
  html += infoRow("کۆی کرێکاری ئەم ئیشە", `${formatNum(workerRate)} د.ع`);
  html += infoRow("کۆی مەسروفاتی ئەم ئیشە", `${formatNum(expAll)} د.ع`);
  html += infoRow("کۆی گشتی", `${formatNum(workerRate + expAll)} د.ع`);

  const jobTotal = iqdAmt(r);
  const paidAmt =
    (r.installmentsPaid || []).reduce((sum, p) => sum + num(p.amount), 0) +
    (r.debtPayments || []).reduce((sum, p) => sum + num(p.amount), 0) +
    (r.cashPayments || []).reduce((sum, p) => sum + num(p.amount), 0);
  html += `<h3 class="info-section">پارە</h3>`;
  html += infoRow("جۆری پارەدان", r.paymentType);
  html += infoRow("کۆی پارە", `${formatNum(jobTotal)} د.ع`);
  html += infoRow("وەرگیراو", `${formatNum(paidAmt)} د.ع`);
  html += infoRow("ماوە", `${formatNum(Math.max(0, jobTotal - paidAmt))} د.ع`);

  const myExp = loadMyExpenses()
    .filter((e) => e.ownerMobile === r.mobile)
    .reduce((sum, e) => sum + (e.items || []).reduce((x, it) => x + num(it.amount), 0), 0);
  const expenseAll = items.reduce((sum, it) => sum + num(it.amount), 0) + myExp;
  const workerMoney = workerRate + workerExp;
  const profit = jobTotal - expenseAll - workerMoney;
  html += `<h3 class="info-section">کۆی قازانج</h3>`;
  html += infoRow("کۆی پارەی خاوەن ماڵ", `${formatNum(jobTotal)} د.ع`);
  html += infoRow("کۆی مەسروفات", `${formatNum(expenseAll)} د.ع`);
  html += infoRow("کۆی پارەی کرێکار", `${formatNum(workerMoney)} د.ع`);
  html += infoRow("کۆی قازانج", `${formatNum(profit)} د.ع`);

  document.getElementById("infoBody").innerHTML = html;
  document.getElementById("infoModal").hidden = false;
}

let currentPay = "";
let searchText = "";

function matchesSearch(r) {
  if (!searchText) return true;
  const q = searchText.toLowerCase();
  return [r.ownerName, r.mobile, r.jobType, r.address, formatDate(r.completeDate)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(q);
}

function render() {
  const records = loadRecords()
    .filter((r) => r.archived && (!currentPay || r.paymentType === currentPay) && matchesSearch(r))
    .slice()
    .reverse();
  const list = document.getElementById("recordsList");
  const emptyMsg = document.getElementById("emptyMsg");
  list.innerHTML = "";

  if (records.length === 0) {
    emptyMsg.style.display = "block";
    return;
  }
  emptyMsg.style.display = "none";

  records.forEach((r) => {
    const li = document.createElement("li");
    li.className = "record-item";
    li.innerHTML = `
      <div class="record-main">
        <strong>${escapeHtml(r.ownerName)}</strong>
        <span class="record-meta">${escapeHtml(r.jobType)} — ${formatDate(r.completeDate)}${escapeHtml(agreementInfo(r))}${r.address ? " — " + escapeHtml(r.address) : ""}</span>
      </div>
      <div class="record-side">
        <span class="record-mobile">${formatNum(r.grandTotal || r.total)}</span>
        ${locLinkHtml(r)}
        <button class="record-del" title="ڕەشکردنەوە">&times;</button>
      </div>
      <div class="record-actions">
        <button class="btn-info">زانیاری خاوەن ماڵ</button>
        <button class="btn-back">گەڕانەوە بۆ فۆڕمی پێشوو</button>
      </div>
    `;
    li.querySelector(".record-del").addEventListener("click", () => {
      const all = loadRecords();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all.filter((x) => x.id !== r.id)));
      render();
    });
    li.querySelector(".btn-info").addEventListener("click", () => openInfo(r));
    li.querySelector(".btn-back").addEventListener("click", () => {
      const all = loadRecords();
      const target = all.find((x) => x.id === r.id);
      if (target) {
        target.archived = false;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
        render();
      }
    });
    list.appendChild(li);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const backBtn = document.getElementById("backBtn");
  if (backBtn) backBtn.addEventListener("click", () => (window.location.href = "index.html"));

  document.querySelectorAll(".pay-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentPay = currentPay === btn.dataset.pay ? "" : btn.dataset.pay;
      document.getElementById("listTitle").textContent = currentPay
        ? `ئەرشیفی ${currentPay}`
        : "هەموو تۆمارەکان";
      render();
    });
  });

  const searchBox = document.getElementById("searchBox");
  if (searchBox) {
    searchBox.addEventListener("input", () => {
      searchText = searchBox.value.trim();
      render();
    });
  }

  const modal = document.getElementById("infoModal");
  document.getElementById("infoClose").addEventListener("click", () => {
    modal.hidden = true;
  });
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.hidden = true;
  });

  render();
});
