/* =====================================================================
   Home Garden — any garden, anywhere
   Canterbury uses the hand-checked Planting Season / Tui calendar.
   Anywhere else, the planner looks up ten years of daily temperatures
   for the chosen place (Open-Meteo, free, no account) and works out
   frost dates, monthly temperatures and each crop's sowing window
   from simple growing rules.
   ===================================================================== */

/* -------- snapshot of the hand-made Canterbury data, to restore ------ */
const CANTERBURY = {
  region: JSON.parse(JSON.stringify(REGION)),
  crops: Object.fromEntries(CROPS.map(c => [c.id, { ps: c.ps.slice(), tui: c.tui && c.tui.slice(), tuiDays: c.tuiDays, harvestMonths: c.harvestMonths && c.harvestMonths.slice(), note: c.note, tips: c.tips.slice(), best: c.best }])),
  notes: JSON.parse(JSON.stringify(MONTH_NOTES))
};
Object.assign(REGION, { sourceLabel: "Planting Season", isCanterbury: true, frostFree: false, south: true, place: "Canterbury, New Zealand", short: "Canterbury" });

/* --------------------------- growing rules --------------------------- */
// Temperatures are monthly mean air temperatures (°C).
// cool:   sow when lo ≤ T ≤ hi; growing period must average ≥ grow, stay ≤ heat
//         at harvest (else it bolts) and never have a month colder than cold.
// spud:   like cool, but shoots must come up after the last frost.
// warm:   frost tender; sow/plant after the last frost when T ≥ lo, mature before
//         the first frost, growing period averaging ≥ grow.
// winter: planted going into winter (garlic, shallots).
// per:    perennial; plant in the mild months.
const RULES = {
  "lettuce-head": ["cool", 8, 22, 9, 24, 0], "lettuce-leaf": ["cool", 6, 23, 8, 24, 0], rocket: ["cool", 6, 21, 7, 22, -2],
  spinach: ["cool", 4, 21, 5, 20, -4], silverbeet: ["cool", 9, 25, 8, 28, -3], celery: ["cool", 12, 22, 10, 24, 1],
  bokchoy: ["cool", 8, 21, 8, 23, 0], asiangreens: ["cool", 7, 22, 7, 23, -1], broccoli: ["cool", 8, 22, 9, 25, -2],
  broccolini: ["cool", 9, 22, 9, 23, -1], cauliflower: ["cool", 8, 21, 9, 24, -1], cabbage: ["cool", 7, 22, 7, 26, -4],
  brussels: ["cool", 10, 21, 8, 22, -8], kale: ["cool", 6, 22, 6, 26, -8], kohlrabi: ["cool", 7, 22, 8, 24, -2],
  radish: ["cool", 5, 22, 6, 23, -1], beetroot: ["cool", 8, 24, 9, 26, -1], carrot: ["cool", 8, 24, 9, 26, -2],
  parsnip: ["cool", 8, 21, 7, 25, -10], turnip: ["cool", 6, 22, 6, 23, -3], swede: ["cool", 10, 19, 7, 20, -8],
  celeriac: ["cool", 12, 21, 10, 23, -2], springonion: ["cool", 8, 25, 8, 28, -5], leek: ["cool", 9, 22, 7, 26, -8],
  onion: ["cool", 6, 18, 7, 26, -6], parsley: ["cool", 9, 24, 8, 28, -5], coriander: ["cool", 8, 20, 9, 23, -2],
  dill: ["cool", 11, 22, 11, 24, 0], peas: ["cool", 6, 18, 8, 22, -2], snowpeas: ["cool", 6, 18, 8, 22, -2],
  broadbeans: ["cool", 4, 15, 6, 19, -5],
  "potato-early": ["spud", 6, 20, 10, 24, -20], "potato-main": ["spud", 7, 20, 11, 25, -20],
  nzspinach: ["warm", 15, 30, 15], beans: ["warm", 14, 30, 16], climbingbeans: ["warm", 14, 30, 16],
  tomato: ["warm", 13, 30, 16], zucchini: ["warm", 14, 32, 16], cucumber: ["warm", 15, 32, 15],
  corn: ["warm", 14, 32, 15], pumpkin: ["warm", 14, 32, 15], capsicum: ["warm", 16, 30, 18],
  chilli: ["warm", 16, 32, 18], eggplant: ["warm", 17, 32, 19], melon: ["warm", 18, 33, 19],
  basil: ["warm", 16, 32, 17], kumara: ["warm", 18, 33, 20],
  garlic: ["winter", 2, 13, -15], shallot: ["winter", 2, 13, -12],
  strawberry: ["per", 7, 17, "straw"], asparagus: ["per", 7, 16, "asp"], rhubarb: ["per", 6, 16, "rhu"],
  rosemary: ["per", 9, 20, "ever"], thyme: ["per", 9, 20, "ever"], sage: ["per", 9, 20, "ever"],
  oregano: ["per", 9, 20, "herb"], mint: ["per", 8, 20, "herb"], chives: ["per", 7, 18, "herb"],
  bay: ["per", 10, 22, "ever"], tarragon: ["per", 9, 20, "herb"]
};

