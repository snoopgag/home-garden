/* =====================================================================
   Home Garden — interactive planting calendar
   Month grid of every job in the plan. Click a day to see and tick off
   its jobs; drag a sowing to another day to reschedule it.
   ===================================================================== */

const TASK_ICON = { indoor: "🏠", buy: "🛒", sow: "🌱", plant: "🪴", transplant: "↪️", harvest: "🧺", care: "✂️" };
const TASK_VERB = { indoor: "Sow indoors", buy: "Buy seedlings", sow: "Sow", plant: "Plant", transplant: "Transplant", harvest: "First pick" };
const TYPE_GROUP = { indoor: "sow", buy: "sow", sow: "sow", plant: "sow", transplant: "transplant", harvest: "harvest" };
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

Object.assign(UI, {
  calMonth: null,            // first day of the month on show
  calDay: null,              // selected ISO date
  calShow: { sow: true, transplant: true, harvest: true, care: true, picking: true },
  calCrop: "all"
});

function calIndex() {
  // tasks by ISO day, skipped sowings as ghosts, and what's being picked each day
  const byDay = {};
  const push = (iso, item) => (byDay[iso] = byDay[iso] || []).push(item);
  TASKS.forEach(t => {
    if (UI.calCrop !== "all" && t.crop.id !== UI.calCrop) return;
    if (!UI.calShow[TYPE_GROUP[t.type]]) return;
    push(D.iso(t.date), { kind: "task", t });
  });
  if (UI.calShow.care) CARE_TASKS.forEach(k => {
    if (UI.calCrop !== "all" && k.crop.id !== UI.calCrop) return;
    push(D.iso(k.date), { kind: "care", k });
  });
  if (UI.calShow.sow) PLAN.forEach(p => p.batches.forEach(b => {
    if (!b.skipped || (UI.calCrop !== "all" && p.crop.id !== UI.calCrop)) return;
    push(D.iso(b.date), { kind: "ghost", b, crop: p.crop });
  }));
  return byDay;
}

function pickingOn(date) {
  const out = [];
  PLAN.forEach(p => {
    if (UI.calCrop !== "all" && p.crop.id !== UI.calCrop) return;
    if (p.crop.mode === "perennial") {
      if (p.crop.harvestMonths.includes(D.month(date))) out.push({ crop: p.crop, from: "established plants" });
      return;
    }
    const live = p.batches.filter(b => !b.skipped && !b.noMature);
    if (p.crop.mode === "store") {
      const b = live[0];
      if (!b) return;
      const lasts = D.add(b.hStart, (b.plants * p.crop.yield) / ((p.sup.need || 1) / 7));
      if (date >= b.hStart && date < lasts) out.push({ crop: p.crop, from: date < D.add(b.hStart, p.crop.span) ? "harvesting" : "from store" });
      return;
    }
    const n = live.filter(b => date >= b.hStart && date < b.hEnd).length;
    if (n) out.push({ crop: p.crop, from: `${n} sowing${n > 1 ? "s" : ""} cropping` });
  });
  return out;
}

function frostRisk(date) {
  if (REGION.frostFree || !REGION.firstFrost) return false;
  const ff = D.prevMD(date, REGION.firstFrost);   // most recent ~20 Apr
  const lf = D.nextMD(ff, REGION.lastFrost);      // following ~10 Oct
  return date >= ff && date < lf;
}

function evChip(item, opts = {}) {
  if (item.kind === "ghost") {
    const c = item.crop;
    return `<div class="ev ghost" data-act="unskip" data-key="${esc(item.b.key)}" title="Skipped. Click to restore" style="--c:${catOf(c).color};--s:${catOf(c).soft}">
      <span>${c.emoji}</span><span class="evt">${esc(shortName(c))}</span><span class="evn">skipped</span></div>`;
  }
  if (item.kind === "care") {
    const k = item.k, c = k.crop, done = !!S.done[k.key];
    return `<div class="ev t-care ${done ? "done" : ""}" data-tipk="${esc(k.key)}" style="--c:${catOf(c).color};--s:${catOf(c).soft}">
      <span class="evi">✂️</span><span>${c.emoji}</span><span class="evt">${esc(k.text)}</span></div>`;
  }
  const t = item.t, c = t.crop, done = !!S.done[t.key];
  const main = t.type === "sow" || t.type === "plant";
  const st = main && done ? (S.log && S.log[t.b.key] && S.log[t.b.key].status) : null;
  const badge = main && done ? `<span class="evok" title="Done">${st ? STATUS[st].icon : "✓"}</span>` : "";
  return `<div class="ev t-${t.type} ${done ? (main ? "planted" : "done") : ""} ${st ? "st-" + st : ""} ${t.b.moved ? "moved" : ""}" draggable="true"
      data-task="${esc(t.key)}" data-tipt="${esc(t.key)}" style="--c:${catOf(c).color};--s:${catOf(c).soft}">
      ${badge}${main ? "" : `<span class="evi">${TASK_ICON[t.type]}</span>`}<span>${c.emoji}</span><span class="evt">${esc(shortName(c))}</span>${t.type === "harvest" ? "" : `<span class="evn">×${t.b.plants}</span>`}</div>`;
}
function shortName(c) { return c.name.replace(/ \(.*\)/, "").replace(" & perpetual spinach", "").replace(" — ", " ").replace("Lettuce cos & hearting", "Cos lettuce").replace("Lettuce loose-leaf", "Leaf lettuce"); }

