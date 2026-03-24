// ── Friends data ──────────────────────────────────────────────
const friends = [
  { id: 1,  name: "田中 太郎",   status: "今日もよろしく！",        online: true,  color: "#06c755", initial: "田" },
  { id: 2,  name: "佐藤 花子",   status: "カフェ巡り中 ☕",          online: true,  color: "#ff6b6b", initial: "佐" },
  { id: 3,  name: "鈴木 一郎",   status: "仕事頑張ります",           online: false, color: "#4ecdc4", initial: "鈴" },
  { id: 4,  name: "高橋 美咲",   status: "週末は旅行！🗾",            online: true,  color: "#a855f7", initial: "高" },
  { id: 5,  name: "伊藤 健太",   status: "ゲーム配信中 🎮",           online: true,  color: "#f97316", initial: "伊" },
  { id: 6,  name: "渡辺 さくら", status: "読書タイム📚",              online: false, color: "#ec4899", initial: "渡" },
  { id: 7,  name: "山本 拓也",   status: "ランニング完了 🏃",         online: false, color: "#3b82f6", initial: "山" },
  { id: 8,  name: "中村 あい",   status: "ねむい…",                   online: true,  color: "#eab308", initial: "中" },
  { id: 9,  name: "小林 翔",     status: "新曲制作中 🎵",             online: false, color: "#14b8a6", initial: "小" },
  { id: 10, name: "加藤 里奈",   status: "ありがとう！",              online: true,  color: "#f43f5e", initial: "加" },
  { id: 11, name: "吉田 誠",     status: "お疲れさまでした",          online: false, color: "#6366f1", initial: "吉" },
  { id: 12, name: "山田 奈々",   status: "料理研究中 🍳",             online: true,  color: "#10b981", initial: "山" },
  { id: 13, name: "松本 大輔",   status: "山登り計画中 🏔️",           online: false, color: "#0ea5e9", initial: "松" },
  { id: 14, name: "井上 ゆき",   status: "明日も元気！",              online: true,  color: "#d946ef", initial: "井" },
  { id: 15, name: "木村 涼太",   status: "スタバでリモートワーク",    online: false, color: "#f59e0b", initial: "木" },
];

// ── State ──────────────────────────────────────────────────────
let query = "";

// ── DOM refs ───────────────────────────────────────────────────
const searchInput  = document.getElementById("searchInput");
const clearBtn     = document.getElementById("clearBtn");
const friendsList  = document.getElementById("friendsList");
const emptyState   = document.getElementById("emptyState");
const emptyKeyword = document.getElementById("emptyKeyword");

// ── Helpers ────────────────────────────────────────────────────
function normalize(str) {
  return str.normalize("NFKC").toLowerCase();
}

function highlight(text, q) {
  if (!q) return escapeHtml(text);
  const escaped = escapeHtml(text);
  const escapedQ = escapeHtml(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return escaped.replace(new RegExp(`(${escapedQ})`, "gi"), "<mark>$1</mark>");
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Render ─────────────────────────────────────────────────────
function render() {
  const q = normalize(query.trim());
  const filtered = friends.filter(f => normalize(f.name).includes(q));

  friendsList.innerHTML = "";

  if (filtered.length === 0) {
    emptyState.classList.remove("hidden");
    emptyKeyword.textContent = query.trim();
    return;
  }

  emptyState.classList.add("hidden");

  // Group: online first when not searching
  const groups = q
    ? [{ label: `検索結果 ${filtered.length}件`, items: filtered }]
    : [
        { label: `オンライン ${filtered.filter(f => f.online).length}人`, items: filtered.filter(f => f.online) },
        { label: `オフライン ${filtered.filter(f => !f.online).length}人`, items: filtered.filter(f => !f.online) },
      ].filter(g => g.items.length > 0);

  groups.forEach(group => {
    // Section header
    const header = document.createElement("div");
    header.className = "section-header";
    header.textContent = group.label;
    friendsList.appendChild(header);

    // Items
    group.items.forEach(friend => {
      const item = document.createElement("div");
      item.className = "friend-item";
      item.setAttribute("role", "button");
      item.setAttribute("tabindex", "0");
      item.setAttribute("aria-label", friend.name);

      item.innerHTML = `
        <div class="avatar" style="background:${friend.color}">
          <span>${friend.initial}</span>
          ${friend.online ? '<span class="online-badge"></span>' : ""}
        </div>
        <div class="friend-info">
          <div class="friend-name">${highlight(friend.name, query.trim())}</div>
          <div class="friend-status">${escapeHtml(friend.status)}</div>
        </div>
        <div class="friend-actions">
          <button class="action-btn" title="トーク" data-id="${friend.id}">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </button>
        </div>
      `;

      // Keyboard support
      item.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") item.click();
      });

      friendsList.appendChild(item);
    });
  });
}

// ── Events ─────────────────────────────────────────────────────
searchInput.addEventListener("input", () => {
  query = searchInput.value;
  clearBtn.classList.toggle("visible", query.length > 0);
  render();
});

clearBtn.addEventListener("click", () => {
  query = "";
  searchInput.value = "";
  searchInput.focus();
  clearBtn.classList.remove("visible");
  render();
});

// ── Init ───────────────────────────────────────────────────────
render();
