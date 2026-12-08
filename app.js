// Patyatya: a small literary club on GitHub Pages + Supabase.
// All user text is put on the page with textContent (never innerHTML), so nobody can inject code.

// Public project URL and publishable key. Both are meant to be public:
// the database rules (RLS) decide who may read, write and delete.
const SUPABASE_URL = 'https://twdbiqkuwovagpryannr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_fNV3sWNhvX86r2RxiLUhVQ_ax1tFuK7';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const GENRES = { poetry: 'Poetry', prose: 'Prose', essay: 'Essay', humor: 'Humor', other: 'Other' };
const TOPICS = {
  love: 'Love', nature: 'Nature', city: 'City', life: 'Life', philosophy: 'Philosophy',
  faith: 'Faith', war: 'War', fantasy: 'Fantasy', childhood: 'Childhood', humor: 'Humor',
};
const PAGE_SIZE = 10;

// First day of the current month in Moscow time, as 'YYYY-MM-01' (contests change at Moscow midnight)
function currentMonth() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit' }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get('year')}-${get('month')}-01`;
}
function fmtMonth(d) {
  return new Date(d + 'T12:00:00Z').toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
}

// A week (Monday date 'YYYY-MM-DD') as "8–14 Dec 2026"
function fmtWeek(d) {
  const a = new Date(d + 'T12:00:00Z');
  const b = new Date(a.getTime() + 6 * 86400000);
  return a.getUTCDate() + '–' + b.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
// Monday of the current week in Moscow, as 'YYYY-MM-DD'
function currentWeek() {
  const msk = new Date(Date.now() + 3 * 3600000);
  const day = (msk.getUTCDay() + 6) % 7;
  return new Date(msk.getTime() - day * 86400000).toISOString().slice(0, 10);
}

let me = null;         // signed-in user (auth) or null
let myProfile = null;  // row from "profiles" for the signed-in user

// ---------- small helpers ----------
const $ = (id) => document.getElementById(id);

// h('a', {href: '#/', class: 'x', onclick: fn}, 'text', childNode, ...)
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el[k] = v;
    else if (k === 'placeholder' || k === 'title') el[k] = t(String(v));  // interface language (i18n.js)
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(typeof c === 'string' ? t(c) : String(c)));
  }
  return el;
}

function fmtDate(s) {
  return new Date(s).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });
}

function avatar(name, size, url) {
  if (url) {
    const img = h('img', { class: 'avatar' + (size ? ' ' + size : ''), src: url, alt: name || '' });
    img.onerror = () => img.replaceWith(avatar(name, size));  // broken link: fall back to the letter
    return img;
  }
  let hash = 0;
  for (const ch of name || '?') hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = hash % 360;
  const el = h('div', { class: 'avatar' + (size ? ' ' + size : '') }, (name || '?').trim().charAt(0).toUpperCase());
  el.style.background = `linear-gradient(135deg, hsl(${hue} 45% 55%), hsl(${(hue + 40) % 360} 50% 38%))`;
  return el;
}

function starsView(value) {
  const box = h('span', { class: 'stars readonly', title: Number(value).toFixed(2) });
  for (let i = 1; i <= 5; i++) box.append(h('button', { class: i <= Math.round(value) ? 'on' : '', tabIndex: -1 }, '★'));
  return box;
}

function show(...nodes) {
  const v = $('view');
  v.replaceChildren(...nodes.filter((n) => n !== null && n !== undefined));
  window.scrollTo({ top: 0 });
}

function errorBox(error) {
  return h('p', { class: 'msg' }, t('Something went wrong: ') + t(String(error && error.message ? error.message : error)));
}

function setMsg(el, text, ok) { el.textContent = t(text); el.classList.toggle('ok', !!ok); }

function cleanSearch(s) { return s.replace(/[%_,()]/g, ' ').trim(); }

function pager(total, page, onPage) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return h('div');
  const box = h('div', { class: 'pager' });
  for (let i = 1; i <= pages; i++) {
    box.append(h('button', { class: i === page ? 'active' : '', onclick: () => onPage(i) }, i));
  }
  return box;
}

function needLogin(text) {
  return h('div', { class: 'empty' },
    h('p', {}, text),
    h('a', { class: 'btn', href: '#/login' }, 'Sign in'), ' ',
    h('a', { class: 'btn ghost', href: '#/signup' }, 'Sign up'));
}

// ---------- router ----------
function parseHash() {
  let raw = location.hash.replace(/^#\/?/, '');
  if (raw.startsWith('access_token') || raw.startsWith('error')) raw = '';
  const [path, query] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  return { parts, params: new URLSearchParams(query || '') };
}

async function route() {
  const { parts, params } = parseHash();
  const [page, id] = parts;
  document.querySelectorAll('#nav a').forEach((a) => {
    const key = a.dataset.nav;
    a.classList.toggle('active',
      (key === 'authors' && (!page || page === 'author')) ||
      (key === 'works' && (page === 'works' || page === 'work')) ||
      (key === 'contests' && page === 'contests') ||
      (key === 'reviews' && page === 'reviews') ||
      (key === 'burime' && (page === 'burime' || page === 'play')) ||
      (key === 'about' && page === 'about'));
  });
  try {
    await refreshBounties();
    if (!page) await authorsPage();
    else if (page === 'works') await worksPage(params);
    else if (page === 'contests') await contestsPage(params);
    else if (page === 'reviews') await reviewsPage();
    else if (page === 'burime') await burimePage();
    else if (page === 'play') await playPage(id);
    else if (page === 'wallet') await walletPage();
    else if (page === 'collection' && id) await collectionPage(Number(id));
    else if (page === 'collection-new') await collectionEditPage(null);
    else if (page === 'collection-edit' && id) await collectionEditPage(Number(id));
    else if (page === 'work' && id) await workPage(Number(id));
    else if (page === 'author' && id) await authorPage(id);
    else if (page === 'write') await writePage(null);
    else if (page === 'edit' && id) await writePage(Number(id));
    else if (page === 'profile') await profilePage();
    else if (page === 'login') loginPage('login');
    else if (page === 'signup') loginPage('signup');
    else if (page === 'about') aboutPage();
    else await authorsPage();
  } catch (e) {
    show(errorBox(e));
  }
}
window.addEventListener('hashchange', route);

// ---------- page: authors rating ----------
const authorsState = { sort: 'fame', q: '', page: 1 };

async function authorsPage() {
  const list = h('div', {}, h('p', { class: 'empty' }, 'Loading...'));
  const search = h('input', { placeholder: 'Search authors by name', value: authorsState.q });
  const sort = h('select', {},
    h('option', { value: 'fame' }, 'Fame'),
    h('option', { value: 'sympathy' }, 'Readers’ sympathy'),
    h('option', { value: 'name' }, 'Name'),
    h('option', { value: 'newest' }, 'Date joined'));
  sort.value = authorsState.sort;
  sort.onchange = () => { authorsState.sort = sort.value; authorsState.page = 1; loadList(); };
  let timer;
  search.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { authorsState.q = search.value; authorsState.page = 1; loadList(); }, 300);
  };

  const fresh = h('ul', {}, h('li', {}, '...'));
  const liked = h('ul', {}, h('li', {}, '...'));
  const adsBox = h('div', {});
  const gameBox = h('div', {});
  burimeCard(gameBox);

  show(
    h('div', { class: 'tabs' },
      h('a', { class: 'active', href: '#/' }, 'Authors'),
      h('a', { href: '#/works' }, 'Publications')),
    adsBox,
    gameBox,
    h('div', { class: 'duo' },
      h('div', { class: 'box teal' }, h('h4', {}, 'Fresh publications'), fresh,
        h('a', { href: '#/works' }, h('b', {}, 'All publications →'))),
      h('div', { class: 'box plum' }, h('h4', {}, 'Readers’ sympathies'), liked,
        h('a', { href: '#/about' }, h('b', {}, 'How ratings work →')))),
    h('div', { class: 'toolbar' }, search, h('span', { class: 'rank' }, 'Sort:'), sort),
    list);

  // Paid announcements (24 hours each)
  db.from('announcement_feed').select('*').order('ends_at', { ascending: false }).limit(6).then(({ data }) => {
    if (!data || !data.length) return;
    adsBox.replaceChildren(h('div', { class: 'ads' },
      h('h4', {}, '📣 Announcements', h('a', { class: 'rank', href: '#/wallet' }, ' · announce yours for 30 🪶')),
      h('div', { class: 'ads-grid' }, ...data.map((w) => h('a', { class: 'ad', href: '#/work/' + w.id },
        h('b', {}, w.title),
        h('span', { class: 'ad-author' }, w.author + ' · ' + t(GENRES[w.genre] || w.genre)),
        h('span', { class: 'ad-text' }, w.excerpt))))));
  });

  // Two small boxes on top
  db.from('work_stats').select('id, title, author').order('created_at', { ascending: false }).limit(4)
    .then(({ data }) => fresh.replaceChildren(...(data && data.length
      ? data.map((w) => h('li', {}, h('a', { href: '#/work/' + w.id }, w.title), h('span', { class: 'rank' }, ' — ' + w.author)))
      : [h('li', {}, 'Nothing yet')])));
  db.from('author_stats').select('id, name, sympathy, n_ratings').gt('n_ratings', 0)
    .order('sympathy', { ascending: false }).order('n_ratings', { ascending: false }).limit(4)
    .then(({ data }) => liked.replaceChildren(...(data && data.length
      ? data.map((a) => h('li', {}, h('a', { href: '#/author/' + a.id }, a.name), h('span', { class: 'rank' }, ' ★ ' + Number(a.sympathy).toFixed(2))))
      : [h('li', {}, 'No ratings yet')])));

  async function loadList() {
    const from = (authorsState.page - 1) * PAGE_SIZE;
    let q = db.from('author_stats').select('*', { count: 'exact' });
    const term = cleanSearch(authorsState.q);
    if (term) q = q.ilike('name', '%' + term + '%');
    if (authorsState.sort === 'fame') q = q.order('fame', { ascending: false }).order('n_works', { ascending: false });
    if (authorsState.sort === 'sympathy') q = q.order('sympathy', { ascending: false }).order('n_ratings', { ascending: false });
    if (authorsState.sort === 'name') q = q.order('name', { ascending: true });
    if (authorsState.sort === 'newest') q = q.order('created_at', { ascending: false });
    const { data, error, count } = await q.range(from, from + PAGE_SIZE - 1);
    if (error) { list.replaceChildren(errorBox(error)); return; }
    if (!data.length) { list.replaceChildren(h('p', { class: 'empty' }, 'No authors found.')); return; }
    list.replaceChildren(
      h('p', { class: 'rank' }, t('{list} in the list', { list: plural(count, 'author') })),
      ...data.map((a, i) => authorRow(a, from + i + 1)),
      pager(count, authorsState.page, (p) => { authorsState.page = p; loadList(); }));
  }
  loadList();
}

function authorRow(a, place) {
  const meta = [a.birth_year ? t('born {y}', { y: a.birth_year }) : null, a.city].filter(Boolean).join(', ');
  const showSympathy = authorsState.sort === 'sympathy';
  return h('div', { class: 'author-row' },
    h('a', { href: '#/author/' + a.id }, avatar(a.name, null, a.avatar_url)),
    h('div', {},
      h('a', { class: 'name', href: '#/author/' + a.id }, a.name),
      h('div', { class: 'meta' }, '#' + place + ' · ' + plural(a.n_works, 'work') + (meta ? ' · ' + meta : '')),
      a.bio ? h('p', { class: 'bio' }, a.bio) : null),
    h('div', { class: 'score' },
      showSympathy ? h('b', {}, '★ ' + Number(a.sympathy).toFixed(2)) : h('b', {}, a.fame),
      h('span', {}, showSympathy ? plural(a.n_ratings, 'rating') : 'fame points')));
}

// ---------- page: publications ----------
const worksState = { sort: 'newest', q: '', page: 1 };

