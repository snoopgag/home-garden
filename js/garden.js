/* =====================================================================
   Home Garden — growing log, care jobs, garden map and location picker
   ===================================================================== */

const MAP_KEY = "homegarden.map.v1";
const STATUS = {
  growing: { icon: "🌱", label: "Sprouted & growing" },
  poor:    { icon: "😟", label: "Not doing well" },
  failed:  { icon: "✖️", label: "Failed" },
  finished:{ icon: "🏁", label: "Finished & cleared" }
};
let CARE_TASKS = [];
Object.assign(UI, { placing: null, pinSel: null, locResults: [], locBusy: "", locErr: "" });

/* ------------------------- state & location ------------------------- */
if (!S.log) S.log = {};
if (!S.pins) S.pins = [];
const FIRST_RUN = !localStorage.getItem(STORE_KEY);
applyLocation(S.location);

/* --------------------------- care tasks ----------------------------- */
const _recompute = recompute;
recompute = function () {
  _recompute();
  CARE_TASKS = careTasks();
};
function firstSaturday(y, m) { const d = D.make(y, m, 1); return D.add(d, (6 - d.getUTCDay() + 7) % 7); }
function careTasks() {
  const start = startDate(S), end = D.add(start, S.horizon);
  const out = [];
  PLAN.forEach(p => {
    const c = p.crop;
    if (!c.care || !c.care.length) return;
    for (let d = D.make(D.year(start), D.month(start), 1); d < end; d = D.firstOfNextMonth(d)) {
      const m = D.month(d), mid = D.add(d, 14);
      const growing = c.mode === "perennial"
        ? p.batches.some(b => !b.skipped && b.date <= mid) || p.batches.length === 0
        : p.batches.some(b => !b.skipped && !b.noMature && (b.transplant || b.date) <= mid && (c.mode === "store" ? D.add(b.hStart, c.span) : b.hEnd) >= d);
      if (!growing) continue;
      c.care.forEach(([ms, text, how], i) => {
        if (!ms.includes(m)) return;
        let date = firstSaturday(D.year(d), m);
        if (date < start) date = start;
        out.push({ type: "care", crop: c, date, text, how, key: `${c.id}|care|${D.iso(d).slice(0, 7)}|${i}` });
      });
    }
  });
  return out.sort((a, b) => a.date - b.date);
}

/* ---------------------------- growing log --------------------------- */
function isPlanted(b) { return !!(S.done[b.key + "|sow"] || S.done[b.key + "|plant"]); }
function logOf(key) { return S.log[key] || (S.log[key] = { status: null, notes: [] }); }

function growLog(b, c) {
  const lg = S.log[b.key] || { status: null, notes: [] };
  const verb = c.window === "plant" || c.mode === "perennial" ? "Planted" : "Sown";
  const pinned = S.pins.some(p => p.key === b.key);
  return `<div class="grow-log">
    <div class="gl-h">✅ ${verb} ${D.fmt(b.date)} · how is it doing?</div>
    <div class="gl-status">${Object.entries(STATUS).map(([k, s]) =>
      `<button class="st ${lg.status === k ? "on" : ""}" data-act="set-status" data-key="${esc(b.key)}" data-s="${k}" aria-pressed="${lg.status === k}">${s.icon} ${s.label}</button>`).join("")}</div>
    ${lg.status === "failed" ? `<p class="mv-note warn">Sorry! Re-sow soon if the window is still open, or skip this one in the planner.</p>` : ""}
    ${lg.notes.length ? `<ul class="gl-notes">${lg.notes.map((n, i) => `<li><span class="muted">${D.fmt(D.parse(n.d))}</span> ${esc(n.t)} <button class="linkish small" data-act="del-note" data-key="${esc(b.key)}" data-i="${i}" aria-label="Delete note">✕</button></li>`).join("")}</ul>` : ""}
    <form class="gl-form" data-form="note" data-key="${esc(b.key)}">
      <input name="t" maxlength="200" placeholder="Add a note, e.g. ‘slugs got some’ or ‘first leaves up’" aria-label="Note">
      <button class="btn small" type="submit">Add note</button>
    </form>
    <div class="gl-foot"><a href="#garden" data-act="go-pin" data-key="${esc(b.key)}" data-id="${c.id}">📍 ${pinned ? "See it on my garden map" : "Mark where it's planted"}</a></div>
  </div>`;
}

