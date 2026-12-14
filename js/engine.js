/* =====================================================================
   Home Garden — planning engine
   Pure functions: dates, state, succession batches, supply modelling,
   tasks and calendar export. No DOM in here.
   ===================================================================== */

const DAY = 86400000;

/* ---------- dates (all dates are UTC midnight, so no DST surprises) -- */
const D = {
  make(y, m, d) { return new Date(Date.UTC(y, m - 1, d)); },
  today() { const n = new Date(); return D.make(n.getFullYear(), n.getMonth() + 1, n.getDate()); },
  add(date, days) { return new Date(date.getTime() + Math.round(days) * DAY); },
  diff(a, b) { return Math.round((a.getTime() - b.getTime()) / DAY); },
  month(date) { return date.getUTCMonth() + 1; },
  year(date) { return date.getUTCFullYear(); },
  iso(date) { return date.toISOString().slice(0, 10); },
  parse(iso) { const [y, m, d] = iso.split("-").map(Number); return D.make(y, m, d); },
  firstOfNextMonth(date) { return D.make(D.year(date) + (D.month(date) === 12 ? 1 : 0), D.month(date) === 12 ? 1 : D.month(date) + 1, 1); },
  fmt(date, opts) {
    return date.toLocaleDateString("en-NZ", Object.assign({ day: "numeric", month: "short", timeZone: "UTC" }, opts || {}));
  },
  fmtLong(date) { return D.fmt(date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }); },
  weekStart(date) { // Monday
    const wd = (date.getUTCDay() + 6) % 7; return D.add(date, -wd);
  },
  // next occurrence of [month, day] on/after date
  nextMD(date, md) {
    let c = D.make(D.year(date), md[0], md[1]);
    if (c < date) c = D.make(D.year(date) + 1, md[0], md[1]);
    return c;
  },
  prevMD(date, md) {
    let c = D.make(D.year(date), md[0], md[1]);
    if (c > date) c = D.make(D.year(date) - 1, md[0], md[1]);
    return c;
  }
};

const cropById = Object.fromEntries(CROPS.map(c => [c.id, c]));
const inWin = (crop, date) => crop.ps.includes(D.month(date));

/* ------------------------------- state ------------------------------ */
const STORE_KEY = "homegarden.canterbury.v1";
const DEFAULT_ON = ["lettuce-head","lettuce-leaf","rocket","spinach","silverbeet","bokchoy","broccoli","kale",
  "radish","beetroot","carrot","potato-early","potato-main","springonion","leek","onion","garlic",
  "peas","beans","tomato","zucchini","cucumber","corn","pumpkin","basil","coriander","parsley"];

function defaultCropSettings(c, on) {
  return { on, perWeek: c.perWeek, interval: c.interval, plants: null, storeWeeks: c.storeWeeks || null };
}

function defaultState() {
  const crops = {};
  CROPS.forEach(c => crops[c.id] = defaultCropSettings(c, DEFAULT_ON.includes(c.id)));
  return { version: 1, people: 2, buffer: 20, startISO: null, horizon: 365, crops, skipped: {}, done: {}, moved: {}, log: {}, pins: [], location: null };
}

function loadState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
  const def = defaultState();
  if (!s) return def;
  s = Object.assign(def, s);
  CROPS.forEach(c => { s.crops[c.id] = Object.assign(defaultCropSettings(c, false), s.crops[c.id] || {}); });
  return s;
}
function saveState(s) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) {} }
function startDate(s) { return s.startISO ? D.parse(s.startISO) : D.today(); }

/* ------------------------- frost / growth --------------------------- */
function nextFirstFrost(date) { return REGION.frostFree || !REGION.firstFrost ? D.add(date, 4000) : D.nextMD(date, REGION.firstFrost); }
const mdTxt = md => md ? `${md[1]} ${MONTHS[md[0] - 1]}` : "";
function growth(date) { return REGION.growthFactor[D.month(date)]; }

/* ---------------------- quantity per sowing ------------------------- */
function weeklyNeed(crop, cs, s) { return cs.perWeek * s.people; }