async function worksPage(params) {
  const genre = params.get('genre') || '';
  const topic = params.get('topic') || '';
  const link = (g, t) => {
    const qs = new URLSearchParams();
    if (g) qs.set('genre', g);
    if (t) qs.set('topic', t);
    const s = qs.toString();
    return '#/works' + (s ? '?' + s : '');
  };
  const list = h('div', {}, h('p', { class: 'empty' }, 'Loading...'));
  const search = h('input', { placeholder: 'Search by title', value: worksState.q });
  const topicSel = h('select', {},
    h('option', { value: '' }, 'All topics'),
    ...Object.entries(TOPICS).map(([k, v]) => h('option', { value: k }, aboutTopic(k, v, true))));
  topicSel.value = topic;
  topicSel.onchange = () => { worksState.page = 1; location.hash = link(genre, topicSel.value); };
  const sort = h('select', {},
    h('option', { value: 'newest' }, 'Newest'),
    h('option', { value: 'rating' }, 'Top rated'),
    h('option', { value: 'views' }, 'Most read'),
    h('option', { value: 'comments' }, 'Most discussed'));
  sort.value = worksState.sort;
  sort.onchange = () => { worksState.sort = sort.value; worksState.page = 1; loadList(); };
  let timer;
  search.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { worksState.q = search.value; worksState.page = 1; loadList(); }, 300);
  };

  show(
    h('div', { class: 'tabs' },
      h('a', { href: '#/' }, 'Authors'),
      h('a', { class: 'active', href: '#/works' }, 'Publications')),
    h('div', { class: 'tabs' },
      h('a', { class: genre ? '' : 'active', href: link('', topic) }, 'All genres'),
      ...Object.entries(GENRES).map(([k, v]) => h('a', { class: genre === k ? 'active' : '', href: link(k, topic) }, v))),
    h('div', { class: 'toolbar' }, search, topicSel, h('span', { class: 'rank' }, 'Sort:'), sort),
    list);

  async function loadList() {
    const from = (worksState.page - 1) * PAGE_SIZE;
    let q = db.from('work_stats').select('*', { count: 'exact' });
    if (genre) q = q.eq('genre', genre);
    if (topic) q = q.eq('topic', topic);
    const term = cleanSearch(worksState.q);
    if (term) q = q.ilike('title', '%' + term + '%');
    if (worksState.sort === 'newest') q = q.order('created_at', { ascending: false });
    if (worksState.sort === 'rating') q = q.order('avg_score', { ascending: false }).order('n_ratings', { ascending: false });
    if (worksState.sort === 'views') q = q.order('views', { ascending: false });
    if (worksState.sort === 'comments') q = q.order('n_comments', { ascending: false });
    const { data, error, count } = await q.range(from, from + PAGE_SIZE - 1);
    if (error) { list.replaceChildren(errorBox(error)); return; }
    if (!data.length) {
      list.replaceChildren(h('div', { class: 'empty' }, h('p', {}, 'No publications here yet.'),
        h('a', { class: 'btn', href: '#/write' }, 'Publish the first one')));
      return;
    }
    list.replaceChildren(...data.map(workRow),
      pager(count, worksState.page, (p) => { worksState.page = p; loadList(); }));
  }
  loadList();
}

// ---------- paid review requests (bounties) ----------
let BOUNTIES = new Map(); // work_id -> { reward, remaining }
async function refreshBounties() {
  const { data } = await db.from('review_bounties').select('work_id, reward, remaining');
  BOUNTIES = new Map((data || []).map((b) => [b.work_id, b]));
}
function bountyChip(workId, link = true) {
  const b = BOUNTIES.get(workId);
  if (!b) return null;
  const text = t('{n} 🪶 for a review', { n: b.reward });
  const left = t('{left} left', { left: plural(Math.floor(b.remaining / b.reward), 'paid review') });
  return link ? h('a', { class: 'genre bounty', href: '#/reviews', title: left }, text)
    : h('span', { class: 'genre bounty' }, text + ' · ' + left);
}

function workRow(w) {
  return h('div', { class: 'work-row' },
    h('a', { class: 'title', href: '#/work/' + w.id }, w.title),
    h('div', { class: 'chips' },
      h('a', { href: '#/author/' + w.user_id }, w.author),
      h('span', { class: 'genre' }, GENRES[w.genre] || w.genre),
      w.topic ? h('a', { class: 'genre topic', href: '#/works?topic=' + w.topic }, aboutTopic(w.topic, TOPICS[w.topic] || w.topic)) : null,
      w.contest_month ? h('a', { class: 'genre contest', href: '#/contests?month=' + w.contest_month }, '🏆 Contest entry') : null,
      BOUNTIES.has(w.id) ? bountyChip(w.id) : w.wants_reviews ? h('a', { class: 'genre asks', href: '#/reviews' }, '✍ Asks for reviews') : null,
      h('span', {}, fmtDate(w.created_at))),
    h('p', { class: 'excerpt' }, w.excerpt),
    h('div', { class: 'chips' },
      w.n_ratings ? h('span', {}, starsView(w.avg_score), ' ' + Number(w.avg_score).toFixed(2) + ' (' + w.n_ratings + ')') : h('span', {}, 'Not rated yet'),
      h('span', {}, '💬 ' + w.n_comments),
      h('span', {}, '👁 ' + w.views)));
}

// ---------- page: one work ----------
async function workPage(id) {
  const seen = 'seen-' + id;
  if (!sessionStorage.getItem(seen)) {
    sessionStorage.setItem(seen, '1');
    await db.rpc('add_view', { wid: id });
  }
  const [{ data: w, error }, { data: st }] = await Promise.all([
    db.from('works').select('id, user_id, title, genre, topic, wants_reviews, contest_month, content, views, created_at, profiles!works_user_id_fkey(name)').eq('id', id).maybeSingle(),
    db.from('work_stats').select('avg_score, n_ratings').eq('id', id).maybeSingle(),
  ]);
  if (error) { show(errorBox(error)); return; }
  if (!w) { show(h('p', { class: 'empty' }, 'This work does not exist (maybe it was deleted).')); return; }
  const authorName = w.profiles ? w.profiles.name : 'unknown';
  const mine = me && me.id === w.user_id;

  // Rating box
  const avgBox = h('span', {});
  const rateBox = h('div', { class: 'rate-box' });
  function drawAvg(avg, n) {
    avgBox.replaceChildren(n ? starsView(avg) : '', n ? ' ' + Number(avg).toFixed(2) + ' · ' + plural(n, 'rating') : 'Not rated yet');
  }
  drawAvg(st ? st.avg_score : 0, st ? st.n_ratings : 0);
  rateBox.append(h('b', {}, 'Readers: '), avgBox);
  if (!me) rateBox.append(h('span', { class: 'rank' }, h('a', { href: '#/login' }, 'Sign in'), ' to rate this work'));
  else {
    const { data: myRate } = await db.from('ratings').select('score').eq('work_id', id).eq('user_id', me.id).maybeSingle();
    const stars = h('span', { class: 'stars' });
    const rateMsg = h('span', { class: 'msg ok' });
    let current = myRate ? myRate.score : 0;
    const paint = (n) => [...stars.children].forEach((b, i) => b.classList.toggle('on', i < n));
    for (let i = 1; i <= 5; i++) {
      stars.append(h('button', {
        title: t('{i} of 5', { i }),
        onmouseenter: () => paint(i),
        onmouseleave: () => paint(current),
        onclick: async () => {
          const { error: e } = await db.from('ratings').upsert({ work_id: id, user_id: me.id, score: i }, { onConflict: 'work_id,user_id' });
          if (e) { setMsg(rateMsg, e.message); return; }
          current = i; paint(i); setMsg(rateMsg, 'Thank you!', true);
          const { data: s2 } = await db.from('work_stats').select('avg_score, n_ratings').eq('id', id).maybeSingle();
          if (s2) drawAvg(s2.avg_score, s2.n_ratings);
        },
      }, '★'));
    }
    paint(current);
    rateBox.append(h('b', {}, 'Your rating: '), stars, rateMsg);
  }

  // Owner tools
  const asksBtn = h('button', {
    class: 'linkbtn',
    onclick: async () => {
      const { error: e } = await db.from('works').update({ wants_reviews: !w.wants_reviews }).eq('id', id);
      if (e) { alert(t(e.message)); return; }
      w.wants_reviews = !w.wants_reviews;
      asksBtn.textContent = t(w.wants_reviews ? '✍ Stop asking for reviews' : '✍ Ask for reviews');
      loadSidebars();
    },
  }, w.wants_reviews ? '✍ Stop asking for reviews' : '✍ Ask for reviews');

  // Paid reviews: the owner offers quills, readers see the reward and who got paid
  const bountyBox = h('div', { class: 'bounty-box' });
  async function drawBounty() {
    await refreshBounties();
    const b = BOUNTIES.get(id);
    const { data: paid } = await db.from('bounty_payouts')
      .select('user_id, amount, profiles!bounty_payouts_user_id_fkey(name)').eq('work_id', id).order('created_at');
    const paidLine = paid && paid.length ? h('p', { class: 'rank' }, 'Paid reviewers: ',
      ...paid.flatMap((p, i) => [i ? ', ' : '', h('a', { href: '#/author/' + p.user_id }, p.profiles ? p.profiles.name : '?'), ' (' + p.amount + ' 🪶)'])) : '';
    const msg = h('span', { class: 'msg' });
    if (mine && b) {
      bountyBox.replaceChildren(
        h('b', {}, t('Reward: {n} 🪶 per review', { n: b.reward })),
        h('span', {}, t(' · {q} 🪶 frozen, {left} left ', { q: b.remaining, left: plural(Math.floor(b.remaining / b.reward), 'review') })),
        h('button', {
          class: 'linkbtn danger',
          onclick: async () => {
            const { data: back, error: e } = await db.rpc('cancel_bounty', { wid: id });
            if (e) { setMsg(msg, e.message); return; }
            w.wants_reviews = false; asksBtn.textContent = t('✍ Ask for reviews');
            setMsg(msg, t('{n} 🪶 returned to you', { n: back }), true);
            drawAccount(); loadSidebars(); drawBounty();
          },
        }, 'Cancel and get the rest back'), msg, paidLine);
      asksBtn.hidden = true;
    } else if (mine) {
      const reward = h('input', { type: 'number', min: 1, max: 1000, value: 10, class: 'num' });
      const count = h('input', { type: 'number', min: 1, max: 50, value: 3, class: 'num' });
      const total = h('b', {}, '30');
      const upd = () => { total.textContent = (Number(reward.value) || 0) * (Number(count.value) || 0); };
      reward.oninput = upd; count.oninput = upd;
      bountyBox.replaceChildren(
        h('b', {}, 'Add a reward for reviews: '), reward, h('span', {}, ' 🪶 for each of '), count,
        h('span', {}, ' reviews = '), total, h('span', {}, ' 🪶 '),
        h('button', {
          class: 'btn teal small',
          onclick: async () => {
            const { error: e } = await db.rpc('offer_bounty', { wid: id, reward: Number(reward.value), reviews: Number(count.value) });
            if (e) { setMsg(msg, e.message); return; }
            w.wants_reviews = true; asksBtn.textContent = t('✍ Stop asking for reviews');
            drawAccount(); loadSidebars(); drawBounty();
          },
        }, 'Offer'), msg,
        h('p', { class: 'rank' }, 'The quills are frozen now. Each reader gets the reward once, for a review of 40+ characters. You can cancel any time and get the rest back.'),
        paidLine);
      asksBtn.hidden = false;
    } else if (b) {
      const done = me && paid && paid.some((p) => p.user_id === me.id);
      bountyBox.replaceChildren(bountyChip(id, false),
        h('span', { class: 'rank' }, done ? ' · You already got your reward here. Thank you!' : ' · Write a review of 40+ characters below and get it automatically.'),
        paidLine);
    } else bountyBox.replaceChildren(...(paidLine ? [paidLine] : []));
    bountyBox.hidden = !bountyBox.childNodes.length;
  }
  drawBounty();
  // Announce for quills
  const adMsg = h('span', { class: 'msg' });
  const adBtn = h('button', { class: 'linkbtn' }, '📣 Announce on the main page (30 🪶)');
  if (mine) {
    db.from('announcements').select('ends_at').eq('work_id', id).gt('ends_at', new Date().toISOString()).maybeSingle()
      .then(({ data }) => { if (data) { adBtn.disabled = true; adBtn.textContent = t('📣 Announced until {d}', { d: new Date(data.ends_at).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }); } });
    adBtn.onclick = async () => {
      if (!confirm(t('Spend 30 quills to show this work on the main page for 24 hours?'))) return;
      const { data: until, error: e } = await db.rpc('announce_work', { wid: id });
      if (e) { setMsg(adMsg, e.message); return; }
      adBtn.disabled = true;
      adBtn.textContent = t('📣 Announced until {d}', { d: new Date(until).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) });
      setMsg(adMsg, '');
      drawAccount(); loadBanner();
    };
  }
  const tools = mine ? h('div', { class: 'chips' },
    h('a', { href: '#/edit/' + id }, '✎ Edit'),
    asksBtn,
    adBtn, adMsg,
    h('button', {
      class: 'linkbtn danger',
      onclick: async () => {
        if (!confirm(t('Delete this work forever? Its comments and ratings will be deleted too.'))) return;
        const { error: e } = await db.from('works').delete().eq('id', id);
        if (e) alert(t(e.message)); else location.hash = '#/author/' + me.id;
      },
    }, '🗑 Delete')) : null;

  // Comments
  const commentsBox = h('div', {});
  async function loadComments() {
    const { data, error: e } = await db.from('comments')
      .select('id, user_id, parent_id, content, created_at, profiles!comments_user_id_fkey(name, avatar_url), answered:profiles!comments_reply_to_fkey(name)')
      .eq('work_id', id).order('created_at', { ascending: true });
    if (e) { commentsBox.replaceChildren(errorBox(e)); return; }
    if (!data.length) { commentsBox.replaceChildren(h('p', { class: 'rank' }, 'No comments yet. Be the first!')); return; }
    // Threads one level deep: top comments, each followed by its replies
    const replies = new Map();
    for (const c of data) if (c.parent_id) (replies.get(c.parent_id) || replies.set(c.parent_id, []).get(c.parent_id)).push(c);
    const tops = data.filter((c) => !c.parent_id);
    commentsBox.replaceChildren(...tops.map((t) => h('div', { class: 'thread' },
      commentNode(t), ...(replies.get(t.id) || []).map(commentNode))));
  }

  function commentNode(c) {
    const name = c.profiles ? c.profiles.name : 'unknown';
    const canDelete = me && (me.id === c.user_id || mine);
    const slot = h('div', {});
    return h('div', { class: 'comment' + (c.parent_id ? ' reply' : '') },
      avatar(name, 'tiny', c.profiles ? c.profiles.avatar_url : null),
      h('div', {},
        h('div', { class: 'head' }, h('a', { href: '#/author/' + c.user_id }, name),
          c.answered ? h('span', { class: 'to' }, ' → ' + c.answered.name) : null,
          ' · ' + fmtDate(c.created_at),
          me ? h('button', {
            class: 'linkbtn', style: 'margin-left:10px',
            onclick: () => {
              if (slot.firstChild) { slot.replaceChildren(); return; }
              slot.replaceChildren(commentFormFor(c.id, name, () => slot.replaceChildren()));
              slot.querySelector('textarea').focus();
            },
          }, 'reply') : null,
          canDelete ? h('button', {
            class: 'linkbtn danger', style: 'margin-left:8px',
            onclick: async () => {
              if (!c.parent_id && !confirm(t('Delete this comment? The replies to it will be deleted too.'))) return;
              await db.from('comments').delete().eq('id', c.id); loadComments(); loadSidebars(); drawBounty(); drawAccount();
            },
          }, 'delete') : null),
        h('p', {}, c.content),
        slot));
  }

  // One form maker for new comments and for replies
  function commentFormFor(parentId, parentName, done) {
    const ta = h('textarea', { placeholder: parentId ? t('Reply to {name}...', { name: parentName }) : 'Write a comment...', maxLength: 3000, required: true });
    const msg = h('p', { class: 'msg' });
    const btn = h('button', { class: 'btn teal' + (parentId ? ' small' : ''), type: 'submit' }, parentId ? 'Send reply' : 'Send comment');
    return h('form', {
      class: 'form' + (parentId ? ' reply-form' : ''),
      onsubmit: async (e) => {
        e.preventDefault();
        const content = ta.value.trim();
        if (!content) return;
        btn.disabled = true;
        const { error: err } = await db.from('comments').insert({ work_id: id, content, parent_id: parentId });
        btn.disabled = false;
        if (err) { setMsg(msg, err.message); return; }
        ta.value = ''; setMsg(msg, '');
        if (done) done();
        loadComments(); loadSidebars(); drawBounty(); drawAccount();
      },
    }, ta, h('div', {}, btn), msg);
  }

  let commentForm;
  if (me) {
    commentForm = commentFormFor(null);
  } else {
    commentForm = h('p', { class: 'rank' }, h('a', { href: '#/login' }, 'Sign in'), ' to leave a comment.');
  }

  show(
    h('a', { href: '#/works', class: 'rank' }, '← All publications'),
    h('h2', { class: 'work-title' }, w.title),
    h('div', { class: 'chips' },
      h('a', { href: '#/author/' + w.user_id }, h('b', {}, authorName)),
      h('span', { class: 'genre' }, GENRES[w.genre] || w.genre),
      w.topic ? h('a', { class: 'genre topic', href: '#/works?topic=' + w.topic }, aboutTopic(w.topic, TOPICS[w.topic] || w.topic)) : null,
      w.contest_month ? h('a', { class: 'genre contest', href: '#/contests?month=' + w.contest_month }, t('🏆 Contest entry, {m}', { m: fmtMonth(w.contest_month) })) : null,
      w.wants_reviews && !mine ? h('span', { class: 'genre asks' }, '✍ The author asks for reviews') : null,
      h('span', {}, fmtDate(w.created_at)),
      h('span', {}, '👁 ' + plural(w.views, 'read'))),
    tools,
    bountyBox,
    h('div', { class: 'work-text' }, w.content),
    rateBox,
    h('h3', {}, 'Comments'),
    commentsBox,
    commentForm);
  loadComments();
}

