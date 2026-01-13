// ===== Places Data (โหลดจาก places.js) =====

// ===== UI State =====
let activeFilter = "ทั้งหมด";
let searchText = "";

const PLAN_KEY = "surin_plan_v1";

const $ = (sel) => document.querySelector(sel);

function uniq(arr){ return [...new Set(arr)]; }
function detailUrl(id){ return `detail.html?id=${encodeURIComponent(id)}`; }

function loadPlan(){
  try{
    const raw = localStorage.getItem(PLAN_KEY);
    const ids = raw ? JSON.parse(raw) : [];
    return Array.isArray(ids) ? ids : [];
  }catch{
    return [];
  }
}

function savePlan(ids){
  localStorage.setItem(PLAN_KEY, JSON.stringify(ids));
}

function addToPlan(id){
  const ids = loadPlan();
  if (ids.includes(id)) return;
  ids.push(id);
  savePlan(ids);
  renderPlan();
}

function removeFromPlan(id){
  const ids = loadPlan().filter(x => x !== id);
  savePlan(ids);
  renderPlan();
}

function matchPlace(p){
  const filterOk = activeFilter === "ทั้งหมด" || p.category === activeFilter;
  if (!filterOk) return false;

  const s = searchText.trim().toLowerCase();
  if (!s) return true;

  const hay = `${p.name} ${p.area} ${p.category} ${p.tags.join(" ")} ${p.desc}`.toLowerCase();
  return hay.includes(s);
}

function renderFilters(){
  const cats = ["ทั้งหมด", ...uniq(PLACES.map(p => p.category))];
  const bar = $("#filterBar");

  bar.innerHTML = cats.map(c => {
    const active = c === activeFilter ? "active" : "";
    return `<button class="filter-chip ${active}" data-filter="${c}">${c}</button>`;
  }).join("");

  bar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    activeFilter = btn.dataset.filter;
    renderFilters();
    renderPlaces();
  }, { once: true }); // ป้องกัน bind ซ้ำ
}

function placeCard(p){
  const tags = p.tags.slice(0, 3).map(t => `<span class="tag">${t}</span>`).join("");
  return `
    <div class="place-card" data-id="${p.id}" role="link" tabindex="0" aria-label="ดูรายละเอียด ${p.name}">
      <img src="${p.img}" alt="${p.name}">
      <div class="card-content">
        <h5>${p.name}</h5>
        <div class="place-meta">${p.category} • ${p.area}</div>
        <p class="place-desc">${p.desc}</p>
        <div class="place-tags">${tags}</div>
        <div class="place-actions">
          <a class="btn-map" href="${p.map}" target="_blank" rel="noreferrer">แผนที่</a>
          <button class="btn-add" data-add="${p.id}">เพิ่มเข้าแพลน</button>
        </div>
      </div>
    </div>
  `;
}

function renderPlaces(){
  const grid = $("#placesGrid");
  const items = PLACES.filter(matchPlace);

  if (!items.length){
    grid.innerHTML = `
      <div class="place-card" style="grid-column:1/-1;">
        <div class="card-content">
          <h5>ไม่พบผลลัพธ์</h5>
          <p class="place-desc">ลองพิมพ์คำค้นอื่น หรือเลือกหมวด “ทั้งหมด”</p>
        </div>
      </div>
    `;
    return;
  }

  grid.innerHTML = items.map(placeCard).join("");

  grid.onclick = (e) => {
    const btn = e.target.closest("[data-add]");
    if (btn){
      addToPlan(btn.dataset.add);
      document.querySelector("#planner")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (e.target.closest(".place-actions")) return;
    const card = e.target.closest(".place-card");
    if (!card || !card.dataset.id) return;
    window.location.href = detailUrl(card.dataset.id);
  };

  grid.onkeydown = (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest(".place-actions")) return;
    const card = e.target.closest(".place-card");
    if (!card || !card.dataset.id) return;
    e.preventDefault();
    window.location.href = detailUrl(card.dataset.id);
  };
}

function renderPlan(){
  const list = $("#planList");
  if (!list) return; // ป้องกัน null error ถ้า element ไม่มี
  
  const ids = loadPlan();
  const places = ids.map(id => PLACES.find(p => p.id === id)).filter(Boolean);

  if (!places.length){
    list.innerHTML = `<li class="plan-item">ยังไม่มีรายการในแพลน — ไปกด "เพิ่มเข้าแพลน" ที่การ์ดด้านบน</li>`;
    return;
  }

  list.innerHTML = places.map((p, idx) => `
    <li class="plan-item">
      <div class="row">
        <div>
          <b>${idx+1}. ${p.name}</b><br/>
          <small>${p.category} • ${p.area}</small>
        </div>
        <button data-del="${p.id}" title="ลบ">🗑️</button>
      </div>
    </li>
  `).join("");

  list.onclick = (e) => {
    const del = e.target.closest("[data-del]");
    if (!del) return;
    removeFromPlan(del.dataset.del);
  };
}

function copyPlan(){
  const ids = loadPlan();
  const places = ids.map(id => PLACES.find(p => p.id === id)).filter(Boolean);
  if (!places.length) return alert("ยังไม่มีรายการในแพลน");

  const text = places.map((p, i) => `${i+1}. ${p.name} (${p.area}) — ${p.map}`).join("\n");
  const full = `แพลนเที่ยวสุรินทร์ 1 วัน\n\n${text}\n\n*เช็กเวลาเปิด-ปิด/ประกาศล่าสุดก่อนเดินทาง`;
  navigator.clipboard.writeText(full).then(() => {
    alert("คัดลอกแพลนแล้ว ✅");
  }).catch(() => {
    prompt("คัดลอกข้อความนี้:", full);
  });
}

function clearPlan(){
  if (!confirm("ล้างแพลนทั้งหมด?")) return;
  savePlan([]);
  renderPlan();
}

/* Reveal on scroll (แทน AOS) */
function initReveal(){
  const els = document.querySelectorAll("[data-reveal]");
  const io = new IntersectionObserver((entries) => {
    entries.forEach(ent => {
      if (ent.isIntersecting){
        ent.target.classList.add("in");
        io.unobserve(ent.target);
      }
    });
  }, { threshold: 0.12 });

  els.forEach(el => io.observe(el));
}

function initSearch(){
  $("#searchInput").addEventListener("input", (e) => {
    searchText = e.target.value || "";
    renderPlaces();
  });
}

function initPlannerButtons(){
  const copyBtn = $("#copyPlanBtn");
  const clearBtn = $("#clearPlanBtn");
  if (copyBtn) copyBtn.addEventListener("click", copyPlan);
  if (clearBtn) clearBtn.addEventListener("click", clearPlan);
}

(function init(){
  renderFilters();
  initSearch();
  initPlannerButtons();

  renderPlaces();
  renderPlan();
  initReveal();
})();