/* ---------------------------- garden view --------------------------- */
function inGround() {
  const t = D.today(), rows = [];
  PLAN.forEach(p => p.batches.forEach(b => {
    if (!isPlanted(b)) return;
    const c = p.crop, lg = S.log[b.key];
    const ends = c.mode === "perennial" ? null : c.mode === "store" ? D.add(b.hStart, c.span) : b.hEnd;
    const over = (ends && D.add(ends, 21) < t) || (lg && lg.status === "finished");
    rows.push({ b, c, lg, over, ends });
  }));
  return rows.sort((a, b) => a.over - b.over || b.b.date - a.b.date);
}

function viewGarden() {
  const rows = inGround();
  const live = rows.filter(r => !r.over), past = rows.filter(r => r.over);
  const waiting = TASKS.filter(k => (k.type === "sow" || k.type === "plant") && !S.done[k.key] && k.date <= D.today()).length;
  const img = localStorage.getItem(MAP_KEY);
  const pinOpts = [
    ...live.map(r => `<option value="b:${esc(r.b.key)}">${r.c.emoji} ${esc(r.c.name)} (${D.fmt(r.b.date)})</option>`),
    `<optgroup label="Any crop">${CROPS.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="c:${c.id}">${c.emoji} ${esc(c.name)}</option>`).join("")}</optgroup>`
  ].join("");
  return `
  <section class="page-h">
    <h1>My garden</h1>
    <p class="lede">What's in the ground, how it's doing, and where it is. Tick off a sowing in the planting calendar and it appears here.</p>
  </section>
  <div class="garden-grid">
    <section class="card map-card">
      <div class="card-h"><h2>Garden map</h2><span class="muted">${img ? "drag pins to move them · click a pin for options" : "upload a photo or a simple drawing"}</span></div>
      ${img ? `
        <div class="map-tools">
          <label class="pin-pick">Add a pin for
            <select data-change="pin-target"><option value="">choose a plant…</option>${pinOpts}</select></label>
          ${UI.placing ? `<span class="placing-hint">👆 Now click on the map where it's planted. <button class="linkish small" data-act="cancel-place">cancel</button></span>` : ""}
        </div>
        <div class="map ${UI.placing ? "placing" : ""}" id="map" data-act="map-click">
          ${img === "grid" ? `<div class="map-grid"></div>` : `<img src="${img}" alt="Your garden" draggable="false">`}
          ${S.pins.map(pinHtml).join("")}
        </div>
        <div class="actions">
          <label class="btn ghost small">🖼️ Replace drawing<input type="file" accept="image/*" data-change="map-upload" hidden></label>
          ${img !== "grid" ? "" : `<span class="muted small">Using a blank grid.</span>`}
          <button class="btn danger small" data-act="map-clear">Remove map</button>
        </div>`
      : `<div class="map-empty">
          <div class="em huge">🗺️</div>
          <p>Take a photo of your garden from above, or draw your beds on paper and photograph it. Then pin each crop where you planted it.</p>
          <div class="actions" style="justify-content:center">
            <label class="btn">⬆️ Upload a photo or drawing<input type="file" accept="image/*" data-change="map-upload" hidden></label>
            <button class="btn ghost" data-act="map-grid">Use a blank grid</button>
          </div>
          <p class="muted small">The picture stays on this computer.</p>
        </div>`}
    </section>

    <section class="card">
      <div class="card-h"><h2>In the ground</h2><span class="muted">${live.length} planting${live.length === 1 ? "" : "s"}</span></div>
      ${waiting ? `<p class="overdue">🌱 ${waiting} sowing${waiting > 1 ? "s" : ""} due but not ticked off yet. <a href="#plan">Open the calendar</a></p>` : ""}
      ${live.length ? `<ul class="ground">${live.map(groundRow).join("")}</ul>`
        : `<p class="empty">Nothing ticked off yet. When you sow or plant something, tick it in the <a href="#plan">planting calendar</a>.</p>`}
      ${past.length ? `<details class="tips"><summary>Finished (${past.length})</summary><ul class="ground">${past.map(groundRow).join("")}</ul></details>` : ""}
    </section>
  </div>`;
}