/* ------------------------ climate summary ---------------------------- */
// Gridded reanalysis temperatures run a little warm on clear frosty nights,
// so a 2 m minimum of 2 °C or less is counted as a (ground) frost night.
const FROST_C = 2;

function summarizeClimate(time, tmax, tmin, lat) {
  const n = Array(13).fill(0), sm = Array(13).fill(0), lo = Array(13).fill(0), hi = Array(13).fill(0);
  const south = lat < 0;
  const seasons = {};
  const midsummer = y => south ? Date.UTC(y, 0, 15) : Date.UTC(y, 6, 15);
  for (let i = 0; i < time.length; i++) {
    const a = tmax[i], b = tmin[i];
    if (a == null || b == null) continue;
    const y = +time[i].slice(0, 4), m = +time[i].slice(5, 7), d = +time[i].slice(8, 10);
    n[m]++; sm[m] += (a + b) / 2; lo[m] += b; hi[m] += a;
    const t = Date.UTC(y, m - 1, d);
    const sy = t >= midsummer(y) ? y : y - 1;          // season = midsummer to midsummer
    const s = seasons[sy] || (seasons[sy] = { first: null, last: null, days: 0 });
    s.days++;
    if (b <= FROST_C) {
      const off = Math.round((t - midsummer(sy)) / 86400000);
      if (s.first == null || off < s.first) s.first = off;
      if (s.last == null || off > s.last) s.last = off;
    }
  }
  const r1 = v => Math.round(v * 10) / 10;
  const T = {}, Tmin = {}, Tmax = {};
  for (let m = 1; m <= 12; m++) { T[m] = r1(sm[m] / n[m]); Tmin[m] = r1(lo[m] / n[m]); Tmax[m] = r1(hi[m] / n[m]); }
  const full = Object.values(seasons).filter(s => s.days > 350);
  const frosty = full.filter(s => s.first != null);
  const med = arr => { const a = arr.slice().sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
  const out = { T, Tmin, Tmax, south, frostFree: frosty.length < full.length * 0.5 };
  if (!out.frostFree) {
    const f = med(frosty.map(s => s.first)), l = med(frosty.map(s => s.last));
    const md = off => { const d = new Date(midsummer(2001) + off * 86400000); return [d.getUTCMonth() + 1, d.getUTCDate()]; };
    out.firstFrost = md(f); out.lastFrost = md(l);
    out.frostFreeDays = Math.max(0, f + (365 - l));
  }
  return out;
}

/* -------------------- windows from the rules ------------------------- */
function climateHelpers(C) {
  // smooth temperature for any date: interpolate between mid-month means
  const Tat = date => {
    const m = D.month(date), day = date.getUTCDate();
    const m2 = day >= 15 ? m % 12 + 1 : (m + 10) % 12 + 1;
    const w = day >= 15 ? (day - 15) / 30 : (15 - day) / 30;
    return C.T[m] * (1 - w) + C.T[m2] * w;
  };
  const gf = t => Math.min(2.2, Math.max(1, 1 + (16 - t) * 0.08));
  const frosty = date => {
    if (C.frostFree) return false;
    const ff = D.prevMD(date, C.firstFrost), lf = D.nextMD(ff, C.lastFrost);
    return date >= ff && date < lf;
  };
  const nextFF = date => C.frostFree ? D.add(date, 4000) : D.nextMD(date, C.firstFrost);
  const sample = (from, days) => { const a = []; for (let x = 0; x <= days; x += 10) a.push(Tat(D.add(from, x))); return a; };
  // days until a crop needing `target` summer-days of growth is ready,
  // growing at a rate that rises from 0 at `base` °C to full speed at `opt` °C
  const grow = (from, target, base, opt, limit) => {
    let acc = 0;
    for (let x = 0; x <= limit; x += 5) {
      const t = Tat(D.add(from, x));
      acc += 5 * Math.min(1, Math.max(0, (t - base) / (opt - base)));
      if (acc >= target) return x;
    }
    return Infinity;
  };
  return { Tat, gf, frosty, nextFF, sample, grow };
}

function deriveWindow(crop, C) {
  const r = RULES[crop.id];
  if (!r) return crop.ps.slice();
  const H = climateHelpers(C);
  const out = [];
  const minMonth = Math.min(...Object.values(C.T));
  for (let m = 1; m <= 12; m++) {
    const d = D.make(2001, m, 15);
    const t0 = H.Tat(d);
    const [kind, lo, hi] = r;
    const mid = (crop.dtm[0] + crop.dtm[1]) / 2, limit = crop.dtm[1] * 1.6;
    let ok = false;
    if (kind === "cool" || kind === "spud") {
      const [, , , grow, heat, cold] = r;
      const base = grow - 4, opt = base + 10;
      // crops that can be started in trays only meet the outdoors when transplanted
      const tw = (crop.how === "tray" || crop.how === "either") && crop.window === "sow" ? (crop.trayWeeks || 0) * 7 : 0;
      const out0 = D.add(d, tw), tOut = H.Tat(out0), head = tw * 0.7;
      const ready = H.grow(out0, Math.max(5, mid - head), base, opt, limit) + tw;
      const first = H.grow(out0, Math.max(5, crop.dtm[0] - head), base, opt, limit) + tw;
      const coldest = ready === Infinity ? -99 : Math.min(...H.sample(out0, ready - tw));
      ok = (tw ? tOut >= lo && t0 <= hi + 3 : t0 >= lo && t0 <= hi) && ready !== Infinity && H.Tat(D.add(d, first)) <= heat && coldest >= cold;
      if (kind === "spud") ok = ok && !H.frosty(D.add(d, 21)) && D.add(d, ready) < H.nextFF(D.add(d, 21));
    } else if (kind === "warm") {
      const grow = r[3], base = grow - 5, opt = grow + 3;
      const ready = H.grow(d, crop.dtm[0], base, opt, limit);
      ok = t0 >= lo && t0 <= hi && ready !== Infinity && !H.frosty(D.add(d, -7)) && !H.frosty(d) && D.add(d, ready) < H.nextFF(d);
    } else if (kind === "winter") {
      const cold = r[3];
      const hiEff = Math.max(hi, minMonth + 5);
      const falling = H.Tat(D.add(d, 30)) <= t0 + 0.5;
      ok = t0 >= lo && t0 <= hiEff && falling && minMonth >= cold;
    } else if (kind === "per") {
      ok = t0 >= lo && t0 <= Math.max(hi, minMonth + 5);
    }
    if (ok) out.push(m);
  }
  return out;
}

function deriveHarvestMonths(crop, C) {
  const r = RULES[crop.id];
  const T = C.T, prev = m => T[(m + 10) % 12 + 1];
  const months = [];
  for (let m = 1; m <= 12; m++) {
    const t = T[m], rising = t > prev(m);
    let on = false;
    switch (r && r[3]) {
      case "straw": on = t >= 12 && t <= 26; break;
      case "asp": on = rising && t >= 9 && t <= 21; break;
      case "rhu": on = rising && t >= 7 && t <= 21; break;
      case "ever": on = t >= 1; break;
      default: on = t >= 9 && t <= 32;
    }
    if (on) months.push(m);
  }
  return months.length ? months : crop.harvestMonths.slice();
}

/* ------------- shift month names in tips for the north --------------- */
const MONTH_WORDS = MONTHS_LONG.concat(MONTHS, ["Sept"]);
function shiftMonths(text) {
  return text.replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b/g, w => {
    let i = MONTHS_LONG.indexOf(w), long = true;
    if (i < 0) { long = false; i = w === "Sept" ? 8 : MONTHS.indexOf(w); }
    const j = (i + 6) % 12;
    return long ? MONTHS_LONG[j] : MONTHS[j];
  });
}
const shiftM = m => (m + 5) % 12 + 1;