function plantsPerBatch(crop, cs, s) {
  if (cs.plants != null && cs.plants > 0) return cs.plants;
  const buf = 1 + s.buffer / 100;
  const need = weeklyNeed(crop, cs, s);
  let n;
  if (crop.mode === "perennial") n = crop.perPersonPlants * s.people;
  else if (crop.mode === "store") n = need * (cs.storeWeeks || crop.storeWeeks) / crop.yield * buf;
  else n = need * (cs.interval / 7) / crop.yield * buf;
  n = Math.ceil(n - 1e-9);
  return Math.max(n, crop.minPlants || 1);
}

/* Steady-state maths, shown to the user:
     plants per sowing = weekly need × (interval ÷ 7) ÷ yield per plant × (1 + buffer)
   Each sowing yields over `span` days; with a new sowing every `interval`
   days, about span/interval sowings overlap, so supply ≈ need. */

/* ------------------------- picking dates ---------------------------- */
function windowRunContains(crop, from, to) {
  // true if every month from `from` to `to` (inclusive) is in the window
  let d = D.make(D.year(from), D.month(from), 1);
  while (d <= to) { if (!inWin(crop, d)) return false; d = D.firstOfNextMonth(d); }
  return true;
}
function nextWindowDate(crop, from, until) {
  let d = from;
  while (d < until) { if (inWin(crop, d)) return d; d = D.firstOfNextMonth(d); }
  return null;
}
function storeDate(crop, start, end) {
  const best = crop.best;
  if (!best) return nextWindowDate(crop, start, end);
  const prev = D.prevMD(start, best);
  // best date already passed but we're still inside the same open window → go now
  if (inWin(crop, prev) && inWin(crop, start) && windowRunContains(crop, prev, start) && D.diff(start, prev) < 120) return start;
  const nb = D.nextMD(start, best);
  return inWin(crop, nb) ? nb : nextWindowDate(crop, start, end);
}

/* --------------------------- batches -------------------------------- */
function makeBatch(crop, cs, s, origDate, i) {
  // a sowing the gardener dragged to another day keeps its original key
  const origKey = crop.id + "|" + D.iso(origDate);
  const moved = s.moved && s.moved[origKey];
  const date = moved ? D.parse(moved) : origDate;
  // fixedDtm crops (garlic, shallots, perennials) already quote days for their usual season
  const f = crop.fixedDtm ? 1 : growth(date);
  const dtmMin = crop.dtm[0] * f, dtmMax = crop.dtm[1] * f, dtmMid = (dtmMin + dtmMax) / 2;
  const hStart = D.add(date, dtmMid);
  // in cool weather hardy crops also hold longer in the ground before bolting
  const spanEff = crop.span * (crop.tender ? 1 : Math.max(1, growth(hStart)));
  let hEnd = D.add(hStart, spanEff);
  let frostCut = false, noMature = false;
  if (crop.tender) {
    const ff = nextFirstFrost(date);
    if (hStart >= ff) noMature = true;
    else if (hEnd > ff) { hEnd = ff; frostCut = true; }
  }
  const plants = plantsPerBatch(crop, cs, s);
  const key = origKey;
  const b = {
    crop, i, key, date, origDate, moved: !!moved, outOfWindow: !inWin(crop, date), plants, hStart, hEnd, dtmMin, dtmMax, frostCut, noMature,
    skipped: !!s.skipped[key], factor: f, spanEff
  };
  if (crop.window === "plant" && crop.trayWeeks > 0) b.sowIndoors = D.add(date, -crop.trayWeeks * 7);
  if (crop.window === "sow" && crop.how === "tray") b.transplant = D.add(date, crop.trayWeeks * 7);
  if (crop.window === "sow" && crop.how === "either") b.transplantIfTray = D.add(date, crop.trayWeeks * 7);
  b.bedFrom = b.transplant || date;
  b.area = plants * crop.spacing * crop.row / 10000; // m²
  return b;
}

