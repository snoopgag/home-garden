/* =====================================================================
   Home Garden — user interface
   ===================================================================== */

let S = loadState();
let PLAN = [];
let TASKS = [];
const UI = { view: "today", calCat: "all", calMine: false, calSearch: "", guideCat: "all", guideSearch: "" };

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nice = n => (Math.round(n * 10) / 10).toString();
const plural = (n, one, many) => `${nice(n)} ${n === 1 ? one : many}`;
const weeksTxt = d => d % 7 === 0 ? (d === 7 ? "week" : `${d / 7} weeks`) : `${d} days`;
const catOf = c => CATEGORIES[c.cat];

function persist() { saveState(S); }
function recompute() { PLAN = buildPlan(S); TASKS = tasksFor(PLAN, S); }

/* ----------------------------- tooltip ------------------------------ */
const tip = document.createElement("div");
tip.className = "tip"; tip.setAttribute("role", "tooltip");
document.body.appendChild(tip);
function showTip(e, html) {
  tip.innerHTML = html; tip.style.display = "block";
  const pad = 14, r = tip.getBoundingClientRect();
  let x = e.clientX + pad, y = e.clientY + pad;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - pad;
  if (y + r.height > innerHeight - 8) y = e.clientY - r.height - pad;
  tip.style.left = x + "px"; tip.style.top = y + "px";
}
function hideTip() { tip.style.display = "none"; }

/* ------------------------------ helpers ----------------------------- */
function monthOrder() {
  const m0 = D.month(startDate(S));
  return Array.from({ length: 12 }, (_, i) => ((m0 - 1 + i) % 12) + 1);
}
function monthStrip(crop, opts = {}) {
  const order = opts.order || monthOrder();
  const hv = opts.harvest ? harvestMonthsFor(crop) : null;
  const cur = D.month(D.today());
  return `<div class="strip">${order.map(m => {
    const ps = crop.ps.includes(m), tui = crop.tui && crop.tui.includes(m);
    const cls = ps ? "s-ps" : tui ? "s-tui" : "";
    return `<div class="sc ${m === cur ? "now" : ""}"><span class="sm">${MONTHS[m - 1][0]}</span><span class="sb ${cls}" style="--c:${catOf(crop).color}"></span>${hv ? `<span class="sh ${hv.has(m) ? "on" : ""}" style="--c:${catOf(crop).color}"></span>` : ""}</div>`;
  }).join("")}</div>`;
}
function windowText(months) {
  if (!months || !months.length) return "—";
  const set = new Set(months); const runs = [];
  // find a month that starts a run (previous not in set)
  let startM = months.find(m => !set.has(m === 1 ? 12 : m - 1));
  if (!startM) return "All year";
  let seen = 0, m = startM;
  while (seen < 12) {
    if (set.has(m)) { let a = m, b = m; while (set.has(b % 12 + 1) && b % 12 + 1 !== a) { b = b % 12 + 1; seen++; } runs.push(a === b ? MONTHS[a - 1] : `${MONTHS[a - 1]}–${MONTHS[b - 1]}`); m = b; }
    m = m % 12 + 1; seen++;
  }
  return runs.join(", ");
}
function tempTxt(c) { return REGION.fahrenheit ? `${Math.round(c * 9 / 5 + 32)}°F` : `${Math.round(c * 10) / 10}°C`; }
function frostMonth(m) { return typeof frostRisk === "function" && frostRisk(D.make(2001, m, 15)); }
function badgeMode(c) {
  return { succession: "Little & often", few: "2–3 plantings", store: "Grow & store", perennial: "Perennial" }[c.mode];
}
function stepFor(v) { return v < 1 ? 0.25 : v < 4 ? 0.5 : 1; }

/* =========================== TODAY VIEW ============================= */
function viewToday() {
  const t = D.today(), m = D.month(t), next = m % 12 + 1;
  const note = MONTH_NOTES[m];
  const ff = nextFirstFrost(t), lf = REGION.frostFree ? null : D.nextMD(t, REGION.lastFrost);
  const frostLine = REGION.frostFree ? "Frosts are rare here, so tender crops can grow for most of the year"
    : (t > D.prevMD(t, REGION.lastFrost) && t < ff && D.diff(ff, t) < D.diff(lf, t))
    ? `<b>${D.diff(ff, t)}</b> frost-free days left (first frost ~${D.fmt(ff)})`
    : `Frost season. Average last frost ${D.fmt(lf)} (${D.diff(lf, t)} days)`;

  const sowNow = CROPS.filter(c => c.ps.includes(m));
  const closing = sowNow.filter(c => !c.ps.includes(next));
  const opening = CROPS.filter(c => !c.ps.includes(m) && c.ps.includes(next));

  const from = D.add(t, -14), to = D.add(t, 21);
  const jobs = TASKS.filter(k => k.date <= to && (k.date >= t || (k.date >= from && !S.done[k.key])));
  const curWeek = Math.max(0, Math.floor(D.diff(t, D.weekStart(startDate(S))) / 7));
  const harvesting = PLAN.filter(p => p.sup.series[curWeek] && p.sup.series[curWeek].total > 0.01);

  const chip = c => {
    const mine = S.crops[c.id].on;
    return `<button class="chip ${mine ? "mine" : ""}" data-act="open-crop" data-id="${c.id}" style="--c:${catOf(c).color};--s:${catOf(c).soft}">
      <span class="em">${c.emoji}</span>${esc(c.name)}${mine ? `<span class="tag">in plan</span>` : ""}</button>`;
  };

  return `
  <section class="hero season-${note.season.toLowerCase()}">
    <div class="hero-text">
      <div class="eyebrow">${D.fmtLong(t)} · ${note.season} in ${esc(REGION.short)}</div>
      <h1>${esc(note.title)}</h1>
      <p class="lede">${REGION.climate} ${frostLine}. Average temperature in ${MONTHS_LONG[m - 1]} is about ${tempTxt(REGION.meanTemp[m])}.</p>
      <ul class="jobs">${note.jobs.map(j => `<li>${esc(j)}</li>`).join("")}</ul>
    </div>
    <div class="hero-art" aria-hidden="true">${heroArt(note.season)}</div>
  </section>

  <div class="grid-today">
    <section class="card">
      <div class="card-h"><h2>Next two weeks</h2><span class="muted">click a day for details · drag a job to move it</span></div>
      ${PLAN.length ? weekStrip(14) : `<p class="empty">Nothing planned yet. Add crops in the <a href="#planner">Succession planner</a>.</p>`}
      ${(() => { const od = jobs.filter(k => k.date < t); return od.length ? `<p class="overdue">⏰ ${od.length} job${od.length > 1 ? "s" : ""} from the last fortnight not ticked off. <a href="#plan">Review them</a></p>` : ""; })()}
      <div class="card-f"><a class="btn ghost" href="#plan">Open the planting calendar →</a></div>
    </section>

    <section class="card">
      <div class="card-h"><h2>Harvesting now</h2><span class="muted">from your plan</span></div>
      ${harvesting.length ? `<div class="harvest-now">${harvesting.map(p => {
        const v = p.sup.series[curWeek].total;
        const ok = v >= p.sup.need * 0.75;
        return `<div class="hn" style="--c:${catOf(p.crop).color}"><span class="em">${p.crop.emoji}</span>
          <div><b>${esc(p.crop.name)}</b><div class="muted">${nice(v)} ${esc(p.crop.units)} this week · need ${nice(p.sup.need)}</div></div>
          <span class="pill ${ok ? "ok" : "low"}">${ok ? "✓ enough" : "▼ short"}</span></div>`;
      }).join("")}</div>` : `<p class="empty">Nothing from your plan is ready yet. The first sowings in a new plan take 4–10 weeks.</p>`}
    </section>
  </div>

  <section class="card">
    <div class="card-h"><h2>Sow or plant in ${MONTHS_LONG[m - 1]}</h2><span class="muted">${sowNow.length} crops open in ${REGION.name} this month</span></div>
    <div class="chips">${sowNow.map(chip).join("")}</div>
    ${closing.length ? `<h3 class="sub">⏳ Last month to sow</h3><div class="chips">${closing.map(chip).join("")}</div>` : ""}
    ${opening.length ? `<h3 class="sub">🌱 Opens in ${MONTHS_LONG[next - 1]}</h3><div class="chips">${opening.map(chip).join("")}</div>` : ""}
  </section>`;
}

