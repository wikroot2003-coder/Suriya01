const $ = (sel) => document.querySelector(sel);

let currentPlace = null;

function loadPlan(){
  try{
    const raw = localStorage.getItem("surin_plan_v1");
    const ids = raw ? JSON.parse(raw) : [];
    return Array.isArray(ids) ? ids : [];
  }catch{
    return [];
  }
}

function savePlan(ids){
  localStorage.setItem("surin_plan_v1", JSON.stringify(ids));
}

function addToPlan(id){
  const ids = loadPlan();
  if (ids.includes(id)) return;
  ids.push(id);
  savePlan(ids);
  updateAddBtn();
}

function updateAddBtn(){
  const btn = $("#detailAddBtn");
  if (!btn || !currentPlace) return;
  const added = loadPlan().includes(currentPlace.id);
  btn.disabled = added;
  btn.textContent = added ? "เพิ่มแล้ว ✓" : "เพิ่มเข้าแพลน";
  btn.classList.toggle("is-added", added);
}

function getGallery(place){
  const gallery = Array.isArray(place.gallery) ? place.gallery.slice(0, 4) : [];
  if (!gallery.length && place.img) gallery.push(place.img);
  while (gallery.length < 4) gallery.push(place.img || "");
  return gallery;
}

function showNotFound(){
  $("#detailContent")?.setAttribute("hidden", "");
  $("#detailNotFound")?.removeAttribute("hidden");
  document.title = "ไม่พบสถานที่ | Surin Travel";
}

function renderDetail(){
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const place = PLACES.find(p => p.id === id);
  if (!place) return showNotFound();

  currentPlace = place;

  document.title = `${place.name} | Surin Travel`;

  const gallery = getGallery(place);
  const images = [
    $("#detailImage1"),
    $("#detailImage2"),
    $("#detailImage3"),
    $("#detailImage4")
  ];
  images.forEach((img, idx) => {
    if (!img) return;
    img.src = gallery[idx];
    img.alt = `${place.name} รูปที่ ${idx + 1}`;
  });

  $("#detailTitle").textContent = place.name;
  $("#detailMeta").textContent = `${place.category} • ${place.area}`;
  $("#detailDesc").textContent = place.desc;
  $("#detailTags").innerHTML = place.tags.map(t => `<span class="tag">${t}</span>`).join("");
  $("#detailMap").href = place.map;
  
  updateAddBtn();
  
  const btn = $("#detailAddBtn");
  if (btn){
    btn.addEventListener("click", () => {
      addToPlan(place.id);
      document.querySelector("#planner")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
}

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

(function init(){
  renderDetail();
  initReveal();
})();