function batchesFor(crop, s) {
  const cs = s.crops[crop.id];
  const start = startDate(s), end = D.add(start, s.horizon);
  const out = [];
  if (crop.mode === "store" || crop.mode === "perennial") {
    const d = crop.mode === "store" ? storeDate(crop, start, end) : nextWindowDate(crop, start, end);
    if (d) out.push(makeBatch(crop, cs, s, d, 0));
    return out;
  }
  const step = Math.max(7, cs.interval || crop.interval);
  // spread the first sowings of a new plan across its first week so they
  // don't all land on one day (each crop gets its own weekday)
  const phase = (CROPS.indexOf(crop) * 3) % Math.min(7, step);
  let d = D.add(start, phase), i = 0, guard = 0;
  while (d < end && guard++ < 400) {
    if (inWin(crop, d)) { out.push(makeBatch(crop, cs, s, d, i++)); d = D.add(d, step); }
    else d = D.firstOfNextMonth(d);
  }
  sizeBatches(crop, cs, s, out, step);
  return out;
}

/* Size each sowing for the season it actually falls in.
   In a long, uninterrupted window about span/interval sowings are cropping
   at once, which gives the classic rule: plants = need × interval/7 ÷ yield.
   In a short window (e.g. tomatoes planted only in Nov–Dec) or late in a
   season fewer sowings overlap, so each one must be bigger. A frost that
   cuts the harvest short shrinks the span the plants have to cover. */
function sizeBatches(crop, cs, s, batches, step) {
  if (cs.plants != null && cs.plants > 0) { batches.forEach(b => setPlants(b, cs.plants)); return; }
  const need = weeklyNeed(crop, cs, s), buf = 1 + s.buffer / 100;
  // group into runs of the same open window
  let run = [], runs = [];
  batches.forEach((b, j) => {
    if (j && !windowRunContains(crop, batches[j - 1].date, b.date)) { runs.push(run); run = []; }
    run.push(b);
  });
  if (run.length) runs.push(run);
  runs.forEach(r => {
    const live = r.filter(b => !b.noMature && !s.skipped[b.key]);
    r.forEach(b => {
      const spanActual = Math.max(7, D.diff(b.hEnd, b.hStart));
      // k = how many sowings are cropping alongside this one, on average,
      // across its own harvest window (itself counts as 1)
      let k = 1;
      live.forEach(o => {
        if (o === b) return;
        const a0 = b.hStart > o.hStart ? b.hStart : o.hStart;
        const a1 = b.hEnd < o.hEnd ? b.hEnd : o.hEnd;
        const ov = D.diff(a1, a0);
        if (ov > 0) k += ov / spanActual;
      });
      // a lone sowing whose harvest is shorter than the gap can't fill it
      if (spanActual < step && k < 1.05) k = spanActual / step;
      let n = need * spanActual / (7 * crop.yield * k) * buf;
      n = Math.max(crop.minPlants || 1, Math.ceil(n - 1e-9));
      setPlants(b, n);
    });
  });
}
function setPlants(b, n) {
  b.plants = n;
  b.area = n * b.crop.spacing * b.crop.row / 10000;
}

/* ---------------------- supply modelling (weekly) ------------------- */
function supplyFor(crop, s, batches) {
  const cs = s.crops[crop.id];
  const start = D.weekStart(startDate(s));
  const weeks = Math.ceil(s.horizon / 7) + 1;
  const need = weeklyNeed(crop, cs, s);
  const series = Array.from({ length: weeks }, (_, w) => ({ w, date: D.add(start, w * 7), total: 0, parts: [] }));

  const addRange = (b, from, to, perDay, label) => {
    for (let w = 0; w < weeks; w++) {
      const ws = series[w].date, we = D.add(ws, 7);
      const o0 = from > ws ? from : ws, o1 = to < we ? to : we;
      const days = D.diff(o1, o0);
      if (days > 0) {
        const v = days * perDay;
        series[w].total += v;
        series[w].parts.push({ b, v, label });
      }
    }
  };

  batches.forEach(b => {
    if (b.skipped || b.noMature) return;
    const total = b.plants * crop.yield;
    if (crop.mode === "store") {
      // harvested in one go, then eaten from store at the household rate
      const perDay = need / 7;
      const lastDays = perDay > 0 ? total / perDay : 0;
      addRange(b, b.hStart, D.add(b.hStart, lastDays), perDay, "from store");
    } else if (crop.mode === "perennial") {
      // established plants: spread yield over harvest months every year
      const perDay = total / (crop.harvestMonths.length * 30.4);
      series.forEach(p => {
        if (crop.harvestMonths.includes(D.month(p.date))) {
          p.total += perDay * 7; p.parts.push({ b, v: perDay * 7, label: "established plants" });
        }
      });
    } else {
      const days = Math.max(1, D.diff(b.hEnd, b.hStart));
      // a frost-shortened batch still only yields what it had time for
      const perDay = total / b.spanEff;
      addRange(b, b.hStart, D.add(b.hStart, days), perDay, "fresh");
    }
  });

  // stats
  let harvestWeeks = 0, covered = 0, short = 0, glut = 0;
  series.forEach(p => {
    if (p.total > 0.01) {
      harvestWeeks++;
      if (p.total >= need * 0.75) covered++; else short++;
      if (p.total > need * 1.75) glut++;
    }
  });
  return { series, need, harvestWeeks, covered, short, glut, weeks };
}

