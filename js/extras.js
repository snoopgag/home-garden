/* =====================================================================
   Home Garden — perennial herbs, care jobs and growing guides
   Months in CARE are written for the southern hemisphere (Canterbury).
   climate.js shifts them by six months for northern-hemisphere gardens.
   ===================================================================== */

/* ------------------------- perennial herbs -------------------------- */
const HERB_BASE = {
  cat: "herb", tui: null, tuiDays: null, window: "plant", how: "plant", trayWeeks: 0,
  interval: 0, intervalRange: [0, 0], fixedDtm: true, mode: "perennial",
  unit: "bunch (20 g)", units: "bunches", tender: false
};
[
  { id: "rosemary", name: "Rosemary", emoji: "🌲", ps: [3,4,9,10,11], dtm: [60, 90], span: 365, perPersonPlants: 0.5, harvestMonths: [1,2,3,4,5,6,7,8,9,10,11,12], yield: 60, perWeek: 0.5, spacing: 60, row: 90,
    note: "Plant in spring or early autumn in a sunny, free-draining spot. Very hardy and drought tolerant once established.",
    varieties: "Tuscan Blue (upright), Prostratus (trailing), Blue Lagoon",
    tips: ["Never cut back into bare old wood; it rarely regrows. Trim the soft green growth after flowering.", "Hates wet feet. Add grit or grow it on a slope or in a pot."] },
  { id: "thyme", name: "Thyme", emoji: "🌱", ps: [3,4,9,10,11], dtm: [60, 90], span: 365, perPersonPlants: 0.5, harvestMonths: [1,2,3,4,5,6,7,8,9,10,11,12], yield: 25, perWeek: 0.5, spacing: 30, row: 30,
    note: "Plant spring or early autumn. Loves sun, poor soil and sharp drainage.",
    varieties: "Common thyme, Lemon thyme, Creeping thyme",
    tips: ["Shear lightly after flowering to stop it going woody.", "Replace plants every 3 to 4 years, or layer a stem to make a new one."] },
  { id: "sage", name: "Sage", emoji: "🍃", ps: [3,4,9,10,11], dtm: [60, 90], span: 365, perPersonPlants: 0.5, harvestMonths: [1,2,3,4,9,10,11,12], yield: 30, perWeek: 0.25, spacing: 45, row: 60,
    note: "Plant spring or early autumn in full sun and well-drained soil.",
    varieties: "Common sage, Purple sage, Tricolour",
    tips: ["Prune by a third in spring to keep it bushy.", "Pick leaves before flowering for the best flavour."] },
  { id: "oregano", name: "Oregano & marjoram", emoji: "🌿", ps: [3,4,9,10,11], dtm: [60, 80], span: 200, perPersonPlants: 0.5, harvestMonths: [10,11,12,1,2,3,4], yield: 30, perWeek: 0.5, spacing: 40, row: 45,
    note: "Plant spring or autumn in a warm, sunny spot.",
    varieties: "Greek oregano (strongest flavour), Sweet marjoram, Golden oregano",
    tips: ["Cut the whole plant back by half after flowering for a flush of fresh leaves.", "Dies back a little in winter and regrows in spring."] },
  { id: "mint", name: "Mint", emoji: "🍃", ps: [3,4,8,9,10,11], dtm: [45, 60], span: 220, perPersonPlants: 0.5, harvestMonths: [10,11,12,1,2,3,4], yield: 40, perWeek: 0.5, spacing: 45, row: 45,
    note: "Plant spring or autumn. Grow it in a pot or a sunk bucket, because it spreads everywhere.",
    varieties: "Spearmint, Peppermint, Vietnamese mint (frost tender)",
    tips: ["Keep it contained: roots run under paths and into other beds.", "Cut it to the ground in autumn and divide every 2 to 3 years."] },
  { id: "chives", name: "Chives", emoji: "🧅", ps: [3,4,8,9,10], dtm: [60, 80], span: 220, perPersonPlants: 0.5, harvestMonths: [9,10,11,12,1,2,3,4], yield: 30, perWeek: 0.5, spacing: 25, row: 30,
    note: "Plant clumps in spring or autumn, or sow seed in spring.",
    varieties: "Common chives, Garlic chives (flat leaves)",
    tips: ["Cut to 3 cm above the ground and it regrows within weeks.", "Divide clumps every 3 years in spring."] },
  { id: "bay", name: "Bay tree", emoji: "🍂", ps: [3,4,9,10,11], dtm: [120, 180], span: 365, perPersonPlants: 0.25, harvestMonths: [1,2,3,4,5,6,7,8,9,10,11,12], yield: 50, perWeek: 0.25, spacing: 150, row: 150,
    note: "Plant in spring or autumn. Slow growing; happy in a big pot for years.",
    varieties: "Sweet bay (Laurus nobilis)",
    tips: ["Trim to shape in late summer.", "Young plants need shelter from hard frost; established trees are tough."] },
  { id: "tarragon", name: "French tarragon", emoji: "🌿", ps: [9,10,11], dtm: [60, 90], span: 150, perPersonPlants: 0.5, harvestMonths: [11,12,1,2,3], yield: 20, perWeek: 0.25, spacing: 45, row: 60,
    note: "Plant in spring. Buy plants: French tarragon doesn't set seed.",
    varieties: "French tarragon (avoid the bland Russian type)",
    tips: ["Cut down to the ground in late autumn; it reshoots in spring.", "Lift and divide every 3 years to keep it vigorous."] }
].forEach(h => CROPS.push(Object.assign({}, HERB_BASE, h)));