function taskList(tasks, compact) {
  const icon = { indoor: "🏠", buy: "🛒", sow: "🌱", plant: "🪴", transplant: "↪️", harvest: "🧺" };
  const t = D.today();
  let html = "", lastGroup = "";
  tasks.forEach(k => {
    const ws = D.weekStart(k.date);
    const group = compact ? (k.date < t ? "Overdue" : D.diff(ws, D.weekStart(t)) === 0 ? "This week" : D.diff(ws, D.weekStart(t)) === 7 ? "Next week" : `Week of ${D.fmt(ws)}`)
      : `${MONTHS_LONG[D.month(k.date) - 1]} ${D.year(k.date)}`;
    if (group !== lastGroup) { html += `${lastGroup ? "</ul>" : ""}<h4 class="tgroup">${group}</h4><ul class="tasks">`; lastGroup = group; }
    const done = !!S.done[k.key];
    html += `<li class="task t-${k.type} ${done ? "done" : ""}" style="--c:${catOf(k.crop).color}">
      <label><input type="checkbox" data-act="task-done" data-key="${esc(k.key)}" ${done ? "checked" : ""}>
      <span class="ti">${icon[k.type]}</span>
      <span class="tt"><b>${esc(k.text)}</b><span class="muted">${esc(k.qty)}</span></span>
      <span class="td">${D.fmt(k.date, { weekday: "short", day: "numeric", month: "short" })}</span></label></li>`;
  });
  return html + (lastGroup ? "</ul>" : "");
}

function heroArt(season) {
  const sun = season === "Winter" ? "#f6e7b0" : "#f4b63f";
  return `<svg viewBox="0 0 320 200" width="100%" height="100%">
    <circle cx="245" cy="58" r="30" fill="${sun}" opacity=".95"/>
    <path d="M0 140 Q60 95 120 125 T240 110 T320 120 V200 H0Z" fill="#7aa35a" opacity=".55"/>
    <path d="M0 160 Q80 120 160 150 T320 140 V200 H0Z" fill="#4f7d3a" opacity=".8"/>
    <path d="M0 200 V175 Q160 150 320 172 V200Z" fill="#6b4a2b"/>
    ${[40, 85, 130, 175, 220, 265].map((x, i) => `
      <g transform="translate(${x} ${172 - (i % 2) * 3})">
        <path d="M0 0 C-2 -14 -10 -18 -16 -20 C-12 -10 -6 -4 0 0Z" fill="#3d8b37"/>
        <path d="M0 0 C2 -16 10 -22 18 -24 C14 -12 7 -4 0 0Z" fill="#5aa64a"/>
        <path d="M0 2 V-10" stroke="#2f5d2a" stroke-width="2"/>
      </g>`).join("")}
  </svg>`;
}

/* ========================= CALENDAR VIEW ============================ */
function viewCalendar() {
  const order = monthOrder();
  const cur = D.month(D.today());
  const q = UI.calSearch.toLowerCase();
  const crops = CROPS.filter(c => (UI.calCat === "all" || c.cat === UI.calCat) && (!UI.calMine || S.crops[c.id].on) && (!q || c.name.toLowerCase().includes(q)));
  const groups = Object.keys(CATEGORIES).map(k => ({ k, crops: crops.filter(c => c.cat === k) })).filter(g => g.crops.length);

  return `
  <section class="page-h">
    <h1>Year at a glance</h1>
    <p class="lede">When to sow and plant every crop in ${esc(REGION.place)}, starting from this month. Solid blocks are the
      ${REGION.isCanterbury ? "Planting Season sowing window. Striped blocks are months the Tui calendar also lists." : "sowing window worked out from your local temperatures and frost dates."} The thin bar underneath shows roughly when that crop is ready to eat.</p>
  </section>
  <div class="toolbar">
    <div class="seg">${[["all", "All"], ...Object.entries(CATEGORIES).map(([k, v]) => [k, v.label])].map(([k, l]) =>
      `<button class="${UI.calCat === k ? "on" : ""}" data-act="cal-cat" data-k="${k}">${l}</button>`).join("")}</div>
    <label class="tog"><input type="checkbox" data-act="cal-mine" ${UI.calMine ? "checked" : ""}> Only crops in my plan</label>
    <input class="search" type="search" placeholder="Search crops…" value="${esc(UI.calSearch)}" data-input="cal-search">
  </div>
  <div class="legend">
    <span><i class="lg ps"></i>Sow / plant (${REGION.isCanterbury ? "Planting Season, Canterbury" : "local climate"})</span>
    ${REGION.isCanterbury ? `<span><i class="lg tui"></i>Also listed by Tui</span>` : ""}
    <span><i class="lg hv"></i>Typical harvest</span>
    <span><i class="lg frost"></i>Frost risk months</span>
  </div>
  <div class="cal-wrap card">
  <table class="cal">
    <thead><tr><th class="cn">Crop</th>${order.map(m => `<th class="${m === cur ? "now" : ""} ${frostMonth(m) ? "frost" : ""}">${MONTHS[m - 1]}</th>`).join("")}<th class="wn">Window</th></tr></thead>
    <tbody>${groups.map(g => `
      <tr class="grp"><td colspan="14"><span class="dot" style="--c:${CATEGORIES[g.k].color}"></span>${CATEGORIES[g.k].label}</td></tr>
      ${g.crops.map(c => {
        const hv = harvestMonthsFor(c);
        return `<tr>
        <td class="cn"><button class="linkish" data-act="open-crop" data-id="${c.id}"><span class="em">${c.emoji}</span>${esc(c.name)}</button>${S.crops[c.id].on ? `<span class="mini-tag">plan</span>` : ""}</td>
        ${order.map(m => {
          const ps = c.ps.includes(m), tui = c.tui && c.tui.includes(m);
          return `<td class="${m === cur ? "now" : ""} ${frostMonth(m) ? "frost" : ""}"
            data-tipc="${c.id}" data-tipm="${m}">
            <span class="blk ${ps ? "ps" : tui ? "tui" : ""}" style="--c:${catOf(c).color}"></span>
            <span class="hbar ${hv.has(m) ? "on" : ""}" style="--c:${catOf(c).color}"></span></td>`;
        }).join("")}
        <td class="wn">${windowText(c.ps)}</td></tr>`;
      }).join("")}`).join("")}
    </tbody>
  </table>
  </div>`;
}