function groundRow(r) {
  const { b, c, lg } = r, st = lg && lg.status;
  const last = lg && lg.notes.length ? lg.notes[lg.notes.length - 1] : null;
  const pinned = S.pins.some(p => p.key === b.key);
  const ready = !r.ends || b.hStart <= D.today() ? (r.ends ? "picking now" : "established") : `first pick ~${D.fmt(b.hStart)}`;
  return `<li class="gr ${st ? "st-" + st : ""}" style="--c:${catOf(c).color};--s:${catOf(c).soft}">
    <span class="em big">${c.emoji}</span>
    <div class="gr-main">
      <b>${esc(c.name)}</b>
      <span class="muted small">${c.window === "plant" || c.mode === "perennial" ? "Planted" : "Sown"} ${D.fmt(b.date)} · ${b.plants} plant${b.plants > 1 ? "s" : ""} · ${ready}</span>
      ${last ? `<span class="small">📝 ${esc(last.t)}</span>` : ""}
      <div class="gl-status small">${Object.entries(STATUS).map(([k, s]) => `<button class="st ${st === k ? "on" : ""}" data-act="set-status" data-key="${esc(b.key)}" data-s="${k}" title="${s.label}">${s.icon}<span> ${s.label}</span></button>`).join("")}</div>
    </div>
    <div class="gr-act">
      <button class="btn ghost small" data-act="go-day" data-day="${D.iso(b.date)}">📝 Notes</button>
      <button class="btn ghost small" data-act="place-pin" data-key="${esc(b.key)}" data-id="${c.id}">📍 ${pinned ? "Move pin" : "Pin it"}</button>
    </div>
  </li>`;
}

function pinHtml(p) {
  const c = cropById[p.cropId]; if (!c) return "";
  const lg = p.key && S.log[p.key];
  const st = lg && lg.status;
  return `<div class="pin ${UI.pinSel === p.id ? "sel" : ""} ${st ? "st-" + st : ""}" data-pin="${p.id}" style="left:${p.x}%;top:${p.y}%;--c:${catOf(c).color}" tabindex="0" title="${esc(c.name)}">
    <span class="pe"><i>${c.emoji}</i></span>${st ? `<span class="ps">${STATUS[st].icon}</span>` : ""}
    ${UI.pinSel === p.id ? `<div class="pin-pop"><b>${esc(c.name)}</b>${p.key && TASKS.find(t => t.b.key === p.key) ? `<span class="muted small">${D.fmt(TASKS.find(t => t.b.key === p.key).b.date)}${st ? " · " + STATUS[st].label : ""}</span>` : ""}
      <button class="linkish small" data-act="open-crop" data-id="${c.id}">Growing guide</button>
      <button class="linkish small danger-t" data-act="pin-del" data-pin="${p.id}">Remove pin</button></div>` : ""}
  </div>`;
}

/* --------------------------- map image ------------------------------ */
function storeMapImage(file) {
  const fr = new FileReader();
  fr.onload = () => {
    const img = new Image();
    img.onload = () => {
      const max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      let q = 0.85, data = cv.toDataURL("image/jpeg", q);
      while (data.length > 2.5e6 && q > 0.4) { q -= 0.15; data = cv.toDataURL("image/jpeg", q); }
      try { localStorage.setItem(MAP_KEY, data); }
      catch (e) { alert("That picture is too big to save in the browser. Try a smaller one."); return; }
      render();
    };
    img.onerror = () => alert("Sorry, that file couldn't be read as a picture.");
    img.src = fr.result;
  };
  fr.readAsDataURL(file);
}