/* ------------------------------ care jobs --------------------------- */
// [southern-hemisphere months, short job, longer how-to]
const CARE = {
  basil:      [[[12,1,2,3], "Pinch out basil tips", "Pinch off flower buds and the top pair of leaves on each stem. The plant branches and keeps making leaves instead of seed."]],
  rosemary:   [[[11], "Trim rosemary after flowering", "Cut back the soft green tips by a third. Don't cut into bare brown wood."]],
  thyme:      [[[1], "Shear thyme", "Clip off the spent flowers and a little soft growth to keep the plant compact."]],
  sage:       [[[9], "Prune sage", "Cut stems back by about a third to new buds. It stops the plant getting leggy."]],
  oregano:    [[[2], "Cut back oregano", "After flowering, cut the plant back by half for a flush of fresh leaves."]],
  mint:       [[[4], "Cut mint down", "Cut stems to the ground and pull out runners escaping the pot."], [[9], "Divide or repot mint", "Every 2–3 years, split the clump and replant the healthiest piece in fresh soil."]],
  chives:     [[[12], "Cut chives back", "Cut the whole clump to 3 cm after flowering. Fresh leaves follow in a few weeks."], [[9], "Divide chives", "Every 3 years, split big clumps into fist-sized pieces and replant."]],
  bay:        [[[2], "Trim the bay tree", "Clip to shape and dry the prunings for the kitchen."]],
  tarragon:   [[[5], "Cut tarragon to the ground", "Remove the dead stems and mulch the crown for winter."]],
  parsley:    [[[1,2,3], "Pick parsley outer stems", "Always pick the outer stems first. Cut off flower stalks to make plants last longer."]],
  tomato:     [[[12,1,2], "Remove tomato side shoots", "Snap off shoots growing between the main stem and leaves on tall varieties, and tie the stem to its stake."], [[1], "Feed tomatoes", "Once the first fruit sets, feed every 2 weeks with a high-potash (tomato) fertiliser and water deeply."]],
  zucchini:   [[[12,1,2,3], "Pick courgettes small", "Check every 2 days and pick at 15–20 cm. Big marrows stop new fruit forming."]],
  cucumber:   [[[12,1,2], "Train cucumbers up", "Tie stems to a frame and pick fruit young to keep plants cropping."]],
  pumpkin:    [[[1], "Pinch pumpkin runners", "Once each vine has 3 or 4 fruit, pinch off the growing tip so the plant ripens what it has."]],
  corn:       [[[1], "Check sweetcorn", "Silks turn brown about 3 weeks after they appear. Squeeze a kernel: milky juice means it's ready."]],
  "potato-early": [[[11], "Earth up potatoes", "Draw soil up around the stems when they're 20 cm tall. It protects tubers from light and late frost."]],
  "potato-main":  [[[11,12], "Earth up potatoes", "Draw soil up around the stems when they're 20 cm tall. It stops tubers turning green."]],
  garlic:     [[[11], "Snap off garlic flower stalks", "Remove any curly flower stalks (scapes) so the bulb gets the energy. They're tasty stir-fried."]],
  leek:       [[[2,3], "Earth up leeks", "Draw soil around the stems for longer white shanks."]],
  peas:       [[[9,10], "Support peas", "Put up netting or twiggy sticks before the plants flop over."]],
  climbingbeans: [[[12,1,2], "Pick beans often", "Pick every 2–3 days while beans are young. Missed pods turn stringy and the plant stops."]],
  strawberry: [[[10], "Mulch strawberries", "Tuck straw under the plants to keep fruit clean, and net against birds."], [[2,3], "Pot up strawberry runners", "Peg healthy runners into small pots, then cut them free once rooted. Free new plants."]],
  asparagus:  [[[1], "Stop cutting asparagus", "Let the spears grow into ferns now so the crowns can build up strength for next year."], [[6], "Cut down asparagus ferns", "Cut yellowed ferns to the ground, weed and mulch with compost."]],
  rhubarb:    [[[10], "Remove rhubarb flowers", "Cut off flower stalks at the base as soon as they appear."], [[2], "Stop pulling rhubarb", "Leave the remaining stalks to feed the crown for next year."]]
};
CROPS.forEach(c => { c.careBase = CARE[c.id] || []; c.care = c.careBase.map(x => [x[0].slice(), x[1], x[2]]); });

