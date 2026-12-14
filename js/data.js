/* =====================================================================
   Home Garden — Canterbury crop database
   ---------------------------------------------------------------------
   Sowing windows ("ps") come from the Planting Season Canterbury
   calendar (plantingseason.co.nz/grow/canterbury, Dec 2026).
   Planting months ("tui") and "harvest in X days" come from the Tui
   planting calendar for Canterbury (tuigarden.co.nz/planting-calendar).
   Days to harvest, spacing and succession advice are taken from the
   Planting Season crop pages; yields per plant and default household
   amounts are home-garden estimates you can adjust in the planner.

   Field guide
     ps        months (1-12) the Canterbury sowing/planting window is open
     tui       months Tui lists for planting in Canterbury (null = not listed)
     tuiDays   Tui's "harvest in" figure
     window    "sow"  = window is for sowing seed (direct or in trays)
               "plant"= window is for planting out seedlings/tubers/sets;
                        seed is started indoors `trayWeeks` before
     how       direct | tray | either | plant | tuber | set | crown
     dtm       [min,max] days from sowing (or planting, if window=plant)
               to first harvest, for a summer sowing
     span      how many days one planting keeps giving a harvest
     interval  default days between successive sowings
     mode      succession = little and often
               few        = 2-3 staggered plantings of long-cropping plants
               store      = grow the year's supply at once and store it
               perennial  = plant once, harvest for years
     unit      what you eat, counted (head, root, bunch, kg ...)
     yield     units one plant gives over its whole harvest span
     perWeek   default units eaten per person per week
     storeWeeks (store mode) weeks of eating the stored crop covers
     spacing   in-row spacing (cm); row = between rows (cm)
     tender    killed by frost (harvest ends at first frost ~20 Apr)
     ===================================================================== */

const REGION = {
  name: "Canterbury",
  towns: "Christchurch, Timaru, Ashburton, Rangiora, Kaikōura",
  climate: "Cool temperate: hot dry summers, frosty winters and the drying nor'west wind.",
  lastFrost: [10, 10],   // 10 October (month, day)
  firstFrost: [4, 20],   // 20 April
  frostFreeDays: 192,
  // Growth slows as days shorten and soil cools. Days-to-harvest for a
  // sowing made in each month is multiplied by this factor (estimate,
  // calibrated so autumn brassicas and overwintering crops line up with
  // the Planting Season and Tui ranges).
  growthFactor: { 1: 1.0, 2: 1.1, 3: 1.3, 4: 1.6, 5: 1.8, 6: 1.8, 7: 1.6, 8: 1.4, 9: 1.2, 10: 1.05, 11: 1.0, 12: 1.0 },
  // Rough monthly mean air temperature for Christchurch (°C), for display.
  meanTemp: { 1: 17.5, 2: 17.2, 3: 15.4, 4: 12.4, 5: 9.4, 6: 6.8, 7: 6.3, 8: 7.6, 9: 9.8, 10: 11.9, 11: 13.8, 12: 16.1 }
};