/* ------------------------- location picker -------------------------- */
function locModalHtml() {
  return `<div class="modal-bg" data-act="close-modal"></div>
  <div class="modal loc-modal" role="dialog" aria-modal="true" aria-label="Choose your garden's location" style="--c:#9fd6f0">
    <button class="icon-btn close" data-act="close-modal" aria-label="Close">✕</button>
    <div class="em huge">🌍</div>
    <h2>Where's your garden?</h2>
    <p class="lede">Type your town or city. The calendar adapts to your local frosts and seasons.</p>
    <form class="loc-form" data-form="loc-search">
      <input name="q" type="search" placeholder="e.g. Dunedin, Manchester, Austin" autocomplete="off" aria-label="Town or city">
      <button class="btn" type="submit">Search</button>
    </form>
    <div id="loc-body">${locBody()}</div>
    <div class="loc-quick">
      <span class="muted small">Or:</span>
      <button class="chip" data-act="loc-canterbury">🇳🇿 Canterbury, NZ <span class="muted small">(hand-checked calendar)</span></button>
    </div>
    <p class="muted small">Now: <b>${esc(REGION.place)}</b>. Only the place name you type, and its map coordinates, are sent to the free
      <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> weather service.</p>
  </div>`;
}
function locBody() {
  if (UI.locBusy) return `<p class="loc-busy"><span class="spin"></span> ${esc(UI.locBusy)}</p>`;
  if (UI.locErr) return `<p class="mv-note warn">${esc(UI.locErr)}</p>`;
  if (!UI.locResults.length) return "";
  return `<ul class="loc-results">${UI.locResults.map((r, i) => `<li><button data-act="loc-pick" data-i="${i}">
    <b>${esc(r.name)}</b><span class="muted">${esc([r.admin, r.country].filter(Boolean).join(", "))}</span></button></li>`).join("")}</ul>`;
}
function openLoc() {
  closeModal();
  UI.locResults = []; UI.locBusy = ""; UI.locErr = "";
  const wrap = document.createElement("div");
  wrap.id = "modal"; wrap.innerHTML = locModalHtml();
  document.body.appendChild(wrap);
  document.body.classList.add("noscroll");
  const inp = $(".loc-form input"); if (inp) inp.focus();
}
function refreshLoc() { const b = $("#loc-body"); if (b) b.innerHTML = locBody(); }
async function pickLocation(r) {
  UI.locBusy = `Reading ten years of weather for ${r.name}…`; UI.locErr = ""; refreshLoc();
  try {
    const climate = await fetchClimate(r.lat, r.lon);
    S.location = { name: r.name, admin: r.admin, country: r.country, cc: r.cc, lat: r.lat, lon: r.lon, climate };
    applyLocation(S.location);
    UI.calMonth = null; UI.calDay = null;
    persist(); closeModal(); render();
    toast(`📍 Your calendar is now set for ${REGION.place}.`);
  } catch (e) {
    UI.locBusy = ""; UI.locErr = "Couldn't reach the weather service. Check your internet connection and try again."; refreshLoc();
  }
}
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add("out"), 3600);
  setTimeout(() => t.remove(), 4200);
}

/* ------------------------------ events ------------------------------ */
document.addEventListener("click", e => {
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const act = a.dataset.act;
  switch (act) {
    case "set-status": {
      const lg = logOf(a.dataset.key);
      lg.status = lg.status === a.dataset.s ? null : a.dataset.s;
      persist(); render(); break;
    }
    case "del-note": { const lg = logOf(a.dataset.key); lg.notes.splice(Number(a.dataset.i), 1); persist(); render(); break; }
    case "go-day": { UI.calDay = a.dataset.day; const d = D.parse(UI.calDay); UI.calMonth = D.make(D.year(d), D.month(d), 1); location.hash = "#plan"; break; }
    case "go-pin": e.preventDefault(); if (!S.pins.some(p => p.key === a.dataset.key)) UI.placing = { key: a.dataset.key, cropId: a.dataset.id }; location.hash = "#garden"; if (UI.view === "garden") render(); break;
    case "place-pin": UI.placing = { key: a.dataset.key, cropId: a.dataset.id }; UI.pinSel = null; render(); { const m = $("#map"); if (m) m.scrollIntoView({ behavior: "smooth", block: "center" }); else alert("Upload a garden photo or drawing first (or use a blank grid)."); } break;
    case "cancel-place": UI.placing = null; render(); break;
    case "map-grid": try { localStorage.setItem(MAP_KEY, "grid"); } catch (err) {} render(); break;
    case "map-clear":
      if (confirm("Remove the garden picture and all its pins?")) { localStorage.removeItem(MAP_KEY); S.pins = []; persist(); render(); }
      break;
    case "pin-del": S.pins = S.pins.filter(p => p.id !== a.dataset.pin); UI.pinSel = null; persist(); render(); e.stopPropagation(); break;
    case "loc-open": openLoc(); break;
    case "loc-canterbury": S.location = null; applyLocation(null); UI.calMonth = null; persist(); closeModal(); render(); toast("📍 Using the hand-checked Canterbury calendar."); break;
    case "loc-pick": pickLocation(UI.locResults[Number(a.dataset.i)]); break;
    case "map-click": {
      if (pinMoved) return;
      const pinEl = e.target.closest("[data-pin]");
      if (pinEl) { UI.pinSel = UI.pinSel === pinEl.dataset.pin ? null : pinEl.dataset.pin; render(); return; }
      if (!UI.placing) { if (UI.pinSel) { UI.pinSel = null; render(); } return; }
      const r = a.getBoundingClientRect();
      const x = Math.round((e.clientX - r.left) / r.width * 1000) / 10, y = Math.round((e.clientY - r.top) / r.height * 1000) / 10;
      const pl = UI.placing;
      S.pins = S.pins.filter(p => !(pl.key && p.key === pl.key));
      S.pins.push({ id: "p" + Date.now().toString(36), key: pl.key || null, cropId: pl.cropId, x, y });
      UI.placing = null; persist(); render();
      break;
    }
  }
});