/* ========================== PLANNER VIEW =========================== */
function viewPlanner() {
  const on = PLAN;
  const off = CROPS.filter(c => !S.crops[c.id].on);
  return `
  <section class="page-h">
    <h1>Succession planner</h1>
    <p class="lede">Tell it how much your household eats. It works out how many plants to sow, and how often, so harvests overlap
      instead of arriving all at once. Change any number and the plan, charts and job list update straight away.</p>
  </section>
  <div class="planner">
    <aside class="side">
      <div class="card sticky" id="side-summary">${sideSummary()}</div>
    </aside>
    <div class="cards">
      ${on.length ? groupCards(on) : `<div class="card empty">No crops in your plan yet. Add some from the list below.</div>`}
      <section class="card add-crops">
        <div class="card-h"><h2>Add crops to your plan</h2></div>
        ${Object.entries(CATEGORIES).map(([k, v]) => {
          const list = off.filter(c => c.cat === k);
          return list.length ? `<h3 class="sub">${v.label}</h3><div class="chips">${list.map(c =>
            `<button class="chip add" data-act="toggle-crop" data-id="${c.id}" style="--c:${v.color};--s:${v.soft}"><span class="em">${c.emoji}</span>${esc(c.name)} <b>+</b></button>`).join("")}</div>` : "";
        }).join("")}
      </section>
    </div>
  </div>`;
}

function groupCards(entries) {
  return Object.keys(CATEGORIES).map(k => {
    const list = entries.filter(p => p.crop.cat === k);
    if (!list.length) return "";
    return `<h2 class="cat-h"><span class="dot" style="--c:${CATEGORIES[k].color}"></span>${CATEGORIES[k].label}</h2>${list.map(cropCard).join("")}`;
  }).join("");
}

function sideSummary() {
  const space = spaceByWeek(PLAN, S);
  const peak = Math.max(0, ...space);
  const sowings = TASKS.filter(t => t.type === "sow" || t.type === "plant").length;
  const covered = PLAN.reduce((a, p) => a + p.sup.covered, 0), hw = PLAN.reduce((a, p) => a + p.sup.harvestWeeks, 0);
  return `
    <h2>Your household</h2>
    <div class="field">
      <label>People eating from the garden</label>
      <div class="stepper big"><button data-act="people" data-d="-1" aria-label="fewer people">−</button><output>${S.people}</output><button data-act="people" data-d="1" aria-label="more people">+</button></div>
    </div>
    <div class="field">
      <label>Safety margin <output id="bufout">${S.buffer}%</output></label>
      <input type="range" min="0" max="60" step="5" value="${S.buffer}" data-input="buffer" data-change="buffer">
      <small class="muted">Extra plants to allow for slugs, failures and gifts to the neighbours.</small>
    </div>
    <div class="field">
      <label>Plan starts</label>
      <input type="date" value="${D.iso(startDate(S))}" data-change="start">
      <small class="muted">The plan runs 12 months from here. <button class="linkish small" data-act="start-today">Reset to today</button></small>
    </div>
    <hr>
    <div class="stats">
      <div><b>${PLAN.length}</b><span>crops</span></div>
      <div><b>${sowings}</b><span>sowings / plantings</span></div>
      <div><b>${peak.toFixed(1)} m²</b><span>peak bed space</span></div>
      <div><b>${hw ? Math.round(covered / hw * 100) : 0}%</b><span>harvest weeks fully covered</span></div>
    </div>
    ${spaceChart(space)}
    <div class="side-actions">
      <a class="btn" href="#plan">📅 Open the planting calendar</a>
    </div>`;
}

function spaceChart(space) {
  const W = 280, H = 70, n = space.length, max = Math.max(1, ...space);
  const bw = W / n;
  const start = D.weekStart(startDate(S));
  return `<div class="spacechart"><div class="muted small">Bed space in use through the year</div>
  <svg viewBox="0 0 ${W} ${H + 14}" width="100%">
    ${space.map((v, i) => `<rect x="${i * bw + 0.5}" y="${H - v / max * H}" width="${Math.max(1, bw - 1)}" height="${Math.max(0, v / max * H)}" rx="1" fill="#7cc26f" data-tiph="${esc(`Week of ${D.fmt(D.add(start, i * 7))}: ${v.toFixed(1)} m² in use`)}"/>`).join("")}
    ${[0, 13, 26, 39].map(w => `<text x="${w * bw}" y="${H + 12}" class="ax">${MONTHS[D.month(D.add(start, w * 7)) - 1]}</text>`).join("")}
  </svg></div>`;
}