const CATEGORIES = {
  // colours validated for colour-blind separation on the dark green panels
  leafy:     { label: "Leafy greens",     color: "#5fae52", soft: "#33502b" },
  brassica:  { label: "Brassicas",        color: "#4f8fd8", soft: "#2b4560" },
  root:      { label: "Roots & tubers",   color: "#d27f25", soft: "#5a3f1f" },
  allium:    { label: "Onion family",     color: "#a970cc", soft: "#44345a" },
  fruiting:  { label: "Fruiting crops",   color: "#e0574f", soft: "#5c2e28" },
  herb:      { label: "Herbs",            color: "#2fae98", soft: "#1f4e45" },
  legume:    { label: "Peas & beans",     color: "#b59322", soft: "#51461c" },
  perennial: { label: "Perennials",       color: "#d46aa8", soft: "#5a2f4c" }
};

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONTHS_LONG = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const CROPS = [
  /* ------------------------------ LEAFY ------------------------------ */
  {
    id: "lettuce-head", name: "Lettuce — cos & hearting", emoji: "🥬", cat: "leafy",
    ps: [1,2,3,9,10,11,12], tui: [1,2,3,4,5,9,10,11,12], tuiDays: "40-70",
    window: "sow", how: "either", trayWeeks: 4,
    dtm: [55, 75], span: 21, interval: 14, intervalRange: [7, 35],
    mode: "succession", unit: "head", units: "heads", yield: 1, perWeek: 1,
    spacing: 25, row: 30, tender: false,
    note: "Start spring sowings in Sep under a cloche or frost cloth, as frosts run to mid October. Make the last sowing in Mar so the crop is ready before winter growth stops.",
    varieties: "Cos Paris Island, Buttercrunch, Little Gem, Tom Thumb; Imperial Triumph for late sowings",
    tips: [
      "The textbook succession crop: a short row every 2 to 3 weeks gives a steady supply instead of 20 heads bolting at once.",
      "Lettuce seed often fails to germinate in hot soil. From December to February sow in trays in a cool, shady spot, or sow in the evening and cover the row with a board for two days.",
      "Stop sowing iceberg/crisphead types in midsummer; cos, Buttercrunch and Little Gem hold better in heat.",
      "Give summer plantings afternoon shade and steady water. Dry lettuce turns bitter and bolts."
    ]
  },
  {
    id: "lettuce-leaf", name: "Lettuce — loose-leaf", emoji: "🥗", cat: "leafy",
    ps: [1,2,3,9,10,11,12], tui: [1,2,3,4,9,10,11,12], tuiDays: "40-60",
    window: "sow", how: "either", trayWeeks: 4,
    dtm: [40, 50], span: 42, interval: 21, intervalRange: [14, 42],
    mode: "succession", unit: "handful (50 g)", units: "handfuls", yield: 8, perWeek: 2,
    spacing: 20, row: 25, tender: false,
    note: "Same Canterbury window as hearting lettuce: Sep (under cover) to Mar.",
    varieties: "Green Mignonette, oak leaf, Lollo Rosso, Drunken Woman, mesclun mixes",
    tips: [
      "Pick a few outer leaves per plant and leave the heart; one plant crops for around six weeks.",
      "Because each sowing crops longer, you can sow loose-leaf less often than hearting lettuce: every 3 weeks is plenty.",
      "Great in pots and troughs near the kitchen door."
    ]
  },
  {
    id: "rocket", name: "Rocket", emoji: "🌿", cat: "leafy",
    ps: [2,3,4,9,10,11], tui: [2,3,8,9,10,11], tuiDays: "30-40",
    window: "sow", how: "direct",
    dtm: [28, 42], span: 21, interval: 14, intervalRange: [7, 28],
    mode: "succession", unit: "handful (50 g)", units: "handfuls", yield: 3, perWeek: 1,
    spacing: 10, row: 20, tender: false,
    note: "Best in spring and autumn. Summer heat makes it bolt and turn fiery.",
    varieties: "Salad rocket; wild rocket (perennial, slower to bolt)",
    tips: [
      "Sow every 2 weeks for a continuous supply (Planting Season).",
      "Skip Dec–Jan sowings or grow in part shade: rocket bolts within weeks in Canterbury's hot nor'west spells.",
      "Wild rocket is slower to bolt and can bridge the midsummer gap."
    ]
  },
  {
    id: "spinach", name: "Spinach", emoji: "🍃", cat: "leafy",
    ps: [3,4,5,6,7,8,9], tui: [3,4,5,6,7,8,9], tuiDays: "30-40",
    window: "sow", how: "direct",
    dtm: [42, 56], span: 35, interval: 21, intervalRange: [14, 42],
    mode: "succession", unit: "handful (50 g)", units: "handfuls", yield: 5, perWeek: 1,
    spacing: 12, row: 25, tender: false,
    note: "A cool-season crop: sow Mar to Sep. Long summer days make true spinach bolt.",
    varieties: "Winter Giant, Bloomsdale; perpetual spinach is really a silverbeet",
    tips: [
      "Sow small amounts every few weeks rather than a lot at once (Planting Season).",
      "For summer greens switch to silverbeet, perpetual spinach or NZ spinach (kōkihi).",
      "Autumn sowings carry through winter slowly; expect them to take nearly twice as long."
    ]
  },
  {
    id: "silverbeet", name: "Silverbeet & perpetual spinach", emoji: "🥬", cat: "leafy",
    ps: [1,2,3,4,8,9,10,11,12], tui: [1,2,3,8,9,10,11,12], tuiDays: "40-60",
    window: "sow", how: "either", trayWeeks: 5,
    dtm: [56, 70], span: 180, interval: 90, intervalRange: [42, 150],
    mode: "few", unit: "bunch (250 g)", units: "bunches", yield: 12, perWeek: 0.5,
    spacing: 30, row: 40, tender: false,
    note: "Sow Aug to Apr in Canterbury. Hardy, so autumn plantings crop through winter.",
    varieties: "Fordhook Giant, Rainbow/Bright Lights, Perpetual Spinach",
    tips: [
      "Each plant gives leaves for months, so two or three sowings a year are enough: e.g. Sep, Dec and Mar.",
      "Pick outer leaves regularly; the plant keeps producing from the centre.",
      "A few plants feed a family."
    ]
  },
  {
    id: "nzspinach", name: "NZ spinach (kōkihi)", emoji: "🌱", cat: "leafy",
    ps: [11,12], tui: null, tuiDays: null,
    window: "sow", how: "either", trayWeeks: 4,
    dtm: [56, 70], span: 120, interval: 60, intervalRange: [30, 90],
    mode: "few", unit: "bunch (250 g)", units: "bunches", yield: 8, perWeek: 0.25,
    spacing: 60, row: 60, tender: true,
    note: "Sow once frosts are over (Nov–Dec). Thrives in summer heat when true spinach bolts.",
    varieties: "Kōkihi / Warrigal greens (Tetragonia)",
    tips: [
      "Soak seed for 2 hours before sowing; germination is naturally low.",
      "Blanch leaves before eating; don't eat raw in quantity.",
      "Sprawls widely, so one or two plants is plenty."
    ]
  },
  {
    id: "celery", name: "Celery", emoji: "🥬", cat: "leafy",
    ps: [1,9,10,11,12], tui: [1,9,10,11,12], tuiDays: "80-85",
    window: "sow", how: "tray", trayWeeks: 8,
    dtm: [140, 170], span: 60, interval: 60, intervalRange: [30, 90],
    mode: "few", unit: "head", units: "heads", yield: 1, perWeek: 0.25,
    spacing: 25, row: 60, tender: false,
    note: "Sow Sep–Jan in Canterbury. Slow from seed, so most gardeners plant seedlings.",
    varieties: "Tall Utah, Golden Self-Blanching; leaf celery for quick picking",
    tips: [
      "Needs rich soil and constant moisture or the stalks go stringy.",
      "Pick outer stalks as needed instead of cutting the whole head; it lasts much longer."
    ]
  },

  /* ---------------------------- BRASSICAS ---------------------------- */
  {
    id: "bokchoy", name: "Bok choy", emoji: "🥬", cat: "brassica",
    ps: [2,3,4,8,9,10,11], tui: [3,4,9,10,11], tuiDays: "20-45",
    window: "sow", how: "either", trayWeeks: 3,
    dtm: [45, 60], span: 18, interval: 14, intervalRange: [7, 28],
    mode: "succession", unit: "head", units: "heads", yield: 1, perWeek: 1,
    spacing: 20, row: 30, tender: false,
    note: "Sow Aug to Nov and Feb to Apr. Cover early sowings, as frosts run to mid October. Get the last sowing in by Apr.",
    varieties: "Joi Choi, Baby bok choy, Shanghai green",
    tips: [
      "Make a small sowing every few weeks for a continuous harvest (Planting Season).",
      "Avoid Dec–Jan: heat and long days make it bolt. The calendar gap is deliberate.",
      "Baby bok choy can be cut at 30 days."
    ]
  },
  {
    id: "asiangreens", name: "Mizuna & mustard greens", emoji: "🥬", cat: "brassica",
    ps: [1,2,3,4,8,9,10,11], tui: null, tuiDays: null,
    window: "sow", how: "direct",
    dtm: [28, 56], span: 35, interval: 21, intervalRange: [14, 35],
    mode: "succession", unit: "handful (50 g)", units: "handfuls", yield: 5, perWeek: 0.5,
    spacing: 20, row: 25, tender: false,
    note: "Hardy and fast: late summer to autumn and late winter to spring.",
    varieties: "Mizuna, Red Giant mustard, mibuna, tatsoi",
    tips: [
      "Sow again every 3 to 4 weeks for a continuous supply (Planting Season).",
      "Brilliant winter salad greens for Canterbury when lettuce has stopped."
    ]
  },
  {
    id: "broccoli", name: "Broccoli", emoji: "🥦", cat: "brassica",
    ps: [1,2,3,4,8,9,10,11], tui: [2,3,4,9,10,11], tuiDays: "60-120",
    window: "sow", how: "tray", trayWeeks: 5,
    dtm: [90, 110], span: 35, interval: 28, intervalRange: [14, 42],
    mode: "succession", unit: "head", units: "heads (incl. side shoots)", yield: 1.5, perWeek: 1,
    spacing: 45, row: 60, tender: false,
    note: "Sow Aug to Nov and Jan to Apr. Cover early sowings, as frosts run to mid October. Get the last sowing in by Apr so it sizes up before winter growth stops.",
    varieties: "Calabrese, Green Sprouting, Waltham (autumn/winter), Purple Sprouting (overwinter)",
    tips: [
      "Every head in one planting matures within a week or two, so stagger plantings 3–4 weeks apart.",
      "After cutting the main head, leave the plant: side shoots keep coming for weeks.",
      "Net against white butterfly caterpillars from October to April."
    ]
  },
  {
    id: "broccolini", name: "Broccolini", emoji: "🥦", cat: "brassica",
    ps: [2,3,9,10,11,12], tui: null, tuiDays: null,
    window: "sow", how: "tray", trayWeeks: 4,
    dtm: [80, 90], span: 42, interval: 28, intervalRange: [21, 56],
    mode: "succession", unit: "bunch (200 g)", units: "bunches", yield: 4, perWeek: 0.5,
    spacing: 30, row: 45, tender: false,
    note: "Sow Sep–Dec and Feb–Mar in Canterbury.",
    varieties: "Broccolini / Aspabroc",
    tips: ["Pick side shoots every few days for weeks after the first cut."]
  },
  {
    id: "cauliflower", name: "Cauliflower", emoji: "🥦", cat: "brassica",
    ps: [1,2,3,8,9,10], tui: [2,3,4,8,9,10], tuiDays: "90-120",
    window: "sow", how: "tray", trayWeeks: 5,
    dtm: [100, 125], span: 21, interval: 21, intervalRange: [14, 42],
    mode: "succession", unit: "head", units: "heads", yield: 1, perWeek: 0.5,
    spacing: 50, row: 60, tender: false,
    note: "Sow Aug to Oct and Jan to Mar. Get the last sowing in by Mar so it sizes up before winter growth stops.",
    varieties: "All Year Round, Snowball (quick), Phenomenal Early",
    tips: [
      "Heads come all at once and don't hold, so small staggered plantings beat one big one.",
      "Fold leaves over the curd to keep it white once it appears."
    ]
  },
  {
    id: "cabbage", name: "Cabbage", emoji: "🥬", cat: "brassica",
    ps: [1,2,3,8,9,10,11], tui: [2,3,4,5,8,9,10,11], tuiDays: "60-100",
    window: "sow", how: "tray", trayWeeks: 5,
    dtm: [90, 120], span: 42, interval: 42, intervalRange: [21, 70],
    mode: "succession", unit: "head", units: "heads", yield: 1, perWeek: 0.3,
    spacing: 45, row: 60, tender: false,
    note: "Sow Jan to Mar and Aug to Nov. Hardy heads stand in the garden for a few weeks.",
    varieties: "Savoy, Golden Acre (quick), Red Drumhead, Sugarloaf",
    tips: ["Heads hold for a few weeks once firm, so plantings can be spaced further apart than broccoli."]
  },
  {
    id: "brussels", name: "Brussels sprouts", emoji: "🥦", cat: "brassica",
    ps: [1,2,3,4], tui: [3,4,5,6], tuiDays: "120",
    window: "sow", how: "tray", trayWeeks: 5,
    dtm: [140, 170], span: 90, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 12, best: [1, 15],
    unit: "serving (100 g)", units: "servings", yield: 10, perWeek: 1,
    spacing: 60, row: 60, tender: false,
    note: "Sow Jan–Apr. Canterbury frosts sweeten them, a real southern speciality.",
    varieties: "Long Island Improved, Ironside",
    tips: ["One sowing in January gives sprouts from winter into spring; pick from the bottom up."]
  },
  {
    id: "kale", name: "Kale", emoji: "🥬", cat: "brassica",
    ps: [1,2,3,8,9,10], tui: [3,4,5,6,7,8,9], tuiDays: "60-70",
    window: "sow", how: "either", trayWeeks: 4,
    dtm: [55, 70], span: 120, interval: 90, intervalRange: [42, 150],
    mode: "few", unit: "bunch (200 g)", units: "bunches", yield: 12, perWeek: 0.5,
    spacing: 40, row: 50, tender: false,
    note: "Sow Jan to Mar and Aug to Oct. Very hardy; frost sweetens the leaves.",
    varieties: "Cavolo Nero, Red Russian, Curly Scotch",
    tips: ["Two plantings (Feb for winter, Sep for spring/summer) keep you in kale nearly all year."]
  },
  {
    id: "kohlrabi", name: "Kohlrabi", emoji: "🥬", cat: "brassica",
    ps: [1,2,3,4,8,9,10,11,12], tui: null, tuiDays: null,
    window: "sow", how: "direct",
    dtm: [56, 70], span: 28, interval: 28, intervalRange: [21, 42],
    mode: "succession", unit: "bulb", units: "bulbs", yield: 1, perWeek: 0.5,
    spacing: 18, row: 35, tender: false,
    note: "Sow most of the year in Canterbury except May–Jul.",
    varieties: "Purple Vienna, White Vienna",
    tips: ["Sow a new batch every 4 to 5 weeks; harvest at tennis-ball size before they go woody."]
  },

  /* -------------------------- ROOTS & TUBERS -------------------------- */
  {
    id: "radish", name: "Radish", emoji: "🔴", cat: "root",
    ps: [1,2,3,4,8,9,10,11,12], tui: [1,2,3,4,5,6,7,8,9,10,11,12], tuiDays: "30-40",
    window: "sow", how: "direct",
    dtm: [25, 40], span: 14, interval: 14, intervalRange: [7, 28],
    mode: "succession", unit: "radish", units: "radishes", yield: 1, perWeek: 4,
    spacing: 4, row: 20, tender: false,
    note: "Sow Aug to Apr. Grows fastest in spring and autumn.",
    varieties: "French Breakfast, Cherry Belle, daikon (Feb–Apr)",
    tips: [
      "Sow a short row every 2 to 3 weeks (Planting Season). Radishes go pithy within ~10 days of being ready.",
      "Sow between slower crops like carrots or parsnips: they're out before the others need the room."
    ]
  },
  {
    id: "beetroot", name: "Beetroot", emoji: "🟣", cat: "root",
    ps: [1,2,3,9,10,11,12], tui: [1,2,3,4,7,8,9,10,11,12], tuiDays: "90-120",
    window: "sow", how: "direct",
    dtm: [60, 75], span: 42, interval: 28, intervalRange: [14, 42],
    mode: "succession", unit: "root", units: "roots", yield: 1, perWeek: 1.5,
    spacing: 10, row: 30, tender: false,
    note: "Start spring sowings in Sep under a cloche or frost cloth, as frosts run to mid October.",
    varieties: "Detroit Dark Red, Cylindra, Chioggia, Golden",
    tips: [
      "Sow a short row every few weeks (Planting Season). Baby beets can be pulled from 45 days.",
      "Each 'seed' is a cluster that gives several seedlings, so thin to 10 cm."
    ]
  },
  {
    id: "carrot", name: "Carrot", emoji: "🥕", cat: "root",
    ps: [1,2,9,10,11,12], tui: [1,2,9,10,11,12], tuiDays: "50-65",
    window: "sow", how: "direct",
    dtm: [70, 90], span: 75, interval: 28, intervalRange: [21, 42],
    mode: "succession", unit: "carrot", units: "carrots", yield: 1, perWeek: 4,
    spacing: 5, row: 20, tender: false,
    note: "Start spring sowings in Sep under a cloche or frost cloth. Make the last sowing in Feb so the crop is ready before winter growth stops.",
    varieties: "Manchester Table, Topweight, Nantes, Kuroda; Paris Market for shallow soil",
    tips: [
      "Sow a new row every 4 to 5 weeks for a steady supply (Planting Season).",
      "The nor'wester dries the soil surface fast. Cover new sowings with damp sacking or a board until seedlings appear (check daily).",
      "Late-summer sowings stand in the ground through winter, so the Feb sowing feeds you until spring."
    ]
  },
  {
    id: "parsnip", name: "Parsnip", emoji: "🥕", cat: "root",
    ps: [1,2,3,8,9,10,11,12], tui: [1,9,10,11,12], tuiDays: "120-150",
    window: "sow", how: "direct",
    dtm: [120, 150], span: 120, interval: 60, intervalRange: [30, 120],
    mode: "few", unit: "root", units: "roots", yield: 1, perWeek: 1,
    spacing: 8, row: 35, tender: false,
    note: "Sow spring to early summer. Very hardy; frost sweetens the roots.",
    varieties: "Hollow Crown, Guernsey",
    tips: [
      "Always use fresh seed: parsnip seed loses viability within a year.",
      "Roots store in the ground over winter, so two sowings (Oct and Dec) cover autumn to spring."
    ]
  },
  {
    id: "turnip", name: "Turnip", emoji: "⚪", cat: "root",
    ps: [1,2,3,4,8,9,10,11], tui: null, tuiDays: null,
    window: "sow", how: "direct",
    dtm: [42, 70], span: 28, interval: 28, intervalRange: [21, 42],
    mode: "succession", unit: "root", units: "roots", yield: 1, perWeek: 0.5,
    spacing: 12, row: 30, tender: false,
    note: "Sow spring and late summer/autumn in Canterbury.",
    varieties: "Purple Top, Hakurei (salad turnip)",
    tips: ["Sow small amounts every few weeks. Pull young and sweet at golf-ball size."]
  },
  {
    id: "swede", name: "Swede", emoji: "🟡", cat: "root",
    ps: [1,2,3,4], tui: null, tuiDays: null,
    window: "sow", how: "direct",
    dtm: [90, 120], span: 90, interval: 28, intervalRange: [21, 56],
    mode: "few", unit: "root", units: "roots", yield: 1, perWeek: 0.5,
    spacing: 25, row: 40, tender: false,
    note: "Sow Jan–Apr. Hardy; flavour sweetens after frost.",
    varieties: "Champion Purple Top",
    tips: ["A southern winter staple; roots hold in the ground through winter."]
  },
  {
    id: "celeriac", name: "Celeriac", emoji: "🥔", cat: "root",
    ps: [1,8,9,10,11,12], tui: null, tuiDays: null,
    window: "sow", how: "tray", trayWeeks: 8,
    dtm: [150, 200], span: 90, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 16, best: [9, 15],
    unit: "root", units: "roots", yield: 1, perWeek: 0.25,
    spacing: 30, row: 50, tender: false,
    note: "Sow Aug–Jan in Canterbury. Long season; roots stand into winter.",
    varieties: "Giant Prague",
    tips: ["Keep evenly moist all summer; remove side shoots and lower leaves in autumn to enlarge the root."]
  },
  {
    id: "potato-early", name: "Potato — early", emoji: "🥔", cat: "root",
    ps: [1,9,10,11,12], tui: [1,9,10,11,12], tuiDays: "90-160",
    window: "plant", how: "tuber", trayWeeks: 0,
    dtm: [90, 100], span: 28, interval: 28, intervalRange: [21, 42],
    mode: "succession", unit: "kg", units: "kg", yield: 0.8, perWeek: 0.5,
    spacing: 30, row: 60, tender: false,
    note: "Plant from Sep and earth up or cover the shoots, as frosts run to mid October. Keep planting through Nov to Jan with steady watering.",
    varieties: "Rocket, Swift, Jersey Benne, Cliff's Kidney",
    tips: [
      "Traditional Christmas new potatoes: plant earlies in early September.",
      "Staggering early varieties every 3–4 weeks gives new potatoes from December to April.",
      "Chit (sprout) seed potatoes in a light, cool spot for 3–4 weeks before planting."
    ]
  },
  {
    id: "potato-main", name: "Potato — main crop", emoji: "🥔", cat: "root",
    ps: [1,9,10,11,12], tui: [1,9,10,11,12], tuiDays: "90-160",
    window: "plant", how: "tuber", trayWeeks: 0,
    dtm: [130, 145], span: 30, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 20, best: [10, 25],
    unit: "kg", units: "kg", yield: 1.5, perWeek: 1,
    spacing: 35, row: 75, tender: false,
    note: "Plant main crops Oct–Dec; a January planting is the last chance (finishes before the late-April frosts).",
    varieties: "Agria, Nadine, Ilam Hardy, Moonlight",
    tips: [
      "Lift when the tops die back, dry for a few hours and store in the dark (hessian sacks, cool shed).",
      "Rotate: don't follow tomatoes or potatoes in the same bed."
    ]
  },
  {
    id: "kumara", name: "Kūmara", emoji: "🍠", cat: "root",
    ps: [11], tui: null, tuiDays: "120-150",
    window: "plant", how: "plant", trayWeeks: 0,
    dtm: [140, 150], span: 14, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 10, best: [11, 15],
    unit: "kg", units: "kg", yield: 0.7, perWeek: 0.25,
    spacing: 40, row: 100, tender: true,
    note: "Plant tipu in November only. Marginal in Canterbury: use black plastic, a warm wall or a tunnel house.",
    varieties: "Owairaka Red, Toka Toka Gold",
    tips: ["Needs a long hot summer; lift before the first frost in April."]
  },

  /* --------------------------- ONION FAMILY --------------------------- */
  {
    id: "springonion", name: "Spring onion", emoji: "🧅", cat: "allium",
    ps: [1,2,3,4,8,9,10,11,12], tui: [10,11,12], tuiDays: "60-70",
    window: "sow", how: "direct",
    dtm: [56, 84], span: 35, interval: 21, intervalRange: [14, 42],
    mode: "succession", unit: "stem", units: "stems", yield: 1, perWeek: 3,
    spacing: 3, row: 15, tender: false,
    note: "Sow spring and autumn; in Canterbury Aug through Apr.",
    varieties: "White Lisbon, Ishikura, Red Welsh",
    tips: ["Sow a short row every 3 to 4 weeks for a constant supply (Planting Season)."]
  },
  {
    id: "leek", name: "Leek", emoji: "🌿", cat: "allium",
    ps: [1,2,3,4,8,9,10,11,12], tui: [3,4,9,10,11,12], tuiDays: "150",
    window: "sow", how: "tray", trayWeeks: 10,
    dtm: [120, 150], span: 120, interval: 60, intervalRange: [30, 120],
    mode: "few", unit: "leek", units: "leeks", yield: 1, perWeek: 1,
    spacing: 15, row: 35, tender: false,
    note: "Sow Aug to Apr. Cover early sowings. Get the last sowing in by Apr so it sizes up before winter growth stops.",
    varieties: "Musselburgh, Lyon, Bandit (winter hardy)",
    tips: [
      "Leeks stand in the garden for months, so 2–3 sowings (e.g. Sep, Nov, Jan) cover autumn, winter and spring.",
      "Transplant pencil-thick seedlings into 15 cm deep dibber holes and water in; don't backfill."
    ]
  },
  {
    id: "onion", name: "Onion (storage)", emoji: "🧅", cat: "allium",
    ps: [3,4,5,8,9], tui: [2,3,4,5,6,7,9], tuiDays: "100-180",
    window: "sow", how: "either", trayWeeks: 8,
    dtm: [140, 160], span: 21, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 26, best: [4, 15],
    unit: "bulb", units: "bulbs", yield: 1, perWeek: 2,
    spacing: 12, row: 25, tender: false,
    note: "Sow in autumn to overwinter, or in Aug to Sep for a summer bulb. Midwinter sowings sit and rot.",
    varieties: "Pukekohe Long Keeper, Red Creole, Early Long Keeper",
    tips: [
      "Onions bulb up in response to day length; harvest late spring to summer, then dry and store for months.",
      "Lift when the tops fall over, cure in the sun for a week until the skins rustle."
    ]
  },
  {
    id: "garlic", name: "Garlic", emoji: "🧄", cat: "allium",
    ps: [4,5,6,7], tui: [5,6,7], tuiDays: "170",
    window: "plant", how: "set", trayWeeks: 0,
    dtm: [175, 195], span: 14, interval: 0, intervalRange: [0, 0], fixedDtm: true,
    mode: "store", storeWeeks: 40, best: [6, 21],
    unit: "bulb", units: "bulbs", yield: 1, perWeek: 0.5,
    spacing: 15, row: 30, tender: false,
    note: "Plant Apr–Jul. Tradition: plant on the shortest day (21 Jun), harvest on the longest day (21 Dec).",
    varieties: "NZ Purple, Printanor, Takahue Purple, Elephant garlic",
    tips: ["Plant cloves pointed end up, 5 cm deep. Save your biggest bulbs as next year's seed."]
  },
  {
    id: "shallot", name: "Shallot", emoji: "🧅", cat: "allium",
    ps: [3,4,5,6], tui: null, tuiDays: null,
    window: "plant", how: "set", trayWeeks: 0,
    dtm: [170, 190], span: 21, interval: 0, intervalRange: [0, 0], fixedDtm: true,
    mode: "store", storeWeeks: 26, best: [6, 21],
    unit: "bulb", units: "bulbs", yield: 8, perWeek: 1,
    spacing: 15, row: 30, tender: false,
    note: "Plant sets autumn to winter, traditionally the shortest day.",
    varieties: "Golden shallots, Ambition",
    tips: ["Each set multiplies into a clump of 6 to 12 bulbs."]
  },

  /* --------------------------- PEAS & BEANS --------------------------- */
  {
    id: "peas", name: "Peas (garden & sugar snap)", emoji: "🫛", cat: "legume",
    ps: [8,9,10,11], tui: [5,6,7,8,9,10], tuiDays: "45-70",
    window: "sow", how: "direct",
    dtm: [75, 100], span: 28, interval: 28, intervalRange: [21, 42],
    mode: "succession", unit: "serving (100 g pods)", units: "servings", yield: 1.5, perWeek: 2,
    spacing: 7, row: 45, tender: false,
    note: "Sow Aug to Nov. Frost spoils the flowers and pods of autumn sowings.",
    varieties: "Greenfeast, Sugar Snap, Onward",
    tips: [
      "Sow a new batch every 4 to 5 weeks through the season (Planting Season).",
      "Pick every 2 to 3 days: the more you pick, the more they produce."
    ]
  },
  {
    id: "snowpeas", name: "Snow peas", emoji: "🫛", cat: "legume",
    ps: [2,8,9,10,11], tui: null, tuiDays: null,
    window: "sow", how: "direct",
    dtm: [70, 84], span: 35, interval: 28, intervalRange: [21, 42],
    mode: "succession", unit: "serving (100 g)", units: "servings", yield: 2, perWeek: 1,
    spacing: 5, row: 45, tender: false,
    note: "Sow Aug to Nov, with a February sowing for an autumn pick before the frosts.",
    varieties: "Oregon Giant, Snowflake, Dwarf Grey Sugar",
    tips: ["Sow again every 4–5 weeks. Pick pods flat, before the peas swell."]
  },
  {
    id: "broadbeans", name: "Broad beans", emoji: "🫘", cat: "legume",
    ps: [3,4,5,6,7,8,9], tui: null, tuiDays: null,
    window: "sow", how: "direct",
    dtm: [90, 110], span: 42, interval: 42, intervalRange: [28, 90],
    mode: "succession", unit: "serving (100 g shelled)", units: "servings", yield: 3, perWeek: 1,
    spacing: 15, row: 45, tender: false,
    note: "Sow in autumn to overwinter, and again in Aug to Sep for a later crop.",
    varieties: "Coles Early Dwarf, Aquadulce, Exhibition Long Pod",
    tips: [
      "An autumn sowing overwinters and crops in late spring; an August sowing follows on.",
      "Pinch out tips once the first pods set to deter aphids."
    ]
  },
  {
    id: "beans", name: "Dwarf (bush) beans", emoji: "🫘", cat: "legume",
    ps: [11,12], tui: [1,9,10,11,12], tuiDays: "50-85",
    window: "sow", how: "direct",
    dtm: [55, 65], span: 28, interval: 21, intervalRange: [14, 35],
    mode: "succession", unit: "serving (100 g)", units: "servings", yield: 3, perWeek: 2,
    spacing: 15, row: 40, tender: true,
    note: "Sow Nov–Dec once soil is warm (Canterbury). Killed by frost.",
    varieties: "Top Crop, Tendergreen, Butter Wax",
    tips: [
      "Sow a short row every 3 to 4 weeks (Planting Season). Each sowing crops heavily for ~4 weeks then fades.",
      "December is the last month for a reliable sowing before the late-April frosts."
    ]
  },
  {
    id: "climbingbeans", name: "Climbing & runner beans", emoji: "🫘", cat: "legume",
    ps: [11,12], tui: [1,9,10,11,12], tuiDays: "50-85",
    window: "sow", how: "direct",
    dtm: [70, 80], span: 70, interval: 35, intervalRange: [21, 56],
    mode: "few", unit: "serving (100 g)", units: "servings", yield: 10, perWeek: 2,
    spacing: 25, row: 90, tender: true,
    note: "Sow Nov–Dec. Runner beans cope with cool summers better than French beans, but need a sturdy frame out of the wind.",
    varieties: "Scarlet Runner, Blue Lake, Shiny Climbing, Scarlet Emperor",
    tips: ["Climbers crop for months, so one or two sowings is enough. Pick every 2–3 days."]
  },

  /* -------------------------- FRUITING CROPS -------------------------- */
  {
    id: "tomato", name: "Tomato", emoji: "🍅", cat: "fruiting",
    ps: [11,12], tui: [1,10,11,12], tuiDays: "60-85",
    window: "plant", how: "plant", trayWeeks: 7,
    dtm: [70, 98], span: 70, interval: 28, intervalRange: [14, 42],
    mode: "few", unit: "kg", units: "kg", yield: 3, perWeek: 1,
    spacing: 50, row: 90, tender: true,
    note: "Plant out Nov–Dec once frosts are over (around Labour Weekend). Sow seed indoors about 6–8 weeks before planting.",
    varieties: "Russian Red, Money Maker, Gardener's Delight (cherry), Sweet 100, Scoresby Dwarf",
    tips: [
      "A second planting 3–4 weeks after the first gives fresher plants for the late-summer flush.",
      "Shelter from the nor'wester: wind stunts plants and dries the soil.",
      "Harvest runs until the first frost (~20 Apr). Pick green fruit before then and ripen indoors."
    ]
  },
  {
    id: "zucchini", name: "Courgette (zucchini)", emoji: "🥒", cat: "fruiting",
    ps: [11,12], tui: [1,10,11,12], tuiDays: "60-85",
    window: "plant", how: "either", trayWeeks: 4,
    dtm: [45, 55], span: 70, interval: 35, intervalRange: [21, 56],
    mode: "few", unit: "courgette", units: "courgettes", yield: 20, perWeek: 2,
    spacing: 90, row: 100, tender: true,
    note: "Sow or plant late Oct to Dec once frosts are over.",
    varieties: "Black Beauty, Blackjack, Gold Rush, Costata Romanesco",
    tips: [
      "One or two plants feed most households. A second planting a month later replaces the first when powdery mildew sets in.",
      "Pick young every few days or they turn into marrows overnight."
    ]
  },
  {
    id: "cucumber", name: "Cucumber", emoji: "🥒", cat: "fruiting",
    ps: [11,12], tui: [1,10,11,12], tuiDays: "60-80",
    window: "plant", how: "either", trayWeeks: 4,
    dtm: [55, 70], span: 49, interval: 28, intervalRange: [21, 42],
    mode: "few", unit: "cucumber", units: "cucumbers", yield: 12, perWeek: 1.5,
    spacing: 40, row: 90, tender: true,
    note: "Sow or plant Nov–Dec in Canterbury.",
    varieties: "Telegraph, Lebanese, Apple cucumber, Burpless",
    tips: ["Grow up a trellis out of the wind. A second planting in late December keeps crops going to March."]
  },
  {
    id: "corn", name: "Sweetcorn", emoji: "🌽", cat: "fruiting",
    ps: [11,12], tui: [10,11,12], tuiDays: "98-112",
    window: "sow", how: "either", trayWeeks: 3,
    dtm: [90, 110], span: 21, interval: 21, intervalRange: [14, 35],
    mode: "succession", unit: "cob", units: "cobs", yield: 1.5, perWeek: 2, minPlants: 9,
    spacing: 30, row: 60, tender: true,
    note: "Sow Nov–Dec. Cool areas take 90–120 days, so December is the last month.",
    varieties: "Honey 'n' Pearl, Jubilee, Early Gold Bantam (quick)",
    tips: [
      "Plant in blocks (at least 3 × 3), not single rows: corn is wind-pollinated.",
      "Cobs are sweet for only about a week. Two or three staggered blocks spread the feast."
    ]
  },
  {
    id: "pumpkin", name: "Pumpkin & winter squash", emoji: "🎃", cat: "fruiting",
    ps: [11,12], tui: [10,11,12], tuiDays: "110-170",
    window: "plant", how: "either", trayWeeks: 4,
    dtm: [100, 130], span: 14, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 26, best: [11, 10],
    unit: "pumpkin", units: "pumpkins", yield: 3, perWeek: 0.3,
    spacing: 150, row: 150, tender: true,
    note: "Plant Nov–Dec. Needs 4–6 months; it must ripen before the mid-April frosts.",
    varieties: "Crown, Buttercup, Butternut, Triamble",
    tips: [
      "If planting in December pick quicker varieties (butternut, buttercup) so they ripen before frost.",
      "Cure in the sun for 1–2 weeks with stalks on, then store somewhere dry. Crowns keep 6 months."
    ]
  },
  {
    id: "capsicum", name: "Capsicum", emoji: "🫑", cat: "fruiting",
    ps: [11,12], tui: [10,11,12], tuiDays: "80-100",
    window: "plant", how: "plant", trayWeeks: 9,
    dtm: [70, 90], span: 60, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 9, best: [11, 10],
    unit: "fruit", units: "fruit", yield: 6, perWeek: 1,
    spacing: 45, row: 60, tender: true,
    note: "Plant out Nov–Dec after the frosts. Sow seed indoors with bottom heat Aug–Sep.",
    varieties: "Californian Wonder, Sweet Banana, Mini Sweet",
    tips: ["Warmest, most sheltered spot you have; a tunnel house or cloche greatly improves crops in Canterbury."]
  },
  {
    id: "chilli", name: "Chilli", emoji: "🌶️", cat: "fruiting",
    ps: [11,12], tui: [10,11,12], tuiDays: "90-120",
    window: "plant", how: "plant", trayWeeks: 9,
    dtm: [75, 95], span: 60, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 9, best: [11, 10],
    unit: "chilli", units: "chillies", yield: 30, perWeek: 2,
    spacing: 45, row: 60, tender: true,
    note: "Plant out Nov–Dec. Best in pots against a sunny wall.",
    varieties: "Jalapeño, Cayenne, Thai Hot",
    tips: ["Chillies dry and freeze well, so extra plants are rarely wasted."]
  },
  {
    id: "eggplant", name: "Eggplant", emoji: "🍆", cat: "fruiting",
    ps: [11,12], tui: [9,10,11,12], tuiDays: "85-110",
    window: "plant", how: "plant", trayWeeks: 9,
    dtm: [70, 90], span: 50, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 7, best: [11, 10],
    unit: "fruit", units: "fruit", yield: 5, perWeek: 0.5,
    spacing: 60, row: 75, tender: true,
    note: "Plant out Nov–Dec. Needs heat: tunnel house or sunny wall.",
    varieties: "Black Beauty, Little Fingers, Ping Tung Long",
    tips: ["Pick while the skin is glossy; dull skin means overripe and seedy."]
  },
  {
    id: "melon", name: "Melons (rock & water)", emoji: "🍉", cat: "fruiting",
    ps: [11,12], tui: [10,11], tuiDays: "75-80",
    window: "plant", how: "either", trayWeeks: 4,
    dtm: [85, 110], span: 21, interval: 0, intervalRange: [0, 0],
    mode: "store", storeWeeks: 4, best: [11, 10],
    unit: "melon", units: "melons", yield: 3, perWeek: 0.5,
    spacing: 100, row: 150, tender: true,
    note: "Plant from early November once frosts are over. Marginal outdoors in Canterbury.",
    varieties: "Sugar Baby (small watermelon), Hales Best (rockmelon)",
    tips: ["Grow on black plastic or in a tunnel house. Choose small, quick varieties."]
  },

  /* ------------------------------- HERBS ------------------------------ */
  {
    id: "basil", name: "Basil", emoji: "🌿", cat: "herb",
    ps: [11,12], tui: [1,10,11,12], tuiDays: "40-60",
    window: "sow", how: "either", trayWeeks: 4,
    dtm: [42, 56], span: 70, interval: 28, intervalRange: [21, 42],
    mode: "few", unit: "bunch (20 g)", units: "bunches", yield: 8, perWeek: 1,
    spacing: 25, row: 30, tender: true,
    note: "Sow Nov–Dec in Canterbury; killed by the first frost.",
    varieties: "Sweet Genovese, Thai basil, Purple Ruffles",
    tips: ["Pinch out flower buds to keep leaves coming. A second sowing in December gives fresh plants for pesto season in March."]
  },
  {
    id: "coriander", name: "Coriander", emoji: "🌿", cat: "herb",
    ps: [3,9,10,11], tui: [3,4,5,7,8,9,10,11,12], tuiDays: "30-45",
    window: "sow", how: "direct",
    dtm: [42, 50], span: 21, interval: 21, intervalRange: [14, 35],
    mode: "succession", unit: "bunch (20 g)", units: "bunches", yield: 1, perWeek: 1,
    spacing: 10, row: 20, tender: false,
    note: "Start spring sowings in Sep under cover. Keep sowing through Nov with steady watering. Make the last sowing in Mar.",
    varieties: "Slow Bolt, Santo, Calypso",
    tips: [
      "Coriander bolts quickly, especially in summer heat. Sow a new patch every few weeks so fresh plants are always coming on.",
      "Midsummer: sow in part shade and choose slow-bolt varieties (Tui lists Dec as possible)."
    ]
  },
  {
    id: "parsley", name: "Parsley", emoji: "🌿", cat: "herb",
    ps: [1,2,3,8,9,10,11,12], tui: [1,2,3,4,6,7,8,9,10,11,12], tuiDays: "45-85",
    window: "sow", how: "either", trayWeeks: 6,
    dtm: [75, 100], span: 180, interval: 120, intervalRange: [60, 180],
    mode: "few", unit: "bunch (20 g)", units: "bunches", yield: 15, perWeek: 1,
    spacing: 15, row: 25, tender: false,
    note: "Sow Aug to Mar. Make the last sowing in Mar so the crop is ready before winter growth stops.",
    varieties: "Italian flat-leaf, Triple Curled",
    tips: ["Slow to germinate (3–4 weeks); soak seed overnight. Two sowings a year (spring and late summer) give parsley year-round."]
  },
  {
    id: "dill", name: "Dill", emoji: "🌿", cat: "herb",
    ps: [2,3,4,9,10], tui: null, tuiDays: null,
    window: "sow", how: "direct",
    dtm: [56, 70], span: 28, interval: 28, intervalRange: [21, 42],
    mode: "succession", unit: "bunch (20 g)", units: "bunches", yield: 2, perWeek: 0.5,
    spacing: 20, row: 30, tender: false,
    note: "Sow in spring and late summer/autumn (Planting Season general guide).",
    varieties: "Bouquet, Fernleaf (compact)",
    tips: ["Sow new patches every few weeks; dill runs to seed fast in heat. Shelter from wind."]
  },

  /* ---------------------------- PERENNIALS ---------------------------- */
  {
    id: "strawberry", name: "Strawberry", emoji: "🍓", cat: "perennial",
    ps: [4,5,8,9], tui: [7,8,9,10,11], tuiDays: "140-160",
    window: "plant", how: "plant", trayWeeks: 0,
    dtm: [140, 160], span: 120, interval: 0, intervalRange: [0, 0], fixedDtm: true,
    mode: "perennial", perPersonPlants: 5, harvestMonths: [11,12,1,2,3],
    unit: "punnet (250 g)", units: "punnets", yield: 2, perWeek: 1,
    spacing: 30, row: 45, tender: false,
    note: "Plant in autumn or as soon as the soil can be worked in spring. Skip midwinter, when plants sit in cold wet ground.",
    varieties: "Camarosa, Chandler, Aptos, Albion (day-neutral)",
    tips: ["About five plants per person. Replace plants every 2 to 3 years from healthy runners. Net against birds."]
  },
  {
    id: "asparagus", name: "Asparagus", emoji: "🌱", cat: "perennial",
    ps: [8,9,10,11], tui: [8,9,10,11], tuiDays: "2 years",
    window: "plant", how: "crown", trayWeeks: 0,
    dtm: [365, 400], span: 60, interval: 0, intervalRange: [0, 0], fixedDtm: true,
    mode: "perennial", perPersonPlants: 10, harvestMonths: [9,10,11,12],
    unit: "bunch", units: "bunches", yield: 3, perWeek: 1,
    spacing: 40, row: 90, tender: false,
    note: "Plant crowns Aug–Nov. First light harvest the second spring; crops for 15+ years.",
    varieties: "Mary Washington, Pacific Purple, Jersey Giant",
    tips: ["Canterbury's cold winters suit asparagus well. Stop cutting by early January so ferns can feed the crowns."]
  },
  {
    id: "rhubarb", name: "Rhubarb", emoji: "🌱", cat: "perennial",
    ps: [3,4,9,10,11], tui: [3,4,9,10,11,12], tuiDays: "1 year",
    window: "plant", how: "crown", trayWeeks: 0,
    dtm: [365, 400], span: 120, interval: 0, intervalRange: [0, 0], fixedDtm: true,
    mode: "perennial", perPersonPlants: 0.5, harvestMonths: [9,10,11,12,1,2],
    unit: "bunch", units: "bunches", yield: 10, perWeek: 0.5,
    spacing: 100, row: 100, tender: false,
    note: "Plant crowns in autumn or spring. A few stalks in year two; full picking from year three.",
    varieties: "Victoria, Glaskins Perpetual, Cherry Red",
    tips: ["Leaves are toxic: eat only the stalks. Divide every five years or so."]
  }
];
