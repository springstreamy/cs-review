// Study app: topics → explanation → example → quiz. Plain JS, hash routing, progress in localStorage.
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const STORE = 'csreview.v1';
const store = JSON.parse(localStorage.getItem(STORE) || '{}'); // {topicId: {best, total, seen}}
const save = () => localStorage.setItem(STORE, JSON.stringify(store));

// ── text helpers ──
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
// Math like "7 − 2 = 5" in Hebrew text would render reversed (RTL bidi), so runs of operands/operators are isolated as LTR.
const MATH = /[A-Za-z0-9_.()"]+(?:\s*[-+*\/%=×·−]\s*[A-Za-z0-9_.()"]+)+/g;
const escText = s => s.replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
const md = s => String(s).split(/(`[^`]+`)/).map(part => /^`[^`]+`$/.test(part)
    ? `<code dir="ltr">${esc(part.slice(1, -1))}</code>`
    : escText(part).replace(MATH, m => `<span dir="ltr" class="m">${m}</span>`))
  .join('').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const hl = src => esc(src).replace(
  /(&quot;.*?&quot;)|(\/\/.*$)|\b(int|double|string|bool|char)\b|\b(Console|Write|WriteLine|ReadLine|Parse)\b|\b(\d+(?:\.\d+)?)\b/gm,
  (m, s, c, k, f) => s ? `<span class="s">${s}</span>` : c ? `<span class="c">${c}</span>` : k ? `<span class="k">${k}</span>`
    : f ? `<span class="f">${f}</span>` : `<span class="n">${m}</span>`);
const codeBlock = (src, numbered = true) => `<pre class="code" dir="ltr">${src.split('\n').map((l, i) =>
  `<div class="ln" data-ln="${i + 1}">${numbered ? `<i>${i + 1}</i>` : ''}<span>${hl(l) || ' '}</span></div>`).join('')}</pre>`;

function blocks(list) {
  return list.map(b => {
    if (typeof b === 'string') return `<p>${md(b)}</p>`;
    if (b.code) return codeBlock(b.code, false);
    if (b.list) return `<ul>${b.list.map(x => `<li>${md(x)}</li>`).join('')}</ul>`;
    if (b.note) return `<div class="callout note"><span>💡</span><div>${md(b.note)}</div></div>`;
    if (b.warn) return `<div class="callout warn"><span>⚠️</span><div>${md(b.warn)}</div></div>`;
    if (b.table) return `<div class="tablewrap"><table class="tbl"><thead><tr>${b.table[0].map(h => `<th>${md(h)}</th>`).join('')}</tr></thead>
      <tbody>${b.table.slice(1).map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return '';
  }).join('');
}

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => String(s).trim().replace(/\s+/g, ' ').replace(/[״"]/g, '');
const same = (a, b) => {
  a = norm(a); b = norm(b);
  if (a === b) return true;
  const na = Number(a), nb = Number(b);
  return a !== '' && b !== '' && !isNaN(na) && !isNaN(nb) && Math.abs(na - nb) < 1e-9;
};

// ── routing ──
function route() {
  const [, kind, id, tab] = location.hash.split('/');
  window.scrollTo(0, 0);
  if (kind === 't' && TOPICS.find(t => t.id === id)) return topicPage(id, tab || 'explain');
  if (kind === 'exam') return examPage();
  home();
}
window.addEventListener('hashchange', route);

// ── home ──
function home() {
  document.title = 'חזרה למבחן במדעי המחשב';
  const done = TOPICS.filter(t => store[t.id]?.best != null).length;
  const pct = Math.round(done / TOPICS.length * 100);
  app.innerHTML = `
    <header class="hero">
      <div class="hero-top"><span class="logo" dir="ltr">{ x = ? }</span></div>
      <h1>חזרה למבחן ראשון</h1>
      <p>קלט, פלט, משתנים וטבלת מעקב · C#</p>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <small>${done} מתוך ${TOPICS.length} נושאים תורגלו</small>
    </header>
    <div id="install"></div>
    <section class="topics">
      ${TOPICS.map((t, i) => {
        const s = store[t.id];
        const badge = s?.best != null ? `<span class="badge ${s.best === s.total ? 'full' : ''}">${s.best}/${s.total}</span>`
          : s?.seen ? '<span class="badge seen">בתהליך</span>' : '';
        return `<a class="topic" href="#/t/${t.id}">
          <span class="num">${i + 1}</span>
          <span class="ticon">${t.icon}</span>
          <span class="tbody"><b>${esc(t.title)}</b><small>${md(t.sub)}</small></span>${badge}</a>`;
      }).join('')}
      <a class="topic exam" href="#/exam">
        <span class="num">★</span><span class="ticon">📝</span>
        <span class="tbody"><b>מבחן מסכם</b><small>שאלות מעורבות מכל הנושאים</small></span>
        ${store.exam?.best != null ? `<span class="badge">${store.exam.best}/${store.exam.total}</span>` : ''}</a>
    </section>
    <footer class="foot">בהצלחה במבחן! 💪<br><button class="linkbtn" id="reset">איפוס התקדמות</button></footer>`;
  $('#reset').onclick = () => { if (confirm('לאפס את כל ההתקדמות?')) { for (const k in store) delete store[k]; save(); home(); } };
  installBanner();
}

// ── topic page ──
const TABS = [['explain', 'הסבר'], ['example', 'דוגמה'], ['quiz', 'בוחן']];
function topicPage(id, tab) {
  const t = TOPICS.find(x => x.id === id), idx = TOPICS.indexOf(t);
  document.title = t.title;
  store[id] = store[id] || {}; store[id].seen = true; save();
  app.innerHTML = `
    <header class="bar">
      <a href="#/" class="back" aria-label="חזרה">→</a>
      <div class="bar-title"><small>נושא ${idx + 1}</small><b>${t.icon} ${esc(t.title)}</b></div>
    </header>
    <nav class="tabs">${TABS.map(([k, l], i) => `<a href="#/t/${id}/${k}" class="${k === tab ? 'on' : ''}"><i>${i + 1}</i>${l}</a>`).join('')}</nav>
    <main id="pane" class="pane"></main>`;
  const pane = $('#pane');
  if (tab === 'explain') {
    pane.innerHTML = `<article class="card prose">${blocks(t.explain)}</article>
      <a class="btn primary wide" href="#/t/${id}/example">לדוגמה ←</a>`;
  } else if (tab === 'example') {
    const ex = t.example;
    pane.innerHTML = `<article class="card prose"><h2>${esc(ex.title)}</h2>${ex.intro ? blocks(ex.intro) : ''}<div id="exbody"></div>
      ${ex.outro ? `<div id="outro" class="outro" hidden>${blocks(ex.outro)}</div>` : ''}</article>
      <a class="btn primary wide" href="#/t/${id}/quiz">לבוחן ←</a>`;
    if (ex.reveal) revealTable($('#exbody'), ex.reveal);
    else stepper($('#exbody'), ex, () => { const o = $('#outro'); if (o) o.hidden = false; });
  } else {
    runQuiz(pane, t.quiz.map(q => ({...q, topic: id})), (score, total) => {
      const s = store[id];
      if (s.best == null || score > s.best) s.best = score;
      s.total = total; save();
      const next = TOPICS[idx + 1];
      return next ? `<a class="btn primary" href="#/t/${next.id}">לנושא הבא: ${esc(next.title)} ←</a>`
        : `<a class="btn primary" href="#/exam">למבחן המסכם ←</a>`;
    });
  }
}

// ── example: step-through trace ──
function stepper(el, ex, onDone) {
  const vars = ex.vars;
  el.innerHTML = `${codeBlock(ex.code)}
    <div class="stepnote" id="note">לחצו "הצעד הבא" כדי להתחיל.</div>
    <div class="ctrls"><button class="btn primary" id="nextS">הצעד הבא ←</button><button class="btn ghost" id="resetS">מההתחלה ↺</button></div>
    <div class="label">טבלת מעקב</div>
    <div class="tablewrap"><table class="tbl trace"><thead><tr><th>שורה</th>${vars.map(v => `<th dir="ltr">${v}</th>`).join('')}<th>פלט</th></tr></thead><tbody id="tb"></tbody></table></div>
    <div class="label">מסך</div>
    <pre class="console" dir="ltr" id="con"><span class="cursor">▌</span></pre>`;
  let i = 0, cur = {}, con = '';
  const lines = el.querySelectorAll('.code .ln');
  const render = () => {
    lines.forEach(l => l.classList.toggle('cur', i > 0 && +l.dataset.ln === ex.steps[i - 1].ln));
    $('#con', el).innerHTML = con + '<span class="cursor">▌</span>';
    $('#nextS', el).disabled = i >= ex.steps.length;
    $('#nextS', el).textContent = i >= ex.steps.length ? 'סיום ✓' : 'הצעד הבא ←';
  };
  $('#nextS', el).onclick = () => {
    const s = ex.steps[i++];
    Object.assign(cur, s.v || {});
    if (s.out != null) con += esc(s.out) + (s.nl === false ? '' : '\n');
    if (s.inp != null) con += `<span class="inp">${esc(s.inp)}</span>\n`;
    const tr = document.createElement('tr');
    tr.className = 'new';
    tr.innerHTML = `<td>${s.ln}</td>${vars.map(v => `<td class="${s.v && v in s.v ? 'chg' : 'dim'}">${cur[v] ?? ''}</td>`).join('')}
      <td dir="ltr" class="out">${s.out != null ? esc(s.out.trim()) : s.inp != null ? `<span class="inp">קלט: ${esc(s.inp)}</span>` : ''}</td>`;
    $('#tb', el).appendChild(tr);
    $('#note', el).innerHTML = `<b>שורה ${s.ln}:</b> ${md(s.note || '')}`;
    tr.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    if (i >= ex.steps.length) onDone && onDone();
    render();
  };
  $('#resetS', el).onclick = () => { i = 0; cur = {}; con = ''; $('#tb', el).innerHTML = ''; $('#note', el).textContent = 'לחצו "הצעד הבא" כדי להתחיל.'; render(); };
  render();
}

// ── example: tap-to-reveal ──
function revealTable(el, rows) {
  el.innerHTML = `<div class="reveal">${rows.map(([e, v, t, n]) => `
    <button class="rv"><code class="expr"><bdo dir="ltr">${esc(e)}</bdo></code>
      <span class="ans"><b dir="ltr">${esc(v)}</b><em dir="ltr">${t}</em></span><small>${esc(n)}</small><span class="q">?</span></button>`).join('')}</div>
    <button class="btn ghost" id="revAll">הצג הכל</button>`;
  el.querySelectorAll('.rv').forEach(b => b.onclick = () => b.classList.add('open'));
  $('#revAll', el).onclick = () => el.querySelectorAll('.rv').forEach(b => b.classList.add('open'));
}

// ── quiz engine ──
function runQuiz(el, qs, onFinish) {
  let i = 0, score = 0;
  const show = () => {
    if (i >= qs.length) {
      const pct = score / qs.length;
      const msg = pct === 1 ? 'מושלם! 🏆' : pct >= .8 ? 'מצוין! 🎉' : pct >= .5 ? 'יפה, כדאי לחזור על מה שהתפספס 👍' : 'כדאי לקרוא שוב את ההסבר ולנסות שוב 💪';
      const extra = onFinish(score, qs.length);
      el.innerHTML = `<div class="card result"><div class="big">${score}/${qs.length}</div><p>${msg}</p>
        <div class="col"><button class="btn ghost" id="again">לנסות שוב ↺</button>${extra}<a class="btn ghost" href="#/">לכל הנושאים</a></div></div>`;
      $('#again', el).onclick = () => { i = 0; score = 0; qs = qs.map(q => q); show(); };
      return;
    }
    const q = qs[i];
    el.innerHTML = `<div class="qhead"><span>שאלה ${i + 1} מתוך ${qs.length}</span><span class="dots">${qs.map((_, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join('')}</span></div>
      <article class="card q">${q.topicTitle ? `<div class="qtopic">${esc(q.topicTitle)}</div>` : ''}<p class="qtext">${md(q.q)}</p>
      ${q.code && q.t !== 'trace' ? codeBlock(q.code) : ''}<div id="qbody"></div><div id="fb"></div></article>
      <div class="qnav"><button class="btn primary wide" id="check" disabled>בדיקה</button></div>`;
    const check = $('#check', el), body = $('#qbody', el);
    const ui = QTYPES[q.t](body, q, ok => { check.disabled = !ok; });
    check.onclick = () => {
      if (check.dataset.next) { i++; return show(); }
      const right = ui.grade();
      if (right) score++;
      $('#fb', el).innerHTML = `<div class="fb ${right ? 'ok' : 'bad'}"><b>${right ? 'נכון! ✓' : 'לא בדיוק ✗'}</b>${ui.solution ? ui.solution() : ''}<p>${md(q.why || '')}</p></div>`;
      check.dataset.next = 1;
      check.disabled = false;
      check.textContent = i + 1 < qs.length ? 'לשאלה הבאה ←' : 'לסיכום ←';
      $('#fb', el).scrollIntoView({block: 'nearest', behavior: 'smooth'});
    };
  };
  show();
}

const QTYPES = {
  mcq(el, q, ready) {
    const order = shuffle(q.opts.map((o, k) => k));
    el.innerHTML = `<div class="opts">${order.map(k => {
      const o = q.opts[k];
      return `<button class="opt" data-k="${k}">${o.pre ? `<pre dir="ltr">${esc(o.pre)}</pre>` : md(o)}</button>`;
    }).join('')}</div>`;
    let pick = null;
    el.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      if (el.dataset.locked) return;
      el.querySelectorAll('.opt').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); pick = +b.dataset.k; ready(true);
    });
    return {grade() {
      el.dataset.locked = 1;
      el.querySelectorAll('.opt').forEach(b => {
        const k = +b.dataset.k;
        if (k === q.a) b.classList.add('right'); else if (k === pick) b.classList.add('wrong');
        b.disabled = true;
      });
      return pick === q.a;
    }};
  },

  input(el, q, ready) {
    el.innerHTML = `<input class="ans-in" dir="ltr" ${q.num ? 'inputmode="decimal"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="התשובה שלכם">`;
    const inp = $('input', el);
    inp.oninput = () => ready(inp.value.trim() !== '');
    inp.onkeydown = e => { if (e.key === 'Enter' && inp.value.trim()) $('#check').click(); };
    setTimeout(() => inp.focus({preventScroll: true}), 50);
    return {
      grade() { inp.readOnly = true; const ok = q.a.some(a => same(inp.value, a)); inp.classList.add(ok ? 'right' : 'wrong'); return ok; },
      solution() { return `<p>התשובה: <code dir="ltr">${esc(q.a[0])}</code></p>`; },
    };
  },

  trace(el, q, ready) {
    // expected full rows (carry values forward)
    const cur = {}, exp = q.rows.map(r => { Object.assign(cur, r.v || {}); return {...cur}; });
    const src = q.code.split('\n');
    el.innerHTML = `${codeBlock(q.code)}${q.hint ? `<p class="hint">${md(q.hint)}</p>` : ''}
      <div class="tablewrap"><table class="tbl trace fill"><thead><tr><th>שורה</th>${q.vars.map(v => `<th dir="ltr">${v}</th>`).join('')}<th>פלט</th></tr></thead>
      <tbody>${q.rows.map((r, ri) => `<tr><td title="${esc(src[r.ln - 1] || '')}">${r.ln}</td>${q.vars.map(v =>
        r.given ? `<td class="given">${exp[ri][v] ?? ''}</td>` : `<td><input dir="ltr" inputmode="decimal" data-r="${ri}" data-v="${v}" autocomplete="off"></td>`).join('')}
        <td>${r.given ? '' : `<input class="o" dir="ltr" data-r="${ri}" data-v="__out" autocomplete="off">`}</td></tr>`).join('')}</tbody></table></div>`;
    const cells = [...el.querySelectorAll('input')];
    cells.forEach(c => c.oninput = () => ready(cells.some(x => x.value.trim())));
    // placeholder shows the carried-forward value, so "empty = unchanged" is visible
    const refresh = () => {
      const eff = {};
      q.rows.forEach((r, ri) => q.vars.forEach(v => {
        const c = el.querySelector(`input[data-r="${ri}"][data-v="${v}"]`);
        if (!c) { eff[v] = exp[ri][v]; return; }
        c.placeholder = eff[v] ?? '';
        if (c.value.trim() && c.value.trim() !== '?') eff[v] = c.value.trim();
      }));
    };
    cells.forEach(c => c.addEventListener('input', refresh)); refresh();
    return {
      grade() {
        let ok = true; const eff = {};
        q.rows.forEach((r, ri) => {
          q.vars.forEach(v => {
            const c = el.querySelector(`input[data-r="${ri}"][data-v="${v}"]`);
            if (!c) { eff[v] = exp[ri][v]; return; }
            if (c.value.trim() && c.value.trim() !== '?') eff[v] = c.value.trim();
            const good = exp[ri][v] == null ? eff[v] == null : eff[v] != null && same(eff[v], exp[ri][v]);
            c.classList.add(good ? 'right' : 'wrong'); c.readOnly = true; ok = ok && good;
          });
          const o = el.querySelector(`input[data-r="${ri}"][data-v="__out"]`);
          if (o) { const good = same(o.value, r.out || ''); o.classList.add(good ? 'right' : 'wrong'); o.readOnly = true; ok = ok && good; }
        });
        return ok;
      },
      solution() {
        return `<div class="label">הטבלה הנכונה</div><div class="tablewrap"><table class="tbl trace"><thead><tr><th>שורה</th>${q.vars.map(v => `<th dir="ltr">${v}</th>`).join('')}<th>פלט</th></tr></thead>
          <tbody>${q.rows.map((r, ri) => `<tr><td>${r.ln}</td>${q.vars.map(v => `<td class="${r.v && v in r.v ? 'chg' : 'dim'}">${exp[ri][v] ?? '?'}</td>`).join('')}<td dir="ltr" class="out">${esc(r.out || '')}</td></tr>`).join('')}</tbody></table></div>`;
      },
    };
  },

  order(el, q, ready) {
    let pool = shuffle(q.lines), picked = [];
    const draw = () => {
      el.innerHTML = `<div class="label">התכנית שלכם</div>
        <div class="olist picked">${picked.length ? picked.map((l, k) => `<button class="oline" data-k="${k}" data-from="p"><i>${k + 1}</i><code dir="ltr">${hl(l.c)}</code></button>`).join('')
          : '<div class="empty">לחצו על שורות מלמטה לפי הסדר</div>'}</div>
        <div class="label">שורות זמינות</div>
        <div class="olist">${pool.map((l, k) => `<button class="oline" data-k="${k}" data-from="o"><code dir="ltr">${hl(l.c)}</code></button>`).join('') || '<div class="empty">כל השורות סודרו ✓</div>'}</div>`;
      el.querySelectorAll('.oline').forEach(b => b.onclick = () => {
        if (el.dataset.locked) return;
        const k = +b.dataset.k;
        if (b.dataset.from === 'o') picked.push(pool.splice(k, 1)[0]); else pool.push(picked.splice(k, 1)[0]);
        draw(); ready(pool.length === 0);
      });
    };
    draw();
    return {
      grade() {
        el.dataset.locked = 1;
        const pos = Object.fromEntries(picked.map((l, k) => [l.id, k]));
        let ok = true;
        el.querySelectorAll('.picked .oline').forEach((b, k) => {
          const good = (picked[k].after || []).every(d => pos[d] < k);
          b.classList.add(good ? 'right' : 'wrong'); ok = ok && good;
        });
        return ok;
      },
      solution() {
        const sorted = [], left = q.lines.slice();
        while (left.length) { const k = left.findIndex(l => (l.after || []).every(d => sorted.some(s => s.id === d))); sorted.push(left.splice(k, 1)[0]); }
        return `<div class="label">סדר נכון לדוגמה</div>${codeBlock(sorted.map(l => l.c).join('\n'))}`;
      },
    };
  },
};

// ── final exam: 2 random questions from each topic ──
function examPage() {
  document.title = 'מבחן מסכם';
  app.innerHTML = `<header class="bar"><a href="#/" class="back" aria-label="חזרה">→</a>
    <div class="bar-title"><small>כל הנושאים</small><b>📝 מבחן מסכם</b></div></header><main id="pane" class="pane"></main>`;
  const qs = TOPICS.flatMap(t => shuffle(t.quiz).slice(0, 2).map(q => ({...q, topicTitle: t.title})));
  runQuiz($('#pane'), qs, (score, total) => {
    store.exam = store.exam || {};
    if (store.exam.best == null || score > store.exam.best) store.exam.best = score;
    store.exam.total = total; save();
    return `<button class="btn primary" onclick="examPage()">מבחן חדש ↺</button>`;
  });
}

// ── install as app ──
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; installBanner(); });
function installBanner() {
  const el = $('#install');
  if (!el || matchMedia('(display-mode: standalone)').matches || navigator.standalone || localStorage.getItem('csreview.noinstall')) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (!deferredPrompt && !ios) return;
  el.innerHTML = `<div class="install"><span>📲</span><div>${deferredPrompt ? '<b>התקינו כאפליקציה</b> – תמיד בהישג יד, עובד גם בלי אינטרנט.'
    : '<b>להתקנה באייפון:</b> לחצו על כפתור השיתוף <span class="ios">⎋</span> ואז "הוספה למסך הבית".'}</div>
    ${deferredPrompt ? '<button class="btn primary sm" id="doInstall">התקנה</button>' : ''}<button class="x" id="noInstall" aria-label="סגירה">✕</button></div>`;
  if (deferredPrompt) $('#doInstall').onclick = async () => { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; el.innerHTML = ''; };
  $('#noInstall').onclick = () => { localStorage.setItem('csreview.noinstall', 1); el.innerHTML = ''; };
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
route();