document.addEventListener("submit", e => {
  const f = e.target;
  if (f.dataset.form === "note") {
    e.preventDefault();
    const txt = f.t.value.trim(); if (!txt) return;
    logOf(f.dataset.key).notes.push({ d: D.iso(D.today()), t: txt });
    persist(); render();
  }
  if (f.dataset.form === "loc-search") {
    e.preventDefault();
    const q = f.q.value.trim(); if (q.length < 2) return;
    UI.locBusy = "Searching…"; UI.locErr = ""; refreshLoc();
    searchPlaces(q).then(res => {
      UI.locBusy = ""; UI.locResults = res;
      if (!res.length) UI.locErr = `No places found for “${q}”. Try the nearest town or city.`;
      refreshLoc();
    }).catch(() => { UI.locBusy = ""; UI.locErr = "Couldn't reach the place search. Check your internet connection and try again."; refreshLoc(); });
  }
});

document.addEventListener("change", e => {
  const t = e.target, k = t.dataset.change;
  if (k === "map-upload" && t.files[0]) storeMapImage(t.files[0]);
  if (k === "pin-target" && t.value) {
    const [kind, v] = [t.value.slice(0, 1), t.value.slice(2)];
    UI.placing = kind === "b" ? { key: v, cropId: v.split("|")[0] } : { key: null, cropId: v };
    render();
  }
});

/* drag pins */
let pinDrag = null, pinMoved = false;
document.addEventListener("pointerdown", e => {
  const pin = e.target.closest && e.target.closest(".pin");
  if (!pin || e.target.closest(".pin-pop")) return;
  pinDrag = { id: pin.dataset.pin, el: pin, map: pin.parentElement, x0: e.clientX, y0: e.clientY };
  pinMoved = false;
});
document.addEventListener("pointermove", e => {
  if (!pinDrag) return;
  if (Math.abs(e.clientX - pinDrag.x0) + Math.abs(e.clientY - pinDrag.y0) > 4) pinMoved = true;
  if (!pinMoved) return;
  const r = pinDrag.map.getBoundingClientRect();
  const x = Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)), y = Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100));
  pinDrag.el.style.left = x + "%"; pinDrag.el.style.top = y + "%";
  pinDrag.nx = x; pinDrag.ny = y;
});
document.addEventListener("pointerup", () => {
  if (!pinDrag) return;
  if (pinMoved && pinDrag.nx != null) {
    const p = S.pins.find(q => q.id === pinDrag.id);
    if (p) { p.x = Math.round(pinDrag.nx * 10) / 10; p.y = Math.round(pinDrag.ny * 10) / 10; persist(); }
  }
  pinDrag = null;
  setTimeout(() => { pinMoved = false; }, 0);
});

/* first visit: ask where the garden is */
window.addEventListener("DOMContentLoaded", () => { if (FIRST_RUN) setTimeout(openLoc, 300); });