// ---------- page: author ----------
async function authorPage(id) {
  const { data: a, error } = await db.from('author_stats').select('*').eq('id', id).maybeSingle();
  if (error) { show(errorBox(error)); return; }
  if (!a) { show(h('p', { class: 'empty' }, 'Author not found.')); return; }
  const { count: above } = await db.from('author_stats').select('id', { count: 'exact', head: true }).gt('fame', a.fame);
  const [{ data: works }, { data: wins }, { data: cols }, { data: weeks }] = await Promise.all([
    db.from('work_stats').select('*').eq('user_id', id).order('created_at', { ascending: false }),
    db.from('contest_winners').select('*').eq('user_id', id).order('month', { ascending: false }),
    db.from('collections').select('id, title, description, created_at, collection_items(count)').eq('user_id', id).order('created_at', { ascending: false }),
    db.from('weekly_champions').select('week, n_comments').eq('user_id', id).order('week', { ascending: false }),
  ]);
  const mine = me && me.id === id;
  const badgeList = [
    ...(wins || []).map((b) => h('a', { class: 'badge', href: '#/contests?month=' + b.month, title: 'Winner' },
      t(b.kind === 'reviews' ? '🏆 Review champion, {m}' : '🏆 Contest winner, {m}', { m: fmtMonth(b.month) }))),
    ...(weeks || []).map((wk) => h('a', { class: 'badge', href: '#/contests', title: t('{c} that week', { c: plural(wk.n_comments, 'comment') }) },
      t('💬 Commentator of the week, {w}', { w: fmtWeek(wk.week) }))),
  ];
  const badges = badgeList.length ? h('div', { class: 'badges' }, ...badgeList) : null;

  // Give quills to this author
  let giftBox = null;
  if (me && !mine) {
    const amount = h('input', { type: 'number', min: 1, value: 10, class: 'num' });
    const note = h('input', { maxLength: 300, placeholder: 'A few kind words (optional)' });
    const msg = h('span', { class: 'msg' });
    const form = h('div', { class: 'gift-box', hidden: true },
      h('b', {}, '🎁 Give '), amount, h('span', {}, t(' 🪶 to {name}', { name: a.name })), note,
      h('button', {
        class: 'btn teal small',
        onclick: async () => {
          const n = Number(amount.value);
          if (!(n >= 1)) { setMsg(msg, 'Give at least 1 quill'); return; }
          if (!confirm(t('Give {n} quills to {name}?', { n, name: a.name }))) return;
          const { error: e } = await db.rpc('give_quills', { to_uid: id, amount: n, note: note.value.trim() || null });
          if (e) { setMsg(msg, e.message); return; }
          note.value = ''; setMsg(msg, t('{n} 🪶 sent. {name} will see your gift in the wallet.', { n, name: a.name }), true);
          drawAccount();
        },
      }, 'Give'), msg);
    giftBox = h('div', {},
      h('button', { class: 'btn small ghost', onclick: () => { form.hidden = !form.hidden; } }, '🎁 Give quills'), form);
  }
  const colBox = cols && cols.length
    ? h('div', { class: 'shelf' }, ...cols.map(collectionCover))
    : h('p', { class: 'rank' }, mine ? 'No collections yet. Gather your works into a small book.' : 'No collections yet.');
  const meta = [a.birth_year ? t('born {y}', { y: a.birth_year }) : null, a.city, t('member since {d}', { d: fmtDate(a.created_at) })].filter(Boolean).join(' · ');

  show(
    h('div', { class: 'author-head' },
      avatar(a.name, 'big', a.avatar_url),
      h('div', {},
        h('h2', {}, a.name),
        h('div', { class: 'rank' }, meta),
        h('div', { class: 'stats' },
          h('div', { class: 'stat' }, h('b', {}, '#' + ((above || 0) + 1)), h('span', {}, 'in rating')),
          h('div', { class: 'stat' }, h('b', {}, a.fame), h('span', {}, 'fame points')),
          h('div', { class: 'stat' }, h('b', {}, a.n_ratings ? '★ ' + Number(a.sympathy).toFixed(2) : '—'), h('span', {}, 'sympathy')),
          h('div', { class: 'stat' }, h('b', {}, a.n_works), h('span', {}, 'works'))),
        mine ? h('div', { class: 'chips' },
          h('a', { class: 'btn small', href: '#/profile' }, 'Edit my profile'),
          h('a', { class: 'btn small teal', href: '#/write' }, '+ New work'),
          h('a', { class: 'btn small ghost', href: '#/collection-new' }, '+ New collection')) : giftBox)),
    badges,
    a.bio ? h('p', { style: 'white-space:pre-wrap' }, a.bio) : (mine ? h('p', { class: 'rank' }, 'Tell readers about yourself: click “Edit my profile”.') : null),
    h('h3', {}, 'Collections'),
    colBox,
    h('h3', {}, 'Works'),
    works && works.length ? h('div', {}, ...works.map(workRow)) : h('p', { class: 'rank' }, 'No works yet.'));
}

// ---------- page: write / edit ----------
async function writePage(editId) {
  if (!me) { show(h('h2', {}, 'Publish a work'), needLogin('Sign in to publish your poems and stories.')); return; }
  let work = null;
  if (editId) {
    const { data } = await db.from('works').select('*').eq('id', editId).maybeSingle();
    if (!data || data.user_id !== me.id) { show(h('p', { class: 'empty' }, 'You can edit only your own works.')); return; }
    work = data;
  }
  // a quatrain sent here by "📖 Publish" in the bouts-rimés game
  // (read once when the tab opens: this page can be drawn twice while signing in, so do not take it from storage here)
  const pre = work ? null : workPrefill;
  if (pre) localStorage.removeItem(WORK_PREFILL);
  const src = work || pre;
  const title = h('input', { maxLength: 150, required: true, value: src ? src.title : '' });
  const genre = h('select', {}, ...Object.entries(GENRES).map(([k, v]) => h('option', { value: k }, v)));
  genre.value = src ? src.genre : 'poetry';
  const content = h('textarea', { class: 'big', maxLength: 100000, required: true, value: src ? src.content : '' });
  const topic = h('select', {}, h('option', { value: '' }, '(no topic)'),
    ...Object.entries(TOPICS).map(([k, v]) => h('option', { value: k }, v)));
  topic.value = work && work.topic ? work.topic : '';
  const asks = h('input', { type: 'checkbox', checked: work ? work.wants_reviews : false });
  asks.style.width = 'auto';

  // Reward for reviews, right next to "Ask for reviews". An empty field means no reward.
  await refreshBounties();
  const active = work ? BOUNTIES.get(work.id) : null;
  const reward = h('input', { type: 'number', min: 1, max: 1000, step: 1, class: 'num' });
  reward.oninput = () => { if (Number(reward.value) > 0) asks.checked = true; };
  asks.addEventListener('change', () => { if (!asks.checked) reward.value = ''; });
  const rewardLine = active
    ? h('p', { class: 'reward-line rank' }, t('Reward: {n} 🪶 per review', { n: active.reward }),
        t(' · {q} 🪶 frozen, {left} left ', { q: active.remaining, left: plural(Math.floor(active.remaining / active.reward), 'review') }),
        '· change it on the work page.')
    : h('div', { class: 'reward-line' }, h('span', {}, 'Reward for the review (optional): '), reward, h('span', {}, ' 🪶'),
        h('p', { class: 'rank' }, 'The first reader who writes a review of 40+ characters gets these quills. Until then they are frozen; you can cancel on the work page.'));

  // Contest of the month: only for new works, one entry per author per month
  let contestBox = null;
  const enter = h('input', { type: 'checkbox' });
  enter.style.width = 'auto';
  if (!work) {
    const month = currentMonth();
    const [{ data: theme }, { count: entered }] = await Promise.all([
      db.from('contest_themes').select('title, description').eq('month', month).maybeSingle(),
      db.from('works').select('id', { count: 'exact', head: true }).eq('user_id', me.id).eq('contest_month', month),
    ]);
    if (theme) {
      contestBox = entered
        ? h('p', { class: 'rank' }, t('🏆 You already entered the contest “{t}” this month.', { t: t(theme.title) }))
        : h('label', { class: 'check' }, enter,
            h('span', {}, h('b', {}, t('🏆 Submit to the contest of the month: “{t}”', { t: t(theme.title) })),
              h('br'), theme.description, ' One entry per author per month.'));
    }
  }

  const msg = h('p', { class: 'msg' });
  const btn = h('button', { class: 'btn', type: 'submit' }, work ? 'Save changes' : 'Publish');

  show(
    h('h2', {}, work ? 'Edit work' : 'Publish a work'),
    h('form', {
      class: 'form',
      onsubmit: async (e) => {
        e.preventDefault();
        btn.disabled = true;
        const row = {
          title: title.value.trim(), genre: genre.value, content: content.value.replace(/\s+$/, ''),
          topic: topic.value || null, wants_reviews: asks.checked,
        };
        if (!work && enter.checked) row.contest_month = currentMonth();  // the server sets the exact month
        const res = work
          ? await db.from('works').update(row).eq('id', work.id).select('id').single()
          : await db.from('works').insert(row).select('id').single();
        btn.disabled = false;
        if (res.error) { setMsg(msg, res.error.message); return; }
        if (pre) workPrefill = null;
        if (!active && Number(reward.value) > 0) {
          const { error: e2 } = await db.rpc('offer_bounty', { wid: res.data.id, reward: Number(reward.value), reviews: 1 });
          if (e2) {
            // the work is saved; from now on this form edits it (no second copy), and the quills can be fixed and saved again
            work = { id: res.data.id };
            btn.textContent = t('Save changes');
            setMsg(msg, t('The work is saved, but the review quills were not offered: {e}', { e: t(e2.message) }));
            return;
          }
          drawAccount();
        }
        loadSidebars();
        location.hash = '#/work/' + res.data.id;
      },
    },
      h('label', {}, 'Title', title),
      h('label', {}, 'Genre', genre),
      h('label', {}, 'Topic: what is it about?', topic),
      h('label', {}, 'Text', content),
      contestBox,
      h('label', { class: 'check' }, asks, h('span', {}, '✍ Ask for reviews: show this work in “Reviews wanted” so readers comment on it')),
      rewardLine,
      h('div', {}, btn),
      msg));
}

