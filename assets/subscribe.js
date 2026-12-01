/* Layoff Support: gentle email invitations.
   - Inline: any <div class="ls-sub" data-source="..."> becomes a small form. Its title, text and button
     come from data-title, data-text and data-button. People who leave their email get the welcome letters.
   - Corner card: once per visit, only after someone has scrolled most of a page and stayed a little while.
     "Not now" keeps it away for two weeks.
   Nothing shows for signed-in members or people who've already subscribed. */
(function () {
  const KEY = 'ls_subscribed', LATER = 'ls_sub_later', SEEN = 'ls_sub_seen';
  const store = {
    get: (k, s = localStorage) => { try { return s.getItem(k); } catch (e) { return null; } },
    set: (k, v, s = localStorage) => { try { s.setItem(k, v); } catch (e) {} },
  };
  const subscribed = () => !!store.get(KEY);
  // Remember the ad or site that brought this visitor (from ?utm_source= / ?utm_campaign= on the first page they land on)
  try {
    const q = new URLSearchParams(location.search), src = q.get('utm_source');
    if (src && src !== 'email' && !sessionStorage.getItem('ls_came_from')) {
      sessionStorage.setItem('ls_came_from', (src + (q.get('utm_campaign') ? ':' + q.get('utm_campaign') : '')).slice(0, 80));
    }
  } catch (e) {}
  // Private visit counter: page, day, ad tag and referring site only. No cookies, no IP, no IDs.
  try {
    if (!navigator.webdriver && !localStorage.getItem('ls_no_count') && /^(layoff\.support|www\.layoff\.support)$/.test(location.hostname)) {
      const first = !sessionStorage.getItem('ls_visit');
      if (first) {
        sessionStorage.setItem('ls_visit', '1');
        const q = new URLSearchParams(location.search), src = q.get('utm_source');   // includes our own emails, for visit counts only
        if (src) sessionStorage.setItem('ls_visit_src', (src + (q.get('utm_campaign') ? ':' + q.get('utm_campaign') : '')).slice(0, 80));
      }
      let ref = null;
      try { const h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; if (h && !/layoff\.support$/.test(h)) ref = h.slice(0, 80); } catch (e) {}
      fetch('https://iqhxtedptrjaftdunuwh.supabase.co/rest/v1/page_views', {
        method: 'POST', keepalive: true,
        headers: { apikey: 'sb_publishable_eD-Ky1DweJKb4NMuVr_XPw_fRqHqF1f', 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ path: (location.pathname || '/').slice(0, 80), came_from: sessionStorage.getItem('ls_visit_src') || sessionStorage.getItem('ls_came_from'), referrer: ref,
          device: matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop', first_page: first }),
      }).catch(() => {});
    }
  } catch (e) {}
  const signedIn = () => !!(window.LS && window.LS.user);

  const css = document.createElement('style');
  css.textContent =
    '.ls-sub{margin:22px 0;padding:22px 24px;border-radius:18px;background:linear-gradient(135deg,#f0fdfa,#f5f3ff);border:1px solid #e2e8f0}' +
    '.ls-sub[hidden],.ls-subcard[hidden]{display:none!important}' +
    '.ls-sub__title{margin:0 0 4px;font-family:"Cormorant Garamond",Georgia,serif;font-size:24px;font-weight:600;color:#0f172a}' +
    '.ls-sub__text{margin:0 0 14px;font-size:15px;line-height:1.55;color:#475569;max-width:60ch}' +
    '.ls-sub__form .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}' +
    '.ls-sub__form{display:flex;flex-wrap:wrap;gap:10px;align-items:center}' +
    '.ls-sub__form input{flex:1 1 220px;min-width:0;max-width:340px;padding:12px 16px;border:1px solid #cbd5e1;border-radius:999px;font:inherit;font-size:15px;background:#fff}' +
    '.ls-sub__form input:focus{outline:2px solid #14b8a6;outline-offset:1px;border-color:#14b8a6}' +
    '.ls-sub__form button{padding:12px 20px;border:0;border-radius:999px;background:#0f766e;color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer}' +
    '.ls-sub__form button:disabled{opacity:.6;cursor:default}' +
    '.ls-sub__fine{margin:10px 0 0;font-size:12.5px;color:#64748b}' +
    '.ls-sub__fine a{color:#0f766e}' +
    '.ls-sub__done{margin:0;font-size:15px;line-height:1.55;color:#0f766e;font-weight:600}' +
    '.ls-sub__err{margin:8px 0 0;font-size:13px;color:#be123c}' +
    '.ls-sub--quiet{margin:14px 0 0;padding:0;background:none;border:0}' +
    '.ls-sub--quiet .ls-sub__text{margin:0 0 10px;font-size:14px}' +
    '.ls-subcard{position:fixed;right:18px;bottom:18px;z-index:900;width:min(360px,calc(100vw - 36px));padding:20px 20px 16px;border-radius:20px;background:#fff;border:1px solid #e2e8f0;box-shadow:0 18px 50px rgba(15,23,42,.16);opacity:0;transform:translateY(12px);transition:opacity .5s ease,transform .5s ease}' +
    '.ls-subcard.is-in{opacity:1;transform:none}' +
    '.ls-subcard .ls-sub__title{font-size:22px;padding-right:28px}' +
    '.ls-subcard .ls-sub__form input{flex-basis:100%;max-width:none}' +
    '.ls-subcard .ls-sub__form button{flex:1}' +
    '.ls-subcard__close{position:absolute;top:10px;right:10px;width:32px;height:32px;border:0;border-radius:999px;background:transparent;color:#64748b;font-size:20px;line-height:1;cursor:pointer}' +
    '.ls-subcard__close:hover{background:#f1f5f9}' +
    '.ls-subcard__go{display:inline-block;margin:2px 0 4px;padding:12px 20px;border:0;border-radius:999px;background:#0f766e;color:#fff;font:inherit;font-size:15px;font-weight:600;text-decoration:none;cursor:pointer}' +
    '.ls-subcard__go:hover{background:#115e59}' +
    '.ls-subcard__later{border:0;background:none;padding:0;margin-left:4px;font:inherit;font-size:14px;color:#64748b;cursor:pointer;text-decoration:underline}' +
    '@media (max-width:560px){.ls-subcard{right:10px;left:10px;bottom:10px;width:auto}}' +
    '@media (prefers-reduced-motion:reduce){.ls-subcard{transition:none}}';
  document.head.appendChild(css);

  function esc(t) { const d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }

  async function save(email, source, interest) {
    if (!window.LS || !LS.ready) throw new Error('not ready');
    await LS.ready;
    if (!LS.db) throw new Error('not ready');
    const row = { email: email.trim().toLowerCase(), source };
    if (interest) row.interest = String(interest).slice(0, 80);
    const came = store.get('ls_came_from', sessionStorage);
    if (came) row.came_from = came;
    const { error } = await LS.db.from('subscribers').insert(row);
    if (error && error.code !== '23505') throw error;   // 23505: already subscribed, which is fine
    store.set(KEY, '1');
  }

  function form(source, button, interest) {
    const wrap = document.createElement('div');
    wrap.innerHTML =
      '<form class="ls-sub__form" novalidate>' +
        '<label class="sr-only" for="lsSub-' + source + '">Your email</label>' +
        '<input id="lsSub-' + source + '" type="email" name="email" autocomplete="email" placeholder="you@example.com" required>' +
        '<button type="submit">' + esc(button) + '</button>' +
      '</form>' +
      '<p class="ls-sub__fine">Free, a few short letters, and you can stop with one tap. <a href="privacy.html">Privacy</a></p>' +
      '<p class="ls-sub__err" role="alert" hidden></p>';
    const f = wrap.querySelector('form'), err = wrap.querySelector('.ls-sub__err');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = f.email.value;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { err.textContent = 'That email doesn’t look quite right.'; err.hidden = false; return; }
      err.hidden = true; f.querySelector('button').disabled = true;
      try {
        await save(email, source, typeof interest === 'function' ? interest() : interest);
        wrap.innerHTML = '<p class="ls-sub__done">Done. Your first letter is on its way. Check your inbox in a minute.</p>' +
          '<p class="ls-sub__fine">Want to save your plan too? <a href="account.html" data-require-signin="Save your plan and checklist across devices. No password needed.">Sign in free</a>.</p>';
        document.querySelectorAll('.ls-sub,.ls-subcard').forEach((el) => { if (!el.contains(wrap)) el.hidden = true; });
      } catch (x) {
        f.querySelector('button').disabled = false;
        err.textContent = 'Something went wrong. Please try again in a moment.'; err.hidden = false;
      }
    });
    return wrap;
  }

  // Inline invitations
  function inline() {
    document.querySelectorAll('.ls-sub[data-source]').forEach((el) => {
      if (el.dataset.ready) return; el.dataset.ready = '1';
      const src = el.dataset.source;
      const interest = el.dataset.interest || (src === 'jobs' ? () => ((location.hash || '').replace(/^#for-/, '') || '') : '');
      el.innerHTML = (el.dataset.title ? '<p class="ls-sub__title">' + esc(el.dataset.title) + '</p>' : '') +
        '<p class="ls-sub__text">' + esc(el.dataset.text || '') + '</p>';
      el.appendChild(form(src, el.dataset.button || 'Send me the letters', interest));
    });
  }

  // Scroll pop-ups ("nudges"): small cards that slide in from the corner as someone reads.
  // Each page gets the offers that fit it. Kind and calm by design:
  //  - at most 2 per page view and 3 per visit, never more than one on screen;
  //  - after ✕ or "Not now" no more pop-ups on that page, and that one stays away for 14 days;
  //  - nothing on sign-in, account, privacy or email pages; email offers never shown to subscribers or members.
  // Email sign-ups from a nudge are saved with source "nudge-<id>", so the dashboard shows which one works.
  const NUDGE_SNOOZE = 'ls_nudge_', NUDGE_COUNT = 'ls_nudges_shown';
  const NUDGES = {
    letters: { kind: 'form', title: 'A calm letter, now and then', text: 'One thing worth doing at a time, from people who’ve been through a layoff. No account needed.', button: 'Send me the letters' },
    plan: { kind: 'link', title: 'Not sure what to do first?', text: 'Get a plan for your first 30 days: severance, health cover, unemployment and money, in the order they matter. Free.', button: 'Build my free plan', href: 'plan.html' },
    deadlines: { kind: 'signin', title: 'Don’t miss a deadline', text: 'Save your dates to a free account and we’ll email you before each one is due. No password needed.', button: 'Save my dates', reason: 'Save your deadlines to a free account, and get an email before each one is due.' },
    circles: { kind: 'form', title: 'Want a small group to talk to?', text: 'We’re starting free Layoff Support circles: a few people, a video call, someone who gets it. Leave your email and we’ll invite you first.', button: 'Invite me', interest: 'circle:layoff-support' },
    jobs: { kind: 'form', title: 'New boards for your field', text: 'We add job boards every week. Get a short email when there’s one worth your time.', button: 'Email me new boards', interest: () => ((location.hash || '').replace(/^#for-/, '') || 'jobs') },
    mentor: { kind: 'link', title: 'Back on your feet?', text: 'Someone a few weeks behind you would love 30 minutes of your time. Mentoring is free and flexible.', button: 'Become a mentor', href: 'mentor.html' },
    share: { kind: 'link', title: 'Know someone else who was laid off?', text: 'Send them Layoff Support. It’s free, and it might save them a missed deadline.', button: 'Share with a friend', href: 'share.html' },
  };
  // Per page: [nudge, scroll depth (0–1)], tried in order
  const PAGE_NUDGES = {
    'index.html': [['plan', 0.4], ['letters', 0.85]],
    'plan.html': [['deadlines', 0.45], ['circles', 0.85]],
    'jobs.html': [['jobs', 0.45], ['plan', 0.85]],
    'communities.html': [['circles', 0.45], ['letters', 0.85]],
    'mentors.html': [['letters', 0.45], ['mentor', 0.85]],
    'calculator.html': [['letters', 0.6], ['plan', 0.9]],
    'share.html': [['letters', 0.6]],
    'mentor.html': [['letters', 0.7]],
    'wall.html': [['plan', 0.85]],
    '*': [['letters', 0.45], ['plan', 0.85]],
  };

  function card() {
    const page = (location.pathname.split('/').pop() || 'index.html');
    if (/^(account|email|privacy|marketplace|signin|signup|dashboard|redesign)\.html$/.test(page)) return;
    const list = (PAGE_NUDGES[page] || PAGE_NUDGES['*']).slice();
    if (page !== 'share.html') list.push(['share', 0.7]);   // only offered to members/subscribers (see eligible)
    const start = Date.now();
    let onScreen = false, shownHere = 0, stopped = false;
    const shownInVisit = () => +store.get(NUDGE_COUNT, sessionStorage) || 0;

    function eligible(id) {
      const n = NUDGES[id];
      if (Date.now() < (+store.get(NUDGE_SNOOZE + id) || 0)) return false;
      if (id === 'share') return signedIn() || subscribed();
      if (n.kind === 'form') return !signedIn() && !subscribed();
      if (n.kind === 'signin') return !signedIn();
      if (n.kind === 'link') return !(n.href === page);
      return true;
    }

    function show(id) {
      const n = NUDGES[id];
      onScreen = true; shownHere++;
      store.set(NUDGE_COUNT, String(shownInVisit() + 1), sessionStorage);
      const el = document.createElement('aside');
      el.className = 'ls-subcard'; el.setAttribute('aria-label', n.title); el.dataset.nudge = id;
      el.innerHTML = '<button type="button" class="ls-subcard__close" aria-label="Close">&times;</button>' +
        '<p class="ls-sub__title">' + esc(n.title) + '</p><p class="ls-sub__text">' + esc(n.text) + '</p>';
      let fine;
      if (n.kind === 'form') {
        el.appendChild(form('nudge-' + id, n.button, n.interest));
        fine = el.querySelector('.ls-sub__fine');
      } else {
        const go = document.createElement(n.kind === 'link' ? 'a' : 'button');
        go.className = 'ls-subcard__go'; go.textContent = n.button;
        if (n.kind === 'link') go.href = n.href;
        else { go.type = 'button'; go.addEventListener('click', () => { snooze(id, 30); el.remove(); onScreen = false; window.LS && LS.requireSignIn && LS.requireSignIn(n.reason); }); }
        el.appendChild(go);
        fine = document.createElement('p'); fine.className = 'ls-sub__fine'; el.appendChild(fine);
      }
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ls-subcard__later'; btn.textContent = 'Not now';
      if (fine.childNodes.length) fine.appendChild(document.createTextNode(' · '));
      fine.appendChild(btn);
      const away = () => { snooze(id, 14); stopped = true; el.classList.remove('is-in'); setTimeout(() => { el.remove(); onScreen = false; }, 500); };
      el.querySelector('.ls-subcard__close').addEventListener('click', away);
      btn.addEventListener('click', away);
      document.body.appendChild(el);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
    }
    function snooze(id, days) { store.set(NUDGE_SNOOZE + id, String(Date.now() + days * 86400000)); }

    function check() {
      if (stopped || onScreen || shownHere >= 2 || shownInVisit() >= 3) return;
      if (Date.now() - start < 12000) return;
      const doc = document.documentElement;
      const depth = (window.scrollY + window.innerHeight) / Math.max(doc.scrollHeight, 1);
      while (list.length) {
        const [id, at] = list[0];
        if (!eligible(id)) { list.shift(); continue; }
        if (depth < at) return;
        list.shift(); show(id); return;
      }
    }
    // A card that's still on screen after someone reads on gets out of the way for the next one
    window.addEventListener('scroll', () => {
      const open = document.querySelector('.ls-subcard[data-nudge]');
      if (open && !open.querySelector('.ls-sub__done') && !open.contains(document.activeElement)) {
        const doc = document.documentElement, depth = (window.scrollY + window.innerHeight) / Math.max(doc.scrollHeight, 1);
        if (list.length && depth >= list[0][1] && eligible(list[0][0])) { open.classList.remove('is-in'); setTimeout(() => { open.remove(); onScreen = false; check(); }, 500); return; }
      }
      check();
    }, { passive: true });
    setTimeout(check, 12500);
  }

  function apply() {
    const hide = signedIn() || subscribed();
    document.querySelectorAll('.ls-sub[data-source]').forEach((el) => { if (!el.querySelector('.ls-sub__done')) el.hidden = hide; });
    document.querySelectorAll('.ls-subcard').forEach((el) => { if (signedIn()) el.remove(); });
  }

  function init() {
    inline(); apply(); card();
    if (window.LS && LS.onUser) LS.onUser(apply);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
