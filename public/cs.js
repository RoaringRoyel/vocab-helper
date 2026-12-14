// Computer Science pages: #/cs (topics), #/cs/<slug> (notes), #/cs/<slug>/practice
(() => {
  const st = document.createElement('style');
  st.textContent = `.cs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
  .cs-card{display:flex;flex-direction:column;gap:8px;text-decoration:none;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;box-shadow:var(--sh,none);transition:transform .2s}
  .cs-card:hover{transform:translateY(-3px)}.cs-ico{font-size:30px}.cs-card h3{margin:0}.cs-card p{margin:0;color:var(--mute);font-size:14px;flex:1}
  .cs-card.mastered{border-color:var(--ok)}code{background:color-mix(in srgb,var(--acc2,#7c3aed) 14%,transparent);padding:1px 6px;border-radius:6px;font:13px ui-monospace,Menlo,Consolas,monospace;word-break:break-word}
  .cs-notes ul{margin:8px 0 4px;padding-left:20px}.cs-notes li{margin:6px 0}.cs-search{max-width:420px;width:100%}`;
  document.head.appendChild(st);
  const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  async function csHome() {
    const list = await api('/cs/topics');
    const done = list.reduce((a, t) => a + t.right, 0), total = list.reduce((a, t) => a + t.total, 0), secs = list.reduce((a, t) => a + t.seconds, 0);
    shell(`<div class="hero"><h2>Computer Science</h2><p>${list.length} topics for cyber security, networking and software roles. Read the notes, then test yourself.</p></div>
      <div class="grid"><div class="card stat"><small>Questions mastered</small><b>${done}/${total}</b></div><div class="card stat"><small>Practice time</small><b>${fmt(secs)}</b></div>
      <div class="card"><small>Mixed practice</small><p style="margin:6px 0"><a class="btn" href="#/cs/all/practice">🎯 15 random questions</a></p></div></div>
      <p><input class="cs-search" id="cq" type="search" placeholder="Search topics (e.g. linux, sql, security)…"></p>
      <div class="cs-grid" id="cg">${list.map(t => { const p = t.total ? Math.round(100 * t.right / t.total) : 0; return `<a class="cs-card ${p === 100 ? 'mastered' : ''}" href="#/cs/${t.slug}" data-s="${esc((t.title + ' ' + t.blurb).toLowerCase())}">
        <span class="cs-ico">${t.icon}</span><h3>${esc(t.title)}</h3><p>${esc(t.blurb)}</p><div class="bar"><i style="width:${p}%"></i></div><small>${t.points} study points · ${t.right}/${t.total} mastered</small></a>`; }).join('')}</div>`);
    $('#cq').oninput = e => document.querySelectorAll('.cs-card').forEach(c => c.style.display = c.dataset.s.includes(e.target.value.toLowerCase()) ? '' : 'none');
  }

  async function csNotes(slug) {
    const t = await api('/cs/topic/' + slug);
    shell(`<a href="#/cs">&larr; All topics</a><div class="hero"><h2>${t.icon} ${esc(t.title)}</h2><p>${t.notes.length} sections · ${t.qs.length} practice questions</p></div>
      <p><a class="btn" href="#/cs/${slug}/practice">Practice ${t.qs.length} questions</a> <button class="btn alt" id="ex">Expand all</button> <input class="cs-search" id="nq" type="search" placeholder="Search these notes…" style="margin-left:6px"></p>
      <div class="cs-notes">${t.notes.map((n, i) => `<details ${i === 0 ? 'open' : ''} data-t="${esc((n[0] + ' ' + n[1].join(' ')).toLowerCase())}"><summary>${esc(n[0])}</summary><ul>${n[1].map(x => `<li>${md(x)}</li>`).join('')}</ul></details>`).join('')}</div>
      <p><a class="btn" href="#/cs/${slug}/practice">Test yourself now</a></p>`);
    let open = false; $('#ex').onclick = () => { open = !open; document.querySelectorAll('.cs-notes details').forEach(d => d.open = open); $('#ex').textContent = open ? 'Collapse all' : 'Expand all'; };
    $('#nq').oninput = e => { const q = e.target.value.toLowerCase(); document.querySelectorAll('.cs-notes details').forEach(d => { const hit = !q || d.dataset.t.includes(q); d.style.display = hit ? '' : 'none'; if (q) d.open = hit; }); };
  }

  async function csPractice(slug, subset) {
    const t = await api('/cs/topic/' + slug);
    let qs = shuffle(subset || t.qs).map(q => ({ ...q, options: shuffle(q.options) }));
    let i = 0, right = 0, locked = false, missed = [], t0 = Date.now(), q0 = Date.now();
    clearInterval(window.tick);
    window.tick = setInterval(() => { const a = $('#qt'), b = $('#tt'); if (a) a.textContent = fmt((Date.now() - q0) / 1000); if (b) b.textContent = fmt((Date.now() - t0) / 1000); }, 1000);
    const show = () => {
      const q = qs[i]; q0 = Date.now(); locked = false;
      shell(`<a href="#/cs/${slug === 'all' ? '' : slug}">&larr; ${slug === 'all' ? 'Topics' : 'Notes'}</a>
        <div class="top"><span>${t.icon} ${esc(t.title)} · Q${i + 1}/${qs.length}</span><span>Question <b id="qt">0s</b> · Total <b id="tt">0s</b></span></div>
        <div class="card"><small>${esc(q.topic)}</small><p class="q">${md(q.text)}</p>${q.options.map((o, k) => `<button class="opt" data-k="${k}"><b>${'ABCDE'[k]}.</b> ${md(o)}</button>`).join('')}<div id="fb"></div></div>`);
      document.querySelectorAll('.opt').forEach(b => b.onclick = () => pick(+b.dataset.k));
    };
    const pick = async k => {
      if (locked) return; locked = true; const q = qs[i], sec = (Date.now() - q0) / 1000;
      const r = await api('/cs/answer', { t: q.t, qi: q.qi, choice: q.options[k], seconds: sec });
      if (r.correct) right++; else missed.push(q);
      document.querySelectorAll('.opt').forEach((b, j) => { b.disabled = true; if (q.options[j] === r.answer) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
      $('#fb').innerHTML = `<p class="${r.correct ? 'good' : 'bad'}">${r.correct ? 'Correct' : 'Not quite'} · ${Math.round(sec)}s</p><p>${md(r.explain)}</p><button class="btn" id="nx">${i + 1 < qs.length ? 'Next' : 'Finish'}</button>`;
      $('#nx').onclick = () => { i++; i < qs.length ? show() : finish(); };
    };
    const finish = () => {
      clearInterval(window.tick); const pct = Math.round(100 * right / qs.length);
      shell(`<div class="hero"><h2>${pct >= 80 ? 'Great work!' : pct >= 50 ? 'Getting there' : 'Keep practising'}</h2><p>${right} of ${qs.length} correct · ${fmt((Date.now() - t0) / 1000)}</p></div>
        <div class="card"><div class="bar"><i style="width:${pct}%"></i></div><p>${missed.length ? 'Review the notes for what you missed, then retry just those questions.' : 'Perfect score. Try the mixed quiz.'}</p>
        ${missed.length ? '<button class="btn" id="rm">Retry missed (' + missed.length + ')</button>' : ''}<a class="btn alt" href="#/cs/${slug === 'all' ? '' : slug}">${slug === 'all' ? 'All topics' : 'Back to notes'}</a><a class="btn alt" href="#/cs/all/practice">Mixed quiz</a></div>`);
      if (missed.length) $('#rm').onclick = () => csPractice(slug, missed.map(({ t, qi, topic, text, options }) => ({ t, qi, topic, text, options })));
    };
    show();
  }

  const prev = window.extraRoute;
  window.extraRoute = async h => {
    if (h[1] === 'cs') { if (!h[2]) await csHome(); else if (h[3] === 'practice') await csPractice(h[2]); else await csNotes(h[2]); return true; }
    return prev ? prev(h) : false;
  };
  if (location.hash.startsWith('#/cs')) route();
})();
