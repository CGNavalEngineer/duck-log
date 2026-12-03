# Tidewater Duck Log

A phone-first log for tidal waterfowl hunting. It keeps your hunts, your decoy spreads (on satellite imagery), and scores your saved spots against the tide and weather forecast.

Static site. No server, no accounts. Each person's hunts, spots and decoy bag stay in that phone's browser storage.

## Put it on GitHub Pages

1. On github.com, create a new repository, for example `duck-log`. Free accounts need it public for Pages. The repo holds no personal data, because nobody's hunts or spots are ever uploaded.
2. Upload everything in this folder to the repo root (Add file, Upload files, drag the contents in, Commit).
3. Settings, Pages, Source "Deploy from a branch", Branch `main`, folder `/ (root)`, Save.
4. After a minute the site is at `https://YOUR-NAME.github.io/duck-log/`. Send that link to the testers.

Testers open the link on their phone, then Share, Add to Home Screen (iPhone Safari) or the browser menu, Install app (Android Chrome).

## First run checklist (do this once yourself)

- Spots tab: the map loads with satellite imagery, "Use this area" finds a tide station.
- Plan card shows "Live forecast" with no yellow warning. Insights, Your data, shows Tide and Weather as loaded.
- New hunt: pick a spot, "Fill from live data" fills tide, wind, temperature and the 3-day temps.
- Decoy map shows satellite behind the spread.

If imagery is blank or shows "Map data not yet available", Esri may not have high-zoom coverage for that spot. Zoom out a notch, or tell me the area.

## Duck wisdom and feedback

- Today shows up to four "Reading the morning" tips: the tide stage at shooting light, how to face the wind without the sun in your eyes, the morning after a front, big tides, wind-driven water, hard cold, safety in high wind, and Maine season dates. They come from `wisdom.js`, which turns the Nov 2026 Maine tidewater research into rules.
- Each spot has a water type (marsh creek, tidal pond, open water or ledge). It sets which tide stage scores best when there are no hunts logged yet, and the decoy hint on the spot's card.
- Field guide: Today > Field guide, or Insights > Help.
- Feedback: the button at the bottom of Today. Answers go out through the phone's own share sheet or mail app, with no address built in, and never include spots, hunts or locations.

## What the data comes from

- Satellite: Esri World Imagery (Esri, Maxar, Earthstar Geographics), free to use with attribution for non-commercial and prototype use. Esri's terms need a review (or an ArcGIS account) before any commercial launch. If an Esri tile fails to load, the app falls back to USGS National Map imagery (public domain) for that tile.
- Tides: NOAA CO-OPS predictions for the nearest station to the chosen area, high and low times interpolated into a curve.
- Weather: Open-Meteo forecast and the last two weeks of observations, including the daily highs and lows used for the 3-day history.
- Sun and legal hours are computed in the app. Maine uses the state's Bangor-based table and bans Sunday hunting. Every other area uses the federal default of half an hour before sunrise to sunset and a reminder to check state rules.
- Only the chosen area, rounded to about a kilometer, ever leaves the phone.

## Known limits

- Tide station is chosen once per area, not per spot. For a river with a long tide lag, pick the area near the spots you hunt.
- Hunting rules outside Maine are not encoded beyond the federal default. Check your state's waterfowl regulations.
- Backups are manual: Insights, Your data, Export backup. Clearing browser data erases the log.
- Offline: the app opens and logs offline, and satellite tiles you have already viewed are cached. Live tide and weather need a signal, and the app keeps the last good copy.