/* -------------------------- month notes ------------------------------ */
function seasonOf(m, south) {
  const mm = south ? m : shiftM(m);   // express as southern month
  return [12, 1, 2].includes(mm) ? "Summer" : [3, 4, 5].includes(mm) ? "Autumn" : [6, 7, 8].includes(mm) ? "Winter" : "Spring";
}
function buildNotes(C) {
  const notes = {};
  const nameList = list => list.slice(0, 7).map(c => c.name.replace(/ —.*| \(.*\)| &.*/g, "").toLowerCase()).join(", ");
  for (let m = 1; m <= 12; m++) {
    const season = seasonOf(m, C.south);
    const next = m % 12 + 1, prev = (m + 10) % 12 + 1;
    const sow = CROPS.filter(c => c.ps.includes(m) && c.mode !== "perennial");
    const opening = sow.filter(c => !c.ps.includes(prev));
    const closing = sow.filter(c => !c.ps.includes(next));
    const jobs = [];
    if (sow.length) jobs.push(`Sow or plant: ${nameList(sow)}${sow.length > 7 ? ` and ${sow.length - 7} more` : ""}.`);
    if (opening.length) jobs.push(`Opening this month: ${nameList(opening)}.`);
    if (closing.length) jobs.push(`Last chance this season for ${nameList(closing)}.`);
    if (!C.frostFree) {
      if (C.lastFrost[0] === m) jobs.push(`The last frost is usually around ${C.lastFrost[1]} ${MONTHS[m - 1]}. Keep frost cloth handy and hold tender plants back until after it.`);
      if (C.firstFrost[0] === m) jobs.push(`The first frost usually arrives around ${C.firstFrost[1]} ${MONTHS[m - 1]}. Pick tender crops like tomatoes and beans before then.`);
      if (C.firstFrost[0] === next) jobs.push(`Frost is about a month away: get winter crops in and plan cover for tender ones.`);
    }
    const care = [];
    CROPS.forEach(c => (c.care || []).forEach(([ms, t]) => { if (ms.includes(m) && !care.includes(t)) care.push(t); }));
    if (care.length) jobs.push(`Care jobs: ${care.slice(0, 3).join(", ").toLowerCase()}.`);
    if (C.T[m] < 3) jobs.push("Too cold to grow much outdoors. Order seed, plan next season's beds and add compost.");
    if (C.T[m] > 26) jobs.push("Very hot: water deeply in the early morning and mulch to keep roots cool.");
    const frostMonth = !C.frostFree && (() => { const d = D.make(2001, m, 15); const ff = D.prevMD(d, C.firstFrost), lf = D.nextMD(ff, C.lastFrost); return d >= ff && d < lf; })();
    const title = C.T[m] < 3 ? "Rest, plan and prepare"
      : opening.length >= 6 ? `${season} sowing is under way`
      : closing.length >= 5 ? `Last call for ${season === "Summer" || season === "Autumn" ? "the season's" : season.toLowerCase()} sowings`
      : sow.length >= 15 ? "A busy month in the garden"
      : frostMonth ? "Hardy crops only, for now"
      : `${season} in the garden`;
    notes[m] = { season, title, jobs: jobs.slice(0, 5) };
  }
  return notes;
}

