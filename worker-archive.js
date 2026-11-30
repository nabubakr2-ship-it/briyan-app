const STORAGE_KEY = "workerEntries";

function loadJSON(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

function formatNum(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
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

let searchText = "";
let archiveMode = "day";

function recordKind(r) {
  if (r.kind) return r.kind;
  if (r.fuel) return "fuel";
  const hasItems = (r.items || []).length > 0;
  const hasRate = (parseFloat(r.dailyRate) || 0) > 0 || (r.dailyStatus && r.dailyStatus !== "بەنزین");
  return hasItems && !hasRate ? "exp" : "day";
}

function matchesSearch(r, q) {
  if (!q) return true;
  const exp = (r.items || []).map((it) => [it.type, it.amount].filter(Boolean).join(" ")).join(" ");
  const hay = [
    r.workerName,
    r.ownerName,
    r.dailyStatus,
    r.jobType,
    exp,
    formatDate(r.entryDate),
  ].filter(Boolean).join(" ").toLowerCase();
  return hay.includes(q.toLowerCase());
}

function renderRecords() {
  const records = loadJSON(STORAGE_KEY).filter(
    (r) => r.archived && recordKind(r) === archiveMode && matchesSearch(r, searchText)
  );
  const list = document.getElementById("recordsList");
  const emptyMsg = document.getElementById("emptyMsg");
  list.innerHTML = "";

  const labelEl = document.getElementById("arcTotalLabel");
  if (labelEl) {
    labelEl.textContent =
      archiveMode === "fuel" ? "کۆی گشتی بەنزین" : archiveMode === "exp" ? "کۆی گشتی مەسروف" : "کۆی گشتی ڕۆژانە";
  }
  const totalEl = document.getElementById("arcTotal");
  if (totalEl) totalEl.textContent = "0 د.ع";

  if (!records.length) {
    emptyMsg.style.display = "block";
    return;
  }
  emptyMsg.style.display = "none";

  let grand = 0;
  records.slice().reverse().forEach((r) => {
    const rate = parseFloat(r.dailyRate) || 0;
    const exp = (r.items || []).reduce((s, it) => s + (parseFloat(it.amount) || 0), 0);
    const itemsText = (r.items || [])
      .map((it) => [it.type, it.amount].filter(Boolean).join(": "))
      .filter(Boolean)
      .join("، ");
    grand += rate + exp;
    const li = document.createElement("li");
    li.className = "record-item";
    li.innerHTML = `
      <div class="record-main">
        <strong>${escapeHtml(r.workerName || "—")}</strong>
        <span class="record-meta">${escapeHtml(r.ownerName || "—")}${r.dailyStatus ? " — " + escapeHtml(r.dailyStatus) : ""}${r.jobType ? " — " + escapeHtml(r.jobType) : ""}${itemsText ? " — " + escapeHtml(itemsText) : ""}</span>
        <span class="record-meta">کۆی: <strong>${formatNum(rate + exp)} د.ع</strong></span>
      </div>
      <div class="record-side">
        <span class="record-mobile">${formatDate(r.entryDate)}</span>
        <button type="button" class="btn-back btn-mini" data-id="${r.id}">گەڕانەوە</button>
        <button class="record-del" title="ڕەشکردنەوە">&times;</button>
      </div>
    `;
    li.querySelector(".btn-back").addEventListener("click", (e) => {
      const all = loadJSON(STORAGE_KEY);
      const rec = all.find((x) => x.id === Number(e.target.dataset.id));
      if (rec) {
        rec.archived = false;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
        renderRecords();
      }
    });
    li.querySelector(".record-del").addEventListener("click", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(loadJSON(STORAGE_KEY).filter((x) => x.id !== r.id))
      );
      renderRecords();
    });
    list.appendChild(li);
  });

  if (totalEl) totalEl.textContent = `${formatNum(grand)} د.ع`;
}

document.addEventListener("DOMContentLoaded", () => {
  const backBtn = document.getElementById("backBtn");
  if (backBtn) backBtn.addEventListener("click", () => (window.location.href = "index.html"));

  const tabDay = document.getElementById("arcTabDay");
  const tabExp = document.getElementById("arcTabExp");
  const tabFuel = document.getElementById("arcTabFuel");
  const setMode = (mode) => {
    archiveMode = mode;
    tabDay.classList.toggle("active", mode === "day");
    tabExp.classList.toggle("active", mode === "exp");
    tabFuel.classList.toggle("active", mode === "fuel");
    renderRecords();
  };
  tabDay.addEventListener("click", () => setMode("day"));
  tabExp.addEventListener("click", () => setMode("exp"));
  tabFuel.addEventListener("click", () => setMode("fuel"));

  document.getElementById("arcTotalBtn").addEventListener("click", () => {
    const sums = { day: 0, exp: 0, fuel: 0 };
    loadJSON(STORAGE_KEY)
      .filter((r) => r.archived)
      .forEach((r) => {
        const k = recordKind(r);
        if (!(k in sums)) return;
        const rate = parseFloat(r.dailyRate) || 0;
        const ex = (r.items || []).reduce((x, it) => x + (parseFloat(it.amount) || 0), 0);
        sums[k] += rate + ex;
      });
    const grand = sums.day + sums.exp + sums.fuel;
    document.getElementById("totalBody").innerHTML = `
      <div class="info-row"><span>کۆی گشتی ڕۆژانە</span><span>${formatNum(sums.day)} د.ع</span></div>
      <div class="info-row"><span>کۆی گشتی مەسروف</span><span>${formatNum(sums.exp)} د.ع</span></div>
      <div class="info-row"><span>کۆی گشتی بەنزین</span><span>${formatNum(sums.fuel)} د.ع</span></div>
      <div class="info-row total-row"><span>کۆی گشتی هەموویان</span><span>${formatNum(grand)} د.ع</span></div>`;
    document.getElementById("totalModal").hidden = false;
  });

  const totalModal = document.getElementById("totalModal");
  document.getElementById("totalClose").addEventListener("click", () => {
    totalModal.hidden = true;
  });
  totalModal.addEventListener("click", (e) => {
    if (e.target === totalModal) totalModal.hidden = true;
  });

  const searchBox = document.getElementById("searchBox");
  if (searchBox) {
    searchBox.addEventListener("input", () => {
      searchText = searchBox.value.trim();
      renderRecords();
    });
  }

  renderRecords();
});
