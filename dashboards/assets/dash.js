// Small helpers shared by every dashboard: filters, KPI cards, charts, table views.
const D = (() => {
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const theme = () => ({ink:css('--ink'),muted:css('--muted'),grid:css('--grid'),gray:css('--gray'),card:css('--card'),accent:css('--accent')});

  const fmt = {
    money: v => '$' + (Math.abs(v) >= 1e6 ? (v/1e6).toFixed(2)+'M' : Math.abs(v) >= 1e3 ? (v/1e3).toFixed(0)+'K' : Math.round(v)),
    brl: v => 'R$' + (Math.abs(v) >= 1e6 ? (v/1e6).toFixed(2)+'M' : Math.abs(v) >= 1e3 ? (v/1e3).toFixed(0)+'K' : Math.round(v)),
    int: v => Math.round(v).toLocaleString('en-US'),
    pct: (v,d=1) => (isFinite(v) ? v.toFixed(d) : '–') + '%',
    num: (v,d=1) => isFinite(v) ? v.toFixed(d) : '–',
  };

  // Filters: defs = [{key,label,options:[{v,t}]}]. Calls onChange(state).
  function filters(el, defs, onChange){
    const state = {};
    el.innerHTML = '';
    defs.forEach(f => {
      state[f.key] = 'all';
      const lab = document.createElement('label'); lab.textContent = f.label;
      const s = document.createElement('select'); s.setAttribute('aria-label', f.label);
      s.innerHTML = `<option value="all">All</option>` + f.options.map(o => `<option value="${o.v}">${o.t}</option>`).join('');
      s.onchange = () => { state[f.key] = s.value; onChange(state); };
      lab.appendChild(s); el.appendChild(lab);
    });
    const b = document.createElement('button'); b.textContent = 'Reset filters';
    b.onclick = () => { el.querySelectorAll('select').forEach(s => s.value = 'all'); defs.forEach(f => state[f.key]='all'); onChange(state); };
    el.appendChild(b);
    onChange(state);
    return state;
  }

  function kpis(el, items){
    el.innerHTML = items.map(k => `<div class="kpi"><div class="l">${k.l}</div><div class="v">${k.v}</div><div class="s">${k.s||''}</div></div>`).join('');
  }

  // Chart.js wrapper: keeps one chart per canvas id and updates it in place.
  const charts = {};
  function chart(id, type, data, opts = {}){
    const t = theme();
    const base = {
      responsive:true, maintainAspectRatio:false, animation:{duration:250},
      interaction:{mode: opts.mode || 'index', intersect:false},
      plugins:{legend:{display:!!opts.legend, labels:{color:t.muted, boxWidth:10, boxHeight:10}},
        tooltip:{backgroundColor:t.card, titleColor:t.ink, bodyColor:t.ink, borderColor:t.grid, borderWidth:1, padding:10,
          callbacks: opts.tip ? {label: opts.tip} : {}}},
      scales: type === 'doughnut' ? {} : {
        x:{grid:{display: !!opts.xgrid, color:t.grid}, ticks:{color:t.muted, maxRotation:0, autoSkip:true, ...(opts.xfmt?{callback:opts.xfmt}:{})}, stacked: !!opts.stacked, border:{color:t.grid}, ...(opts.x||{})},
        y:{grid:{color:t.grid, display: !opts.ygridOff}, ticks:{color:t.muted, ...(opts.yfmt?{callback:opts.yfmt}:{})}, beginAtZero:true, stacked: !!opts.stacked, border:{display:false}, ...(opts.y||{})}
      },
      indexAxis: opts.horizontal ? 'y' : 'x',
    };
    if (opts.horizontal) { // swap grid styling for horizontal bars
      base.scales.x.grid = {color:t.grid}; delete base.scales.x.ticks.callback; if (opts.yfmt) base.scales.x.ticks.callback = opts.yfmt; base.scales.y.grid = {display:false}; delete base.scales.y.ticks.callback;
    }
    data.datasets.forEach(ds => {
      if (type === 'bar') { ds.borderRadius = ds.borderRadius ?? 4; ds.borderSkipped = 'start'; ds.maxBarThickness = ds.maxBarThickness ?? 38; }
      if (type === 'line') { ds.borderWidth = 2; ds.pointRadius = ds.pointRadius ?? 0; ds.pointHoverRadius = 5; ds.tension = 0.25; }
    });
    if (charts[id]) { charts[id].data = data; charts[id].options = base; charts[id].update(); return charts[id]; }
    charts[id] = new Chart(document.getElementById(id), {type, data, options: base});
    return charts[id];
  }

  // Accessible table view under a chart.
  function table(id, head, rows){
    const el = document.getElementById(id); if (!el) return;
    el.innerHTML = `<summary>Show data table</summary><table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }

  const sum = (a, f) => a.reduce((s, r) => s + f(r), 0);
  function group(rows, keyFn, init, add){
    const m = new Map();
    rows.forEach(r => { const k = keyFn(r); if (!m.has(k)) m.set(k, init()); add(m.get(k), r); });
    return m;
  }
  // Re-render charts when the color scheme changes.
  function onTheme(fn){ matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fn); }

  return {fmt, filters, kpis, chart, table, sum, group, onTheme, theme};
})();