function dayCell(date, byDay, opts = {}) {
  const iso = D.iso(date), today = D.iso(D.today());
  const items = byDay[iso] || [];
  const max = opts.max || 4;
  const pick = UI.calShow.picking ? pickingOn(date) : [];
  const cls = [
    "day",
    opts.other ? "other" : "",
    iso === today ? "today" : "",
    iso === UI.calDay ? "sel" : "",
    frostRisk(date) ? "frosty" : "",
    date < D.today() ? "past" : ""
  ].join(" ");
  return `<div class="${cls}" data-act="pick-day" data-day="${iso}" data-drop="${iso}" tabindex="0" role="gridcell" aria-label="${D.fmtLong(date)}, ${items.length} jobs">
    <div class="dn"><span>${opts.showMonth || date.getUTCDate() === 1 ? D.fmt(date) : date.getUTCDate()}</span>${frostRisk(date) && date.getUTCDate() % 7 === 1 ? `<span class="fz" title="Frost risk season">❄</span>` : ""}</div>
    <div class="evs">${items.slice(0, max).map(i => evChip(i)).join("")}${items.length > max ? `<div class="more">+${items.length - max} more</div>` : ""}</div>
    ${pick.length ? `<div class="pk" data-tipp="${iso}">🧺 ${pick.length}</div>` : ""}
  </div>`;
}

function monthGrid(month) {
  const byDay = calIndex();
  const first = D.make(D.year(month), D.month(month), 1);
  const gridStart = D.weekStart(first);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = D.add(gridStart, i);
    if (i >= 35 && D.month(d) !== D.month(first)) break;
    cells.push(dayCell(d, byDay, { other: D.month(d) !== D.month(first) }));
  }
  return `<div class="cal-grid" role="grid">
    ${WEEKDAYS.map(w => `<div class="wd">${w}</div>`).join("")}
    ${cells.join("")}
  </div>`;
}

function weekStrip(days) {
  const byDay = calIndex();
  const s = D.weekStart(D.today());
  return `<div class="cal-grid strip14" role="grid">
    ${WEEKDAYS.map(w => `<div class="wd">${w}</div>`).join("")}
    ${Array.from({ length: days }, (_, i) => dayCell(D.add(s, i), byDay, { max: 5, showMonth: i === 0 })).join("")}
  </div>`;
}

function yearStrip() {
  const start = startDate(S);
  const cur = UI.calMonth;
  const months = [];
  for (let i = 0; i < 13; i++) {
    const m = D.make(D.year(start) + Math.floor((D.month(start) - 1 + i) / 12), ((D.month(start) - 1 + i) % 12) + 1, 1);
    const next = D.firstOfNextMonth(m);
    const n = TASKS.filter(t => t.date >= m && t.date < next && TYPE_GROUP[t.type] === "sow").length;
    months.push(`<button class="ym ${D.iso(m) === D.iso(cur) ? "on" : ""} ${frostRisk(D.add(m, 14)) ? "frosty" : ""}" data-act="cal-goto" data-m="${D.iso(m)}">
      <b>${MONTHS[D.month(m) - 1]}</b><span>${n || "·"}</span><i style="--h:${Math.min(100, n * 4)}%"></i></button>`);
  }
  return `<div class="yearstrip" aria-label="Jump to month">${months.join("")}</div>`;
}

