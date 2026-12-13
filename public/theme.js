// Theme toggle, animations, keyboard shortcuts, card-based Job board, and Writing Lab.
(() => {
  const root = document.documentElement, app = document.getElementById('app');
  if (localStorage.getItem('theme')) root.dataset.theme = localStorage.getItem('theme');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;

  function enhance() {
    const nav = app.querySelector('header nav');
    if (nav && !nav.querySelector('.tt')) {
      const b = document.createElement('button'); b.className = 'tt'; b.title = 'Light / dark';
      b.textContent = isDark() ? '☀️' : '🌙';
      b.onclick = () => { const t = isDark() ? 'light' : 'dark'; root.dataset.theme = t; localStorage.setItem('theme', t); b.textContent = t === 'dark' ? '☀️' : '🌙'; };
      nav.appendChild(b);
    }
    app.querySelectorAll('.card,.day,.job-card').forEach((el, i) => { if (!el.dataset.r) { el.dataset.r = 1; el.classList.add('rise'); el.style.animationDelay = Math.min(i, 12) * 45 + 'ms'; } });
    app.querySelectorAll('.stat b').forEach(el => {
      if (el.dataset.c) return; el.dataset.c = 1;
      const m = /^(\d+)(\D.*)?$/.exec(el.textContent.trim()); if (!m || +m[1] < 2) return;
      const to = +m[1], tail = m[2] || '', t0 = performance.now();
      const step = t => { const p = Math.min(1, (t - t0) / 700); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + tail; if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  new MutationObserver(enhance).observe(app, { childList: true });
  enhance();

  // Keyboard shortcuts in practice: A-E or 1-5 pick an option, Enter / → next.
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
    const opts = [...document.querySelectorAll('.opt')];
    if (opts.length && !opts[0].disabled) {
      const i = 'abcde'.indexOf(e.key.toLowerCase()), n = '12345'.indexOf(e.key), k = i > -1 ? i : n;
      if (k > -1 && opts[k]) { opts[k].click(); e.preventDefault(); }
    } else if (['Enter', 'ArrowRight'].includes(e.key)) { const nx = document.getElementById('nx'); if (nx) { nx.click(); e.preventDefault(); } }
  });

  // ---------- Job board as cards ----------
  const left = d => d ? Math.ceil((new Date(d) - new Date().setHours(0, 0, 0, 0)) / 864e5) : null;
  const ini = s => (s || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  window.jobsView = async function () {
    const jobs = await api('/jobs');
    const types = [...new Set(jobs.map(j => j.type).filter(Boolean))];
    const card = j => {
      const d = left(j.deadline), mine = j.myApplication;
      const [cls, lbl] = d === null ? ['', 'Open'] : d < 0 ? ['gone', 'Closed'] : d === 0 ? ['urgent', 'Last day'] : d <= 3 ? ['urgent', d + ' days left'] : d <= 7 ? ['amber', d + ' days left'] : ['', d + ' days left'];
      return `<article class="job-card" data-id="${esc(j.id)}" data-type="${esc(j.type || '')}" data-d="${d === null ? 9999 : d}" data-text="${esc((j.company + ' ' + j.position + ' ' + (j.type || '')).toLowerCase())}">
      <div class="jc-top"><div class="logo">${esc(ini(j.company))}</div><div><h3>${esc(j.position)}</h3><small>${esc(j.company)}</small></div><span class="badge ${cls}">${lbl}</span></div>
      <div class="chips">${j.type ? `<span class="chip">${esc(j.type)}</span>` : ''}${j.deadline ? `<span class="chip">📅 ${esc(dateOnly(j.deadline))}</span>` : ''}${mine ? `<span class="chip me">You: ${esc(mine.status)}</span>` : ''}</div>
      <div>${j.applications.slice(0, 6).map(a => `<span class="av" title="${esc(a.name)}: ${esc(a.status)}">${esc(ini(a.name))}</span>`).join('')}<small style="margin-left:14px">${j.applications.length ? j.applications.length + ' tracking' : 'Nobody tracking yet'}</small></div>
      <div class="jc-actions"><a class="btn" href="${esc(j.applyLink)}" target="_blank" rel="noopener noreferrer">Apply ↗</a><button class="btn alt tg" type="button">${mine ? 'Update status' : 'Track this'}</button></div>
      <div class="jc-panel" hidden><form class="job-track">
        <select name="status">${jobStatuses.map(s => `<option ${mine?.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <input name="dateApplied" type="date" value="${esc(dateOnly(mine?.dateApplied))}" aria-label="Date applied">
        <input name="secondaryStatus" maxlength="120" placeholder="Next step (e.g. written test 20 Dec)" value="${esc(mine?.secondaryStatus || '')}">
        <textarea name="comments" maxlength="1000" placeholder="Notes">${esc(mine?.comments || '')}</textarea>
        <button class="btn" type="submit">Save</button><small class="bad job-status"></small></form>
        ${j.applications.length ? `<div class="jc-others">${j.applications.map(a => `<div><b>${esc(a.name)}</b> · ${esc(a.status)}${a.dateApplied ? ` · ${esc(dateOnly(a.dateApplied))}` : ''}${a.secondaryStatus ? `<br><small>${esc(a.secondaryStatus)}</small>` : ''}${a.comments ? `<br><small>${esc(a.comments)}</small>` : ''}</div>`).join('')}</div>` : ''}
      </div></article>`;
    };
    const open = jobs.filter(j => { const d = left(j.deadline); return d === null || d >= 0; }).length;
    shell(`<div class="hero"><h2>Job board</h2><p>${jobs.length} opportunities · ${open} still open. Track your own applications and see who else is applying.</p></div>
      <details class="card"><summary>＋ Add an opportunity</summary><form id="job-create" style="margin-top:12px"><div class="form-grid">
        <label>Company<input name="company" maxlength="120" required></label><label>Position<input name="position" maxlength="150" required></label>
        <label>Apply link<input name="applyLink" type="url" placeholder="https://" required></label><label>Last date<input name="deadline" type="date"></label>
        <label>Type<input name="type" maxlength="80" placeholder="Bank, Internship, Remote…"></label></div>
        <button class="btn" type="submit">Add job</button> <small class="bad" id="jc-err"></small></form></details>
      <div class="jobs-bar"><input type="search" id="jq" placeholder="Search company or role…"><button class="fchip on" data-t="">All</button>${types.map(t => `<button class="fchip" data-t="${esc(t)}">${esc(t)}</button>`).join('')}
        <select id="js"><option value="d">Closing soonest</option><option value="n">Newest first</option></select><label><input type="checkbox" id="jh" checked> hide closed</label></div>
      <div class="job-grid" id="jg">${jobs.map(card).join('') || '<p>No jobs yet. Add the first one above.</p>'}</div>`);

    let type = '';
    const apply = () => {
      const q = $('#jq').value.toLowerCase(), hide = $('#jh').checked, cards = [...document.querySelectorAll('.job-card')];
      cards.forEach(c => { c.hidden = !c.dataset.text.includes(q) || (type && c.dataset.type !== type) || (hide && +c.dataset.d < 0); });
      if ($('#js').value === 'd') cards.sort((a, b) => (+a.dataset.d < 0) - (+b.dataset.d < 0) || a.dataset.d - b.dataset.d).forEach(c => $('#jg').appendChild(c));
      else cards.sort((a, b) => jobs.findIndex(j => j.id === b.dataset.id) - jobs.findIndex(j => j.id === a.dataset.id)).forEach(c => $('#jg').appendChild(c));
    };
    $('#jq').oninput = $('#js').onchange = $('#jh').onchange = apply;
    document.querySelectorAll('.fchip').forEach(b => b.onclick = () => { type = b.dataset.t; document.querySelectorAll('.fchip').forEach(x => x.classList.toggle('on', x === b)); apply(); });
    document.querySelectorAll('.tg').forEach(b => b.onclick = () => { const p = b.closest('.job-card').querySelector('.jc-panel'); p.hidden = !p.hidden; });
    document.querySelectorAll('.job-track').forEach(f => f.onsubmit = async e => {
      e.preventDefault(); const d = new FormData(f), btn = f.querySelector('button'); btn.disabled = true;
      try { await api(`/jobs/${f.closest('.job-card').dataset.id}/application`, Object.fromEntries(d)); await jobsView(); }
      catch (err) { f.querySelector('.job-status').textContent = err.message; btn.disabled = false; }
    });
    $('#job-create').onsubmit = async e => {
      e.preventDefault(); try { await api('/jobs', Object.fromEntries(new FormData(e.currentTarget))); await jobsView(); } catch (err) { $('#jc-err').textContent = err.message; }
    };
    apply();
  };

  // ---------- Writing Lab ----------
  const TOPICS = ['Should university education be free in Bangladesh?', 'Is remote work good for developing economies?', 'The role of women in Bangladesh\'s economy', 'Social media: a bridge or a distraction?', 'Will artificial intelligence create or destroy jobs?', 'Why financial literacy matters for young people', 'Climate change and the future of Bangladesh', 'Cashless payments: progress or risk?', 'Should single-use plastic be banned?', 'Youth unemployment: causes and solutions', 'Corruption is the biggest barrier to development', 'Marks versus skills in our education system', 'Small businesses are the backbone of the economy', 'How can Dhaka reduce traffic congestion?', 'Is a good leader born or made?', 'Technology has made people lonelier', 'Brain drain: should graduates stay or go abroad?', 'Is profit the only goal of a business?', 'The importance of reading habits', 'Should students work while studying?'];
  const CHECK = ['Opening line states my position', 'Two clear points, each with an example', 'Short sentences, one idea each', 'Linking words (however, therefore, for instance)', 'Closing line, no new ideas', 'Checked spelling, tense and agreement'];
  let tick;
  window.writingLab = function () {
    clearInterval(tick);
    const key = 'wl-draft', saved = JSON.parse(localStorage.getItem(key) || '{}');
    let topic = saved.topic || TOPICS[Math.floor(Math.random() * TOPICS.length)], secs = 0, running = false;
    shell(`<div class="hero"><h2>Writing Lab</h2><p>The descriptive part is about 30 marks and 30 minutes. Practise under the clock, short and structured. Prompts are practice topics, not past IBA questions.</p></div>
      <div class="wl"><div><div class="card"><small>YOUR TOPIC</small><p class="prompt" id="tp">${esc(topic)}</p><button class="btn alt" id="nt">🎲 New topic</button></div>
      <textarea id="ta" placeholder="Start writing…">${esc(saved.text || '')}</textarea><p><small id="wc">0 words</small> · <small id="sv"></small></p></div>
      <div><div class="card"><small>TIMER</small><div class="clock" id="ck">15:00</div>
        <select id="dur"><option value="15">15 min (one essay)</option><option value="30">30 min (full section)</option></select>
        <p><button class="btn" id="go">Start</button><button class="btn alt" id="cp">Copy</button></p></div>
        <div class="card chk"><b>Before you stop</b>${CHECK.map(c => `<label><input type="checkbox"> ${esc(c)}</label>`).join('')}<small>Target: about 120 to 150 words per 15-minute essay.</small></div></div></div>`);
    const ta = $('#ta'), fmtT = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    const count = () => { const n = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0; $('#wc').textContent = n + ' words'; localStorage.setItem(key, JSON.stringify({ topic, text: ta.value })); $('#sv').textContent = 'draft saved'; };
    const reset = () => { secs = +$('#dur').value * 60; $('#ck').textContent = fmtT(secs); $('#ck').classList.remove('low'); };
    ta.oninput = count; count(); reset(); $('#dur').onchange = () => { if (!running) reset(); };
    $('#nt').onclick = () => { topic = TOPICS[Math.floor(Math.random() * TOPICS.length)]; $('#tp').textContent = topic; count(); };
    $('#cp').onclick = () => navigator.clipboard?.writeText(ta.value).then(() => $('#sv').textContent = 'copied');
    $('#go').onclick = () => {
      if (running) { clearInterval(tick); running = false; $('#go').textContent = 'Start'; return; }
      running = true; $('#go').textContent = 'Pause';
      tick = setInterval(() => { secs--; $('#ck') && ($('#ck').textContent = fmtT(Math.max(secs, 0)), $('#ck').classList.toggle('low', secs < 60));
        if (secs <= 0) { clearInterval(tick); running = false; $('#go') && ($('#go').textContent = 'Start'); alert('Time is up! Finish your sentence and check the list.'); } }, 1000);
    };
  };
  const prev = window.extraRoute;
  window.extraRoute = async h => { if (h[1] === 'writing') { writingLab(); return true; } return prev ? prev(h) : false; };
  if (location.hash.startsWith('#/writing')) route();
  addEventListener('hashchange', () => { if (!location.hash.startsWith('#/writing')) clearInterval(tick); });
})();