function cropCard(p) {
  const { crop, cs, batches, sup, advice } = p;
  const cat = catOf(crop);
  const active = batches.filter(b => !b.skipped && !b.noMature);
  const sized = active.length ? active : batches;
  const n = sized[0] ? sized[0].plants : plantsPerBatch(crop, cs, S);
  const nMin = sized.length ? Math.min(...sized.map(b => b.plants)) : n;
  const nMax = sized.length ? Math.max(...sized.map(b => b.plants)) : n;
  const nTxt = nMin === nMax ? `${nMin}` : `${nMin}–${nMax}`;
  const auto = cs.plants == null;
  let plan;
  if (!batches.length) plan = `No sowing window in the next 12 months.`;
  else if (crop.mode === "perennial") plan = `Plant <b>${n} ${crop.how === "crown" ? "crowns" : "plants"}</b> around ${D.fmt(batches[0].date, { month: "long" })}. They crop for years.`;
  else if (crop.mode === "store") plan = `${crop.window === "plant" ? "Plant" : "Sow"} <b>${n} plants</b> once, around <b>${D.fmt(batches[0].date)}</b>. That's about ${Math.round(n * crop.yield)} ${esc(crop.units)}, enough for ~${cs.storeWeeks || crop.storeWeeks} weeks.`;
  else plan = `${crop.window === "plant" ? "Plant" : "Sow"} <b>${nTxt} plants every ${weeksTxt(cs.interval)}</b> while the window is open. That's <b>${active.length} ${crop.window === "plant" ? "plantings" : "sowings"}</b> in the next year (${windowText(crop.ps)}).${nMin !== nMax ? ` <span class="muted small">Sowings near the start or end of a season are bigger, because fewer sowings are cropping alongside them.</span>` : ""}`;

  const step = stepFor(cs.perWeek);
  return `
  <article class="crop-card" data-card="${crop.id}" style="--c:${cat.color};--s:${cat.soft}">
    <header>
      <span class="em big">${crop.emoji}</span>
      <div class="ch">
        <h3><button class="linkish" data-act="open-crop" data-id="${crop.id}">${esc(crop.name)}</button></h3>
        <div class="meta"><span class="pill" style="background:var(--s)">${badgeMode(crop)}</span>
        <span class="muted">${windowText(crop.ps)} · ready in ${crop.dtm[0]}–${crop.dtm[1]} days${crop.window === "plant" ? " from planting" : ""}</span></div>
      </div>
      <button class="icon-btn" data-act="toggle-crop" data-id="${crop.id}" title="Remove from plan" aria-label="Remove ${esc(crop.name)} from plan">✕</button>
    </header>
    <p class="plan-line">${plan}</p>
    <div class="controls">
      <div class="ctl">
        <label>Each person eats</label>
        <div class="stepper"><button data-act="perweek" data-id="${crop.id}" data-d="-${step}">−</button><output>${nice(cs.perWeek)}</output><button data-act="perweek" data-id="${crop.id}" data-d="${step}">+</button></div>
        <small>${esc(crop.units)} / week</small>
      </div>
      ${(crop.mode === "succession" || crop.mode === "few") ? `
      <div class="ctl grow">
        <label>Sow every <output data-out="int-${crop.id}">${weeksTxt(cs.interval)}</output></label>
        <input type="range" min="${crop.intervalRange[0]}" max="${crop.intervalRange[1]}" step="7" value="${cs.interval}" data-input="interval" data-change="interval" data-id="${crop.id}">
        <small>Suggested: ${weeksTxt(crop.interval)}</small>
      </div>` : ""}
      ${crop.mode === "store" ? `
      <div class="ctl">
        <label>Store enough for</label>
        <div class="stepper"><button data-act="storeweeks" data-id="${crop.id}" data-d="-2">−</button><output>${cs.storeWeeks || crop.storeWeeks}</output><button data-act="storeweeks" data-id="${crop.id}" data-d="2">+</button></div>
        <small>weeks</small>
      </div>` : ""}
      <div class="ctl">
        <label>Plants per ${crop.mode === "succession" || crop.mode === "few" ? "sowing" : "planting"} ${auto ? `<span class="pill tiny">auto</span>` : `<button class="linkish small" data-act="plants-reset" data-id="${crop.id}">reset to auto</button>`}</label>
        <div class="stepper"><button data-act="plants" data-id="${crop.id}" data-d="-1">−</button><output>${nTxt}</output><button data-act="plants" data-id="${crop.id}" data-d="1">+</button></div>
        <small>${crop.yield} ${esc(crop.units)} per plant (est.)</small>
      </div>
    </div>
    ${crop.mode === "perennial" ? "" : supplyChart(p)}
    ${batches.length && crop.mode !== "perennial" ? `<div class="batches"><button class="btn ghost small" data-act="cal-crop-open" data-id="${crop.id}">📅 Show on calendar</button><span class="muted small">${crop.mode === "store" ? "Planting" : "Sowings"} (click one to skip it):</span>
      ${batches.map(b => `<button class="bchip ${b.skipped ? "skipped" : ""} ${b.noMature ? "dead" : ""}" data-act="skip" data-key="${esc(b.key)}" data-bk="${esc(b.key)}">
        ${D.fmt(b.date)}<small>${b.plants}</small></button>`).join("")}</div>` : ""}
    ${advice.length ? `<ul class="advice">${advice.map(a => `<li class="${a.kind}">${a.kind === "warn" ? "⚠️" : "💡"} ${esc(a.text)}</li>`).join("")}</ul>` : ""}
    <details class="tips"><summary>Growing notes for ${REGION.name}</summary>
      <p class="note">📍 ${esc(crop.note)}</p>
      <ul>${crop.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
      <p class="muted small">Varieties: ${esc(crop.varieties)} · Spacing ${crop.spacing} cm, rows ${crop.row} cm</p>
    </details>
  </article>`;
}