/* --------------------------- apply / restore ------------------------- */
function climateText(C) {
  const vals = Object.values(C.T), hot = Math.max(...vals), cold = Math.min(...vals);
  const kind = cold >= 18 ? "Tropical: warm all year" : cold >= 10 ? "Subtropical, with mild winters"
    : cold >= 3 ? "Temperate, with mild winters" : cold >= -3 ? "Cool temperate, with cold winters" : "Continental, with freezing winters";
  const summer = hot >= 25 ? "hot summers" : hot >= 18 ? "warm summers" : "cool summers";
  return `${kind} and ${summer}.`;
}

function applyLocation(loc) {
  const restore = () => {
    Object.keys(REGION).forEach(k => delete REGION[k]);
    Object.assign(REGION, JSON.parse(JSON.stringify(CANTERBURY.region)), { sourceLabel: "Planting Season", isCanterbury: true, frostFree: false, south: true, place: "Canterbury, New Zealand", short: "Canterbury" });
    CROPS.forEach(c => {
      const o = CANTERBURY.crops[c.id];
      Object.assign(c, { ps: o.ps.slice(), tui: o.tui && o.tui.slice(), tuiDays: o.tuiDays, harvestMonths: o.harvestMonths && o.harvestMonths.slice(), note: o.note, tips: o.tips.slice(), best: o.best });
      c.care = (c.careBase || []).map(x => [x[0].slice(), x[1], x[2]]);
    });
    Object.assign(MONTH_NOTES, JSON.parse(JSON.stringify(CANTERBURY.notes)));
  };
  restore();
  if (!loc || !loc.climate) return;
  const C = loc.climate;
  const H = climateHelpers(C);
  const gfm = {}, mt = {};
  for (let m = 1; m <= 12; m++) { gfm[m] = Math.round(H.gf(C.T[m]) * 100) / 100; mt[m] = Math.round(C.T[m] * 10) / 10; }
  Object.assign(REGION, {
    name: loc.name, short: loc.admin && loc.admin !== loc.name ? `${loc.name}, ${loc.admin}` : loc.name, place: [loc.name, loc.admin, loc.country].filter(Boolean).join(", "),
    towns: "", climate: climateText(C), sourceLabel: "Local climate", isCanterbury: false,
    frostFree: !!C.frostFree, south: C.south,
    lastFrost: C.frostFree ? null : C.lastFrost, firstFrost: C.frostFree ? null : C.firstFrost,
    frostFreeDays: C.frostFree ? 365 : C.frostFreeDays, growthFactor: gfm, meanTemp: mt,
    fahrenheit: loc.cc === "US"
  });
  CROPS.forEach(c => {
    c.ps = deriveWindow(c, C);
    c.tui = null; c.tuiDays = null; c.best = null;
    if (c.mode === "perennial") c.harvestMonths = deriveHarvestMonths(c, C);
    if (!C.south) {
      c.tips = c.tips.map(shiftMonths);
      c.care = (c.careBase || []).map(x => [x[0].map(shiftM), shiftMonths(x[1]), shiftMonths(x[2])]);
    }
    c.note = c.ps.length
      ? `In ${loc.name}, ${c.mode === "perennial" ? "plant" : c.window === "plant" ? "plant out" : "sow"} in ${windowTextPlain(c.ps)}${c.tender && !C.frostFree ? ", after the last frost" : ""}.`
      : `${loc.name} is ${C.T[Object.keys(C.T).reduce((a, b) => C.T[a] > C.T[b] ? a : b)] < 20 ? "too cool" : "not well suited"} for ${c.name.toLowerCase()} outdoors. Try a greenhouse, tunnel house or a sheltered pot.`;
  });
  Object.assign(MONTH_NOTES, buildNotes(C));
}
function windowTextPlain(ps) { return typeof windowText === "function" ? windowText(ps) : ps.map(m => MONTHS[m - 1]).join(", "); }

/* ----------------------------- lookups ------------------------------- */
async function searchPlaces(q) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`;
  const r = await fetch(url);
  if (!r.ok) throw new Error("search failed");
  const j = await r.json();
  return (j.results || []).map(x => ({ name: x.name, admin: x.admin1 || "", country: x.country || "", cc: x.country_code || "", lat: x.latitude, lon: x.longitude }));
}
async function fetchClimate(lat, lon) {
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&start_date=2015-01-01&end_date=2024-12-31&daily=temperature_2m_max,temperature_2m_min&timezone=UTC`;
  const r = await fetch(url);
  if (!r.ok) throw new Error("climate lookup failed");
  const j = await r.json();
  return summarizeClimate(j.daily.time, j.daily.temperature_2m_max, j.daily.temperature_2m_min, lat);
}

if (typeof module !== "undefined") module.exports = { summarizeClimate, deriveWindow, deriveHarvestMonths, applyLocation, buildNotes, RULES };
