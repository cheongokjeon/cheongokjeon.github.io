'use strict';
// A virtual species on the Korean Peninsula, surveyed twenty times.
// Each survey visits 400 random places and records presence or absence.
// A quadratic logistic regression is fitted to each survey, then projected
// to the whole peninsula. Everything runs in the browser.
(() => {
  const root = document.querySelector('[data-truncation]');
  const g = window.koreaGrid;
  if (!root || !g) return;

  const SURVEYS = 20, SITES = 400, WIDTH = 3;   // WIDTH: niche width (sd), in °C
  const LO = -8, HI = 18, STEP = 0.1, BINS = Math.round((HI - LO) / STEP) + 1;
  const find = name => root.querySelector('[data-' + name + ']');

  // Unpack the grid. Temperature is a rough function of latitude and elevation.
  const zone = new Uint8Array(g.w * g.h);
  let at = 0;
  for (const run of g.runs.split(',')) {
    const n = parseInt(run.slice(1), 16);
    zone.fill('.sn'.indexOf(run[0]), at, at + n);
    at += n;
  }
  const elev = atob(g.elev);
  const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  const cells = [];                    // every land cell
  const mTop = merc(g.top), mBottom = merc(g.bottom);
  const lats = Array.from({length: g.h}, (_, r) => {
    const y = mTop + (mBottom - mTop) * r / (g.h - 1);
    return (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180 / Math.PI;
  });
  for (let i = 0; i < zone.length; i++) {
    if (!zone[i]) continue;
    const lat = lats[Math.floor(i / g.w)];
    const t = 12.9 - (lat - 37.5) - 0.0065 * 12 * elev.charCodeAt(cells.length);
    const area = Math.cos(lat * Math.PI / 180) ** 2;   // Mercator cells shrink northwards
    const bin = Math.min(BINS - 1, Math.max(0, Math.round((t - LO) / STEP)));
    cells.push({i, t: LO + bin * STEP, bin, area, north: zone[i] === 2});
  }
  const southern = cells.filter(c => !c.north);
  const southTemps = southern.map(c => c.t).sort((a, b) => a - b);
  const seen = [southTemps[Math.floor(southTemps.length * 0.01)], southTemps[Math.floor(southTemps.length * 0.99)]];

  function random(seed) {              // mulberry32
    return () => {
      seed = seed + 0x6D2B79F5 | 0;
      let x = Math.imul(seed ^ seed >>> 15, 1 | seed);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }
  const scale = t => (t - 9) / 5;
  const logistic = (b, z) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, b[0] + b[1] * z + b[2] * z * z))));

  function solve3(A, v) {              // Gaussian elimination with pivoting
    const M = A.map((row, i) => [...row, v[i]]);
    for (let c = 0; c < 3; c++) {
      let p = c;
      for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < 3; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k];
      }
    }
    return M.map((row, i) => row[3] / row[i]);
  }
  function fit(sample) {               // iteratively reweighted least squares, tiny ridge
    const b = [0, 0, 0], ridge = [0, 1e-3, 1e-3];
    for (let step = 0; step < 40; step++) {
      const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0];
      for (const [z, y] of sample) {
        const x = [1, z, z * z], p = logistic(b, z), w = p * (1 - p) + 1e-9;
        for (let r = 0; r < 3; r++) {
          v[r] += x[r] * (y - p);
          for (let c = 0; c < 3; c++) A[r][c] += w * x[r] * x[c];
        }
      }
      for (let r = 0; r < 3; r++) { A[r][r] += ridge[r]; v[r] -= ridge[r] * b[r]; }
      const d = solve3(A, v);
      for (let r = 0; r < 3; r++) b[r] += d[r];
      if (Math.max(...d.map(Math.abs)) < 1e-6) break;
    }
    return b;
  }

  function simulate(best, where, seed) {
    const next = random(seed), pool = where === 'south' ? southern : cells;
    const truth = Float64Array.from({length: BINS}, (_, k) => Math.exp(-((LO + k * STEP - best) ** 2) / (2 * WIDTH ** 2)));
    const curves = [], mean = new Float64Array(BINS);
    for (let s = 0; s < SURVEYS; s++) {
      const sample = [];
      while (sample.length < SITES) {
        const c = pool[Math.floor(next() * pool.length)];
        if (next() > c.area) continue;
        sample.push([scale(c.t), next() < truth[c.bin] ? 1 : 0]);
      }
      const b = fit(sample);
      const curve = Float64Array.from({length: BINS}, (_, k) => logistic(b, scale(LO + k * STEP)));
      curve.forEach((v, k) => { mean[k] += v / SURVEYS; });
      curves.push(curve);
    }
    const gap = new Float64Array(BINS);  // absolute error, averaged over surveys
    for (const curve of curves) curve.forEach((v, k) => { gap[k] += Math.abs(v - truth[k]) / SURVEYS; });
    const sum = [0, 0], area = [0, 0];
    for (const c of cells) { sum[+c.north] += gap[c.bin] * c.area; area[+c.north] += c.area; }
    return {truth, curves, mean, south: sum[0] / area[0], north: sum[1] / area[1]};
  }

  // Maps: one hue, light to dark.
  const stops = [[229, 236, 226], [150, 193, 173], [45, 135, 115], [4, 66, 56]];
  const ramp = Array.from({length: 101}, (_, k) => {
    const x = k / 100 * 3, j = Math.min(2, Math.floor(x));
    return stops[j].map((v, q) => Math.round(v + (stops[j + 1][q] - v) * (x - j)));
  });
  function drawMap(canvas, values, limited) {
    canvas.width = g.w; canvas.height = g.h;
    const ctx = canvas.getContext('2d'), img = ctx.createImageData(g.w, g.h);
    for (const c of cells) {
      const rgb = ramp[Math.round(values[c.bin] * 100)];
      img.data.set([rgb[0], rgb[1], rgb[2], 255], c.i * 4);
    }
    if (limited) {                     // outline the edge of the survey
      for (const c of southern) {
        const next = [c.i - g.w, c.i - 1, c.i + 1];
        if (!next.some(j => zone[j] === 2)) continue;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          img.data.set([194, 72, 26, 255], (c.i + dy * g.w + dx) * 4);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const NS = 'http://www.w3.org/2000/svg';
  function add(parent, tag, attrs, text) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (text !== undefined) el.textContent = text;
    parent.appendChild(el);
    return el;
  }
  const X = t => 48 + (t - LO) / (HI - LO) * 560, Y = p => 266 - p * 236;
  const path = values => 'M' + Array.from(values, (v, k) => X(LO + k * STEP).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L');
  const degrees = t => (t < 0 ? '−' : '') + Math.abs(t) + ' °C';

  function drawCurves(svg, run, limited) {
    svg.replaceChildren();
    if (limited) {
      add(svg, 'rect', {x: X(LO), y: Y(1), width: X(seen[0]) - X(LO), height: Y(0) - Y(1), class: 'unseen'});
      
    }
    for (const p of [0, .5, 1]) {
      add(svg, 'path', {d: 'M' + X(LO) + ' ' + Y(p) + 'H' + X(HI), class: 'grid'});
      add(svg, 'text', {x: 40, y: Y(p) + 5, 'text-anchor': 'end'}, p * 100 + '%');
    }
    for (const t of [-5, 0, 5, 10, 15]) add(svg, 'text', {x: X(t), y: 288, 'text-anchor': 'middle'}, t < 0 ? '−' + -t : t);
    add(svg, 'text', {x: X(5), y: 312, 'text-anchor': 'middle'}, 'Mean annual temperature (°C)');
    for (const curve of run.curves) add(svg, 'path', {d: path(curve), class: 'fit'});
    add(svg, 'path', {d: path(run.mean), class: 'mean'});
    add(svg, 'path', {d: path(run.truth), class: 'truth'});
    if (limited) add(svg, 'text', {x: X(LO) + 12, y: Y(.5) - 12, class: 'note'}, 'Too cold: rarely surveyed');
    const line = add(svg, 'path', {class: 'cross', visibility: 'hidden'});
    const hit = add(svg, 'rect', {x: X(LO), y: Y(1), width: 560, height: 236, fill: 'transparent'});
    const read = find('reading'), idle = 'Move across the chart to read both curves at a given temperature.';
    read.textContent = idle;
    hit.addEventListener('pointermove', e => {
      const box = hit.getBoundingClientRect();
      const k = Math.min(BINS - 1, Math.max(0, Math.round((e.clientX - box.left) / box.width * (BINS - 1))));
      const t = LO + k * STEP;
      line.setAttribute('d', 'M' + X(t) + ' ' + Y(0) + 'V' + Y(1));
      line.setAttribute('visibility', 'visible');
      read.textContent = 'At ' + degrees(+t.toFixed(1)) + ': true chance ' + Math.round(run.truth[k] * 100) + '%, average model ' + Math.round(run.mean[k] * 100) + '%.';
    });
    hit.addEventListener('pointerleave', () => { line.setAttribute('visibility', 'hidden'); read.textContent = idle; });
  }

  const slider = find('best'), svg = find('curves');
  const buttons = root.querySelectorAll('[data-where]');
  let where = 'south', seed = 2026;
  function update() {
    const best = slider ? Number(slider.value) : 7;
    const run = simulate(best, where, seed), limited = where === 'south';
    drawMap(find('truth'), run.truth, limited);
    drawMap(find('model'), run.mean, limited);
    root.classList.toggle('limited', limited);
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.where === where)));
    const points = v => Math.round(v * 100);
    find('model').setAttribute('aria-label', 'Predicted distribution. Average error ' + points(run.south) + ' points in the south and ' + points(run.north) + ' points in the north.');
    find('south').textContent = points(run.south);
    find('north').textContent = points(run.north);
    if (slider) {
      find('level').textContent = degrees(best);
      slider.setAttribute('aria-valuetext', degrees(best));
    }
    if (svg) drawCurves(svg, run, limited);
  }
  buttons.forEach(b => b.addEventListener('click', () => { where = b.dataset.where; update(); }));
  if (slider) slider.addEventListener('input', update);
  if (find('again')) find('again').addEventListener('click', () => { seed += 1; update(); });
  root.hidden = false;
  update();
})();
