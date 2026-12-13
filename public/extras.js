// Resource pages plug into the existing app via window.extraRoute.
(() => {
  const st = document.createElement('style');
  st.textContent = `header{flex-wrap:wrap;gap:6px}nav{display:flex;flex-wrap:wrap;gap:4px 14px}
  .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.tabs a{padding:7px 14px;border:1.5px solid var(--ink,#222);border-radius:99px;text-decoration:none;color:inherit;font-weight:600;font-size:14px}
  .tabs a.on{background:var(--ink,#222);color:var(--bg,#fff)}
  .spark{display:flex;align-items:flex-end;gap:4px;height:70px;margin:8px 0}.spark i{flex:1;background:var(--acc,#b4321f);border-radius:3px 3px 0 0;min-height:3px;opacity:.85}
  .spark i.z{background:var(--line,#ddd)}
  details{border:1px solid var(--line,#ddd);border-radius:8px;padding:8px 12px;margin:8px 0;background:var(--card,#fff)}summary{cursor:pointer;font-weight:600}
  .pill{display:inline-block;padding:2px 9px;border-radius:99px;font-size:12px;font-weight:600;background:var(--line,#ddd);margin-right:6px}
  .ex-search{max-width:420px}.tbl{width:100%;border-collapse:collapse}.tbl td,.tbl th{padding:7px 6px;border-bottom:1px solid var(--line,#ddd);text-align:left;font-size:14px}`;
  document.head.appendChild(st);

  // Let the existing practice runner load extra question sets: /practice?day=0&section=mistakes|weak|daily
  const baseApi = window.api;
  window.api = (p, b) => {
    const m = /^\/practice\?day=0&section=(mistakes|weak|daily)$/.exec(p);
    return baseApi(m ? `/practice-extra?mode=${m[1]}` : p, b);
  };

  let RES;
  async function resources(tab = 'overview') {
    RES = RES || await (await fetch('/resources.json')).json();
    const tabs = [['overview', 'Exam overview'], ['strategy', 'Strategy'], ['cheats', 'Cheat sheets'], ['links', 'Reading list'], ['faq', 'FAQ']];
    let body = '';
    if (tab === 'overview') body = `<div class="card"><p><small>${esc(RES.exam.note)}</small></p><table class="tbl">${RES.exam.facts.map(f => `<tr><td><b>${esc(f[0])}</b></td><td>${esc(f[1])}</td></tr>`).join('')}</table></div>
      <div class="card"><h3>Your 10-day plan</h3><p>Follow it in order from the dashboard. Day 10 is a timed mock.</p><a class="btn" href="#/">Open dashboard</a></div>`;
    else if (tab === 'strategy') body = RES.tips.map(t => `<div class="card"><span class="pill">${esc(t[2])}</span><b>${esc(t[0])}</b><p>${esc(t[1])}</p></div>`).join('');
    else if (tab === 'cheats') body = `<input class="ex-search" id="cs" placeholder="Search a rule or formula…">` + Object.entries(RES.cheats).map(([sec, groups]) =>
      `<h3>${esc(sec)}</h3>${groups.map(g => `<details data-t="${esc((g[0] + ' ' + g[1].join(' ')).toLowerCase())}"><summary>${esc(g[0])}</summary><ul>${g[1].map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}`).join('');
    else if (tab === 'links') body = RES.links.map(l => `<div class="card"><span class="pill">${esc(l.tag)}</span><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(l.title)}</b></a><p><small>${esc(l.desc)}</small></p></div>`).join('') + '<p><small>Links are unofficial study references. Check the official IBA admission circular for final rules.</small></p>';
    else body = RES.faq.map(f => `<details><summary>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join('');
    shell(`<h2>Resources</h2><div class="tabs">${tabs.map(t => `<a href="#/resources/${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</a>`).join('')}</div>${body}`);
    const s = $('#cs');
    if (s) s.oninput = () => { const q = s.value.toLowerCase(); document.querySelectorAll('details[data-t]').forEach(d => { const hit = !q || d.dataset.t.includes(q); d.style.display = hit ? '' : 'none'; d.open = !!q && hit; }); };
  }

  window.extraRoute = async h => {
    if (h[1] === 'resources') { await resources(h[2]); return true; }
    return false;
  };
  if (/^#\/resources/.test(location.hash)) route(); // direct load / refresh on an extra page
})();