// ---------- page: contests ----------
async function contestsPage(params) {
  const now = currentMonth();
  const month = params.get('month') || now;
  const isNow = month === now;
  const [{ data: theme }, { data: entries, error }, { data: reviewers }, { data: winners }, { data: themes }] = await Promise.all([
    db.from('contest_themes').select('*').eq('month', month).maybeSingle(),
    db.from('contest_entries').select('*').eq('contest_month', month).order('place', { ascending: true }).limit(50),
    db.from('review_stats').select('*').eq('month', month).order('place', { ascending: true }).limit(10),
    db.from('contest_winners').select('*').order('month', { ascending: false }).limit(60),
    db.from('contest_themes').select('month, title').lte('month', now).order('month', { ascending: false }).limit(24),
  ]);
  if (error) { show(errorBox(error)); return; }

  // Days left in the current month (Moscow time is close enough for a countdown)
  let left = null;
  if (isNow) {
    const [y, m] = now.split('-').map(Number);
    const end = Date.UTC(y, m, 1) - 3 * 3600 * 1000;
    left = Math.max(0, Math.ceil((end - Date.now()) / 86400000));
  }

  const entryRows = entries && entries.length ? entries.map((e) => h('div', { class: 'entry' },
    h('div', { class: 'place' + (e.place <= 3 ? ' top' + e.place : '') }, e.place),
    h('div', {},
      h('a', { class: 'title', href: '#/work/' + e.id }, e.title),
      h('div', { class: 'chips' }, h('a', { href: '#/author/' + e.user_id }, e.author),
        h('span', { class: 'genre' }, GENRES[e.genre] || e.genre))),
    h('div', { class: 'score' },
      h('b', {}, Number(e.contest_score).toFixed(2)),
      h('span', {}, e.n_ratings ? '★ ' + Number(e.avg_score).toFixed(2) + ' · ' + plural(e.n_ratings, 'vote') : 'no votes yet'))))
    : [h('p', { class: 'empty' }, isNow ? 'No entries yet. Be the first!' : 'Nobody took part this month.')];

  const reviewRows = reviewers && reviewers.length ? reviewers.map((r) => h('li', {},
    h('b', {}, r.place + '. '), h('a', { href: '#/author/' + r.user_id }, r.name), h('span', { class: 'rank' }, ' — ' + plural(r.n_reviews, 'review'))))
    : [h('li', { class: 'rank' }, 'No reviews yet.')];

  // Archive: month -> winners
  const byMonth = {};
  for (const w of winners || []) (byMonth[w.month] = byMonth[w.month] || []).push(w);
  const archive = (themes || []).filter((th) => th.month !== now).map((th) => h('li', {},
    h('a', { href: '#/contests?month=' + th.month }, fmtMonth(th.month) + ': ' + t(th.title)),
    h('span', { class: 'sub' }, (byMonth[th.month] || []).map((w) =>
      (w.kind === 'reviews' ? '✍ ' : '🏆 ') + w.name + (w.title ? ' (“' + w.title + '”)' : '')).join(' · ') || 'no winner')));

  show(
    h('div', { class: 'tabs' },
      h('a', { class: isNow ? 'active' : '', href: '#/contests' }, 'This month'),
      !isNow ? h('a', { class: 'active', href: '#/contests?month=' + month }, fmtMonth(month)) : null),
    h('div', { class: 'contest-card' },
      h('small', {}, isNow ? t('Contest of the month · {m} · {left} left', { m: fmtMonth(month), left: plural(left, 'day') })
        : t('Contest · {m} · finished', { m: fmtMonth(month) })),
      h('h2', {}, theme ? theme.title : 'Contest'),
      h('p', {}, theme ? theme.description : ''),
      isNow ? h('a', { class: 'btn', href: '#/write' }, 'Take part: publish your entry') : null),
    h('h3', {}, '🏆 Leaderboard'),
    h('p', { class: 'rank' }, 'Readers vote with stars. Score = average stars with two extra “3-star” votes, so a single 5 does not win at once.'),
    h('div', {}, ...entryRows),
    h('h3', {}, '✍ Review champion'),
    h('p', { class: 'rank' }, 'Who wrote the most reviews this month (comments of 40+ characters on works of other authors).'),
    h('ol', { class: 'side-list plain' }, ...reviewRows),
    await weeklyBlock(),
    archive.length ? h('h3', {}, 'Past contests') : null,
    archive.length ? h('ul', { class: 'side-list' }, ...archive) : null);
}

// ---------- commentator of the week (+200 quills) ----------
async function weeklyBlock() {
  const week = currentWeek();
  const [{ data: now }, { data: past }] = await Promise.all([
    db.from('weekly_commenters').select('user_id, name, n_comments, first_at').eq('week', week)
      .order('n_comments', { ascending: false }).order('first_at', { ascending: true }).limit(5),
    db.from('weekly_champions').select('*').order('week', { ascending: false }).limit(8),
  ]);
  const end = Date.parse(week + 'T00:00:00+03:00') + 7 * 86400000;
  const hoursLeft = Math.max(0, Math.round((end - Date.now()) / 3600000));
  const left = hoursLeft > 48 ? plural(Math.floor(hoursLeft / 24), 'day') : plural(hoursLeft, 'hour');
  return h('div', {},
    h('h3', {}, '💬 Commentator of the week · 200 🪶'),
    h('p', { class: 'rank' }, t('Every week (Monday to Sunday, Moscow time) the member with the most comments of 40+ characters ' +
      'on other authors’ works gets 200 quills automatically. Replies count too. This week: {w}, {left} left.', { w: fmtWeek(week), left })),
    h('ol', { class: 'side-list plain' }, ...(now && now.length ? now.map((r, i) => h('li', {},
      h('b', {}, (i + 1) + '. '), h('a', { href: '#/author/' + r.user_id }, r.name),
      h('span', { class: 'rank' }, ' — ' + plural(r.n_comments, 'comment') + (i === 0 ? t(' · leads now') : '')))) :
      [h('li', { class: 'rank' }, 'No comments this week yet. Be the first!')])),
    past && past.length ? h('p', { class: 'rank' }, 'Past winners: ',
      ...past.flatMap((c, i) => [i ? ' · ' : '', fmtWeek(c.week) + ' ', h('a', { href: '#/author/' + c.user_id }, c.name), ' (' + c.n_comments + ')'])) : null);
}