/* ------------------------------ advice ------------------------------ */
function adviceFor(crop, s, batches, sup) {
  const cs = s.crops[crop.id];
  const out = [];
  const start = startDate(s);
  if (!batches.length) {
    out.push({ kind: "info", text: `No ${REGION.name} sowing window falls inside your plan period.` });
    return out;
  }
  if (!inWin(crop, start) && crop.mode !== "store" && crop.mode !== "perennial") {
    out.push({ kind: "info", text: `Window is closed right now. Next sowing opens ${D.fmt(batches[0].date, { month: "long", year: "numeric" })}.` });
  }
  if ((crop.mode === "succession") && crop.span < cs.interval * 0.85) {
    out.push({ kind: "warn", text: `One sowing crops for about ${crop.span} days but you sow every ${cs.interval} days, so expect gaps between pickings. Try ${Math.max(7, Math.floor(crop.span / 7) * 7)} days.` });
  }
  if (crop.mode === "succession" && cs.interval < crop.span / 3) {
    out.push({ kind: "info", text: `Very frequent sowings: you could sow every ${Math.round(crop.span / 2 / 7)} weeks with bigger batches for the same supply.` });
  }
  const dead = batches.filter(b => b.noMature && !b.skipped);
  if (dead.length) out.push({ kind: "warn", text: `${dead.length} sowing${dead.length > 1 ? "s" : ""} won't mature before the first frost (~${mdTxt(REGION.firstFrost)}). Skip them or use a tunnel house.` });
  const lateStart = batches[0];
  if (lateStart && lateStart.sowIndoors && lateStart.sowIndoors < start) {
    out.push({ kind: "info", text: `It's too late to raise ${crop.name.toLowerCase()} from seed for the first planting. Buy seedlings instead.` });
  }
  if (sup && sup.glut > 3 && crop.mode !== "store" && batches.some(b => b.plants >= 4)) out.push({ kind: "info", text: `Gluts in ${sup.glut} weeks. Try smaller, more frequent sowings or lower the buffer.` });
  return out;
}

/* ------------------------------ plan -------------------------------- */
function buildPlan(s) {
  const crops = CROPS.filter(c => s.crops[c.id].on);
  return crops.map(crop => {
    const batches = batchesFor(crop, s);
    const sup = supplyFor(crop, s, batches);
    return { crop, cs: s.crops[crop.id], batches, sup, advice: adviceFor(crop, s, batches, sup) };
  });
}

const HOW_LABEL = {
  direct: "Sow direct", tray: "Sow in trays", either: "Sow (direct or trays)",
  plant: "Plant out seedlings", tuber: "Plant seed potatoes", set: "Plant cloves/sets", crown: "Plant crowns"
};