/* Supply vs need chart: stacked weekly bars by sowing, need as dashed line */
function supplyChart(p) {
  const { crop, sup } = p;
  const W = 720, H = 120, L = 34, B = 18, T = 8;
  const n = sup.series.length;
  const bw = (W - L) / n;
  const max = Math.max(sup.need * 1.6, ...sup.series.map(s => s.total)) || 1;
  const y = v => T + (H - T) - v / max * (H - T);
  const color = catOf(crop).color;
  const tint = mix(color, "#1e2f19", 0.45);
  let bars = "";
  sup.series.forEach((s, w) => {
    let acc = 0;
    const x = L + w * bw + 1;
    s.parts.sort((a, b) => a.b.i - b.b.i).forEach(part => {
      const h0 = y(acc), h1 = y(acc + part.v);
      const hh = h0 - h1;
      if (hh > 0.4) bars += `<rect x="${x}" y="${h1 + (acc > 0 ? 1 : 0)}" width="${Math.max(1, bw - 2)}" height="${Math.max(0.5, hh - (acc > 0 ? 1 : 0))}" rx="${acc === 0 ? 0 : 1.5}" fill="${part.b.i % 2 ? tint : color}"/>`;
      acc += part.v;
    });
  });
  // months
  let ticks = "";
  sup.series.forEach((s, w) => {
    const d = s.date;
    const prev = D.add(d, -7);
    if (w === 0 || D.month(prev) !== D.month(d)) {
      const x = L + w * bw;
      ticks += `<line x1="${x}" x2="${x}" y1="${T}" y2="${H}" class="grid"/><text x="${x + 3}" y="${H + 13}" class="ax">${MONTHS[D.month(d) - 1]}</text>`;
    }
  });
  const ny = y(sup.need);
  const hits = sup.series.map((s, w) => `<rect class="hit" x="${L + w * bw}" y="0" width="${bw}" height="${H}" data-sup="${crop.id}" data-w="${w}"/>`).join("");
  const pct = sup.harvestWeeks ? Math.round(sup.covered / sup.harvestWeeks * 100) : 0;
  return `<figure class="supply">
    <figcaption><span><b>Supply vs need</b> · harvest in ${sup.harvestWeeks} of the next ${sup.weeks} weeks</span>
      <span class="legend-mini"><i style="background:${color}"></i><i style="background:${tint}"></i> alternate sowings <i class="dash"></i> need (${nice(sup.need)} ${esc(crop.units)}/wk)</span>
      ${sup.harvestWeeks ? `<span class="pill ${pct >= 80 ? "ok" : pct >= 50 ? "mid" : "low"}">${pct}% of harvest weeks covered</span>` : `<span class="pill">First harvest after this 12-month view${p.batches[0] && !p.batches[0].noMature ? ` (~${D.fmt(p.batches[0].hStart, { month: "short", year: "numeric" })})` : ""}</span>`}</figcaption>
    <svg viewBox="0 0 ${W} ${H + B}" width="100%" role="img" aria-label="Weekly supply of ${esc(crop.name)} compared with household need">
      <line x1="${L}" x2="${W}" y1="${H}" y2="${H}" class="base"/>
      ${ticks}${bars}
      <line x1="${L}" x2="${W}" y1="${ny}" y2="${ny}" class="need"/>
      <text x="${L - 4}" y="${ny + 3}" class="ax end">${nice(sup.need)}</text>
      <text x="${L - 4}" y="${H}" class="ax end">0</text>
      ${hits}
    </svg></figure>`;
}

function mix(a, b, t) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = p(a), [r2, g2, b2] = p(b);
  const h = v => Math.round(v).toString(16).padStart(2, "0");
  return "#" + h(r1 + (r2 - r1) * t) + h(g1 + (g2 - g1) * t) + h(b1 + (b2 - b1) * t);
}

/* ============================ PLAN VIEW ============================ */
function viewPlan() {
  const t = D.today();
  const upcoming = TASKS.filter(k => k.date >= D.add(t, -30));
  return `
  <section class="page-h">
    <h1>Planting calendar</h1>
    <p class="lede">Every sowing, planting and first harvest in your plan, day by day. Click a day to tick off jobs or move them.
      Drag a job to another day and its whole sowing moves, with transplanting and harvest dates following.</p>
    <div class="actions">
      <button class="btn" data-act="ics">📆 Add jobs to my calendar (.ics)</button>
      <button class="btn ghost" data-act="print">🖨️ Print plan</button>
    </div>
  </section>
  ${PLAN.length ? calendarBlock() : `<section class="card"><p class="empty">No crops in your plan yet. Add some in the <a href="#planner">Succession planner</a>.</p></section>`}
  <section class="card gantt-card">
    <div class="card-h"><h2>Year timeline</h2><span class="muted">pale = growing, solid = picking${REGION.frostFree ? "" : ` · shaded band = frost season (~${mdTxt(REGION.firstFrost)} to ${mdTxt(REGION.lastFrost)})`}</span></div>
    ${gantt()}</section>`;
}

function gantt() {
  const start = startDate(S), end = D.add(start, S.horizon);
  const W = 1100, L = 225, R = 10, top = 28;
  const xs = d => L + Math.max(0, Math.min(1, D.diff(d, start) / S.horizon)) * (W - L - R);
  let y = top, rows = "";
  PLAN.forEach(p => {
    const { crop, batches } = p;
    const color = catOf(crop).color, soft = catOf(crop).soft;
    // lanes
    const lanes = [];
    const placed = batches.filter(b => !b.skipped).map(b => {
      const from = b.sowIndoors || b.date;
      const to = crop.mode === "store" ? D.add(b.hStart, Math.min(crop.span, 30)) : b.hEnd;
      let lane = lanes.findIndex(e => e <= from);
      if (lane < 0) { lane = lanes.length; lanes.push(to); } else lanes[lane] = to;
      return { b, from, to, lane };
    });
    const nL = Math.max(1, lanes.length), lh = 9, rh = Math.max(26, nL * lh + 10);
    rows += `<g class="grow-row"><rect x="0" y="${y}" width="${W}" height="${rh}" class="rowbg"/>
      <text x="10" y="${y + rh / 2 + 4}" class="rl">${crop.emoji} ${esc(crop.name)}</text>`;
    if (crop.mode === "perennial") {
      // shade harvest months
      for (let d = D.make(D.year(start), D.month(start), 1); d < end; d = D.firstOfNextMonth(d)) {
        if (crop.harvestMonths.includes(D.month(d))) {
          rows += `<rect x="${xs(d)}" y="${y + rh / 2 - 4}" width="${xs(D.firstOfNextMonth(d)) - xs(d) - 1}" height="8" rx="3" fill="${color}" opacity=".85"/>`;
        }
      }
      if (batches[0]) rows += `<circle cx="${xs(batches[0].date)}" cy="${y + rh / 2}" r="5" fill="#1e2f19" stroke="${color}" stroke-width="2" data-gk="${esc(batches[0].key)}"/>`;
    }
    else placed.forEach(({ b, from, to, lane }) => {
      const yy = y + 5 + lane * lh;
      const g0 = xs(from), g1 = xs(b.hStart), h1 = xs(to);
      rows += `<g data-gk="${esc(b.key)}" class="gb">
        <rect x="${g0}" y="${yy}" width="${Math.max(2, g1 - g0)}" height="${lh - 3}" rx="3" fill="${soft}" stroke="${color}" stroke-opacity=".35"/>
        ${b.noMature ? "" : `<rect x="${g1}" y="${yy}" width="${Math.max(2, h1 - g1)}" height="${lh - 3}" rx="3" fill="${color}"/>`}
        ${crop.mode === "store" && !b.noMature ? `<line x1="${h1}" x2="${xs(D.add(b.hStart, (b.plants * crop.yield) / (p.sup.need / 7 || 1)))}" y1="${yy + 3}" y2="${yy + 3}" stroke="${color}" stroke-dasharray="2 3" stroke-width="2"/>` : ""}
      </g>`;
    });
    rows += `</g>`;
    y += rh;
  });
  const H = y + 8;
  // frost band(s)
  let frost = "";
  for (let yr = D.year(start) - 1; !REGION.frostFree && yr <= D.year(end); yr++) {
    const f0 = D.make(yr, REGION.firstFrost[0], REGION.firstFrost[1]), f1 = D.nextMD(f0, REGION.lastFrost);
    if (f1 < start || f0 > end) continue;
    frost += `<rect x="${xs(f0)}" y="${top}" width="${xs(f1) - xs(f0)}" height="${H - top}" class="frostband"/>
      <text x="${(xs(f0) + xs(f1)) / 2}" y="${H - 6}" class="ax mid frost-t">❄ frost season</text>`;
  }
  let months = "";
  for (let d = D.make(D.year(start), D.month(start), 1); d < end; d = D.firstOfNextMonth(d)) {
    const x = xs(d < start ? start : d);
    months += `<line x1="${x}" x2="${x}" y1="${top}" y2="${H}" class="grid"/><text x="${x + 4}" y="${top - 6 + (frost ? 0 : 0)}" class="ax">${MONTHS[D.month(d) - 1]}${D.month(d) === 1 ? " " + D.year(d) : ""}</text>`;
  }
  const tx = xs(D.today());
  if (!PLAN.length) return `<p class="empty">Add crops in the planner to see your timeline.</p>`;
  return `<div class="gantt-scroll"><svg viewBox="0 0 ${W} ${H}" width="100%" style="min-width:900px" class="gantt">
    ${frost}${months}${rows}
    <line x1="${tx}" x2="${tx}" y1="${top - 2}" y2="${H}" class="today"/><text x="${tx + 3}" y="${H - 4}" class="ax today-t">today</text>
  </svg></div>`;
}