// ---------- bouts-rimés game (буриме) ----------
// A rhyme set = two pairs; line rhymes go ABAB: [pair1 first, pair2 first, pair1 second, pair2 second].
const BURIME_VOTES = [[3, '😂', 'Very funny'], [2, '🙂', 'Nice'], [0, '😐', 'So-so'], [-1, '🙁', 'Weak']];
const BURIME_BAD = /(https?|<|>|"|'|@|#|\$|\[|\]|&|\^)/i;
const BURIME_DRAFT = 'burime-draft';

// Language of a bouts-rimés, from its rhyme words: Hebrew, Russian or English
function burimeLang(words) {
  const s = words.join(' ');
  return /[\u0590-\u05FF]/.test(s) ? 'he' : /[а-яё]/i.test(s) ? 'ru' : 'en';
}

function burimeText(b) {
  const lang = burimeLang([b.r1, b.r2, b.r3, b.r4]);
  return h('div', { class: 'burime-text', dir: lang === 'he' ? 'rtl' : 'ltr' },
    ...[1, 2, 3, 4].map((i) => h('div', {}, b['t' + i] + ' ', h('b', {}, b['r' + i]))));
}

// A random rhyme set, in the interface language when there is one
async function randomRhymes(lang = LANG) {
  const { data } = await db.from('burime_rhymes').select('*');
  if (!data || !data.length) return null;
  const mine = data.filter((s) => burimeLang([s.p1a, s.p1b, s.p2a, s.p2b]) === lang);
  const pool = mine.length ? mine : data;
  const s = pool[Math.floor(Math.random() * pool.length)];
  return [s.p1a, s.p2a, s.p1b, s.p2b];
}

// Smiley buttons: 3 / 2 / 0 / -1. onVoted() runs after a successful vote.
function burimeVoteBar(b, onVoted) {
  const msg = h('span', { class: 'msg' });
  const bar = h('div', { class: 'vote-bar' });
  const buttons = BURIME_VOTES.map(([score, face, label]) => h('button', {
    type: 'button', title: t(label) + ' (' + (score > 0 ? '+' : '') + score + ')',
    onclick: async () => {
      if (!me) { setMsg(msg, 'Sign in to vote'); if (onVoted) onVoted(false); return; }
      if (me.id === b.user_id) { setMsg(msg, 'You cannot rate your own bouts-rimés'); if (onVoted) onVoted(false); return; }
      const { error: e } = await db.from('burime_votes').upsert({ burime_id: b.id, user_id: me.id, score }, { onConflict: 'burime_id,user_id' });
      if (e) { setMsg(msg, e.message); return; }
      buttons.forEach((x, i) => x.classList.toggle('on', BURIME_VOTES[i][0] === score));
      setMsg(msg, 'Thank you!', true);
      if (onVoted) onVoted(true);
    },
  }, face));
  bar.append(...buttons, msg);
  if (me) db.from('burime_votes').select('score').eq('burime_id', b.id).eq('user_id', me.id).maybeSingle()
    .then(({ data }) => { if (data) buttons.forEach((x, i) => x.classList.toggle('on', BURIME_VOTES[i][0] === data.score)); });
  return bar;
}

// Syllables (verse trainer, step 1). Russian: one vowel = one syllable (exact).
// English: groups of vowels, minus a silent final "e" (a good guess, not exact).
function enSyllables(w) {
  w = w.replace(/'/g, '');
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = w.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}
function syllables(s) {
  const low = String(s).toLowerCase();
  const ru = (low.match(/[аеёиоуыэюя]/g) || []).length;
  const en = (low.match(/[a-z']+/g) || []).reduce((n, w) => n + enSyllables(w), 0);
  return ru + en;
}
const BURIME_SIZE = 'burime-size';

// Word hints (verse trainer, step 3): a tiny bigram model learned from classic poetry
// (model/ru.json, en.json, he.json; built by tools/build_model.py). It runs in the visitor's browser.
// w = words (most frequent first), s = words that often start a line, n[i] = likely words after w[i].
// t = {'i,j': [...]}: likely words after the pair w[i] w[j] (trigrams). English has two files:
// en.json looks at 1 previous word, en3.json at 2. ru.json / he.json have both; ru1.json / he1.json are the same
// without t (smaller, for depth 1).
const HINT_MODELS = {};
const HINT_DEPTH = 'hint-depth-';                         // + lang: '1' or '2'
function hintDepth(lang) { return +(localStorage.getItem(HINT_DEPTH + lang) || (lang === 'en' ? 1 : 2)); }
function hintModel(lang, depth) {
  const file = lang === 'en' ? (depth === 2 ? 'en3' : 'en') : (depth === 2 ? lang : lang + '1');
  if (!HINT_MODELS[file]) {
    HINT_MODELS[file] = fetch('model/' + file + '.json?v=4').then((r) => r.json()).then((m) => {
      m.index = new Map(m.w.map((w, i) => [w, i]));
      return m;
    }).catch(() => null);
  }
  return HINT_MODELS[file];
}
// Hebrew lines are measured in words (no vowels in writing, so no syllables)
function wordCount(s) { return (String(s).match(/[\p{L}'"\u05F3\u05F4-]+/gu) || []).length; }
// Up to `max` words that may come next and still fit into `room` units (syllables, or words in Hebrew).
// First the words that usually follow the previous word; if there are too few (a rare word),
// the most common words of the language fill the list, so hints never vanish.
// Words in `used` (already in the quatrain) go to the end, so four lines do not get the same hints.
function wordHints(m, text, room, max = 5, used = new Set(), count = syllables, depth = 2) {
  const all = wordHintsRaw(m, text, room, max * 4, count, depth);
  const fresh = all.words.filter((w) => !used.has(w)), old = all.words.filter((w) => used.has(w));
  return { prefix: all.prefix, words: fresh.concat(old).slice(0, max) };
}
function wordHintsRaw(m, text, room, max, count, depth) {
  const low = text.toLowerCase().replace(/ё/g, 'е');
  const words = low.match(/[\p{L}'-]+/gu) || [];
  const typing = /[\p{L}'-]$/u.test(low);                 // in the middle of a word?
  const prefix = typing ? words[words.length - 1] : '';
  const prevWord = typing ? words[words.length - 2] : words[words.length - 1];
  const prev2 = typing ? words[words.length - 3] : words[words.length - 2];
  const left = room + (prefix ? count(prefix) : 0);      // the word being typed is replaced as a whole
  const out = [];
  const add = (i) => {
    const w = m.w[i];
    const c = count(w);
    if (out.length < max && w !== prefix && w.startsWith(prefix) && !out.includes(w) && c > 0 && c <= left) out.push(w);
  };
  // 1) after the two previous words (trigram), 2) after the previous word, 3) common words
  if (depth === 2 && m.t && prev2 !== undefined && m.index.has(prev2) && m.index.has(prevWord)) {
    const tri = m.t[m.index.get(prev2) + ',' + m.index.get(prevWord)];
    if (tri) tri.forEach(add);
  }
  if (prevWord === undefined) m.s.forEach(add);           // first word of the line
  else if (m.index.has(prevWord)) m.n[m.index.get(prevWord)].forEach(add);
  for (let i = 0; i < m.w.length && out.length < max; i++) add(i);  // then common words (with this beginning)
  return { prefix, words: out };
}

// Window 2: write your version on four rhymes
function burimeForm(rhymes, onDone, draftLines) {
  let r = [...rhymes];
  const lang = burimeLang(rhymes);
  const rtl = lang === 'he';                             // Hebrew: right to left, lines measured in words
  const count = rtl ? wordCount : syllables;
  const sizeKey = BURIME_SIZE + (rtl ? '-he' : '');
  let size = +localStorage.getItem(sizeKey) || (rtl ? 7 : 8);
  let depth = hintDepth(lang);
  // no placeholder: the pale word hint is drawn in the empty line instead
  const inputs = [0, 1, 2, 3].map((i) => h('input', { maxLength: 50, value: draftLines ? draftLines[i] || '' : '', 'aria-label': t('Line {n}', { n: i + 1 }) }));
  const tags = [0, 1, 2, 3].map(() => h('b', { class: 'rhyme' }));
  // Under each line: ● = a syllable (Hebrew: a word) you wrote, x = still to write, ◆ = the rhyme word
  const meters = [0, 1, 2, 3].map(() => h('div', { class: 'meter' }));
  const meter = (i) => {
    const typed = count(inputs[i].value), rh = count(r[i]), left = size - rh - typed;
    meters[i].replaceChildren(
      h('span', { class: 'm-done' }, '●'.repeat(typed)),
      h('span', { class: 'm-left' }, 'x'.repeat(Math.max(left, 0))),
      h('span', { class: 'm-rhyme' }, '◆'.repeat(rh)),
      h('span', { class: left === 0 ? 'm-note ok' : 'm-note' },
        left > 0 ? t('{n} left', { n: left }) : left === 0 ? '✓' : t('{n} too many', { n: -left })));
  };
  // Word hints: the most likely word shows inside the line as pale "ghost" text (Tab or → takes it),
  // and the 3 most likely words are buttons under the line.
  const hintBoxes = [0, 1, 2, 3].map(() => h('div', { class: 'hints' }));
  const ghosts = [0, 1, 2, 3].map(() => h('div', { class: 'line-ghost', 'aria-hidden': 'true' }));
  const tails = ['', '', '', ''];
  const last = inputs.map((x) => x.value);               // last accepted text (for the length limit)
  // never cut a word in half at the 50-character limit: cut at the last space instead
  const fit50 = (v) => {
    if (v.length <= 50) return v;
    if (v.trimEnd().length <= 50) return v.trimEnd();
    const sp = v.lastIndexOf(' ', 50);
    return sp > 0 ? v.slice(0, sp) : v.slice(0, 50);
  };
  const setLine = (i, v) => { inputs[i].value = fit50(v.replace(/\s+/g, ' ').replace(/^\s/, '')); last[i] = inputs[i].value; meter(i); hints(i); };
  const hints = async (i) => {
    const m = await hintModel(lang, depth);
    hintBoxes.forEach((b, j) => { if (j !== i) b.replaceChildren(); });
    ghosts.forEach((g, j) => { if (j !== i) { g.replaceChildren(); tails[j] = ''; } });
    if (!m) return;
    const v = inputs[i].value;
    const room = size - count(r[i]) - count(v);
    const used = new Set(inputs.flatMap((x) => x.value.toLowerCase().replace(/ё/g, 'е').match(/[\p{L}'-]+/gu) || []));
    const hint = wordHints(m, v, room, 3, used, count, depth), prefix = hint.prefix;
    // a capital letter at the start of the line and after . ! ? …
    const before = prefix ? v.slice(0, v.length - prefix.length) : v;
    const cap = /^\s*$/.test(before) || /[.!?…]\s*$/.test(before);
    const join = (w) => (prefix ? before : v.replace(/\s*$/, v.trim() ? ' ' : '')) + w + ' ';
    // only words that fit whole into the 50 characters of the line
    const words = hint.words.map((w) => (cap ? w[0].toUpperCase() + w.slice(1) : w))
      .filter((w) => join(w).trimEnd().length <= 50);
    hintBoxes[i].replaceChildren(...words.map((w) => h('button', {
      type: 'button', class: 'hint',
      onmousedown: (ev) => ev.preventDefault(),   // keep the focus in the line
      onclick: () => setLine(i, join(w)),
    }, w)));
    // the ghost: shown only when the cursor is at the end and the text is not scrolled
    const inp = inputs[i];
    const atEnd = document.activeElement === inp && inp.selectionStart === v.length && inp.scrollWidth <= inp.clientWidth;
    const top = words[0];
    tails[i] = top && atEnd ? (prefix ? top.slice(prefix.length) : (v === '' || /\s$/.test(v) ? '' : ' ') + top) : '';
    const typed = h('span', { class: 'g-typed' }), tail = h('span', { class: 'g-tail' });
    typed.textContent = v; tail.textContent = tails[i];   // raw text, not passed through the translator
    ghosts[i].replaceChildren(typed, tail);
  };
  const paint = () => { tags.forEach((tg, i) => { tg.textContent = r[i]; }); [0, 1, 2, 3].forEach(meter); };
  inputs.forEach((inp, i) => {
    inp.addEventListener('input', () => {
      // do not let the line grow past the limit (deleting is always allowed)
      const v = inp.value, max = size - count(r[i]), n = count(v);
      if (n > max && n > count(last[i])) {
        const pos = Math.max(0, inp.selectionStart - (v.length - last[i].length));
        inp.value = last[i]; inp.setSelectionRange(pos, pos);
        meters[i].classList.remove('full'); void meters[i].offsetWidth; meters[i].classList.add('full');
        return;
      }
      last[i] = v; meter(i); hints(i);
    });
    inp.addEventListener('keydown', (ev) => {
      const atEnd = inp.selectionStart === inp.value.length;
      const forward = rtl ? 'ArrowLeft' : 'ArrowRight';      // right to left in Hebrew
      if (tails[i] && atEnd && ((ev.key === 'Tab' && !ev.shiftKey) || ev.key === forward)) {
        ev.preventDefault();
        setLine(i, inp.value + tails[i] + ' ');
      }
    });
    inp.addEventListener('focus', () => hints(i));
    inp.addEventListener('click', () => hints(i));
    inp.addEventListener('keyup', (ev) => { if (/^(Arrow|Home|End)/.test(ev.key)) hints(i); });
    inp.addEventListener('blur', () => { ghosts[i].replaceChildren(); tails[i] = ''; });
  });
  const sizeSel = h('select', {
    onchange: () => { size = +sizeSel.value; localStorage.setItem(sizeKey, size); paint(); },
  }, ...(rtl ? [3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [5, 6, 7, 8, 9, 10, 11, 12, 13]).map((n) => h('option', { value: n }, String(n))));
  sizeSel.value = String(size);
  // which model gives the hints: it looks at 1 or 2 previous words
  const depthSel = h('select', {
    onchange: () => { depth = +depthSel.value; localStorage.setItem(HINT_DEPTH + lang, depth); const k = inputs.indexOf(document.activeElement); if (k >= 0) hints(k); },
  }, h('option', { value: 1 }, '1 previous word'), h('option', { value: 2 }, '2 previous words'));
  depthSel.value = String(depth);
  paint();
  const msg = h('p', { class: 'msg' });
  // "Add" and "📖 Publish" do not close the form: each button just becomes inactive, so the other one can still be used.
  let added = false;
  const finished = () => {
    const lines = inputs.map((x) => x.value.replace(/\s+/g, ' ').trim());
    if (lines.some((x) => !x)) { setMsg(msg, 'You have not finished: fill in all four lines.'); return null; }
    return lines;
  };
  const box = h('div', { class: 'burime-form' },
    h('p', { class: 'rank' }, 'Write the beginning of each line (up to 50 characters). The rhyme at the end is fixed.'),
    h('p', { class: 'rank meter-help' },
      h('label', {}, t(rtl ? 'Words per line: ' : 'Syllables per line: '), sizeSel), ' ',
      h('label', {}, t('Hints look at: '), depthSel), ' ',
      rtl ? 'Under each line: ● you wrote, x still to write, ◆ the rhyme word. Tab or ← takes the pale word, or click a hint below.'
        : 'Under each line: ● you wrote, x still to write, ◆ the rhyme word. Try to make every line end with ✓. Tab or → takes the pale word, or click a hint below.'),
    ...inputs.map((inp, i) => h('div', { class: 'burime-line', dir: rtl ? 'rtl' : 'ltr' },
      h('div', { class: 'burime-row' }, h('div', { class: 'ghost-wrap' }, inp, ghosts[i]), tags[i]), meters[i], hintBoxes[i])),
    h('div', { class: 'chips' },
      h('button', {
        class: 'btn teal small', type: 'button',
        onclick: async (ev) => {
          const addBtn = ev.currentTarget;
          const lines = finished();
          if (!lines) return;
          if (lines.some((x) => BURIME_BAD.test(x))) { setMsg(msg, 'Forbidden characters: links, < >, quotes, @ # $ [ ] & ^'); return; }
          if (!me) {
            localStorage.setItem(BURIME_DRAFT, JSON.stringify({ t: lines, r }));
            msg.replaceChildren(t('To publish your version, please sign in or sign up. Your lines are saved and will wait for you here.'), ' ',
              h('a', { href: '#/login' }, 'Sign in'), ' · ', h('a', { href: '#/signup' }, 'Sign up'));
            msg.classList.add('ok');
            return;
          }
          const row = { t1: lines[0], t2: lines[1], t3: lines[2], t4: lines[3], r1: r[0], r2: r[1], r3: r[2], r4: r[3] };
          addBtn.disabled = true;
          const { error: e } = await db.from('burimes').insert(row);
          if (e) { addBtn.disabled = false; setMsg(msg, e.message); return; }
          added = true;
          localStorage.removeItem(BURIME_DRAFT);
          drawAccount();
          setMsg(msg, 'Your version is added! +5 🪶', true);
        },
      }, 'Add'),
      // opens the normal publishing form in a new tab, already filled in
      h('button', { class: 'btn small', type: 'button', title: 'Open the publishing form in a new tab, with this quatrain',
        onclick: (ev) => {
          const lines = finished();
          if (!lines) return;
          localStorage.setItem(WORK_PREFILL, JSON.stringify({
            title: t('Bouts-rimés: {w}', { w: r.join(', ') }), genre: 'poetry',
            content: lines.map((x, i) => x + ' ' + r[i]).join('\n') }));
          window.open(location.pathname + location.search + '#/write', '_blank');
          ev.currentTarget.disabled = true;
        } }, '📖 Publish'),
      h('button', { class: 'btn ghost small', type: 'button', title: 'Swap the rhymes: 1st ↔ 3rd, 2nd ↔ 4th',
        onclick: () => { r = [r[2], r[3], r[0], r[1]]; paint(); } }, '⇅ Swap'),
      h('button', { class: 'linkbtn', type: 'button', onclick: () => onDone(added ? 'Your version is added! +5 🪶' : null) }, 'Close')),
    msg);
  return box;
}

// New rhyme set (two pairs)
function rhymesForm(onDone) {
  const f = [0, 1, 2, 3].map(() => h('input', { maxLength: 12, class: 'rhyme-in' }));
  const msg = h('p', { class: 'msg' });
  return h('div', { class: 'burime-form' },
    h('p', { class: 'rank' }, 'Two pairs of rhymes, one word each (up to 12 letters). Example: палка, жалко · лодка, селедка.'),
    h('div', { class: 'burime-row' }, h('span', { class: 'rank' }, 'First pair'), f[0], f[1]),
    h('div', { class: 'burime-row' }, h('span', { class: 'rank' }, 'Second pair'), f[2], f[3]),
    h('div', { class: 'chips' },
      h('button', {
        class: 'btn teal small', type: 'button',
        onclick: async () => {
          const w = f.map((x) => x.value.trim());
          if (w.some((x) => !x)) { setMsg(msg, 'You have not finished: fill in all four rhymes.'); return; }
          if (w.some((x) => BURIME_BAD.test(x) || !/^[\p{L}-]+$/u.test(x))) { setMsg(msg, 'A rhyme is one word, letters only.'); return; }
          const { error: e } = await db.from('burime_rhymes').insert({ p1a: w[0], p1b: w[1], p2a: w[2], p2b: w[3] });
          if (e) { setMsg(msg, e.message); return; }
          drawAccount();
          onDone('New rhymes are saved. Thank you! +3 🪶');
        },
      }, 'Save rhymes'),
      h('button', { class: 'linkbtn', type: 'button', onclick: () => onDone(null) }, 'Close')),
    msg);
}

// The game window on the main page: the newest bouts-rimés
async function burimeCard(box, flash) {
  const { data: b } = await db.from('burime_stats').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!b) { box.replaceChildren(); return; }
  const slot = h('div', {});
  const note = h('p', { class: 'msg ok' }, flash || '');
  const done = (text) => { if (text) burimeCard(box, text); else slot.replaceChildren(); };
  const open = (node) => { note.textContent = ''; slot.replaceChildren(node); const i = node.querySelector('input'); if (i) i.focus(); };
  const actions = h('div', { class: 'chips burime-actions' },
    h('button', { class: 'btn small', type: 'button', onclick: () => open(burimeForm([b.r1, b.r2, b.r3, b.r4], done)) }, '✍ Add your version'),
    h('button', {
      class: 'btn ghost small', type: 'button',
      onclick: async () => {
        if (!me) { setMsg(note, 'Sign in to add new rhymes'); return; }
        const { count } = await db.from('works').select('id', { count: 'exact', head: true }).eq('user_id', me.id);
        if (!count) { setMsg(note, 'New rhymes are for authors: publish at least one work first.'); return; }
        open(rhymesForm(done));
      },
    }, '➕ New rhymes'),
    h('button', {
      class: 'btn ghost small', type: 'button',
      onclick: async () => { const r = await randomRhymes(); if (r) open(burimeForm(r, done)); },
    }, '🎲 Choose rhymes'),
    h('button', { class: 'linkbtn', type: 'button', onclick: () => slot.replaceChildren() }, 'End game'));
  const who = b.user_id ? h('a', { href: '#/author/' + b.user_id }, b.author) : h('span', {}, 'anonymous');
  box.replaceChildren(h('div', { class: 'burime-card' },
    h('div', { class: 'burime-head' }, h('h4', {}, '🎭 Bouts-rimés'),
      h('span', { class: 'rank' }, who, ' · ' + fmtDate(b.created_at) + ' · ', t('rating {n}', { n: b.rating }))),
    burimeText(b),
    actions, note, slot,
    h('a', { href: '#/burime', class: 'rank' }, 'See the whole feed →')));
  // A saved draft (written before signing in) opens again.
  const draft = JSON.parse(localStorage.getItem(BURIME_DRAFT) || 'null');
  if (me && draft) open(burimeForm(draft.r, done, draft.t));
}

// The game alone, in the language chosen under "✍ Write a poem"
const WORK_PREFILL = 'work-prefill';
let workPrefill = JSON.parse(localStorage.getItem(WORK_PREFILL) || 'null');   // what this tab was opened with
async function playPage(lang) {
  if (!['ru', 'en', 'he'].includes(lang)) lang = LANG;
  const slot = h('div', {});
  const start = async (draft) => {
    const r = draft ? draft.r : await randomRhymes(lang);
    if (!r) { slot.replaceChildren(h('p', { class: 'empty' }, 'No rhymes yet.')); return; }
    slot.replaceChildren(burimeForm(r, (text) => { location.hash = text ? '#/burime' : '#/'; }, draft ? draft.t : undefined));
    const i = slot.querySelector('input'); if (i) i.focus();
  };
  show(h('h2', {}, '✍ Write a poem'),
    h('div', { class: 'chips' },
      h('button', { class: 'btn ghost small', type: 'button', onclick: () => start(null) }, '🎲 Other rhymes'),
      h('a', { href: '#/burime', class: 'rank' }, 'See the whole feed →')),
    slot);
  // a draft written before signing in opens again
  const draft = JSON.parse(localStorage.getItem(BURIME_DRAFT) || 'null');
  await start(me && draft && burimeLang(draft.r) === lang ? draft : null);
}

// The feed: all bouts-rimés, best rating first
async function burimePage() {
  const [{ data, error }, { data: winners }] = await Promise.all([
    db.from('burime_stats').select('*').order('rating', { ascending: false }).order('created_at', { ascending: false }).limit(60),
    db.from('burime_winners').select('*').order('week', { ascending: false }).limit(8),
  ]);
  if (error) { show(errorBox(error)); return; }
  const week = currentWeek();
  const leader = data.filter((b) => b.week === week && b.user_id && b.rating > 0)
    .sort((a, b) => b.rating - a.rating || (a.created_at < b.created_at ? -1 : 1))[0];
  show(
    h('h2', {}, '🎭 Bouts-rimés'),
    h('p', { class: 'rank' }, 'A game: everyone writes a funny quatrain on the same four rhymes. ' +
      'Rate with smileys: 😂 +3, 🙂 +2, 😐 0, 🙁 −1. Play on the main page.'),
    h('div', { class: 'ads' }, h('h4', {}, '🪶 Quills for the game'),
      h('ul', { class: 'plain-list' },
        h('li', {}, '+5 · your bouts-rimés (up to 3 a day)'),
        h('li', {}, '+3 · a new set of rhymes (up to 3 a day)'),
        h('li', {}, '+100 · bouts-rimés of the week: the best rating among those written that week (Monday to Sunday, Moscow time)')),
      h('p', { class: 'rank' }, leader ? h('span', {}, t('This week leads: {name}, rating {n}.', { name: leader.author, n: leader.rating })) : 'This week nobody leads yet.'),
      winners && winners.length ? h('p', { class: 'rank' }, 'Past winners: ',
        ...winners.flatMap((w, i) => [i ? ' · ' : '', fmtWeek(w.week) + ' ', h('a', { href: '#/author/' + w.user_id }, w.author), ' (' + w.rating + ')'])) : null),
    data.length ? h('div', {}, ...data.map((b) => h('div', { class: 'burime-item' },
      burimeText(b),
      h('div', { class: 'chips' },
        h('b', { class: 'burime-score' }, (b.rating > 0 ? '+' : '') + b.rating),
        h('span', {}, plural(b.n_votes, 'vote')),
        b.user_id ? h('a', { href: '#/author/' + b.user_id }, b.author) : h('span', {}, 'anonymous'),
        h('span', {}, fmtDate(b.created_at)),
        me && me.id === b.user_id ? h('button', {
          class: 'linkbtn danger',
          onclick: async () => { if (!confirm(t('Delete your bouts-rimés?'))) return; await db.from('burimes').delete().eq('id', b.id); drawAccount(); route(); },
        }, 'delete') : null),
      burimeVoteBar(b))))
      : h('p', { class: 'empty' }, 'No bouts-rimés yet.'));
}

// ---------- page: wallet (quills) ----------
const REASONS = {
  'publication': 'Published a work', 'publication deleted': 'Deleted a work',
  'review': 'Wrote a review', 'review deleted': 'Deleted a review', 'announcement': 'Announced a work', 'gift': 'Gift from the administration',
  'bounty escrow': 'Offered quills for reviews (frozen)', 'bounty refund': 'Unused review quills came back',
  'bounty reward': 'Reward for a requested review', 'bounty reward taken back': 'Deleted a paid review',
  'reply': 'Answered a member', 'reply deleted': 'Deleted an answer',
  'burime': 'Wrote a bouts-rimés', 'burime deleted': 'Deleted a bouts-rimés', 'rhymes': 'Added new rhymes',
};
const WORK_REF = ['publication', 'publication deleted', 'announcement', 'bounty escrow', 'bounty refund'];

async function walletPage() {
  const howTo = h('div', { class: 'duo' },
    h('div', { class: 'box teal' }, h('h4', {}, 'Earn quills'),
      h('ul', {},
        h('li', {}, '+10 · publish a work (up to 5 a day)'),
        h('li', {}, '+5 · write a review: 40+ characters on another author’s work (up to 10 a day)'),
        h('li', {}, '+3 · answer another member: a reply of 20+ characters, also under your own work (up to 10 a day)'),
        h('li', {}, '+100 · win a contest of the month'),
        h('li', {}, '+200 · be the commentator of the week (see “Contests”)'),
        h('li', {}, '+a gift · other members can give you quills'),
        h('li', {}, '+5 / +3 / +100 · play bouts-rimés (see “Bouts-rimés”)'),
        h('li', {}, '+the reward · review a work marked (see “Reviews wanted”)'))),
    h('div', { class: 'box plum' }, h('h4', {}, 'Spend quills'),
      h('ul', {},
        h('li', {}, '30 · announce your work on the main page for 24 hours'),
        h('li', {}, 'any price · pay readers for reviews of your work (open the work, “Pay for reviews”)'),
        h('li', {}, 'any amount · give quills to another member (open their page, “Give quills”)'),
        h('li', { class: 'rank' }, 'Open your work and click “Announce on the main page”.'))));
  if (!me) { show(h('h2', {}, '🪶 Quills'), howTo, needLogin('Sign in to collect quills.')); return; }

  const [{ data: balance }, { data: rows }, { data: wins }, { data: ads }, { data: weeks }, { data: brWins }, { data: gifts }] = await Promise.all([
    db.rpc('quill_balance', { uid: me.id }),
    db.from('quill_ledger').select('*').eq('user_id', me.id).order('created_at', { ascending: false }).limit(100),
    db.from('contest_winners').select('*').eq('user_id', me.id),
    db.from('announcements').select('work_id, ends_at, works(title)').eq('user_id', me.id).gt('ends_at', new Date().toISOString()),
    db.from('weekly_champions').select('*').eq('user_id', me.id),
    db.from('burime_winners').select('week, rating').eq('user_id', me.id),
    db.from('gifts').select('id, from_user, to_user, note, giver:profiles!gifts_from_user_fkey(name), taker:profiles!gifts_to_user_fkey(name)')
      .order('created_at', { ascending: false }).limit(100),
  ]);
  const giftById = new Map((gifts || []).map((g) => [g.id, g]));
  function ledgerItem(r) {
    const g = r.reason.startsWith('gift ') ? giftById.get(r.ref_id) : null;
    if (g) {
      const sent = r.reason === 'gift sent';
      const other = sent ? g.taker : g.giver;
      return { when: r.created_at, amount: r.amount, href: '#/author/' + (sent ? g.to_user : g.from_user),
        text: t(sent ? '🎁 Gift to {name}' : '🎁 Gift from {name}', { name: other ? other.name : t('a former member') }) + (g.note ? ': “' + g.note + '”' : '') };
    }
    return { when: r.created_at, amount: r.amount, text: REASONS[r.reason] || r.reason,
      href: WORK_REF.includes(r.reason) && r.ref_id ? '#/work/' + r.ref_id : null };
  }
  const history = [
    ...(rows || []).map(ledgerItem),
    ...(wins || []).map((w) => ({ when: w.month, amount: 100, text: t(w.kind === 'reviews' ? 'Review champion, {m}' : 'Contest winner, {m}', { m: fmtMonth(w.month) }), href: w.work_id ? '#/work/' + w.work_id : null })),
    ...(weeks || []).map((wk) => ({ when: wk.week, amount: 200, text: t('💬 Commentator of the week, {w} ({c})', { w: fmtWeek(wk.week), c: plural(wk.n_comments, 'comment') }), href: '#/contests' })),
    ...(brWins || []).map((wk) => ({ when: wk.week, amount: 100, text: t('🎭 Bouts-rimés of the week, {w}', { w: fmtWeek(wk.week) }), href: '#/burime' })),
  ].sort((a, b) => (a.when < b.when ? 1 : -1));

  show(
    h('div', { class: 'wallet-head' },
      h('div', { class: 'wallet-big' }, '🪶 ', h('b', {}, balance ?? 0)),
      h('div', {}, h('h2', {}, 'My quills'), h('p', { class: 'rank' }, 'The site’s own currency. You cannot buy it: only earn it by writing and reading.'))),
    howTo,
    ads && ads.length ? h('h3', {}, '📣 My announcements now') : null,
    ads && ads.length ? h('ul', { class: 'side-list' }, ...ads.map((a) => h('li', {},
      h('a', { href: '#/work/' + a.work_id }, a.works ? a.works.title : 'work'),
      h('span', { class: 'sub' }, t('until {d}', { d: new Date(a.ends_at).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }))))) : null,
    h('h3', {}, 'History'),
    history.length ? h('div', { class: 'ledger' }, ...history.map((x) => h('div', { class: 'ledger-row' },
      h('span', { class: 'rank' }, fmtDate(x.when)),
      x.href ? h('a', { href: x.href }, x.text) : h('span', {}, x.text),
      h('b', { class: x.amount >= 0 ? 'plus' : 'minus' }, (x.amount >= 0 ? '+' : '') + x.amount))))
      : h('p', { class: 'rank' }, 'Nothing yet. Publish a work or write a review to get your first quills.'));
}

// ---------- page: reviews wanted ----------
async function reviewsPage() {
  const { data, error } = await db.from('work_stats').select('*').eq('wants_reviews', true)
    .order('n_comments', { ascending: true }).order('created_at', { ascending: false }).limit(50);
  if (error) { show(errorBox(error)); return; }
  const pay = (w) => (BOUNTIES.get(w.id) || { reward: 0 }).reward;
  data.sort((a, b) => pay(b) - pay(a)); // stable: inside one price, fewest comments first
  show(
    h('h2', {}, '✍ Reviews wanted'),
    h('p', { class: 'rank' }, 'These authors ask readers for honest reviews. Works marked pay quills for a review of 40+ characters, ' +
      'and the best pay comes first. Then the works with the fewest comments. ' +
      'To ask for reviews yourself, open your work: click “Ask for reviews” for free, or offer quills under “Pay for reviews”.'),
    data.length ? h('div', {}, ...data.map(workRow)) : h('p', { class: 'empty' }, 'Nobody asks for reviews right now.'));
}

// ---------- collections ----------
function coverColors(title) {
  let hash = 7;
  for (const ch of title || '') hash = (hash * 33 + ch.charCodeAt(0)) >>> 0;
  const hue = hash % 360;
  return `linear-gradient(160deg, hsl(${hue} 40% 42%), hsl(${(hue + 50) % 360} 45% 26%))`;
}

function collectionCover(c) {
  const n = c.collection_items && c.collection_items[0] ? c.collection_items[0].count : null;
  const cover = h('a', { class: 'cover', href: '#/collection/' + c.id },
    h('span', { class: 'cover-title' }, c.title),
    c.author ? h('span', { class: 'cover-author' }, c.author) : null);
  cover.style.background = coverColors(c.title);
  return h('div', { class: 'book' }, cover,
    h('a', { class: 'book-name', href: '#/collection/' + c.id }, c.title),
    n !== null ? h('span', { class: 'sub' }, plural(n, 'work')) : null);
}

async function collectionPage(id) {
  const { data: c, error } = await db.from('collections')
    .select('id, user_id, title, description, created_at, profiles(name), collection_items(position, works(id, title, genre))')
    .eq('id', id).maybeSingle();
  if (error) { show(errorBox(error)); return; }
  if (!c) { show(h('p', { class: 'empty' }, 'Collection not found.')); return; }
  const mine = me && me.id === c.user_id;
  const items = (c.collection_items || []).filter((i) => i.works).sort((a, b) => a.position - b.position);
  const author = c.profiles ? c.profiles.name : '';
  const cover = h('div', { class: 'cover big' }, h('span', { class: 'cover-title' }, c.title), h('span', { class: 'cover-author' }, author));
  cover.style.background = coverColors(c.title);
  show(
    h('a', { href: '#/author/' + c.user_id, class: 'rank' }, '← ' + author),
    h('div', { class: 'collection-head' },
      cover,
      h('div', {},
        h('div', { class: 'rank' }, 'Collection'),
        h('h2', { class: 'work-title' }, c.title),
        h('div', { class: 'chips' }, h('a', { href: '#/author/' + c.user_id }, h('b', {}, author)),
          h('span', {}, fmtDate(c.created_at)), h('span', {}, plural(items.length, 'work'))),
        c.description ? h('p', { style: 'white-space:pre-wrap' }, c.description) : null,
        mine ? h('div', { class: 'chips' },
          h('a', { href: '#/collection-edit/' + c.id }, '✎ Edit'),
          h('button', {
            class: 'linkbtn danger',
            onclick: async () => {
              if (!confirm(t('Delete this collection? The works themselves stay.'))) return;
              await db.from('collections').delete().eq('id', c.id);
              location.hash = '#/author/' + c.user_id;
            },
          }, '🗑 Delete')) : null)),
    h('h3', {}, 'Contents'),
    items.length
      ? h('ol', { class: 'toc' }, ...items.map((i) => h('li', {},
          h('a', { href: '#/work/' + i.works.id }, i.works.title), h('span', { class: 'rank' }, ' · ' + (GENRES[i.works.genre] || i.works.genre)))))
      : h('p', { class: 'rank' }, 'This collection is empty.'));
}

async function collectionEditPage(editId) {
  if (!me) { show(h('h2', {}, 'New collection'), needLogin('Sign in to make collections of your works.')); return; }
  let col = null;
  let chosen = [];
  if (editId) {
    const { data } = await db.from('collections').select('*, collection_items(work_id, position)').eq('id', editId).maybeSingle();
    if (!data || data.user_id !== me.id) { show(h('p', { class: 'empty' }, 'You can edit only your own collections.')); return; }
    col = data;
    chosen = (data.collection_items || []).sort((a, b) => a.position - b.position).map((i) => i.work_id);
  }
  const { data: myWorks } = await db.from('works').select('id, title, genre, created_at').eq('user_id', me.id).order('created_at', { ascending: true });
  if (!myWorks || !myWorks.length) {
    show(h('h2', {}, 'New collection'), h('p', { class: 'empty' }, 'Publish some works first, then gather them into a collection.'),
      h('div', { class: 'empty' }, h('a', { class: 'btn', href: '#/write' }, 'Publish a work')));
    return;
  }
  const title = h('input', { maxLength: 150, required: true, value: col ? col.title : '' });
  const desc = h('textarea', { maxLength: 2000, value: col && col.description ? col.description : '' });
  // Order = order of clicking; already chosen works keep their order
  const order = [...chosen];
  const numbers = {};
  const boxes = myWorks.map((w) => {
    const cb = h('input', { type: 'checkbox', checked: chosen.includes(w.id) });
    cb.style.width = 'auto';
    const num = h('b', { class: 'num' });
    numbers[w.id] = num;
    cb.onchange = () => {
      const i = order.indexOf(w.id);
      if (cb.checked && i < 0) order.push(w.id);
      if (!cb.checked && i >= 0) order.splice(i, 1);
      paint();
    };
    return h('label', { class: 'check' }, cb, num, h('span', {}, w.title, h('span', { class: 'rank' }, ' · ' + (GENRES[w.genre] || w.genre))));
  });
  function paint() { for (const [wid, el] of Object.entries(numbers)) { const i = order.indexOf(Number(wid)); el.textContent = i >= 0 ? (i + 1) + '.' : ''; } }
  paint();
  const msg = h('p', { class: 'msg' });
  const btn = h('button', { class: 'btn', type: 'submit' }, col ? 'Save collection' : 'Create collection');
  show(
    h('h2', {}, col ? 'Edit collection' : 'New collection'),
    h('form', {
      class: 'form',
      onsubmit: async (e) => {
        e.preventDefault();
        btn.disabled = true;
        const row = { title: title.value.trim(), description: desc.value.trim() || null };
        const res = col
          ? await db.from('collections').update(row).eq('id', col.id).select('id').single()
          : await db.from('collections').insert(row).select('id').single();
        if (res.error) { btn.disabled = false; setMsg(msg, res.error.message); return; }
        const cid = res.data.id;
        await db.from('collection_items').delete().eq('collection_id', cid);
        if (order.length) {
          const { error: e2 } = await db.from('collection_items').insert(order.map((wid, i) => ({ collection_id: cid, work_id: wid, position: i })));
          if (e2) { btn.disabled = false; setMsg(msg, e2.message); return; }
        }
        loadSidebars();
        location.hash = '#/collection/' + cid;
      },
    },
      h('label', {}, 'Title of the collection', title),
      h('label', {}, 'A few words about it (optional)', desc),
      h('div', { class: 'rank' }, 'Choose works. The order you click them in is the order in the book.'),
      h('div', { class: 'checklist' }, ...boxes),
      h('div', {}, btn),
      msg));
}

// ---------- page: my profile ----------
async function profilePage() {
  if (!me) { show(h('h2', {}, 'My profile'), needLogin('Sign in to edit your profile.')); return; }
  const { data: p } = await db.from('profiles').select('*').eq('id', me.id).maybeSingle();
  const name = h('input', { maxLength: 40, required: true, value: p ? p.name : '' });
  const year = h('input', { type: 'number', min: 1900, max: 2030, value: p && p.birth_year ? p.birth_year : '' });
  const city = h('input', { maxLength: 60, value: p && p.city ? p.city : '' });
  const bio = h('textarea', { maxLength: 2000, value: p && p.bio ? p.bio : '' });
  const pic = h('input', { type: 'url', placeholder: 'https://... (a link to a picture)', value: p && p.avatar_url ? p.avatar_url : '' });
  const notify = h('input', { type: 'checkbox', checked: p ? p.email_notify !== false : true });
  notify.style.width = 'auto';
  const preview = h('span', {}, avatar(p ? p.name : '?', null, p ? p.avatar_url : null));
  pic.oninput = () => preview.replaceChildren(avatar(name.value, null, /^https:\/\//.test(pic.value.trim()) ? pic.value.trim() : null));
  const msg = h('p', { class: 'msg' });
  show(
    h('h2', {}, 'My profile'),
    h('form', {
      class: 'form',
      onsubmit: async (e) => {
        e.preventDefault();
        const row = {
          id: me.id,
          name: name.value.trim(),
          birth_year: year.value ? Number(year.value) : null,
          city: city.value.trim() || null,
          bio: bio.value.trim() || null,
          avatar_url: pic.value.trim() || null,
          email_notify: notify.checked,
        };
        const { error } = await db.from('profiles').upsert(row);
        if (error) { setMsg(msg, error.message); return; }
        myProfile = row;
        drawAccount();
        location.hash = '#/author/' + me.id;
      },
    },
      h('label', {}, 'Name (shown to readers)', name),
      h('label', {}, 'Year of birth (optional)', year),
      h('label', {}, 'City (optional)', city),
      h('label', {}, 'About me', bio),
      h('label', {}, 'Avatar: a link to a picture (optional; empty = a letter)', h('div', { class: 'pic-row' }, preview, pic)),
      h('label', { class: 'check' }, notify, h('span', {}, '✉ Email me about comments on my work, replies and gifts')),
      h('div', {}, h('button', { class: 'btn', type: 'submit' }, 'Save')),
      msg));
}

// ---------- page: sign in / sign up ----------
function loginPage(mode) {
  if (me) { location.hash = '#/author/' + me.id; return; }
  const name = h('input', { placeholder: 'Your name (shown on your works)', maxLength: 40, required: mode === 'signup' });
  const email = h('input', { type: 'email', placeholder: 'Email', required: true });
  const pass = h('input', { type: 'password', placeholder: 'Password (at least 6 characters)', minLength: 6, required: true });
  const msg = h('p', { class: 'msg' });
  const btn = h('button', { class: 'btn', type: 'submit' }, mode === 'signup' ? 'Create account' : 'Sign in');
  show(
    h('div', { class: 'tabs' },
      h('a', { class: mode === 'login' ? 'active' : '', href: '#/login' }, 'Sign in'),
      h('a', { class: mode === 'signup' ? 'active' : '', href: '#/signup' }, 'Sign up')),
    h('form', {
      class: 'form',
      onsubmit: async (e) => {
        e.preventDefault();
        btn.disabled = true; setMsg(msg, '');
        if (mode === 'signup') {
          const { data, error } = await db.auth.signUp({
            email: email.value.trim(), password: pass.value,
            options: { data: { name: name.value.trim() }, emailRedirectTo: location.origin + location.pathname },
          });
          if (error) setMsg(msg, error.message);
          else if (!data.session) setMsg(msg, 'Almost done! Check your email and click the link to confirm.', true);
        } else {
          const { error } = await db.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
          if (error) setMsg(msg, error.message);
        }
        btn.disabled = false;
      },
    },
      mode === 'signup' ? name : null, email, pass, h('div', {}, btn), msg));
}

// ---------- page: about ----------
function aboutPage() {
  const qa = (q, a) => [h('h4', {}, q), h('p', {}, a)];
  show(
    h('h2', {}, 'FAQ & About'),
    h('div', { class: 'faq' },
      h('p', {}, 'Patyatya is a small literary club. Anyone can read. Members publish poems and stories, rate each other and leave comments.'),
      ...qa('How do I join?', 'Click “Sign up”, enter your name, email and a password, then click the link in the email we send you.'),
      ...qa('What are fame points?', 'Fame = all stars your works received + 1 point for every comment on your works + 3 points for every published work. The authors list is sorted by fame.'),
      ...qa('What is sympathy?', 'Sympathy is the average star score (1 to 5) of all ratings of your works.'),
      ...qa('Can I rate my own work?', 'No. You can rate only works of other authors, one rating per work. You can change your rating later.'),
      ...qa('What are contests?', 'Every month there is a new theme (see “Contests”). When you publish a work, tick “Submit to the contest of the month”. One entry per author per month. Readers vote with stars. The winner is found automatically when the month ends (Moscow time) and gets a 🏆 badge on the author page.'),
      ...qa('What is the review champion?', 'A second monthly contest: whoever writes the most reviews wins. Only comments of 40+ characters on works of other authors count.'),
      ...qa('What are topics?', 'A topic says what a work is about: love, nature, the city and so on. You can find all works on one topic in “Publications”.'),
      ...qa('How do I get reviews?', 'Open your work and click “Ask for reviews” (or tick the box when you publish). Your work appears in “Reviews wanted”, where readers look for works to comment on.'),
      ...qa('What is a collection?', 'A small book made of your works. On your author page click “+ New collection”, give it a title and choose works in the order you like.'),
      ...qa('What are quills 🪶?', 'The site’s own currency. You get +10 for a publication (up to 5 a day), +5 for a review of 40+ characters on another author’s work (up to 10 a day) and +100 for a contest win. If you delete your work or your review, its quills are taken back. Spend 30 quills to show your work in “Announcements” on the main page and in the header banner for 24 hours.'),
      ...qa('What is the commentator of the week?', 'Every week, from Monday to Sunday (Moscow time), we count the comments of 40+ characters on works of other authors. Replies count too. The member with the most comments gets 200 quills automatically when the week ends. If two members have the same number, the one who started earlier that week wins. See the current race on the “Contests” page.'),
      ...qa('Can I give quills to someone?', 'Yes. Open the member’s page and click “Give quills”. Choose the amount and add a few kind words if you like. The quills move at once, and the gift cannot be taken back. Only you and the receiver see the gift in your wallets.'),
      ...qa('Do I get quills for answering?', 'Yes. A reply of 20+ characters to another member gives +3 quills (up to 10 a day), also when you, the author, answer a reader under your own work. A long reply (40+ characters) on another author’s work counts as a review and gives +5 instead.'),
      ...qa('Will I know when someone answers me?', 'Yes. When someone comments on your work, replies to your comment or gives you quills, we send you an email (in English, Russian and Hebrew) within a minute. You can switch it off in “My profile”.'),
      ...qa('What is bouts-rimés?', 'A game with fixed rhymes. The main page shows the newest quatrain. Rate it with a smiley, then add your own version on the same rhymes, take random rhymes, or (for authors) add a new set of rhymes. Your version becomes the new one on the main page. All versions are in the feed, best rating first. Quills: +5 for a bouts-rimés, +3 for new rhymes, +100 for the best bouts-rimés of the week.'),
      ...qa('Can I pay for reviews?', 'Yes. Open your work and fill in “Pay for reviews”: how many quills for one review and how many reviews you want. The whole sum is frozen at once. Every reader who writes a review of 40+ characters gets the reward automatically, once per work. When the reviews are used up, the offer closes. You can cancel any time and get the unused quills back. If a reviewer deletes a paid review, the reward goes back to you.'),
      ...qa('Can I delete things?', 'Yes. You can edit or delete your works, and delete your comments. Authors can also delete comments under their own works.')));
}

// ---------- header, sidebars, banner ----------
function drawAccount() {
  const box = $('account');
  if (me) {
    const name = myProfile ? myProfile.name : me.email;
    const purse = h('a', { class: 'purse', href: '#/wallet', title: 'My quills' }, '🪶 …');
    box.replaceChildren(t('Hi, '), h('a', { href: '#/author/' + me.id }, h('b', {}, name)),
      h('span', { class: 'dot' }, '•'), purse,
      h('span', { class: 'dot' }, '•'),
      h('button', { class: 'linkbtn', onclick: () => db.auth.signOut() }, 'Sign out'));
    db.rpc('quill_balance', { uid: me.id }).then(({ data }) => { purse.textContent = '🪶 ' + (data ?? 0); });
  } else {
    box.replaceChildren(h('a', { href: '#/login' }, 'Sign in'), h('span', { class: 'dot' }, '•'), h('a', { href: '#/signup' }, 'Sign up'));
  }
}

async function loadSidebars() {
  if (!BOUNTIES.size) await refreshBounties();
  const [{ data: asks }, { data: cols }, { data: theme }] = await Promise.all([
    db.from('work_stats').select('id, title, author, n_comments').eq('wants_reviews', true).order('n_comments', { ascending: true }).limit(30),
    db.from('collections').select('id, title, profiles(name)').order('created_at', { ascending: false }).limit(4),
    db.from('contest_themes').select('title').eq('month', currentMonth()).maybeSingle(),
  ]);
  const pay = (w) => (BOUNTIES.get(w.id) || { reward: 0 }).reward;
  if (asks) asks.sort((a, b) => pay(b) - pay(a));
  $('side-asks').replaceChildren(...(asks && asks.length ? asks.slice(0, 4).map((w) =>
    h('li', {}, h('a', { href: '#/work/' + w.id }, w.title),
      h('span', { class: 'sub' }, w.author + ' · 💬 ' + w.n_comments + (pay(w) ? ' · ' + pay(w) + ' 🪶' : '')))) : [h('li', { class: 'sub' }, 'Nobody asks right now')]));
  $('side-cols').replaceChildren(...(cols && cols.length ? cols.map((c) =>
    h('li', {}, h('a', { href: '#/collection/' + c.id }, c.title), h('span', { class: 'sub' }, c.profiles ? c.profiles.name : ''))) : [h('li', { class: 'sub' }, 'No collections yet')]));
  if (theme) $('side-contest').textContent = t(theme.title);

  const [{ data: authors }, { data: read }, { data: comments }] = await Promise.all([
    db.from('profiles').select('id, name, created_at').order('created_at', { ascending: false }).limit(5),
    db.from('work_stats').select('id, title, author, views').order('views', { ascending: false }).limit(5),
    db.from('comments').select('id, content, work_id, profiles!comments_user_id_fkey(name), works!comments_work_id_fkey(title)').order('created_at', { ascending: false }).limit(5),
  ]);
  const none = (t) => [h('li', { class: 'sub' }, t)];
  $('side-authors').replaceChildren(...(authors && authors.length ? authors.map((a) =>
    h('li', {}, h('a', { href: '#/author/' + a.id }, a.name), h('span', { class: 'sub' }, t('joined {d}', { d: fmtDate(a.created_at) })))) : none('Nobody yet')));
  $('side-read').replaceChildren(...(read && read.length ? read.map((w) =>
    h('li', {}, h('a', { href: '#/work/' + w.id }, w.title), h('span', { class: 'sub' }, w.author + ' · 👁 ' + w.views))) : none('Nothing yet')));
  $('side-comments').replaceChildren(...(comments && comments.length ? comments.map((c) =>
    h('li', {},
      h('b', {}, (c.profiles ? c.profiles.name : '?') + ': '),
      h('span', {}, c.content.length > 70 ? c.content.slice(0, 70) + '…' : c.content),
      h('span', { class: 'sub' }, 'on ', h('a', { href: '#/work/' + c.work_id }, c.works ? c.works.title : 'a work')))) : none('No comments yet')));
}

let bannerTimer;
async function loadBanner() {
  // Paid announcements first; if there are none, the newest works
  const { data: ads } = await db.from('announcement_feed').select('id, title, author').order('ends_at', { ascending: false }).limit(10);
  const { data: fresh } = await db.from('work_stats').select('id, title, author').order('created_at', { ascending: false }).limit(5);
  const data = ads && ads.length ? ads : fresh;
  if (!data || !data.length) return;
  $('banner-label').textContent = t(ads && ads.length ? '📣 Announcement' : 'Publication');
  let i = 0;
  const draw = () => {
    const w = data[i % data.length];
    $('banner-text').textContent = w.author + ': ' + w.title;
    $('banner').onclick = () => { location.hash = '#/work/' + w.id; };
    i++;
  };
  draw();
  clearInterval(bannerTimer);
  bannerTimer = setInterval(draw, 6000);
}

// ---------- word hints in every text field ----------
// The pale "ghost" word of the bouts-rimés trainer, in all other text fields too (titles, texts, comments...).
// Always the small model (1 previous word), loaded only when someone types. Tab or → (← in Hebrew) takes it.
// The bouts-rimés forms (.burime-form) have their own hints, so they are skipped: never two ghosts on one line.
const AI_SKIP = new Set(['password', 'email', 'number', 'url', 'tel', 'date', 'checkbox', 'radio', 'file', 'hidden', 'submit', 'button', 'range', 'color']);
const AI_STYLE = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'wordSpacing', 'lineHeight', 'textAlign', 'textIndent',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
  'boxSizing', 'direction', 'tabSize', 'whiteSpace', 'overflowWrap', 'wordBreak'];
const aiGhost = h('div', { class: 'ai-ghost', 'aria-hidden': 'true', hidden: true });
document.body.append(aiGhost);
let aiEl = null, aiTail = '', aiPick = { text: null, word: null };
function textLang(s) { return /[\u0590-\u05FF]/.test(s) ? 'he' : /[а-яё]/i.test(s) ? 'ru' : /[a-z]/i.test(s) ? 'en' : LANG; }
function aiField(el) {
  return el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !AI_SKIP.has(el.type)))
    && !el.readOnly && !el.disabled && !el.closest('.burime-form, [data-nohint]');
}
function aiHide() { aiGhost.hidden = true; aiTail = ''; if (aiEl) aiEl.classList.remove('ai-empty'); }
async function aiUpdate(el) {
  aiEl = el;
  const v = el.value, area = el.tagName === 'TEXTAREA';
  // with the cursor at the very end (an empty field too: the hint shows as soon as the field gets the cursor),
  // and (one-line fields) when the text is not scrolled
  if (document.activeElement !== el || el.selectionStart !== v.length || el.selectionEnd !== v.length
      || (!area && el.scrollWidth > el.clientWidth)) { aiHide(); return; }
  const line = v.slice(v.lastIndexOf('\n') + 1);
  const m = await hintModel(textLang(v.slice(-300)), 1);
  if (aiEl !== el || el.value !== v || document.activeElement !== el) return;   // the text changed meanwhile
  if (!m) { aiHide(); return; }
  // Against loops ("the world of the world of..."): the last 10 words are not offered again,
  // and a new word is picked at random from the 3 best (50/30/20 %). The pick is kept while the text stays the same.
  const recent = new Set((v.toLowerCase().replace(/ё/g, 'е').match(/[\p{L}'-]+/gu) || []).slice(-10));
  const { words, prefix } = wordHints(m, line, 99, 6, new Set(), wordCount, 1);
  const fresh = words.filter((x) => !recent.has(x));
  const pool = (fresh.length ? fresh : words).slice(0, prefix ? 1 : 3);
  let w;
  if (aiPick.text === v && pool.includes(aiPick.word)) w = aiPick.word;
  else {
    const roll = Math.random();
    w = pool[roll < 0.5 || pool.length < 2 ? 0 : roll < 0.8 || pool.length < 3 ? 1 : 2];
    aiPick = { text: v, word: w };
  }
  if (!w) { aiHide(); return; }
  const before = prefix ? line.slice(0, line.length - prefix.length) : line;
  const cap = /^\s*$/.test(before) || /[.!?…]\s*$/.test(before);    // a capital letter at a line or sentence start
  const word = cap && !prefix ? w[0].toUpperCase() + w.slice(1) : w;
  aiTail = prefix ? word.slice(prefix.length) : (v === '' || /\s$/.test(v) ? '' : ' ') + word;
  if (el.maxLength > 0 && v.length + aiTail.length + 1 > el.maxLength) { aiHide(); return; }
  // the ghost lies exactly over the field: same font and padding; the typed text is invisible, only the tail shows
  const cs = getComputedStyle(el), r = el.getBoundingClientRect(), g = aiGhost.style;
  AI_STYLE.forEach((k) => { g[k] = cs[k]; });
  g.left = r.left + scrollX + 'px'; g.top = r.top + scrollY + 'px'; g.width = r.width + 'px'; g.height = r.height + 'px';
  g.overflowY = area && el.scrollHeight > el.clientHeight ? 'scroll' : 'hidden';
  aiGhost.classList.toggle('one-line', !area);
  const typed = h('span', { class: 'g-typed' }), tail = h('span', { class: 'g-tail' }), inner = h('span', {}, typed, tail);
  typed.textContent = v; tail.textContent = aiTail;    // raw text, not passed through the translator
  aiGhost.replaceChildren(inner);
  aiGhost.hidden = false;
  aiGhost.scrollTop = el.scrollTop;
  el.classList.toggle('ai-empty', v === '');   // the grey example text steps aside for the hint
}
document.addEventListener('focusin', (e) => { if (aiField(e.target)) aiUpdate(e.target); });
document.addEventListener('focusout', (e) => { if (e.target === aiEl) aiHide(); });
document.addEventListener('input', (e) => { if (aiField(e.target)) aiUpdate(e.target); });
document.addEventListener('click', (e) => { if (aiField(e.target)) aiUpdate(e.target); });
document.addEventListener('keyup', (e) => { if (aiField(e.target) && /^(Arrow|Home|End|Page)/.test(e.key)) aiUpdate(e.target); });
document.addEventListener('scroll', (e) => { if (e.target === aiEl) aiGhost.scrollTop = aiEl.scrollTop; }, true);
window.addEventListener('resize', aiHide);
document.addEventListener('keydown', (e) => {
  const el = e.target;
  if (el !== aiEl || !aiTail || aiGhost.hidden || el.selectionStart !== el.value.length) return;
  const forward = getComputedStyle(el).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  if ((e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey) || e.key === forward) {
    e.preventDefault();
    const n = el.value.length;
    el.setRangeText(aiTail + ' ', n, n, 'end');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
});

// ---------- intro ----------
const intro = $('intro');
if (sessionStorage.getItem('entered') || /access_token|error_description/.test(location.hash)) intro.classList.add('gone');
$('enter-btn').onclick = () => { sessionStorage.setItem('entered', '1'); intro.classList.add('gone'); };

// ---------- start ----------
let started = false;
let lastUserId;  // re-draw the page only when the signed-in user really changes
db.auth.onAuthStateChange((event, session) => {
  me = session ? session.user : null;
  const uid = me ? me.id : null;
  if (started && uid === lastUserId) return;  // e.g. token refresh or tab focus
  lastUserId = uid;
  // Do not await inside this callback (Supabase recommendation); load the profile afterwards.
  setTimeout(async () => {
    myProfile = null;
    if (me) {
      const { data } = await db.from('profiles').select('*').eq('id', me.id).maybeSingle();
      myProfile = data;
    }
    drawAccount();
    started = true;
    if (me && (/access_token/.test(location.hash) || /^#\/(login|signup)/.test(location.hash))) {
      location.hash = '#/author/' + me.id;
    } else {
      route();
    }
  }, 0);
});
loadSidebars();
loadBanner();
drawCreate();

// "✍ Write a poem" left of the banner: a menu of three languages, each opens the game
function drawCreate() {
  const menu = h('div', { class: 'create-menu', hidden: true },
    ...[['ru', 'Русский'], ['en', 'English'], ['he', 'עברית']].map(([l, name]) => {
      const b = h('button', { type: 'button', onclick: () => { menu.hidden = true; location.hash = '#/play/' + l; } });
      b.textContent = name;   // language names are not translated
      return b;
    }));
  const btn = h('button', { class: 'create-btn', type: 'button', onclick: () => { menu.hidden = !menu.hidden; } },
    h('small', {}, 'Bouts-rimés'), h('b', {}, '✍ Write a poem'));
  $('create').replaceChildren(btn, menu);
  document.addEventListener('click', (ev) => { if (!$('create').contains(ev.target)) menu.hidden = true; });
}