function dayPanel() {
  const iso = UI.calDay;
  if (!iso) return `<div class="panel-empty"><div class="em huge">🗓️</div><p>Click any day to see its jobs.<br>Drag a sowing to another day to reschedule it.</p></div>`;
  const date = D.parse(iso);
  const all = calIndex()[iso] || [];
  const tasks = all.filter(i => i.kind === "task").map(i => i.t);
  const cares = all.filter(i => i.kind === "care").map(i => i.k);
  const ghosts = all.filter(i => i.kind === "ghost");
  const pick = pickingOn(date);
  const note = MONTH_NOTES[D.month(date)];
  return `
    <div class="dp-h"><div><div class="eyebrow">${note.season} · ${esc(REGION.short)}${frostRisk(date) ? " · ❄ frost risk" : ""}</div><h2>${D.fmtLong(date)}</h2></div>
      <button class="icon-btn" data-act="cal-close" aria-label="Close day">✕</button></div>
    ${tasks.length ? `<ul class="dp-tasks">${tasks.map(t => {
      const c = t.crop, done = !!S.done[t.key], b = t.b;
      const canMove = !done;
      const main = t.type === "sow" || t.type === "plant";
      return `<li class="dpt ${done ? (main ? "planted" : "done") : ""}" style="--c:${catOf(c).color};--s:${catOf(c).soft}">
        <label class="dpl"><input type="checkbox" data-act="task-done" data-key="${esc(t.key)}" ${done ? "checked" : ""}>
          <span class="ti">${TASK_ICON[t.type]}</span>
          <span><b>${esc(t.text)}</b><span class="muted">${esc(t.qty)}</span>
          ${main && !done ? `<span class="tick-hint">Tick the box once it's in the ground.</span>` : ""}</span></label>
        ${main && done ? growLog(b, c) : ""}
        ${main && !done ? `<details class="how"><summary>📖 How to ${c.window === "plant" ? "plant" : "sow"} ${esc(shortName(c).toLowerCase())}</summary>${guideBlock(c, true)}</details>` : ""}
        ${b.moved ? `<div class="mv-note">Moved from ${D.fmt(b.origDate)}. <button class="linkish small" data-act="unmove" data-key="${esc(b.key)}">undo</button></div>` : ""}
        ${b.outOfWindow && TYPE_GROUP[t.type] === "sow" && t.type !== "indoor" && t.type !== "buy" ? `<div class="mv-note warn">⚠️ Outside the ${REGION.name} window for ${esc(c.name.toLowerCase())} (${windowText(c.ps)}).</div>` : ""}
        ${canMove && t.type !== "harvest" ? `<div class="dp-act">
          <span class="muted small">Move this ${c.window === "plant" ? "planting" : "sowing"}:</span>
          <button data-act="nudge" data-task="${esc(t.key)}" data-d="-7">−1 wk</button>
          <button data-act="nudge" data-task="${esc(t.key)}" data-d="-1">−1 day</button>
          <button data-act="nudge" data-task="${esc(t.key)}" data-d="1">+1 day</button>
          <button data-act="nudge" data-task="${esc(t.key)}" data-d="7">+1 wk</button>
          <button class="skip" data-act="skip" data-key="${esc(b.key)}">Skip</button>
        </div>` : ""}
        ${t.type === "harvest" ? `<div class="dp-act"><span class="muted small">Picking until ~${D.fmt(c.mode === "store" ? D.add(b.hStart, c.span) : b.hEnd)}${b.frostCut ? " (first frost)" : ""}</span></div>` : ""}
      </li>`;
    }).join("")}</ul>` : cares.length ? "" : `<p class="empty">No jobs on this day.</p>`}
    ${cares.length ? `<h3 class="sub">✂️ Looking after your plants</h3><ul class="dp-tasks">${cares.map(k => `
      <li class="dpt ${S.done[k.key] ? "done" : ""}" style="--c:${catOf(k.crop).color};--s:${catOf(k.crop).soft}">
        <label class="dpl"><input type="checkbox" data-act="task-done" data-key="${esc(k.key)}" ${S.done[k.key] ? "checked" : ""}>
          <span class="ti">${k.crop.emoji}</span><span><b>${esc(k.text)}</b><span class="muted">${esc(k.how)}</span></span></label></li>`).join("")}</ul>` : ""}
    ${ghosts.length ? `<h3 class="sub">Skipped sowings</h3><div class="chips">${ghosts.map(g => `<button class="chip" data-act="unskip" data-key="${esc(g.b.key)}" style="--c:${catOf(g.crop).color};--s:${catOf(g.crop).soft}">${g.crop.emoji} ${esc(g.crop.name)} <b>↺ restore</b></button>`).join("")}</div>` : ""}
    <h3 class="sub">🧺 Ready to pick${pick.length ? ` (${pick.length})` : ""}</h3>
    ${pick.length ? `<div class="pick-list">${pick.map(p => `<button class="chip" data-act="open-crop" data-id="${p.crop.id}" style="--c:${catOf(p.crop).color};--s:${catOf(p.crop).soft}"><span class="em">${p.crop.emoji}</span>${esc(p.crop.name)}<span class="muted small">${esc(p.from)}</span></button>`).join("")}</div>`
      : `<p class="empty">Nothing from your plan is ready on this day.</p>`}`;
}

function calendarBlock() {
  if (!UI.calMonth) { const t = D.today(); UI.calMonth = D.make(D.year(t), D.month(t), 1); }
  const m = UI.calMonth;
  const cropOpts = PLAN.map(p => `<option value="${p.crop.id}" ${UI.calCrop === p.crop.id ? "selected" : ""}>${p.crop.emoji} ${esc(p.crop.name)}</option>`).join("");
  const tog = (k, label) => `<button class="ftog ${UI.calShow[k] ? "on" : ""}" data-act="cal-show" data-k="${k}" aria-pressed="${UI.calShow[k]}">${label}</button>`;
  return `
  <section class="card cal-card">
    <div class="cal-top">
      <div class="cal-nav">
        <button class="icon-btn big" data-act="cal-prev" aria-label="Previous month">◀</button>
        <h2 class="cal-title">${MONTHS_LONG[D.month(m) - 1]} <span>${D.year(m)}</span></h2>
        <button class="icon-btn big" data-act="cal-next" aria-label="Next month">▶</button>
        <button class="btn ghost small" data-act="cal-today">Today</button>
      </div>
      <div class="cal-filters">
        ${tog("sow", "🌱 Sow & plant")}${tog("transplant", "↪️ Transplant")}${tog("care", "✂️ Care")}${tog("harvest", "🧺 First pick")}${tog("picking", "Picking counts")}
        <select data-change="cal-crop" aria-label="Show one crop"><option value="all">All crops</option>${cropOpts}</select>
      </div>
    </div>
    ${yearStrip()}
    <div class="cal-body">
      <div class="cal-main">${monthGrid(m)}</div>
      <aside class="day-panel" id="day-panel">${dayPanel()}</aside>
    </div>
    <div class="cal-legend">
      <span>Chip = sow or plant (×plants)</span><span><b class="evok">✓</b> done · 🌱 growing · 😟 struggling</span><span>🏠 sow indoors · 🛒 buy seedlings · ✂️ care job</span>
      <span>↪️ transplant</span><span>🧺 first pick (the count shows how many crops are cropping)</span>
      <span><i class="lg frost"></i>frost season</span><span>Drag any job to move its whole sowing</span>
    </div>
  </section>`;
}

/* ---------------------------- interaction --------------------------- */
function moveTask(taskKey, newIso, deltaDays) {
  const t = TASKS.find(x => x.key === taskKey);
  if (!t) return;
  const delta = deltaDays != null ? deltaDays : D.diff(D.parse(newIso), t.date);
  if (!delta) return;
  const b = t.b;
  const nd = D.add(b.date, delta);
  if (D.iso(nd) === D.iso(b.origDate)) delete S.moved[b.key]; else S.moved[b.key] = D.iso(nd);
  if (deltaDays == null) UI.calDay = newIso; else UI.calDay = D.iso(D.add(D.parse(UI.calDay || D.iso(t.date)), delta));
  const sel = D.parse(UI.calDay);
  UI.calMonth = D.make(D.year(sel), D.month(sel), 1);
  persist(); render();
}

document.addEventListener("click", e => {
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const act = a.dataset.act;
  switch (act) {
    case "pick-day": {
      if (e.target.closest(".ev.ghost")) return;
      UI.calDay = a.dataset.day;
      const d = D.parse(UI.calDay);
      if (UI.view !== "plan") { UI.calMonth = D.make(D.year(d), D.month(d), 1); location.hash = "#plan"; return; }
      if (D.month(d) !== D.month(UI.calMonth)) UI.calMonth = D.make(D.year(d), D.month(d), 1);
      render(); break;
    }
    case "cal-prev": UI.calMonth = D.make(D.year(UI.calMonth) - (D.month(UI.calMonth) === 1 ? 1 : 0), D.month(UI.calMonth) === 1 ? 12 : D.month(UI.calMonth) - 1, 1); render(); break;
    case "cal-next": UI.calMonth = D.firstOfNextMonth(UI.calMonth); render(); break;
    case "cal-today": { const t = D.today(); UI.calMonth = D.make(D.year(t), D.month(t), 1); UI.calDay = D.iso(t); render(); break; }
    case "cal-goto": UI.calMonth = D.parse(a.dataset.m); render(); break;
    case "cal-show": UI.calShow[a.dataset.k] = !UI.calShow[a.dataset.k]; render(); break;
    case "cal-close": UI.calDay = null; render(); break;
    case "cal-crop-open": {
      UI.calCrop = a.dataset.id; UI.calDay = null;
      const p = PLAN.find(x => x.crop.id === a.dataset.id);
      const d = p && p.batches[0] ? p.batches[0].date : D.today();
      UI.calMonth = D.make(D.year(d), D.month(d), 1);
      location.hash = "#plan"; break;
    }
    case "nudge": moveTask(a.dataset.task, null, Number(a.dataset.d)); break;
    case "unmove": delete S.moved[a.dataset.key]; persist(); render(); break;
    case "unskip": delete S.skipped[a.dataset.key]; persist(); render(); e.stopPropagation(); break;
  }
});

document.addEventListener("change", e => {
  if (e.target.dataset.change === "cal-crop") { UI.calCrop = e.target.value; render(); }
});

/* drag & drop */
let dragKey = null;
document.addEventListener("dragstart", e => {
  const ev = e.target.closest && e.target.closest(".ev[data-task]");
  if (!ev) return;
  dragKey = ev.dataset.task;
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", dragKey);
  ev.classList.add("dragging");
  document.body.classList.add("is-dragging");
  hideTip();
});
document.addEventListener("dragend", () => {
  dragKey = null;
  document.body.classList.remove("is-dragging");
  document.querySelectorAll(".drop-over,.dragging").forEach(n => n.classList.remove("drop-over", "dragging"));
});
document.addEventListener("dragover", e => {
  const day = e.target.closest && e.target.closest("[data-drop]");
  if (!day || !dragKey) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  document.querySelectorAll(".drop-over").forEach(n => n !== day && n.classList.remove("drop-over"));
  day.classList.add("drop-over");
});
document.addEventListener("drop", e => {
  const day = e.target.closest && e.target.closest("[data-drop]");
  if (!day || !dragKey) return;
  e.preventDefault();
  const k = dragKey; dragKey = null;
  moveTask(k, day.dataset.drop);
});

/* keyboard: Enter on a focused day opens it */
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.classList && e.target.classList.contains("day")) e.target.click();
});

/* tooltips for calendar chips and picking counts */
document.addEventListener("mousemove", e => {
  const t = e.target;
  const chip = t.closest && t.closest("[data-tipt]");
  if (chip && !dragKey) {
    const k = TASKS.find(x => x.key === chip.dataset.tipt);
    if (k) {
      const main = k.type === "sow" || k.type === "plant", lg = S.log && S.log[k.b.key];
      showTip(e, `<div class="th">${TASK_ICON[k.type]} ${esc(k.text)}</div><div>${esc(k.qty)}</div>${S.done[k.key] ? `<div class="muted">✓ ${main ? (k.crop.window === "plant" ? "planted" : "sown") : "done"}${lg && lg.status ? " · " + STATUS[lg.status].label.toLowerCase() : ""}</div>` : ""}${lg && lg.notes && lg.notes.length ? `<div>📝 ${esc(lg.notes[lg.notes.length - 1].t)}</div>` : ""}<div class="muted">Drag to move · click the day for options</div>`);
    }
    return;
  }
  const ck = t.closest && t.closest("[data-tipk]");
  if (ck) {
    const k = CARE_TASKS.find(x => x.key === ck.dataset.tipk);
    if (k) showTip(e, `<div class="th">✂️ ${esc(k.text)}</div><div>${esc(k.how)}</div>`);
    return;
  }
  const pk = t.closest && t.closest("[data-tipp]");
  if (pk) {
    const list = pickingOn(D.parse(pk.dataset.tipp));
    showTip(e, `<div class="th">Ready to pick</div>${list.map(p => `<div>${p.crop.emoji} ${esc(p.crop.name)}</div>`).join("")}`);
  }
}, true);