/* =========================== GUIDE VIEW ============================ */
function viewGuide() {
  const q = UI.guideSearch.toLowerCase();
  const crops = CROPS.filter(c => (UI.guideCat === "all" || c.cat === UI.guideCat) && (!q || c.name.toLowerCase().includes(q) || c.varieties.toLowerCase().includes(q)));
  return `
  <section class="page-h">
    <h1>Crop guide</h1>
    <p class="lede">${CROPS.length} vegetables, herbs and perennials with ${esc(REGION.place)} sowing windows, a short growing guide, days to harvest, spacing and succession advice.</p>
  </section>
  <div class="toolbar">
    <div class="seg">${[["all", "All"], ...Object.entries(CATEGORIES).map(([k, v]) => [k, v.label])].map(([k, l]) =>
      `<button class="${UI.guideCat === k ? "on" : ""}" data-act="guide-cat" data-k="${k}">${l}</button>`).join("")}</div>
    <input class="search" type="search" placeholder="Search crops or varieties…" value="${esc(UI.guideSearch)}" data-input="guide-search">
  </div>
  <div class="guide-grid">${crops.map(c => `
    <button class="gcard" data-act="open-crop" data-id="${c.id}" style="--c:${catOf(c).color};--s:${catOf(c).soft}">
      <div class="gtop"><span class="em big">${c.emoji}</span>${S.crops[c.id].on ? `<span class="pill tiny">in plan</span>` : ""}</div>
      <h3>${esc(c.name)}</h3>
      <div class="muted small">${windowText(c.ps)} · ${c.dtm[0]}–${c.dtm[1]} days</div>
      ${monthStrip(c, { order: [1,2,3,4,5,6,7,8,9,10,11,12] })}
      <div class="gfoot">${badgeMode(c)}${c.tender ? " · ❄ frost tender" : ""}</div>
    </button>`).join("")}</div>`;
}

function cropModal(id) {
  const c = cropById[id], cs = S.crops[id], cat = catOf(c);
  const order = [1,2,3,4,5,6,7,8,9,10,11,12];
  const hv = harvestMonthsFor(c);
  return `<div class="modal-bg" data-act="close-modal"></div>
  <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(c.name)}" style="--c:${cat.color};--s:${cat.soft}">
    <button class="icon-btn close" data-act="close-modal" aria-label="Close">✕</button>
    <header><span class="em huge">${c.emoji}</span><div><div class="eyebrow">${cat.label} · ${badgeMode(c)}</div><h2>${esc(c.name)}</h2></div></header>
    <div class="mcal">
      <div class="mrow"><span>Sow / plant</span>${order.map(m => `<i class="${c.ps.includes(m) ? "ps" : c.tui && c.tui.includes(m) ? "tui" : ""}" title="${MONTHS_LONG[m - 1]}"></i>`).join("")}</div>
      <div class="mrow"><span>Harvest</span>${order.map(m => `<i class="${hv.has(m) ? "hv" : ""}"></i>`).join("")}</div>
      <div class="mrow lbl"><span></span>${order.map(m => `<b>${MONTHS[m - 1][0]}</b>`).join("")}</div>
    </div>
    <p class="note">📍 <b>${esc(REGION.short)}:</b> ${esc(c.note)}</p>
    <h3>How to grow it</h3>
    ${guideBlock(c)}
    ${c.care && c.care.length ? `<h3>Looking after it through the year</h3><ul class="tiplist">${c.care.map(([ms, t, how]) => `<li><b>${windowText(ms)}: ${esc(t)}.</b> ${esc(how)}</li>`).join("")}</ul>` : ""}
    <dl class="facts">
      <div><dt>${REGION.isCanterbury ? "Planting Season window" : "Sowing window"}</dt><dd>${windowText(c.ps)}</dd></div>
      ${REGION.isCanterbury ? `<div><dt>Tui planting months</dt><dd>${c.tui ? windowText(c.tui) : "not listed"}${c.tuiDays ? ` · harvest in ${c.tuiDays}${/\d$/.test(c.tuiDays) ? " days" : ""}` : ""}</dd></div>` : ""}
      <div><dt>Ready to eat</dt><dd>${c.dtm[0]}–${c.dtm[1]} days ${c.window === "plant" ? "from planting out" : "from sowing"} (summer)</dd></div>
      <div><dt>One planting crops for</dt><dd>~${c.span} days</dd></div>
      <div><dt>How</dt><dd>${HOW_LABEL[c.how]}${c.trayWeeks ? ` · ${c.window === "plant" ? "start seed " + c.trayWeeks + " weeks before planting" : "transplant after ~" + c.trayWeeks + " weeks"}` : ""}</dd></div>
      <div><dt>Spacing</dt><dd>${c.spacing} cm apart, rows ${c.row} cm</dd></div>
      ${c.mode === "succession" || c.mode === "few" ? `<div><dt>Succession</dt><dd>Sow every ${weeksTxt(c.interval)}</dd></div>` : ""}
      <div><dt>Frost</dt><dd>${c.tender ? "Tender, killed by frost" : "Hardy"}</dd></div>
    </dl>
    <h3>Tips</h3>${!REGION.isCanterbury && !REGION.south ? `<p class="muted small">Tips were written for a southern-hemisphere garden; months have been shifted to suit yours.</p>` : ""}
    <ul class="tiplist">${c.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
    <p><b>Varieties to try:</b> ${esc(c.varieties)}</p>
    <div class="modal-actions">
      <button class="btn" data-act="toggle-crop" data-id="${c.id}" data-close="1">${cs.on ? "Remove from my plan" : "＋ Add to my plan"}</button>
      ${cs.on ? `<a class="btn ghost" href="#planner" data-act="close-modal">Open in planner</a>` : ""}
    </div>
  </div>`;
}