function tasksFor(plan, s) {
  const start = startDate(s);
  const tasks = [];
  plan.forEach(({ crop, batches }) => {
    batches.forEach(b => {
      if (b.skipped) return;
      const n = b.plants, u = crop.mode === "perennial" ? "plants" : "plants";
      const eitherPlant = crop.window === "plant" && crop.how === "either";
      if (b.sowIndoors && !(eitherPlant && b.sowIndoors < start)) {
        if (b.sowIndoors >= start) tasks.push({ type: "indoor", date: b.sowIndoors, crop, b, text: `Sow ${crop.name} seed indoors`, qty: `${Math.ceil(n * 1.3)} seeds for ${n} plants` });
        else tasks.push({ type: "buy", date: D.add(b.date, -3) < start ? start : D.add(b.date, -3), crop, b, text: `Buy ${crop.name} seedlings`, qty: `${n} seedlings` });
      }
      const how = eitherPlant ? "Plant seedlings (or sow seed direct)" : crop.window === "plant" ? (HOW_LABEL[crop.how] || "Plant") : HOW_LABEL[crop.how];
      const qty = crop.how === "tuber" ? `${n} seed potatoes (${(n * crop.row * crop.spacing / 10000).toFixed(1)} m²)`
        : (crop.window === "sow" && crop.how === "direct") ? `${n} plants · ~${(n * crop.spacing / 100).toFixed(1)} m of row at ${crop.spacing} cm`
        : `${n} ${u}`;
      tasks.push({ type: crop.window === "plant" ? "plant" : "sow", date: b.date, crop, b, text: `${how}: ${crop.name}`, qty });
      if (b.transplant) tasks.push({ type: "transplant", date: b.transplant, crop, b, text: `Transplant ${crop.name} seedlings`, qty: `${n} plants, ${crop.spacing} cm apart` });
      if (!b.noMature && crop.mode !== "perennial") tasks.push({ type: "harvest", date: b.hStart, crop, b, text: `${crop.name} ready to pick`, qty: crop.mode === "store" ? `~${Math.round(n * crop.yield)} ${crop.units} to store` : `${crop.units} for ~${Math.round(D.diff(b.hEnd, b.hStart) / 7)} weeks` });
    });
  });
  tasks.forEach(t => t.key = `${t.b.key}|${t.type}`);
  tasks.sort((a, b) => a.date - b.date || a.crop.name.localeCompare(b.crop.name));
  return tasks;
}

/* bed-space occupancy per week (m²) */
function spaceByWeek(plan, s) {
  const start = D.weekStart(startDate(s));
  const weeks = Math.ceil(s.horizon / 7) + 1;
  const arr = new Array(weeks).fill(0);
  plan.forEach(({ crop, batches }) => batches.forEach(b => {
    if (b.skipped) return;
    let to = crop.mode === "store" ? D.add(b.hStart, crop.span) : b.hEnd;
    if (crop.mode === "perennial") to = D.add(start, weeks * 7);
    for (let w = 0; w < weeks; w++) {
      const ws = D.add(start, w * 7);
      if (b.bedFrom < D.add(ws, 7) && to > ws) arr[w] += b.area;
    }
  }));
  return arr;
}

/* ----------------- generic calendar (all crops, by month) ----------- */
function harvestMonthsFor(crop) {
  if (crop.mode === "perennial") return new Set(crop.harvestMonths);
  const set = new Set();
  const y = D.year(D.today());
  crop.ps.forEach(m => {
    [1, 15].forEach(day => {
      const d = D.make(y, m, day);
      const f = growth(d);
      let h0 = D.add(d, (crop.dtm[0] + crop.dtm[1]) / 2 * f);
      let len = crop.mode === "store" ? Math.min(crop.storeWeeks * 7, 300) : crop.span;
      let h1 = D.add(h0, len);
      if (crop.tender && crop.mode !== "store") { const ff = nextFirstFrost(d); if (h0 >= ff) return; if (h1 > ff) h1 = ff; }
      for (let x = h0; x <= h1; x = D.add(x, 10)) set.add(D.month(x));
    });
  });
  return set;
}

/* ------------------------------ export ------------------------------ */
function icsFor(tasks) {
  const esc = t => String(t).replace(/[,;\\]/g, m => "\\" + m).replace(/\n/g, "\\n");
  const ymd = d => D.iso(d).replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Home Garden//Canterbury Planner//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Home Garden"];
  tasks.forEach(t => {
    lines.push("BEGIN:VEVENT",
      `UID:${t.key.replace(/[^a-z0-9|-]/gi, "")}@homegarden.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(t.date)}`,
      `DTEND;VALUE=DATE:${ymd(D.add(t.date, 1))}`,
      `SUMMARY:${esc(t.crop.emoji + " " + t.text)}`,
      `DESCRIPTION:${esc(t.qty + (t.crop.note ? "\n\n" + t.crop.note : "") + (typeof guideSteps === "function" ? "\n\n" + guideSteps(t.crop).map(s => s.h + ": " + s.t).join("\n") : ""))}`,
      "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