/* ------------------------------ guides ------------------------------ */
// id: [sow depth cm (0 = surface), sun, where/soil, looking after it, harvesting]
const GUIDE = {
  "lettuce-head": [0.5, "Sun; part shade in summer", "Rich, moist soil with compost dug in.", "Keep evenly moist; dry spells make it bolt and taste bitter. Watch for slugs on young plants.", "Cut whole heads at the base when firm."],
  "lettuce-leaf": [0.5, "Sun; part shade in summer", "Rich, moist soil. Great in pots.", "Water little and often. Feed with liquid seaweed every few weeks.", "Pick outer leaves, or cut 3 cm above the base and let it regrow."],
  rocket: [0.5, "Sun or part shade", "Any reasonable soil.", "Water regularly; heat and dryness make it bolt and turn peppery.", "Pick leaves from 4 weeks; pull plants once they flower."],
  spinach: [1.5, "Sun or part shade", "Rich soil with plenty of compost.", "Keep moist. It bolts in long hot days, so grow it in the cooler months.", "Pick outer leaves as needed."],
  silverbeet: [2, "Sun or part shade", "Rich soil; tolerates most.", "Water in dry weather and feed occasionally. Very low fuss.", "Twist off outer stems at the base; the centre keeps growing for months."],
  nzspinach: [1, "Sun", "Any soil, even poor and sandy.", "Soak seed overnight before sowing. Drought tolerant.", "Pick the soft tips; it keeps branching all summer."],
  celery: [0, "Sun", "Very rich, moist soil.", "Needs constant moisture and regular feeding or it turns stringy.", "Cut outer stalks or the whole plant at the base."],
  bokchoy: [1, "Sun or part shade", "Rich, moist soil.", "Water regularly; stress makes it bolt.", "Cut whole heads at 15–25 cm, or pick outer leaves."],
  asiangreens: [1, "Sun or part shade", "Rich, moist soil.", "Water regularly and net against white butterfly.", "Pick young leaves from 4 weeks."],
  broccoli: [1, "Sun", "Firm, rich soil with lime if acidic.", "Net against white butterfly caterpillars. Feed with nitrogen once growing.", "Cut the main head while buds are tight; side shoots follow for weeks."],
  broccolini: [1, "Sun", "Firm, rich soil.", "Net against caterpillars and pick often.", "Cut shoots when buds are tight, every few days."],
  cauliflower: [1, "Sun", "Firm, very rich soil; never let it dry out.", "Fold leaves over the curd to keep it white once it forms.", "Cut while the head is tight and before it separates."],
  cabbage: [1, "Sun", "Firm, rich soil.", "Firm the soil around transplants. Net against caterpillars.", "Cut heads when solid to the touch."],
  brussels: [1, "Sun", "Firm, rich soil; stake tall plants.", "Firm plants in well and stake against wind.", "Pick sprouts from the bottom up after the first frosts sweeten them."],
  kale: [1, "Sun or part shade", "Rich soil; very hardy.", "Net against caterpillars in summer. Low fuss.", "Pick lower leaves and the plant keeps growing upward for months."],
  kohlrabi: [1, "Sun", "Rich, moist soil.", "Water evenly so bulbs stay tender.", "Harvest bulbs at tennis-ball size."],
  radish: [1, "Sun", "Loose soil free of stones.", "Keep moist for crisp, mild roots.", "Pull from 3–4 weeks; don't leave them or they go woody."],
  beetroot: [2, "Sun", "Loose soil with compost; no fresh manure.", "Each seed is a cluster: thin to one seedling per spot.", "Pull at golf-ball to tennis-ball size. Young leaves are good in salads."],
  carrot: [1, "Sun", "Deep, loose, stone-free soil. No fresh manure (it makes forked roots).", "Keep the seed bed damp until seedlings appear (1–3 weeks). Thin to 5 cm.", "Pull when the shoulders are 2–3 cm wide."],
  parsnip: [1.5, "Sun", "Deep, loose soil.", "Always use fresh seed. Slow to germinate: keep the bed moist for 3 weeks.", "Dig from late autumn; frost makes them sweeter."],
  turnip: [1, "Sun", "Any reasonable soil.", "Water regularly.", "Pull at golf-ball size for the sweetest roots."],
  swede: [1, "Sun", "Firm, fertile soil.", "Thin to 25 cm and water in dry spells.", "Lift from autumn; they hold in the ground through winter."],
  celeriac: [0, "Sun", "Very rich, moist soil.", "Needs lots of water. Remove side shoots and lower leaves late in the season.", "Lift when the bulb is 10 cm or more across."],
  "potato-early": [12, "Sun", "Loose soil with compost.", "Chit (sprout) seed potatoes in light first. Earth up as stems grow and cover shoots if frost threatens.", "Dig when the plants flower: about 12–14 weeks."],
  "potato-main": [12, "Sun", "Loose soil with compost.", "Earth up stems twice. Water well while flowering.", "Cut tops off when they yellow, wait 2 weeks, then dig and dry for storage."],
  kumara: [10, "Full sun, warm spot", "Light, free-draining soil in mounds.", "Plant shoots (tipu) deep, leaving just the tip out. Lift vines off the soil so they don't root.", "Dig carefully once leaves yellow, before the soil gets cold."],
  springonion: [1, "Sun", "Any reasonable soil.", "Water regularly and keep weeded.", "Pull when pencil thick or larger."],
  leek: [1, "Sun", "Rich soil.", "Drop seedlings into 15 cm deep holes and fill with water, not soil. Earth up as they grow.", "Lift as needed; they hold in the ground for months."],
  onion: [1, "Full sun", "Firm, fertile, well-drained soil.", "Keep weed free; onions hate competition. Stop watering once bulbs swell.", "When the tops flop over, lift and dry in the sun for 2 weeks before storing."],
  garlic: [5, "Full sun", "Rich, free-draining soil.", "Plant cloves pointy end up. Keep weed free and water in spring.", "Lift when the lower third of the leaves yellow. Dry somewhere airy for 3 weeks."],
  shallot: [2, "Full sun", "Free-draining soil.", "Push sets in so just the tip shows. Birds pull them out, so check daily at first.", "Lift once the leaves die back and dry like onions."],
  peas: [4, "Sun", "Any soil; no extra nitrogen needed.", "Give them netting or twiggy sticks to climb. Protect seed from birds and mice.", "Pick pods every few days while young; it keeps plants cropping."],
  snowpeas: [4, "Sun", "Any soil.", "Support with netting.", "Pick flat pods before the peas swell, every 2–3 days."],
  broadbeans: [5, "Sun", "Most soils.", "Stake or string tall varieties. Pinch out the tips once pods form, to deter aphids.", "Pick pods when the beans are thumbnail size."],
  beans: [4, "Sun", "Warm soil only; seed rots in cold, wet ground.", "Water well when flowering.", "Pick every 2–3 days while pods are young and snap cleanly."],
  climbingbeans: [4, "Sun", "Warm, rich soil.", "Put up a 2 m frame first, then sow at its base.", "Pick often: the more you pick, the more you get."],
  tomato: [0.5, "Full sun, sheltered", "Rich soil; dig in compost.", "Plant deep, up to the first leaves. Stake, remove side shoots, water deeply and evenly.", "Pick when fully coloured. Bring green fruit inside before frost."],
  zucchini: [2, "Full sun", "Very rich soil; a buried compost pocket is ideal.", "Water at the base, not the leaves, to avoid mildew.", "Pick at 15–20 cm, every couple of days."],
  cucumber: [2, "Full sun, sheltered", "Rich, warm soil.", "Train up a frame. Water deeply and regularly or fruit turns bitter.", "Pick when firm and before they yellow."],
  corn: [3, "Full sun", "Rich soil; plant in a block, not a row, for good pollination.", "Water well when the tassels and silks appear.", "Ready when the silks are brown and a squeezed kernel gives milky juice."],
  pumpkin: [3, "Full sun; lots of space", "Rich soil mound with compost.", "Water deeply at the base. Lift fruit onto a board or straw.", "Cut with a long stalk once the vine dies back and the skin is hard. Cure in the sun for 2 weeks."],
  capsicum: [0.5, "Full sun, warmest spot", "Rich, warm soil.", "Stake plants and water evenly. Mulch to keep the soil warm.", "Pick green, or wait for full colour for sweeter fruit."],
  chilli: [0.5, "Full sun, warmest spot", "Rich, warm soil.", "Water evenly and stake heavy plants.", "Pick at any stage; they get hotter as they ripen."],
  eggplant: [0.5, "Full sun, warmest spot", "Rich, warm soil.", "Stake plants and limit to 5–6 fruit each in cool areas.", "Pick while the skin is glossy; dull skin means overripe."],
  melon: [1.5, "Full sun, very warm", "Rich soil mound.", "Needs warmth: a cloche or black plastic mulch helps. Ease off water as fruit ripens.", "Ready when it smells sweet and slips easily off the stalk."],
  basil: [0.5, "Full sun, warm", "Rich, free-draining soil or a pot.", "Pinch the tips to make it bushy. Water in the morning.", "Pick the top pairs of leaves regularly."],
  coriander: [1, "Sun or part shade", "Any reasonable soil.", "Keep moist. It bolts quickly in heat, so sow often.", "Pick leaves from 6 weeks. Let a few go to seed for coriander seeds."],
  parsley: [0.5, "Sun or part shade", "Rich, moist soil.", "Soak seed overnight; slow to come up (3–4 weeks).", "Pick the outer stems."],
  dill: [0.5, "Sun, sheltered", "Free-draining soil.", "Sow where it will grow; it hates being moved.", "Snip leaves as needed. Seed heads are good for pickles."],
  strawberry: [0, "Full sun", "Rich soil with compost; raised beds or mounds.", "Keep the crown (centre) at soil level. Mulch with straw and net against birds.", "Pick fully red fruit every couple of days."],
  asparagus: [15, "Sun", "Deep, weed-free, well-drained soil. A permanent bed.", "Don't cut any spears in year one; cut lightly in year two.", "Snap spears at soil level when 15–20 cm tall."],
  rhubarb: [3, "Sun or part shade", "Very rich soil; a permanent spot.", "Mulch with compost every winter. Don't pull stalks in the first year.", "Pull (don't cut) the thickest stalks. The leaves are poisonous."],
  rosemary: [0, "Full sun", "Poor, very free-draining soil.", "Water until established, then hardly at all.", "Snip sprigs any time of year."],
  thyme: [0, "Full sun", "Poor, gritty, free-draining soil.", "Hardly needs water once established.", "Snip sprigs any time; best just before flowering."],
  sage: [0, "Full sun", "Free-draining soil.", "Water until established. Prune in spring.", "Pick leaves as needed."],
  oregano: [0, "Full sun", "Free-draining soil.", "Low fuss and drought tolerant.", "Pick sprigs; dry bunches in summer for winter."],
  mint: [0, "Sun or part shade", "Moist soil, ideally in a pot.", "Keep it contained and well watered.", "Pick stems often; the plant bushes up."],
  chives: [0, "Sun or part shade", "Moist, fertile soil.", "Water in dry spells.", "Cut leaves to 3 cm above the ground."],
  bay: [0, "Sun or part shade", "Free-draining soil or a large pot.", "Shelter young plants from hard frost.", "Pick leaves any time; dry them for a stronger flavour."],
  tarragon: [0, "Full sun", "Free-draining soil.", "Low fuss. Mulch the crown in winter.", "Snip stems through summer."]
};