/* =========================== ABOUT VIEW ============================ */
function viewAbout() {
  return `
  <section class="page-h"><h1>How it works</h1></section>
  <div class="grid-2">
  <section class="card prose">
    <h2>The succession maths</h2>
    <p>A single big sowing of lettuce gives twenty heads in the same fortnight, then nothing. Succession sowing means sowing
      a small batch every couple of weeks, so a new batch is ready just as the last one finishes.</p>
    <p>For each crop the planner uses three numbers: how much your household eats per week, how many days between sowings,
      and roughly how much one plant gives. Then:</p>
    <pre>plants per sowing = weekly need × (days between sowings ÷ 7)
                    ÷ yield per plant × (1 + safety margin)</pre>
    <p>Each sowing is given a harvest window: days to harvest (from Planting Season and Tui) plus how long one planting keeps cropping.
      When the harvest window is shorter than the gap between sowings, the chart shows gaps and the planner warns you.</p>
    <h3>Canterbury seasons</h3>
    <p>Plants grow more slowly as days shorten. A sowing's time to harvest is stretched by a monthly factor
      (×1.0 in midsummer up to ×1.8 in May–June), so an April broccoli sowing is shown maturing in late winter, not in 3 months.
      Frost-tender crops stop cropping at the average first frost (~20 April) and are only planted after the last frost (~10 October, or Labour Weekend to be safe).</p>
    <h3>Three kinds of crop</h3>
    <ul>
      <li><b>Little &amp; often</b>: lettuce, radish, carrots, beetroot, bok choy and peas. Small sowings every 2–5 weeks.</li>
      <li><b>2–3 plantings</b>: long croppers like silverbeet, kale, leeks, tomatoes and courgettes. A follow-up planting replaces tired plants.</li>
      <li><b>Grow &amp; store</b>: onions, garlic, main-crop potatoes and pumpkins. One planting sized to last the months you want, eaten from storage.</li>
    </ul>
    <h3>Estimates, not promises</h3>
    <p>Yields per plant and days to harvest vary with variety, soil, water and the weather. Use the safety margin, watch your first season, and
      adjust the numbers. The plan updates instantly.</p>
  </section>
  <section class="card prose">
    <h2>Sources</h2>
    <ul>
      <li><a href="https://www.plantingseason.co.nz/grow/canterbury/" target="_blank" rel="noopener">Planting Season: Canterbury planting calendar</a>: monthly sowing windows, local timing notes, frost dates (last ~10 Oct, first ~20 Apr, 192 frost-free days), days to harvest, spacing and succession advice from the crop pages.</li>
      <li><a href="https://tuigarden.co.nz/planting-calendar/?region=Canterbury" target="_blank" rel="noopener">Tui planting calendar: Canterbury</a>: planting months and "harvest in" days per crop (shown as striped months and in the crop guide).</li>
      <li><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>: for gardens outside Canterbury, ten years of daily temperatures (2015–2024) for your location. The planner works out your frost dates and monthly temperatures from these, then each crop's sowing window from its growing rules.</li>
    </ul>
    <p class="muted small">Data gathered December 2026. Where the two sources disagree, the planner uses the Planting Season window for scheduling
      (it is calibrated for Canterbury frosts) and shows Tui's extra months for reference.</p>
    <h2>Your data</h2>
    <p>Everything is saved in this browser on this computer, including your garden drawing. The only thing ever sent out is the place name you search for, and its map coordinates, to Open-Meteo's free weather service. Back up your plan or move it to another computer:</p>
    <div class="actions">
      <button class="btn ghost" data-act="export-json">⬇️ Save my plan (file)</button>
      <label class="btn ghost">⬆️ Load a saved plan<input type="file" accept="application/json" data-change="import" hidden></label>
      <button class="btn danger" data-act="reset-all">Start over</button>
    </div>
  </section>
  </div>`;
}

/* ============================== router ============================== */
const VIEWS = { today: viewToday, calendar: viewCalendar, planner: viewPlanner, plan: viewPlan, garden: () => viewGarden(), guide: viewGuide, about: viewAbout };

function render() {
  recompute();
  const v = VIEWS[UI.view] ? UI.view : "today";
  $("#view").innerHTML = VIEWS[v]();
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + v));
  document.body.dataset.view = v;
  const ln = $("#loc-name"); if (ln) ln.textContent = REGION.short;
}

function rerenderPlanner(cropId) {
  // update one card + the summary without losing scroll position
  recompute();
  if (UI.view !== "planner") return render();
  const p = PLAN.find(x => x.crop.id === cropId);
  const node = document.querySelector(`[data-card="${cropId}"]`);
  if (p && node) node.outerHTML = cropCard(p);
  const side = $("#side-summary"); if (side) side.innerHTML = sideSummary();
}

function route() {
  const h = (location.hash || "#today").slice(1);
  UI.view = VIEWS[h] ? h : "today";
  render();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);

/* ============================== events ============================== */
document.addEventListener("click", e => {
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const act = a.dataset.act, id = a.dataset.id;
  const cs = id ? S.crops[id] : null;
  switch (act) {
    case "open-crop": openModal(id); break;
    case "close-modal": closeModal(); break;
    case "toggle-crop":
      cs.on = !cs.on; persist();
      if (a.dataset.close) closeModal();
      render(); break;
    case "people": S.people = Math.max(1, Math.min(20, S.people + Number(a.dataset.d))); persist(); render(); break;
    case "perweek": {
      cs.perWeek = Math.max(0.25, Math.round((cs.perWeek + Number(a.dataset.d)) * 4) / 4); persist(); rerenderPlanner(id); break;
    }
    case "storeweeks": cs.storeWeeks = Math.max(2, (cs.storeWeeks || cropById[id].storeWeeks) + Number(a.dataset.d)); persist(); rerenderPlanner(id); break;
    case "plants": {
      const pe = PLAN.find(x => x.crop.id === id); const fb = pe && (pe.batches.find(b => !b.skipped && !b.noMature) || pe.batches[0]);
      const cur = cs.plants != null ? cs.plants : (fb ? fb.plants : plantsPerBatch(cropById[id], cs, S));
      cs.plants = Math.max(1, cur + Number(a.dataset.d)); persist(); rerenderPlanner(id); break;
    }
    case "plants-reset": cs.plants = null; persist(); rerenderPlanner(id); break;
    case "skip": {
      const k = a.dataset.key; if (S.skipped[k]) delete S.skipped[k]; else S.skipped[k] = true;
      persist(); rerenderPlanner(k.split("|")[0]); break;
    }
    case "task-done": {
      const k = a.dataset.key; if (a.checked) S.done[k] = true; else delete S.done[k]; persist();
      const li = a.closest(".task,.dpt"); if (li) li.classList.toggle("done", a.checked);
      if (UI.view === "plan" || UI.view === "today") render();
      return;
    }
    case "cal-cat": UI.calCat = a.dataset.k; render(); break;
    case "cal-mine": UI.calMine = a.checked; render(); break;
    case "guide-cat": UI.guideCat = a.dataset.k; render(); break;
    case "start-today": S.startISO = null; persist(); render(); break;
    case "ics": download("home-garden-jobs.ics", icsFor(TASKS.filter(t => t.date >= D.today())), "text/calendar"); break;
    case "print": window.print(); break;
    case "export-json": { const out = Object.assign({}, S); const img = localStorage.getItem(MAP_KEY); if (img) out.mapImage = img; download("home-garden-plan.json", JSON.stringify(out, null, 2), "application/json"); break; }
    case "reset-all":
      if (confirm("Clear your whole plan and start again with the default crops?")) { const loc = S.location; S = defaultState(); S.location = loc; persist(); render(); }
      break;
  }
});

