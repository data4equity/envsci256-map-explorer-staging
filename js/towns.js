/* The "Cities and towns" tab, first built for Question D (her approval 2026-11-18: "Use it, D approved"; placement "B, tabs").
   Question D wording is from Artifact WxVNXaEjpBMiTJ6T4qAGkA v6.
   The pure functions at the top are exported for the Node tests; the TownArea class is the page. */
(function (root) {
  const C = () => (typeof ExplorerCore !== "undefined" ? ExplorerCore : root.ExplorerCore);
  const NOTE = {
    title: "What is in this tab, and why some of it is not on a map",
    intro: "The “Census tracts” tab shows census tracts. Each tract is a stand-in (proxy) for a neighborhood within a city. Some data for Question D are published only for whole cities and towns, so they are in this tab instead. Compare these numbers city with city, or with the state. Do not compare them with the “Census tracts” tab.",
    items: [
      ["Teen birth rate", ", from the Massachusetts Department of Public Health. Published for every city and town, but not for census tracts. That is why it is not in the “Census tracts” tab. It appears on the town map further down this page."],
      ["Crowded homes and age of homes", ", from the U.S. Census Bureau. The same numbers as the “Census tracts” tab, added up for each whole city or town. Shown in the comparison table further down this page."],
      ["Depression, mental distress, loneliness, lack of support, housing insecurity and utility shut-off threat", ", from the Centers for Disease Control and Prevention (CDC). CDC publishes these for 58 Massachusetts cities, Chelsea among them, but not for the other 293 towns. A map would leave most of the state blank, so these numbers are only in the table. If you add a town CDC does not cover, its column says “Not published by CDC.”"]
    ]
  };
  const TEEN_LABEL = "Teen birth rate per 1,000, 2013–2022";
  const HOUSING = ["pct_crowded", "pct_renter_crowded", "pct_built_1979_or_earlier", "pct_renter_built_1979_or_earlier", "pct_owner_built_1979_or_earlier"];
  const PLACES_ROWS = [["DEPRESSION", "Depression among adults, %"], ["MHLTH", "Frequent mental distress among adults, %"], ["LONELINESS", "Loneliness among adults, %"],
    ["EMOTIONSPT", "Lack of social and emotional support among adults, %"], ["HOUSINSECU", "Housing insecurity in the past 12 months among adults, %"],
    ["SHUTUTILITY", "Utility services threat in the past 12 months among adults, %"]];
  const HOME = "Chelsea";
  // Her asks 2026-11-25: each city in the comparison table is outlined in its own color, matched in the table and
  // the legend, and the colors contrast with one another (blue, lime green, magenta, black first). None is orange,
  // red or yellow, so they stand apart from the town colors and the yellow highlight.
  const CITY_COLORS = ["#1d4ed8", "#84cc16", "#c026d3", "#111827", "#06b6d4", "#7c3aed"];
  const cityColor = i => CITY_COLORS[i % CITY_COLORS.length];

  /** [value, "(low, high)"] for a Census housing layer, its 95% interval from the published 90% margin. */
  function housingCell(field, props, key) {
    if (!props || props[key] == null) return ["–"];
    const r = C().acsRange(field, props, key);
    return r && r.ci ? [props[key].toFixed(field.decimals), r.ci] : [props[key].toFixed(field.decimals)];
  }
  function teenCell(props) {
    if (props.teen_rate != null) return [props.teen_rate.toFixed(1)];
    return [props.teen_status === "hidden" ? "Hidden (1 to 4 births)" : "Not in the DPH file"];
  }
  function placesCell(props, id, isState) {
    if (isState) return ["No state value from CDC"];
    const v = props && props.places && props.places[id];
    return v ? [v[0].toFixed(1), `(${v[1].toFixed(1)}, ${v[2].toFixed(1)})`] : ["Not published by CDC"];
  }
  /** Her ask 2026-11-25: the Massachusetts column shows on its own before any city is added, and after that only
      when the student ticks "Show the Massachusetts column". */
  function stateShown(cols, showState) { return !cols.length || !!showState; }

  /** Quantile breaks, 5 classes, over the towns that have a value. */
  function townBreaks(features, key) { return C().breaks(features.map(f => f.properties[key]), "quantile", 5); }

  /** Relative standard error, using the published 90% margin. */
  function unreliable(field, props, key) {
    const v = props && props[key];
    return v == null || v === 0 || (props[field.moe] / 1.645) / v > 0.30;
  }
  function workCell(field, props, key) {
    const parts = housingCell(field, props, key);
    return unreliable(field, props, key) ? [...parts, "Not reliable"] : parts;
  }

  const CONFIGS = {
    d: {
      note: NOTE, defaultKey: "teen_rate", ramp: "Oranges", imageTitle: "Teen birth rate, housing and mental health",
      groups: [
        ["Teen births · Massachusetts Department of Public Health", [["teen_rate", TEEN_LABEL]]],
        ["Housing · U.S. Census Bureau, American Community Survey", HOUSING.map(k => [k])],
        ["Mental health and hardship · CDC PLACES (cities only)", PLACES_ROWS]
      ],
      label: () => "Teen birth rate",
      cell: (field, props, key, isState) => key === "teen_rate" ? (isState ? [props.teen_rate.toFixed(1)] : teenCell(props)) :
        field ? housingCell(field, props, key) : placesCell(props, key, isState),
      breaks: townBreaks,
      mapClass(p, key, field, br) {
        const c = C().classOf(p[key], br);
        return c < 0 && p.teen_status === "hidden" ? "hatch" : c;
      },
      legendTitle: () => "Teen birth rate per 1,000 females aged 15 to 19, 2013–2022",
      legendMissing: [["hatch", "Hidden (1 to 4 births)"], ["#c9cecc", "Not in the DPH file"]],
      summary: "The data in this tab: teen births, housing for each city or town, and CDC measures for cities"
    },
    b: {
      note: {
        title: "What is in this tab, and why it is not on the census tract map",
        intro: "A new federal rule begins in January 2027. Many adults aged 19 to 64 who get MassHealth will have to show 80 hours a month of work or other approved activities, at least half-time school, or income of about $580 a month, unless they are exempt. No survey asks whether a person meets this rule, so this tab uses a proxy: a measure that stands in for something we cannot measure directly.",
        items: [
          ["The proxy:", " adults aged 19 to 64 who have Medicaid and did not work full-time, year-round. Full-time, year-round means 35 or more hours a week for 50 or more weeks, which is well past 80 hours a month. Adults with Medicaid who worked less than that could be affected."],
          ["Why whole cities?", " In some census tracts, the survey reached too few people for a dependable number. A whole city includes more people, so the numbers are steadier."],
          ["How to compare:", " compare these numbers city to city. Do not compare them with the “Census tracts” tab."]
        ]
      },
      defaultKey: "pct_medicaid_not_ftyr", ramp: "Purples", imageTitle: "Adults who could be affected by the MassHealth work rule",
      groups: [
        ["Could be affected by the work rule · adults 19 to 64", [
          ["pct_medicaid_not_ftyr"], ["pct_medicaid_nowork"], ["pct_medicaid_parttime"]]],
        ["Insurance before the rule · adults 19 to 64", [["pct_medicaid_19_64"], ["pct_private_19_64"], ["pct_uninsured_19_64"]]],
        ["Possible barriers to keeping coverage · households", [["pct_limited_english"], ["pct_no_internet"]]]
      ],
      label: (key, field) => field.label.replace(/, %$/, ""),
      cell: workCell,
      breaks: (features, key, field) => townBreaks(features.filter(f => !unreliable(field, f.properties, key)), key),
      mapClass: (p, key, field, br) => unreliable(field, p, key) ? "hatch" : C().classOf(p[key], br),
      legendTitle: (key, field) => field.label.replace(/, %$/, "") + ", % of adults 19 to 64",
      legendMissing: [["hatch", "Estimate not reliable"]],
      summary: "The data in this tab: who could be affected by the MassHealth work rule, insurance before the rule, and possible barriers to keeping coverage"
    }
  };

  const rowKeys = config => config.groups.flatMap(([, rows]) => rows.map(([key]) => key));
  const imageDefaults = config => ({ title: "", map: true, question: true, intervals: true, rows: [config.groups[0][1][0][0]] });
  const defaultImageTitle = (config, cols) => {
    if (!cols.length) return config.imageTitle;
    const cities = cols.length === 1 ? cols[0] : cols.slice(0, -1).join(", ") + " and " + cols[cols.length - 1];
    return config.imageTitle + ": " + cities;
  };
  const canSaveImage = image => image.map || image.rows.length > 0;
  function imageSelectAll(config, rows) {
    const total = rowKeys(config).length;
    return C().selectAllState(total - rows.length, total);
  }
  function imageSources(config, map, rows) {
    const acs = "U.S. Census Bureau, American Community Survey ";
    const parts = config === CONFIGS.b ? [(map || rows.length) && acs + "2020–2024"] : [
      rows.some(key => HOUSING.includes(key)) && acs + "2019–2023",
      (map || rows.includes("teen_rate")) && "Massachusetts Department of Public Health, 2013–2022",
      PLACES_ROWS.some(([key]) => rows.includes(key)) && "CDC PLACES 2025"
    ];
    const used = parts.filter(Boolean);
    return !used.length ? "" : used.length === 1 ? `Source: ${used[0]}.` : C().sourceLine(used);
  }
  function tableBlocks(cols) {
    const blocks = [];
    for (let i = 0; i < cols.length; i += 6) blocks.push(cols.slice(i, i + 6));
    return blocks;
  }

  function townHatch(g) {
    const tile = document.createElement("canvas"); tile.width = tile.height = 6;
    const pen = tile.getContext("2d");
    pen.fillStyle = "#ececec"; pen.fillRect(0, 0, 6, 6);
    pen.fillStyle = "#b5b5b5"; pen.fillRect(0, 0, 1, 6); pen.fillRect(5, 0, 1, 6);
    const hatch = g.createPattern(tile, "repeat");
    hatch.setTransform(new DOMMatrix().rotate(45));
    return hatch;
  }

  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cell = parts => parts.map((p, i) => i ? `<br><span class="ci">${esc(p)}</span>` : esc(p)).join("");

  class TownArea {
    /** doc: the question's town file; cards: [{ title, rows }] for this tab's "About these data". */
    constructor(el, doc, cards, cardsHtml, config = CONFIGS.d) {
      this.el = el; this.doc = doc; this.cards = cards; this.cardsHtml = cardsHtml; this.config = config; this.ramp = config.ramp; this.image = imageDefaults(config); this.cols = []; this.showState = false; this.pick = null;
      this.by = Object.fromEntries(doc.features.map(f => [f.properties.NAME, f]));
      this.build();
    }

    label(key) { return this.config.label(key, this.doc.fields[key]); }

    build() {
      const { note, summary } = this.config;
      const fold = this.cardsHtml ? this.cardsHtml(this.cards) : this.cards.map(c => `<div class="dcard"><h3>${esc(c.title)}</h3><table>${c.rows.map(([h, t]) => `<tr><th scope="row">${esc(h)}</th><td>${esc(t)}</td></tr>`).join("")}</table></div>`).join("");
      this.el.innerHTML = `<div class="tnote"><p class="tnote-h">${esc(note.title)}</p><p>${esc(note.intro)}</p><ul>${note.items.map(([b, r]) => `<li><b>${esc(b)}</b>${esc(r)}</li>`).join("")}</ul></div>
        <button type="button" class="btn ghost tstart" data-k="tstart">↺ Start over</button>
        <div><div class="lbl" id="town-map-colors">Map colors</div><div class="ramps" role="group" aria-labelledby="town-map-colors">${Object.keys(C().RAMPS).map(r => `<button type="button" data-r="${r}" aria-pressed="${r === this.ramp}" aria-label="${r}">${C().rampColors(r, 5).map(c => `<i style="background:${c}"></i>`).join("")}</button>`).join("")}</div></div>
        <div class="tmap" role="region" aria-label="Map of Massachusetts cities and towns"><div class="xlegend tlegend"></div></div>
        <h3 class="th">Your comparison table</h3>
        <p class="muted small">Each team adds its own comparison cities and towns. Numbers in brackets are 95% confidence intervals. Click a city or town on the map, or its name in the table, to highlight it in both.</p>
        <div class="tscroll ttable"></div>
        <label class="tadd"><span class="sr">Add a city or town to the table</span><select data-k="add"></select></label>
        <label class="check tstate"><input type="checkbox" data-k="state"> <span>Show the Massachusetts column</span></label>
        ${this.imagePanel()}
        <details class="about ttab"><summary><span class="tbtn"><span class="tbtn-open">▸ About these data</span><span class="tbtn-close">▾ Hide: About these data</span></span><span class="tsum">${esc(summary)}</span></summary><div class="dcards">${fold}</div></details>`;
      this.el.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { this.ramp = b.dataset.r; this.draw(); });
      this.bindImage();
      this.el.querySelector("[data-k=tstart]").onclick = () => this.startOver();
      this.el.querySelector("[data-k=add]").onchange = e => { if (e.target.value) this.add(e.target.value); };
      this.el.querySelector("[data-k=state]").onchange = e => { this.showState = e.target.checked; this.renderTable(); };
      this.legendEl = this.el.querySelector(".tlegend");
      const mapEl = this.el.querySelector(".tmap");
      this.svg = L.svg();
      this.map = L.map(mapEl, { renderer: this.svg, zoomSnap: 0.25 });
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 16, attribution: "Basemap: Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community" }).addTo(this.map);
      L.DomEvent.disableClickPropagation(this.legendEl); L.DomEvent.disableScrollPropagation(this.legendEl);
      // A click on a city or town also highlights its column in the comparison table (her ask 2026-11-20).
      this.layer = L.geoJSON(this.doc, { onEachFeature: (f, l) => { l.bindPopup(() => this.popup(f), { maxWidth: 260 }); l.on("click", () => this.select(f.properties.NAME)); } }).addTo(this.map);
      this.casing = L.geoJSON(null, { interactive: false }).addTo(this.map);
      this.outlines = L.geoJSON(null, { interactive: false }).addTo(this.map);
      this.map.fitBounds(this.layer.getBounds(), { padding: [8, 8] });
      // Hatching for towns with hidden or unreliable estimates: an SVG pattern in the map's own <svg>.
      this.svg._container.insertAdjacentHTML("afterbegin", `<defs><pattern id="thatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#ececec"/><line x1="0" y1="0" x2="0" y2="6" stroke="#b5b5b5" stroke-width="2"/></pattern></defs>`);
      this.map.on("popupopen", e => { const b = e.popup.getElement().querySelector("[data-addtown]"); if (b) b.onclick = () => { this.map.closePopup(); this.add(b.dataset.addtown); }; });
      this.draw(); this.renderTable();
      // The tab has just been shown: fit again once the browser has laid out the map's real size.
      requestAnimationFrame(() => { this.map.invalidateSize(); this.map.fitBounds(this.layer.getBounds(), { padding: [8, 8] }); });
    }

    rowLabel(key, label) { return label ?? this.doc.fields[key].label; }

    imagePanel() {
      const check = (name, text) => `<label class="check"><input type="checkbox" data-k="${name}"><span>${text}</span></label>`;
      const groups = this.config.groups.map(([name, rows]) => `<p class="small"><b>${esc(name)}</b></p>` + rows.map(([key, label]) =>
        `<label class="check"><input type="checkbox" data-point="${key}"><span>${esc(this.rowLabel(key, label))}</span></label>`).join("")).join("");
      return `<section class="card timage ctl">
        <h3>Save an image</h3>
        <p>Choose what goes in your image. It uses the cities and towns in your comparison table.</p>
        <label>Image title<input type="text" data-k="title"></label>
        <fieldset class="olbox"><legend>Show in the image</legend>
          ${check("map", "Map and legend")}${check("question", "Your research question")}${check("intervals", "95% confidence intervals")}
        </fieldset>
        <fieldset class="olbox"><legend>Data points</legend>
          <label class="selall"><input type="checkbox" data-k="all-points"><span>Select all</span></label>
          ${groups}
        </fieldset>
        <button type="button" class="btn" data-k="save">Save image</button>
        <p class="muted small" data-k="save-help" hidden>Tick the map or at least one data point first.</p>
      </section>`;
    }

    bindImage() {
      const panel = this.el.querySelector(".timage"), q = key => panel.querySelector(`[data-k=${key}]`);
      q("title").oninput = e => { this.image.title = e.target.value; };
      ["map", "question", "intervals"].forEach(key => q(key).onchange = e => { this.image[key] = e.target.checked; this.syncImage(); });
      q("all-points").onchange = e => { this.image.rows = e.target.checked ? rowKeys(this.config) : []; this.syncImage(); };
      panel.querySelectorAll("[data-point]").forEach(box => box.onchange = () => {
        const key = box.dataset.point;
        this.image.rows = box.checked ? [...this.image.rows, key] : this.image.rows.filter(k => k !== key);
        this.syncImage();
      });
      q("save").onclick = () => this.previewImage();
      this.syncImage();
    }

    syncImage() {
      const panel = this.el.querySelector(".timage"), q = key => panel.querySelector(`[data-k=${key}]`);
      q("title").value = this.image.title;
      ["map", "question", "intervals"].forEach(key => { q(key).checked = this.image[key]; });
      panel.querySelectorAll("[data-point]").forEach(box => { box.checked = this.image.rows.includes(box.dataset.point); });
      const { checked, indeterminate } = imageSelectAll(this.config, this.image.rows);
      q("all-points").checked = checked; q("all-points").indeterminate = indeterminate;
      q("save").disabled = !canSaveImage(this.image); q("save-help").hidden = !q("save").disabled;
    }

    previewImage() {
      const { previewImage, saveImage } = root.ExplorerImage;
      const title = this.image.title.trim() || defaultImageTitle(this.config, this.cols);
      const rq = this.image.question ? (document.querySelector("#tp-rq")?.value || "").trim() : "";
      previewImage(this.renderImage(title, rq), "town-image-preview", "Check your image before you save it",
        "Preview of the saved image", cv => saveImage(cv, title));
    }

    renderImage(title, rq) {
      const { lines } = root.ExplorerImage;
      const font = (weight, size) => `${weight} ${size}px -apple-system, "Helvetica Neue", Arial, sans-serif`;
      const W = 1100, left = 24, width = W - 2 * left;
      const cv = document.createElement("canvas"), g = cv.getContext("2d");
      const paint = [];
      const write = (text, x, y, w, f, lh, color = "#1d2522") => {
        const wrapped = lines(g, text, w, f);
        paint.push(() => {
          g.font = f; g.fillStyle = color;
          wrapped.forEach((line, i) => g.fillText(line, x, y + i * lh, w));
        });
        return y + wrapped.length * lh;
      };
      const swatch = (x, y, color, outline = false) => paint.push(() => {
        g.fillStyle = outline ? "#fff" : color === "hatch" ? hatch : color;
        g.fillRect(x, y, 26, 18);
        if (outline) { g.strokeStyle = color; g.lineWidth = 3; g.strokeRect(x, y, 26, 18); }
      });
      const { map, intervals, rows } = this.image;
      let y = write(title, left, 43, width, font("bold", 29), 35);
      if (rq) y = write(`Research question: ${rq}`, left, y, width, font("italic", 17), 22) + 8;

      let hatch;
      if (map) {
        const { fill, title, keys } = this.mapColors();
        const box = [left, y - 10, 740, 600], x = left + 762, legendWidth = W - left - x;
        paint.push(() => {
          hatch = townHatch(g);
          this.drawImageMap(g, box, fill, hatch, font);
        });
        let ly = write(title, x, y + 16, legendWidth, font("bold", 16), 20) + 8;
        keys.forEach(([color, label]) => {
          swatch(x, ly - 14, color);
          ly = write(label, x + 36, ly, legendWidth - 36, font("", 15), 19) + 8;
        });
        this.cols.forEach((name, i) => {
          swatch(x, ly - 14, cityColor(i), true);
          ly = write(name, x + 36, ly, legendWidth - 36, font("", 15), 19) + 8;
        });
        ly = write("Quantiles, 5 classes", x, ly, legendWidth, font("", 13), 18);
        y = Math.max(box[1] + box[3], ly) + 38;
      }

      let hasIntervals = false;
      if (rows.length) {
        const cols = this.cols.map((name, i) => ({ name, color: cityColor(i), props: this.by[name].properties }));
        if (stateShown(this.cols, this.showState)) cols.push({ name: "Massachusetts", props: this.doc.state, isState: true });
        y = write("Comparison table", left, y, width, font("bold", 21), 26) + 5;
        const labelWidth = 270, gap = 12;
        tableBlocks(cols).forEach(block => {
          const colWidth = (width - labelWidth) / block.length;
          const colX = i => left + labelWidth + i * colWidth;
          const rule = top => paint.push(() => { g.fillStyle = "#d8dedb"; g.fillRect(left, top, width, 1); });
          y = Math.max(...block.map(({ name, color }, i) => {
            const x = colX(i), offset = color ? 34 : 0;
            if (color) swatch(x, y - 13, color, true);
            return write(name, x + offset, y, colWidth - gap - offset, font("bold", 15), 19);
          })) + 5;
          this.config.groups.forEach(([name, points]) => {
            const shown = points.filter(([key]) => rows.includes(key));
            if (!shown.length) return;
            rule(y - 15);
            y = write(name, left, y + 5, width, font("bold", 14), 18) + 5;
            shown.forEach(([key, label]) => {
              const field = this.doc.fields[key], bottom = write(this.rowLabel(key, label), left, y, labelWidth - gap, font("", 15), 19);
              y = Math.max(bottom, ...block.map(({ props, isState }, i) => {
                const [value, ...notes] = this.config.cell(field, props, key, isState);
                const x = colX(i), w = colWidth - gap;
                let cy = write(value, x, y, w, font("bold", 15), 19);
                notes.forEach(note => {
                  const ci = note.startsWith("(");
                  if (ci && !intervals) return;
                  if (ci) hasIntervals = true;
                  cy = write(note, x, cy, w, font("", 13), 17);
                });
                return cy;
              })) + 7;
            });
          });
          y += 12;
        });
      }
      if (hasIntervals) y = write("Numbers in brackets are 95% confidence intervals.", left, y, width, font("", 13), 18, "#444");
      y = write(imageSources(this.config, map, rows), left, y, width, font("", 13), 18, "#444");
      cv.width = W; cv.height = y + 12;
      g.fillStyle = "#fff"; g.fillRect(0, 0, W, cv.height);
      paint.forEach(draw => draw());
      return cv;
    }

    drawImageMap(g, box, fill, hatch, font) {
      const cities = this.cols.map(name => this.by[name]), features = this.doc.features;
      const [x, y, w, h] = box, fitHeight = h - 104;
      const bb = turf.bbox(turf.featureCollection(cities.length ? cities : features));
      const projection = C().fitProjection(bb, w, fitHeight);
      const P = point => { const [px, py] = projection.project(point); return [x + px, y + py]; };
      const path = f => new Path2D(C().pathFor(f.geometry, P));
      g.save(); g.beginPath(); g.rect(...box); g.clip();
      g.fillStyle = "#f3f4f3"; g.fillRect(...box);
      features.forEach(f => {
        const p = path(f), color = fill(f);
        g.fillStyle = color === "hatch" ? hatch : color;
        g.fill(p, "evenodd");
        g.strokeStyle = "#fff"; g.lineWidth = 0.5; g.stroke(p);
      });
      const outlines = cities.map(path);
      g.strokeStyle = "#fff"; g.lineWidth = 5.5;
      outlines.forEach(p => g.stroke(p));
      g.lineWidth = 3.5;
      outlines.forEach((p, i) => { g.strokeStyle = cityColor(i); g.stroke(p); });
      g.font = font("bold", 15); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      const labels = [];
      cities.forEach(f => {
        const name = f.properties.NAME, [px, py] = P(turf.pointOnFeature(f).geometry.coordinates);
        const half = g.measureText(name).width / 2 + 4;
        const nx = Math.max(x + half, Math.min(x + w - half, px));
        const top = y + 10, bottom = y + fitHeight - 10;
        let ny = Math.max(top, Math.min(bottom, py));
        // Try the city itself first, then the closest free line above or below it.
        const candidates = [ny];
        for (let dy = 20; dy <= fitHeight; dy += 20) candidates.push(ny - dy, ny + dy);
        ny = candidates.find(cy => cy >= top && cy <= bottom &&
          labels.every(label => Math.abs(label.x - nx) >= label.half + half || Math.abs(label.y - cy) >= 20));
        labels.push({ x: nx, y: ny, half });
        g.lineWidth = 4; g.strokeStyle = "#fff"; g.fillStyle = "#1d2522";
        g.strokeText(name, nx, ny); g.fillText(name, nx, ny);
      });
      g.restore();
      root.ExplorerImage.drawNorthScale(g, box, projection.sc, font);
    }

    popup(f) {
      const p = f.properties, k = this.config.defaultKey, v = this.config.cell(this.doc.fields[k], p, k);
      const inTable = this.cols.includes(p.NAME);
      return `<div class="pp"><div class="pph">${esc(p.NAME)}</div><div class="small">${esc(this.label(k))}: <b>${cell(v)}</b></div>
        <div class="row" style="margin-top:6px">${inTable ? `<span class="muted small">In your comparison table</span>` : `<button class="btn" type="button" data-addtown="${esc(p.NAME)}">Add to the comparison table</button>`}</div></div>`;
    }

    mapColors() {
      const cfg = this.config, k = cfg.defaultKey, field = this.doc.fields[k], br = cfg.breaks(this.doc.features, k, field);
      const pal = C().rampColors(this.ramp, Math.max(1, br.length - 1));
      const fill = f => {
        const c = cfg.mapClass(f.properties, k, field, br);
        return c >= 0 ? pal[c] : c === "hatch" ? "hatch" : "#c9cecc";
      };
      const fmt = v => v.toFixed(1);
      const classes = br.slice(1).map((v, i) => [pal[i], `${fmt(br[i])} – ${fmt(v)}`]);
      return { fill, title: cfg.legendTitle(k, field), keys: [...classes, ...cfg.legendMissing] };
    }

    draw() {
      const { fill, title, keys } = this.mapColors();
      this.el.querySelectorAll("[data-r]").forEach(b => b.setAttribute("aria-pressed", b.dataset.r === this.ramp));
      this.layer.setStyle(f => {
        const color = fill(f);
        return { fillColor: color === "hatch" ? "url(#thatch)" : color, fillOpacity: color === "hatch" || color === "#c9cecc" ? 1 : 0.88, color: "#fff", weight: 0.5 };
      });
      this.casing.clearLayers(); this.outlines.clearLayers();
      const outline = (name, color, weight, dashArray = null) => {
        const f = this.by[name];
        if (!f) return;
        this.casing.addLayer(L.geoJSON(f, { interactive: false, style: { fill: false, color: "#fff", weight: weight + 2 } }));
        this.outlines.addLayer(L.geoJSON(f, { interactive: false, style: { fill: false, color, weight, dashArray } }));
      };
      if (!this.cols.includes(HOME) && this.pick !== HOME) outline(HOME, "#1d2522", 2.6);
      this.cols.forEach((name, i) => { if (name !== this.pick) outline(name, cityColor(i), 3.5); });
      if (this.pick) {
        const ci = this.cols.indexOf(this.pick);
        if (ci >= 0) outline(this.pick, cityColor(ci), 6);
        else outline(this.pick, "#111", 4, "7 5");
      }
      this.casing.bringToFront(); this.outlines.bringToFront();
      this.legendEl.innerHTML = `<div class="lt">${esc(title)}</div>` + keys.map(([color, label]) =>
        `<div>${color === "hatch" ? '<i class="sw hatch"></i>' : `<i class="sw" style="background:${color}"></i>`}${esc(label)}</div>`).join("") +
        this.cols.map((name, i) => `<div><i class="sw" style="background:#fff;border:2.5px solid ${cityColor(i)}"></i>${esc(name)}</div>`).join("") +
        (this.cols.includes(HOME) ? "" : `<div><i class="sw" style="background:#fff;border:2px solid #1d2522"></i>${HOME}</div>`) + `<div class="lsrc">Quantiles, 5 classes</div>`;
    }

    /** Highlight one city or town on the map and its column in the comparison table; again clears it. */
    select(name, toggle) {
      this.pick = toggle && this.pick === name ? null : name;
      this.draw(); this.markTable();
    }

    markTable() {
      const box = this.el.querySelector(".ttable");
      let first = null;
      box.querySelectorAll("[data-col]").forEach(c => { const on = c.dataset.col === this.pick; c.classList.toggle("on", on); if (on && !first) first = c; });
      if (first) box.scrollLeft += first.getBoundingClientRect().left - box.getBoundingClientRect().left - box.clientWidth / 2 + first.offsetWidth / 2;
    }

    add(name) { if (this.by[name] && !this.cols.includes(name)) { this.cols.push(name); if (this.pick === name) this.pick = null; this.draw(); this.renderTable(); this.zoomToCols(); } }
    remove(name) { this.cols = this.cols.filter(c => c !== name); if (this.pick === name) this.pick = null; this.draw(); this.renderTable(); this.zoomToCols(); }

    /** Her ask 2026-11-25: back to how the tab opens: the default measure, no cities, all of Massachusetts. */
    startOver() {
      this.ramp = this.config.ramp; this.image = imageDefaults(this.config); this.syncImage();
      this.cols = []; this.showState = false; this.pick = null; this.map.closePopup();
      this.draw(); this.renderTable(); this.map.fitBounds(this.layer.getBounds(), { padding: [8, 8] });
    }

    /** Her ask 2026-11-25: the map zooms to the cities in the table, widening as more are added, and goes back to
        all of Massachusetts when the table has none. */
    zoomToCols() {
      const picked = this.cols.length ? L.featureGroup(this.layer.getLayers().filter(l => this.cols.includes(l.feature.properties.NAME))) : this.layer;
      this.map.fitBounds(picked.getBounds(), { padding: [12, 12], maxZoom: 13 });
    }

    renderTable() {
      const cols = this.cols.map(n => this.by[n].properties), st = this.doc.state, withState = stateShown(this.cols, this.showState), n = cols.length + 1 + Number(withState);
      const head = `<tr><th scope="col"></th>${cols.map((p, i) => `<th scope="col" data-col="${esc(p.NAME)}"><i class="tsw" style="border-color:${cityColor(i)}"></i><span class="tpick" role="button" tabindex="0">${esc(p.NAME)}</span>${` <button type="button" class="xrm" data-rm="${esc(p.NAME)}" aria-label="Remove ${esc(p.NAME)}">×</button>`}</th>`).join("")}${withState ? `<th scope="col">Massachusetts</th>` : ""}</tr>`;
      const group = t => `<tr class="grp"><th colspan="${n}" scope="colgroup">${esc(t)}</th></tr>`;
      const row = (label, f, stateCells) => `<tr><th scope="row">${esc(label)}</th>${cols.map(p => `<td data-col="${esc(p.NAME)}">${cell(f(p))}</td>`).join("")}${withState ? `<td>${cell(stateCells)}</td>` : ""}</tr>`;
      const body = this.config.groups.map(([title, rows]) => group(title) + rows.map(([key, label]) => {
        const field = this.doc.fields[key];
        return row(this.rowLabel(key, label), p => this.config.cell(field, p, key), this.config.cell(field, st, key, true));
      }).join("")).join("");
      this.el.querySelector(".ttable").innerHTML = `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
      this.el.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => this.remove(b.dataset.rm));
      this.el.querySelectorAll(".tpick").forEach(b => {
        const go = () => this.select(b.closest("th").dataset.col, true);
        b.onclick = go; b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
      });
      this.markTable();
      this.el.querySelector("[data-k=title]").placeholder = defaultImageTitle(this.config, this.cols);
      const box = this.el.querySelector("[data-k=state]");
      box.closest("label").hidden = !this.cols.length; box.checked = this.showState;
      const add = this.el.querySelector("[data-k=add]");
      add.innerHTML = `<option value="">${this.cols.length ? "+ Add another city or town…" : "+ Add a city or town…"}</option>` + Object.keys(this.by).filter(t => !this.cols.includes(t)).sort().map(t => `<option>${esc(t)}</option>`).join("");
    }
  }

  const api = { NOTE, TEEN_LABEL, PLACES_ROWS, CITY_COLORS, cityColor, housingCell, teenCell, placesCell, stateShown, townBreaks, TownArea, CONFIGS, imageDefaults, defaultImageTitle, imageSelectAll, imageSources, tableBlocks, canSaveImage };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TownArea = api;
})(typeof self !== "undefined" ? self : this);