function guideSteps(c) {
  const g = GUIDE[c.id];
  if (!g) return [];
  const [depth, sun, soil, care, harvest] = g;
  const depthTxt = depth === 0 ? "on the surface, just pressed in" : `${depth} cm deep`;
  let sow;
  if (c.how === "tuber") sow = `Plant seed potatoes ${depthTxt}, ${c.spacing} cm apart in rows ${c.row} cm apart.`;
  else if (c.how === "set") sow = `Plant ${c.id === "garlic" ? "cloves" : "sets"} ${depthTxt}, ${c.spacing} cm apart, rows ${c.row} cm apart.`;
  else if (c.how === "crown") sow = `Plant crowns ${depthTxt}, ${c.spacing} cm apart, rows ${c.row} cm apart.`;
  else if (c.mode === "perennial" && c.how === "plant") sow = `Buy a plant or take a cutting. Plant it at the same depth as its pot, ${c.spacing} cm from its neighbours.`;
  else if (c.window === "plant") sow = `Sow seed ${depthTxt} in small pots indoors, ${c.trayWeeks || 4}–${(c.trayWeeks || 4) + 2} weeks before planting time. Plant out ${c.spacing} cm apart once hardened off${c.tender ? " and frosts are over" : ""}.`;
  else if (c.how === "tray") sow = `Sow ${depthTxt} in seed trays. Transplant after about ${c.trayWeeks} weeks, ${c.spacing} cm apart in rows ${c.row} cm apart.`;
  else if (c.how === "either") sow = `Sow ${depthTxt}, either direct or in trays to transplant after ~${c.trayWeeks} weeks. Final spacing ${c.spacing} cm, rows ${c.row} cm apart.`;
  else sow = `Sow direct ${depthTxt} in rows ${c.row} cm apart. Thin seedlings to ${c.spacing} cm.`;
  return [
    { icon: "☀️", h: "Where", t: `${sun}. ${soil}` },
    { icon: "🌱", h: c.window === "plant" || c.mode === "perennial" ? "Planting" : "Sowing", t: sow },
    { icon: "💧", h: "Looking after it", t: care },
    { icon: "🧺", h: "Harvest", t: `${c.mode === "perennial" ? "" : `Ready in about ${c.dtm[0]}–${c.dtm[1]} days${c.window === "plant" ? " from planting" : ""}. `}${harvest}` }
  ];
}

function guideBlock(c, compact) {
  const steps = guideSteps(c);
  if (!steps.length) return "";
  return `<ol class="guide-steps ${compact ? "compact" : ""}">${steps.map(s => `<li><span class="gi">${s.icon}</span><div><b>${s.h}</b><span>${esc(s.t)}</span></div></li>`).join("")}</ol>`;
}
