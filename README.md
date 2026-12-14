# Home Garden: Canterbury planting planner

A year-round vegetable planting planner for Canterbury (Christchurch, Timaru, Ashburton, Rangiora, Kaikōura),
built around **succession sowing**: small batches sown every few weeks, sized to what your household eats,
so harvests overlap instead of arriving all at once.

## How to open it

Double-click **`index.html`** in this folder. It opens in your web browser (Edge or Chrome work best).
There is nothing to install and it works offline. Bookmark it or pin the tab to come back to it.

Your plan (household size, crops, quantities, ticked-off jobs) is saved automatically in that browser.
To move it to another computer or browser, use **How it works → Save my plan (file)** and **Load a saved plan**.

## What's inside

| Tab | What it does |
|---|---|
| 🌤️ Today | This month's Canterbury jobs, a two-week calendar of your sowing and planting jobs, what's ready to pick, what to sow now, what's closing, and what opens next month. |
| 🔁 Succession planner | Set how many people eat from the garden and how much of each crop each person eats per week. For every crop it works out how many plants to sow, how often, and on which dates, with a supply-versus-need chart for the year. Click a sowing date to skip it. |
| 📅 Planting calendar | An interactive month calendar of every sowing, planting, transplant and first pick. Click a day to tick off jobs, nudge or skip a sowing. Drag a job to another day to move the whole sowing. Below it is a year timeline. You can also print, or export an `.ics` file to Google, Outlook or Apple calendars. |
| 🪴 My garden | Everything you've ticked off as sown or planted, with a "sprouted & growing / not doing well / failed / finished" status and notes for each. Upload a photo or drawing of your garden (or use a blank grid) and drop pins where each crop is planted. |
| 🗓️ Sowing windows | All 52 crops by month: Planting Season sowing windows, extra Tui planting months, and typical harvest months. |
| 📖 Crop guide | Each crop's Canterbury timing note, days to harvest, spacing, succession interval, varieties and tips. |
| ℹ️ How it works | The maths, the sources, and backup and restore for your plan. |

## Your location

Click **📍 change** in the header and type your town. Canterbury uses the hand-checked Planting Season and Tui calendar. Anywhere else, the planner fetches ten years of daily temperatures for that place from Open-Meteo (free, needs internet once). From those it works out frost dates, monthly temperatures and every crop's sowing window. Tips are month-shifted for northern-hemisphere gardens.

## Sources

* Planting Season, Canterbury calendar: https://www.plantingseason.co.nz/grow/canterbury/
  (sowing windows, local notes, frost dates: last ~10 Oct, first ~20 Apr; crop pages for days to harvest, spacing, succession intervals)
* Tui planting calendar, Canterbury: https://tuigarden.co.nz/planting-calendar/?region=Canterbury
  (planting months and "harvest in X days")

Data gathered December 2026. Yields per plant and household amounts are estimates. Adjust them after your first season.

## Files

* `index.html`: the page
* `css/style.css`: the look (soil-brown, leaf-green and sky-blue theme)
* `js/data.js`: the crop database. Edit this to add crops or change windows, yields or defaults.
* `js/notes.js`: month-by-month Canterbury garden notes
* `js/engine.js`: the succession and supply calculations
* `js/app.js`: the screens
* `js/calendar.js`: the interactive planting calendar
* `js/extras.js`: perennial herbs, care jobs (trim, pinch, divide) and the how-to-grow guide for every crop
* `js/climate.js`: location lookup and the climate rules that build a local calendar
* `js/garden.js`: growing log, garden map and the location picker

---

© 2026 Art. All rights reserved. This code is not licensed for reuse, copying or redistribution.
