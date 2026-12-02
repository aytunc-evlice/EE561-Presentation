/* sim-pdpodsv.js — Appendix: PD and POD carriers seen on the three-level space-vector hexagon.
   SIMS.pdpodsv : which states one carrier period uses (hexagon + dwell table), PD or POD.
   SIMS.pdpodseq: PD and POD side by side, animated through one carrier period (hexagon, legs, time plots).
   Convention: v* = m·e^{jθ}, r_x = m·cos(θ − k·120°), so θ = 0 points at PNN (as on slide 10).
   Slide 13 uses r_a = m·sin θ; its θ = 60° is θ = 330° here. */
(function () {
  'use strict';
  const { h } = K;
  const SQ3 = Math.sqrt(3), VH = 400, LV = { 1: 'P', 0: 'O', '-1': 'N' };

  // ---------- shared model ----------
  const refs = (m, th) => [0, 1, 2].map((k) => m * Math.cos(((th - 120 * k) * Math.PI) / 180));
  const car = (t) => (t < 0.5 ? 1 - 2 * t : 2 * t - 1); // one carrier period, starting and ending at the peak
  const legLevel = (r, c, mode) => (r >= 0 ? (r > c ? 1 : 0) : mode === 'PD' ? (r > c - 1 ? 0 : -1) : (r > -c ? 0 : -1));
  const name = (st) => st.map((v) => LV[v]).join('');
  const ab = (st) => [(2 / 3) * (st[0] - st[1] / 2 - st[2] / 2), (st[1] - st[2]) / SQ3];
  function vtype(st) {
    const n = new Set(st).size, sp = Math.max(...st) - Math.min(...st);
    return n === 1 ? 'zero' : sp === 1 ? 'small' : n === 3 ? 'medium' : 'large';
  }
  // the states one carrier period visits, with their start/end times (fractions of T_s)
  function sequence(r, mode) {
    const N = 4000, out = [];
    let prev = null;
    for (let i = 0; i < N; i++) {
      const st = r.map((x) => legLevel(x, car((i + 0.5) / N), mode)), k = name(st);
      if (k !== prev) { out.push({ k, st, t0: i / N, t1: (i + 1) / N }); prev = k; } else out[out.length - 1].t1 = (i + 1) / N;
    }
    return out;
  }
  function summary(seq) {
    const tot = {}, order = [];
    seq.forEach((s) => { if (!(s.k in tot)) { tot[s.k] = 0; order.push(s); } tot[s.k] += s.t1 - s.t0; });
    const vecs = [];
    order.forEach((s) => {
      const p = ab(s.st), v = vecs.find((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 1e-6);
      if (v) v.names.push(s.k); else vecs.push({ p, names: [s.k], type: vtype(s.st) });
    });
    const vab = seq.map((s) => (s.st[0] - s.st[1]) * VH);
    return { tot, order, vecs, vmin: Math.min(...vab), vmax: Math.max(...vab) };
  }
  // lattice of the 19 three-level vectors
  const LAT = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    const p = ab([a, b, c]);
    if (!LAT.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6)) LAT.push(p);
  }
  const modeCol = (mode) => K.css(mode === 'PD' ? '--s1' : '--accent');

  /* drawHex(ctx, cx, cy, sc, o): o = {mode, m, th, sum, seq, cur (state array or null), labels, fs} */
  function drawHex(ctx, cx, cy, sc, o) {
    const X = (p) => cx + p[0] * sc, Y = (p) => cy - p[1] * sc;
    const line = K.css('--line'), mut = K.css('--muted'), ink = K.css('--ink'), col = modeCol(o.mode), fs = o.fs || 15;
    ctx.save();
    ctx.strokeStyle = line; ctx.lineWidth = 1.2;
    LAT.forEach((a, i) => LAT.forEach((b, j) => {
      if (j > i && Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - 2 / 3) < 1e-6) { ctx.beginPath(); ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(b), Y(b)); ctx.stroke(); }
    }));
    ctx.setLineDash([5, 5]); ctx.strokeStyle = mut; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, (2 / SQ3) * sc, 0, K.TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = mut; LAT.forEach((p) => { ctx.beginPath(); ctx.arc(X(p), Y(p), 3.5, 0, K.TAU); ctx.fill(); });
    // the area spanned by the vectors used in this period
    const vs = o.sum.vecs;
    if (vs.length > 2) {
      const c0 = vs.reduce((s, v) => [s[0] + v.p[0] / vs.length, s[1] + v.p[1] / vs.length], [0, 0]);
      const ord = vs.slice().sort((u, v) => Math.atan2(u.p[1] - c0[1], u.p[0] - c0[0]) - Math.atan2(v.p[1] - c0[1], v.p[0] - c0[0]));
      ctx.globalAlpha = 0.14; ctx.fillStyle = col; ctx.beginPath();
      ord.forEach((v, i) => (i ? ctx.lineTo(X(v.p), Y(v.p)) : ctx.moveTo(X(v.p), Y(v.p)))); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    }
    // the walk through the states (first half of the period; the second half walks back)
    const half = o.seq.slice(0, Math.ceil(o.seq.length / 2));
    ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]);
    for (let i = 0; i < half.length - 1; i++) {
      const p = ab(half[i].st), q = ab(half[i + 1].st);
      ctx.beginPath(); ctx.moveTo(X(p), Y(p)); ctx.lineTo(X(q), Y(q)); ctx.stroke();
    }
    ctx.setLineDash([]);
    // used vectors and their names
    ctx.font = '700 ' + fs + 'px ' + K.mono; ctx.textBaseline = 'bottom';
    vs.forEach((v) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(v.p), Y(v.p), 6, 0, K.TAU); ctx.fill();
      if (o.labels !== false) {
        const txt = v.names.join(' / '), w = ctx.measureText(txt).width, r0 = Math.hypot(v.p[0], v.p[1]);
        const ux = r0 > 1e-6 ? v.p[0] / r0 : -0.6, uy = r0 > 1e-6 ? v.p[1] / r0 : 0.8;
        const side = Math.abs(uy) < 0.3 ? 0 : ux; // on the horizontal axis: label above the dot
        let x = X(v.p) + side * 14 - (side < -0.3 ? w : side > 0.3 ? 0 : w / 2);
        const below = Math.sin((o.th * Math.PI) / 180) >= 0; // keep axis labels on the side away from v*
        let y = Math.abs(uy) < 0.3 ? (below ? Y(v.p) + 12 + fs : Y(v.p) - 10) : Y(v.p) - uy * 14 + (uy < 0 ? fs : 0);
        x = K.clamp(x, 2, (o.W || 2 * cx) - w - 2);
        ctx.fillStyle = K.css('--paper'); ctx.globalAlpha = 0.85; ctx.fillRect(x - 2, y - fs - 1, w + 4, fs + 3); ctx.globalAlpha = 1;
        ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.fillText(txt, x, y);
      }
    });
    // reference v*
    const vr = [o.m * Math.cos((o.th * Math.PI) / 180), o.m * Math.sin((o.th * Math.PI) / 180)];
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(X(vr), Y(vr)); ctx.stroke();
    ctx.beginPath(); ctx.arc(X(vr), Y(vr), 5, 0, K.TAU); ctx.fill();
    const an = (o.th * Math.PI) / 180, mx = cx + 0.5 * vr[0] * sc, my = cy - 0.5 * vr[1] * sc;
    ctx.font = '700 ' + (fs + 1) + 'px ' + K.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const sg = Math.sin(an) >= 0 ? -1 : 1; ctx.fillText('v*', mx + sg * Math.sin(an) * 15, my + sg * Math.cos(an) * 15);
    // the state applied right now (animation)
    if (o.cur) {
      const p = ab(o.cur);
      ctx.strokeStyle = col; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(X(p), Y(p)); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(p), Y(p), 11, 0, K.TAU); ctx.fill();
      ctx.strokeStyle = K.css('--paper'); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X(p), Y(p), 11, 0, K.TAU); ctx.stroke();
    }
    ctx.restore();
  }
  // apply all step settings up to click k on top of the base settings
  function stepState(base, steps, k) {
    const o = Object.assign({}, base);
    if (steps) Object.keys(steps).map(Number).sort((a, b) => a - b).forEach((key) => { if (k >= key) Object.assign(o, steps[key]); });
    return o;
  }

  // =====================================================================================================
  SIMS.pdpodsv = function (host, cfg) {
    const base = { mode: cfg.mode || 'PD', m: cfg.m != null ? cfg.m : 0.8, th: cfg.th != null ? cfg.th : 10 };
    const P = Object.assign({}, base);
    const W = cfg.w || 560, cv = K.canvas(W, W);
    const ctl = {
      mode: K.seg({ label: 'Lower carrier', options: [['PD', 'PD (shifted copy)'], ['POD', 'POD (mirror image)']], value: P.mode, onChange: (v) => { P.mode = v; draw(); } }),
      m: K.slider({ label: 'm = |v*|', min: 0.1, max: 1.15, step: 0.01, value: P.m, fmt: (v) => v.toFixed(2), onInput: (v) => { P.m = v; draw(); } }),
      th: K.slider({ label: 'θ', min: 0, max: 359, step: 1, value: P.th, fmt: (v) => v + '°', onInput: (v) => { P.th = v; draw(); } }),
    };
    const playB = K.btn('▶ Rotate v*', () => toggle());
    const tbl = h('table', { class: 'tb nocase', style: { fontSize: '18px' } });
    const roN = K.readout('Distinct vectors used in one period', 'big'), roV = K.readout('v<sub>ab</sub> inside one period');
    host.classList.add('sim');
    host.style.gridTemplateColumns = W + 'px 1fr';
    host.append(h('div', { class: 'sim-col', style: { alignItems: 'center' } }, cv.el),
      h('div', { class: 'sim-col', style: { gap: '10px' } }, ctl.mode.el, ctl.m.el, ctl.th.el, h('div', { class: 'row' }, playB), roN.el, roV.el, tbl,
        h('div', { class: 'tiny', html: 'One carrier period; the references are flat inside it. Dashed path: the order of the states in the first half, the second half walks back. V<sub>dc</sub> = 800 V.' })));
    function draw() {
      const r = refs(P.m, P.th), seq = sequence(r, P.mode), sum = summary(seq);
      const ctx = cv.ctx; cv.clear();
      drawHex(ctx, W / 2, W / 2, W * 0.335, { W, mode: P.mode, m: P.m, th: P.th, seq, sum, fs: 15 });
      const half = seq.slice(0, Math.ceil(seq.length / 2));
      tbl.innerHTML = '<tr><th>state (in order)</th><th>time</th><th>v<sub>ab</sub></th><th>vector</th></tr>' + half.map((s) =>
        `<tr><td style="font-family:var(--mono)">${s.k}</td><td>${(sum.tot[s.k] * 100).toFixed(1)} %</td><td>${K.fmtV((s.st[0] - s.st[1]) * VH)}</td><td>${vtype(s.st)}</td></tr>`).join('');
      const n = sum.vecs.length;
      roN.set(n + (P.mode === 'PD' ? ' <span class="pill ok">the triangle around v*</span>' : n > 3 ? ' <span class="pill bad">from the centre to the edge</span>' : ''));
      const lv = Math.round((sum.vmax - sum.vmin) / VH) + 1;
      roV.set(K.fmtV(sum.vmin) + ' … ' + K.fmtV(sum.vmax) + ' <small class="muted">(' + lv + ' levels)</small>');
    }
    const loop = K.loop((dt) => { P.th = (P.th + dt * 30) % 360; ctl.th.set(Math.round(P.th)); draw(); });
    function toggle() { if (loop.on) loop.stop(); else loop.start(); playB.innerHTML = loop.on ? '❚❚ Stop' : '▶ Rotate v*'; }
    K.onTheme(draw);
    draw();
    return {
      toggle, stop() { loop.stop(); playB.innerHTML = '▶ Rotate v*'; },
      reset() { this.stop(); Object.assign(P, base); ctl.mode.set(P.mode); ctl.m.set(P.m); ctl.th.set(P.th); draw(); },
      step(k) { const o = stepState(base, cfg.steps, k); Object.assign(P, o); ctl.mode.set(P.mode); ctl.m.set(P.m); ctl.th.set(P.th); draw(); },
    };
  };

  // =====================================================================================================
  SIMS.pdpodseq = function (host, cfg) {
    const base = { m: cfg.m != null ? cfg.m : 0.8, th: cfg.th != null ? cfg.th : 10, t: 0 };
    const P = Object.assign({ speed: 12 }, base);
    const CW = cfg.cw || 720, CH = 580, MODES = ['PD', 'POD'];
    const cols = MODES.map((mode) => {
      const cv = K.canvas(CW, CH), chips = h('div', { class: 'row', style: { gap: '4px', fontFamily: 'var(--mono)', fontSize: '16px' } });
      return { mode, cv, chips, el: h('div', { class: 'sim-col', style: { gap: '6px' } }, chips, cv.el) };
    });
    const playB = K.btn('▶ Play', () => toggle()), stepB = K.btn('Next switching ⏭', () => nextEvent());
    const ctl = {
      m: K.slider({ label: 'm', min: 0.1, max: 1.15, step: 0.01, value: P.m, fmt: (v) => v.toFixed(2), onInput: (v) => { P.m = v; build(); } }),
      th: K.slider({ label: 'θ', min: 0, max: 359, step: 1, value: P.th, fmt: (v) => v + '°', onInput: (v) => { P.th = v; build(); } }),
      t: K.slider({ label: 't / T<sub>s</sub>', min: 0, max: 0.999, step: 0.001, value: 0, fmt: (v) => (v * 100).toFixed(0) + ' %', onInput: (v) => { P.t = v; frame(); } }),
    };
    const pre = h('div', { class: 'row', style: { gap: '8px' } },
      K.btn('θ = 10°', () => setRef(0.8, 10)), K.btn('slide 13 case (r<sub>a</sub> = −r<sub>b</sub>)', () => setRef(0.8, 330)), K.btn('m = 0.4', () => setRef(0.4, 10)));
    host.classList.add('sim');
    host.style.gridTemplateColumns = '1fr';
    host.style.gridTemplateRows = 'auto 1fr';
    host.style.gap = '8px';
    host.append(h('div', { class: 'row', style: { gap: '14px', flexWrap: 'nowrap' } }, playB, stepB, ctl.m.el, ctl.th.el, ctl.t.el, pre),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' } }, cols.map((c) => c.el)));
    let seqs = {}, sums = {};
    function setRef(m, th) { P.m = m; P.th = th; ctl.m.set(m); ctl.th.set(th); build(); }
    function build() {
      const r = refs(P.m, P.th);
      cols.forEach((c) => {
        seqs[c.mode] = sequence(r, c.mode); sums[c.mode] = summary(seqs[c.mode]);
        c.chips.innerHTML = `<b style="font-family:var(--font);font-size:20px;color:${modeCol(c.mode)};margin-right:8px">${c.mode}</b>` +
          seqs[c.mode].map((s, i) => `<span data-i="${i}" style="padding:1px 6px;border-radius:5px;border:1px solid var(--line)">${s.k}</span>`).join('<span style="color:var(--muted)">→</span>');
      });
      frame();
    }
    function frame() {
      const r = refs(P.m, P.th);
      ctl.t.set(P.t);
      cols.forEach((c) => {
        const seq = seqs[c.mode], sum = sums[c.mode], i = Math.max(0, seq.findIndex((s) => P.t >= s.t0 && P.t < s.t1)), cur = seq[i];
        const col = modeCol(c.mode), ink = K.css('--ink'), mut = K.css('--muted'), line = K.css('--line');
        c.chips.querySelectorAll('span[data-i]').forEach((e) => {
          const on = +e.dataset.i === i;
          e.style.background = on ? col : 'transparent'; e.style.color = on ? '#fff' : 'var(--ink2)'; e.style.borderColor = on ? col : 'var(--line)';
        });
        const ctx = c.cv.ctx; c.cv.clear();
        // hexagon
        drawHex(ctx, 140, 135, 92, { W: 300, mode: c.mode, m: P.m, th: P.th, seq, sum, cur: cur.st, fs: 13 });
        // the three legs: which point of the DC link each output is connected to
        const x0 = 400, y0 = 60, bw = 58, bh = 32, gy = 39, lvC = { 1: K.css('--lvP'), 0: K.css('--lvO'), '-1': K.css('--lvN') };
        ctx.font = '600 14px ' + K.font; ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillStyle = mut;
        [['P', '+400'], ['O', '0'], ['N', '−400']].forEach(([n, v], j) => ctx.fillText(n + '  ' + v, x0 - 10, y0 + j * gy + bh / 2));
        const phc = [K.css('--s2'), K.css('--s3'), K.css('--s4')];
        [0, 1, 2].forEach((k) => {
          const x = x0 + k * (bw + 16);
          ctx.textAlign = 'center'; ctx.fillStyle = phc[k]; ctx.font = '700 15px ' + K.font; ctx.fillText('leg ' + 'abc'[k], x + bw / 2, y0 - 46);
          ctx.fillStyle = mut; ctx.font = '600 13px ' + K.font; ctx.fillText('r = ' + (r[k] >= 0 ? '+' : '−') + Math.abs(r[k]).toFixed(2), x + bw / 2, y0 - 28);
          ctx.fillStyle = ink; ctx.font = '700 13px ' + K.font; ctx.fillText(r[k] >= 0 ? 'P ↔ O' : 'O ↔ N', x + bw / 2, y0 - 12);
          [1, 0, -1].forEach((lv, j) => {
            const on = cur.st[k] === lv, y = y0 + j * gy, unused = r[k] >= 0 ? lv === -1 : lv === 1; // the level this leg cannot use in this period
            ctx.globalAlpha = unused ? 0.35 : 1; ctx.setLineDash(unused ? [4, 3] : []);
            ctx.fillStyle = on ? lvC[lv] : 'transparent'; ctx.strokeStyle = on ? lvC[lv] : line; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 6); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = on ? '#fff' : mut; ctx.font = '700 17px ' + K.font; ctx.fillText(LV[lv], x + bw / 2, y + bh / 2 + 1); ctx.globalAlpha = 1;
          });
        });
        const vab = (cur.st[0] - cur.st[1]) * VH;
        const ty = y0 + 2 * gy + bh + 22;
        ctx.textAlign = 'left'; ctx.fillStyle = ink; ctx.font = '700 22px ' + K.mono; ctx.fillText(cur.k, x0 - 60, ty);
        ctx.font = '600 16px ' + K.font; ctx.fillStyle = mut; ctx.fillText(vtype(cur.st) + ' vector', x0 - 60 + ctx.measureText('MMMM').width + 34, ty + 1);
        ctx.fillStyle = ink; ctx.font = '700 19px ' + K.font; ctx.fillText('v_ab = ' + K.fmtV(vab), x0 - 60, ty + 26);
        ctx.fillStyle = mut; ctx.font = '600 14px ' + K.font;
        ctx.font = '600 13px ' + K.font;
        ctx.fillText('this period: v_ab ' + K.fmtV(sum.vmin) + ' … ' + K.fmtV(sum.vmax) + ' · ' + sum.vecs.length + ' distinct arrows', x0 - 60, ty + 47);
        const far = sum.vecs.reduce((a, v) => (Math.hypot(v.p[0], v.p[1]) > Math.hypot(a.p[0], a.p[1]) ? v : a));
        const farLen = Math.hypot(far.p[0], far.p[1]), wasted = farLen > P.m + 0.7; // goes much farther out than v*
        ctx.fillStyle = wasted ? K.css('--bad') : mut; ctx.font = (wasted ? '700' : '600') + ' 13px ' + K.font;
        ctx.fillText('farthest arrow: ' + far.type + ' (|v| = ' + farLen.toFixed(2) + ')  vs  |v*| = ' + P.m.toFixed(2), x0 - 60, ty + 65);
        // time plots: carriers and references
        const xs = [], cU = [], cL = [];
        for (let q = 0; q <= 200; q++) { const t = q / 200, cc = car(t); xs.push(t); cU.push(cc); cL.push(c.mode === 'PD' ? cc - 1 : -cc); }
        const bx = 64, bwid = CW - 110, xt = [[0, '0'], [0.5, 'T_s/2'], [1, 'T_s']];
        K.plot(ctx, { x: bx, y: 296, w: bwid, h: 80 }, {
          xlim: [0, 1], ylim: [-1.08, 1.08], yticks: [[-1, '−1'], [0, '0'], [1, '+1']], xticks: [[0, ''], [0.5, ''], [1, '']], cursor: P.t,
          series: [{ x: xs, y: cU, color: mut, width: 1.8 }, { x: xs, y: cL, color: mut, width: 1.8, dash: c.mode === 'POD' ? [6, 4] : null },
            ...r.map((x, k) => ({ x: [0, 1], y: [x, x], color: phc[k], width: 2.6 }))],
          title: c.mode === 'PD' ? 'Carriers (lower = shifted copy) and r_a, r_b, r_c' : 'Carriers (lower = mirror image) and r_a, r_b, r_c',
        });
        // name each reference line at its right end: the lines are ordered by value, the lanes below by phase
        const Yr = (v) => 296 + 80 - ((v + 1.08) / 2.16) * 80, lab = r.map((v, k) => ({ k, y: Yr(v) })).sort((u, v) => u.y - v.y);
        for (let i = 1; i < lab.length; i++) if (lab[i].y - lab[i - 1].y < 13) lab[i].y = lab[i - 1].y + 13;
        ctx.font = '700 13px ' + K.font; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        lab.forEach((l) => { ctx.fillStyle = phc[l.k]; ctx.fillText('r_' + 'abc'[l.k], bx + bwid + 6, l.y); });
        // pole voltages as three lanes
        const ly = 392, lh = 26, X = (t) => bx + t * bwid;
        ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, ly + 0.5, bwid - 1, 3 * lh);
        [0, 1, 2].forEach((k) => {
          const yc = ly + k * lh + lh / 2;
          ctx.fillStyle = phc[k]; ctx.font = '700 13px ' + K.font; ctx.textAlign = 'right'; ctx.fillText('v' + 'abc'[k] + 'O', bx - 8, yc);
          seq.forEach((s) => {
            ctx.fillStyle = lvC[s.st[k]]; ctx.globalAlpha = 0.85; ctx.fillRect(X(s.t0), ly + k * lh + 3, X(s.t1) - X(s.t0), lh - 6); ctx.globalAlpha = 1;
            if (X(s.t1) - X(s.t0) > 16) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '700 12px ' + K.font; ctx.fillText(LV[s.st[k]], (X(s.t0) + X(s.t1)) / 2, yc + 1); }
          });
        });
        ctx.strokeStyle = K.css('--accent'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(P.t), ly); ctx.lineTo(X(P.t), ly + 3 * lh); ctx.stroke();
        // line voltage
        const vx = [], vy = [];
        seq.forEach((s) => { vx.push(s.t0); vy.push((s.st[0] - s.st[1]) * VH); });
        vx.push(1); vy.push(vy[vy.length - 1]);
        K.plot(ctx, { x: bx, y: 504, w: bwid, h: 50 }, {
          xlim: [0, 1], ylim: [Math.min(sum.vmin, 0) - 80, Math.max(sum.vmax, 0) + 80], cursor: P.t,
          yticks: [-800, -400, 0, 400, 800].filter((v) => v >= Math.min(sum.vmin, 0) && v <= Math.max(sum.vmax, 0)).map((v) => [v, String(v)]),
          xticks: xt, series: [{ x: vx, y: vy, color: ink, width: 2.6, step: true }], title: 'v_ab = v_aO − v_bO [V]',
        });
      });
    }
    function nextEvent() {
      stop();
      const ts = [...seqs.PD, ...seqs.POD].map((s) => s.t0).filter((x) => x > P.t + 1e-4).sort((a, b) => a - b);
      P.t = ts.length ? ts[0] + 0.0005 : 0; frame();
    }
    const loop = K.loop((dt) => { P.t += dt / P.speed; if (P.t >= 1) P.t -= 1; frame(); });
    function toggle() { if (loop.on) loop.stop(); else loop.start(); playB.innerHTML = loop.on ? '❚❚ Pause' : '▶ Play'; }
    function stop() { loop.stop(); playB.innerHTML = '▶ Play'; }
    K.onTheme(frame);
    build();
    return {
      toggle, stop,
      reset() { stop(); P.t = 0; frame(); },
      step(k) { const o = stepState(base, cfg.steps, k); stop(); P.t = o.t || 0; setRef(o.m, o.th); },
    };
  };
})();