document.addEventListener("input", e => {
  const t = e.target, k = t.dataset.input;
  if (!k) return;
  if (k === "interval") { const o = document.querySelector(`[data-out="int-${t.dataset.id}"]`); if (o) o.textContent = weeksTxt(Number(t.value)); }
  if (k === "buffer") { $("#bufout").textContent = t.value + "%"; }
  if (k === "cal-search" || k === "guide-search") {
    UI[k === "cal-search" ? "calSearch" : "guideSearch"] = t.value;
    const pos = t.selectionStart; render();
    const n = document.querySelector(`[data-input="${k}"]`); n.focus(); n.setSelectionRange(pos, pos);
  }
});

document.addEventListener("change", e => {
  const t = e.target, k = t.dataset.change;
  if (!k) return;
  if (k === "interval") { S.crops[t.dataset.id].interval = Number(t.value); persist(); rerenderPlanner(t.dataset.id); }
  if (k === "buffer") { S.buffer = Number(t.value); persist(); render(); }
  if (k === "start") { S.startISO = t.value || null; persist(); render(); }
  if (k === "import") {
    const f = t.files[0]; if (!f) return;
    f.text().then(txt => {
      try { const obj = JSON.parse(txt); if (!obj.crops) throw 0; if (obj.mapImage) { try { localStorage.setItem(MAP_KEY, obj.mapImage); } catch (e2) {} delete obj.mapImage; } localStorage.setItem(STORE_KEY, JSON.stringify(obj)); S = loadState(); applyLocation(S.location); render(); alert("Plan loaded."); }
      catch (err) { alert("That file doesn't look like a Home Garden plan."); }
    });
  }
});

/* tooltips via delegation */
document.addEventListener("mousemove", e => {
  const t = e.target;
  if (t.closest && t.closest("[data-tipt],[data-tipp],[data-tipk]")) return; // calendar.js handles these
  if (t.dataset && t.dataset.sup) {
    const p = PLAN.find(x => x.crop.id === t.dataset.sup); if (!p) return hideTip();
    const s = p.sup.series[Number(t.dataset.w)];
    const parts = s.parts.map(pt => `<div class="tr"><span>${pt.label === "from store" ? "Stored crop" : `Sowing ${D.fmt(pt.b.date)}`}</span><b>${nice(pt.v)}</b></div>`).join("");
    return showTip(e, `<div class="th">Week of ${D.fmt(s.date)}</div>${parts || `<div class="muted">Nothing to pick</div>`}
      <div class="tr tot"><span>Total</span><b>${nice(s.total)} ${esc(p.crop.units)}</b></div><div class="tr"><span>Household need</span><b>${nice(p.sup.need)}</b></div>`);
  }
  const g = t.closest && t.closest("[data-gk],[data-bk]");
  if (g) {
    const key = g.dataset.gk || g.dataset.bk;
    for (const p of PLAN) {
      const b = p.batches.find(x => x.key === key);
      if (b) {
        const c = p.crop;
        return showTip(e, `<div class="th">${c.emoji} ${esc(c.name)}</div>
          ${b.sowIndoors ? `<div class="tr"><span>Sow indoors</span><b>${D.fmt(b.sowIndoors)}</b></div>` : ""}
          <div class="tr"><span>${c.window === "plant" ? "Plant out" : "Sow"}</span><b>${D.fmt(b.date)}</b></div>
          ${b.transplant ? `<div class="tr"><span>Transplant</span><b>${D.fmt(b.transplant)}</b></div>` : ""}
          <div class="tr"><span>Plants</span><b>${b.plants}</b></div>
          ${b.noMature ? `<div class="warn">Won't mature before frost</div>` : `<div class="tr"><span>Harvest</span><b>${D.fmt(b.hStart)} – ${D.fmt(c.mode === "store" ? D.add(b.hStart, c.span) : b.hEnd)}</b></div>`}
          ${b.frostCut ? `<div class="muted">Cut short by first frost</div>` : ""}
          ${b.skipped ? `<div class="warn">Skipped</div>` : ""}`);
      }
    }
  }
  if (t.dataset && t.dataset.tipc) {
    const c = cropById[t.dataset.tipc], m = Number(t.dataset.tipm);
    const ps = c.ps.includes(m), tui = c.tui && c.tui.includes(m);
    return showTip(e, `<div class="th">${c.emoji} ${esc(c.name)} · ${MONTHS_LONG[m - 1]}</div>
      <div>${ps ? `✅ Sow / plant (${REGION.isCanterbury ? "Planting Season" : "local climate"})` : tui ? "◐ Tui lists this month" : "Not a sowing month"}</div>
      ${harvestMonthsFor(c).has(m) ? `<div>🧺 Usually harvesting</div>` : ""}`);
  }
  if (t.dataset && t.dataset.tiph) return showTip(e, esc(t.dataset.tiph));
  hideTip();
});
document.addEventListener("mouseleave", hideTip);

function openModal(id) {
  closeModal();
  const wrap = document.createElement("div");
  wrap.id = "modal"; wrap.innerHTML = cropModal(id);
  document.body.appendChild(wrap);
  document.body.classList.add("noscroll");
  $(".modal .close").focus();
}
function closeModal() { const m = $("#modal"); if (m) m.remove(); document.body.classList.remove("noscroll"); }
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

window.addEventListener("DOMContentLoaded", route);
