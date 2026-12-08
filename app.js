// Patyatya: a small literary club on GitHub Pages + Supabase.
// All user text is put on the page with textContent (never innerHTML), so nobody can inject code.

// Public project URL and publishable key. Both are meant to be public:
// the database rules (RLS) decide who may read, write and delete.
const SUPABASE_URL = 'https://twdbiqkuwovagpryannr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_fNV3sWNhvX86r2RxiLUhVQ_ax1tFuK7';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const GENRES = { poetry: 'Poetry', prose: 'Prose', essay: 'Essay', humor: 'Humor', other: 'Other' };
const PAGE_SIZE = 10;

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
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

function fmtDate(s) {
  return new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

function avatar(name, size) {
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
  return h('p', { class: 'msg' }, 'Something went wrong: ' + (error && error.message ? error.message : error));
}

function setMsg(el, text, ok) { el.textContent = text; el.classList.toggle('ok', !!ok); }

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
      (key === 'about' && page === 'about'));
  });
  try {
    if (!page) await authorsPage();
    else if (page === 'works') await worksPage(params);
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

  show(
    h('div', { class: 'tabs' },
      h('a', { class: 'active', href: '#/' }, 'Authors'),
      h('a', { href: '#/works' }, 'Publications')),
    h('div', { class: 'duo' },
      h('div', { class: 'box teal' }, h('h4', {}, 'Fresh publications'), fresh,
        h('a', { href: '#/works' }, h('b', {}, 'All publications →'))),
      h('div', { class: 'box plum' }, h('h4', {}, 'Readers’ sympathies'), liked,
        h('a', { href: '#/about' }, h('b', {}, 'How ratings work →')))),
    h('div', { class: 'toolbar' }, search, h('span', { class: 'rank' }, 'Sort:'), sort),
    list);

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
      h('p', { class: 'rank' }, plural(count, 'author') + ' in the list'),
      ...data.map((a, i) => authorRow(a, from + i + 1)),
      pager(count, authorsState.page, (p) => { authorsState.page = p; loadList(); }));
  }
  loadList();
}

function authorRow(a, place) {
  const meta = [a.birth_year ? 'born ' + a.birth_year : null, a.city].filter(Boolean).join(', ');
  const showSympathy = authorsState.sort === 'sympathy';
  return h('div', { class: 'author-row' },
    h('a', { href: '#/author/' + a.id }, avatar(a.name)),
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
  const list = h('div', {}, h('p', { class: 'empty' }, 'Loading...'));
  const search = h('input', { placeholder: 'Search by title', value: worksState.q });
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
      h('a', { class: genre ? '' : 'active', href: '#/works' }, 'All genres'),
      ...Object.entries(GENRES).map(([k, v]) => h('a', { class: genre === k ? 'active' : '', href: '#/works?genre=' + k }, v))),
    h('div', { class: 'toolbar' }, search, h('span', { class: 'rank' }, 'Sort:'), sort),
    list);

  async function loadList() {
    const from = (worksState.page - 1) * PAGE_SIZE;
    let q = db.from('work_stats').select('*', { count: 'exact' });
    if (genre) q = q.eq('genre', genre);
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

function workRow(w) {
  return h('div', { class: 'work-row' },
    h('a', { class: 'title', href: '#/work/' + w.id }, w.title),
    h('div', { class: 'chips' },
      h('a', { href: '#/author/' + w.user_id }, w.author),
      h('span', { class: 'genre' }, GENRES[w.genre] || w.genre),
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
    db.from('works').select('id, user_id, title, genre, content, views, created_at, profiles!works_user_id_fkey(name)').eq('id', id).maybeSingle(),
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
  else if (mine) rateBox.append(h('span', { class: 'rank' }, 'You cannot rate your own work'));
  else {
    const { data: myRate } = await db.from('ratings').select('score').eq('work_id', id).eq('user_id', me.id).maybeSingle();
    const stars = h('span', { class: 'stars' });
    const rateMsg = h('span', { class: 'msg ok' });
    let current = myRate ? myRate.score : 0;
    const paint = (n) => [...stars.children].forEach((b, i) => b.classList.toggle('on', i < n));
    for (let i = 1; i <= 5; i++) {
      stars.append(h('button', {
        title: i + ' of 5',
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
  const tools = mine ? h('div', { class: 'chips' },
    h('a', { href: '#/edit/' + id }, '✎ Edit'),
    h('button', {
      class: 'linkbtn danger',
      onclick: async () => {
        if (!confirm('Delete this work forever? Its comments and ratings will be deleted too.')) return;
        const { error: e } = await db.from('works').delete().eq('id', id);
        if (e) alert(e.message); else location.hash = '#/author/' + me.id;
      },
    }, '🗑 Delete')) : null;

  // Comments
  const commentsBox = h('div', {});
  async function loadComments() {
    const { data, error: e } = await db.from('comments')
      .select('id, user_id, content, created_at, profiles!comments_user_id_fkey(name)').eq('work_id', id).order('created_at', { ascending: true });
    if (e) { commentsBox.replaceChildren(errorBox(e)); return; }
    if (!data.length) { commentsBox.replaceChildren(h('p', { class: 'rank' }, 'No comments yet. Be the first!')); return; }
    commentsBox.replaceChildren(...data.map((c) => {
      const name = c.profiles ? c.profiles.name : 'unknown';
      const canDelete = me && (me.id === c.user_id || mine);
      return h('div', { class: 'comment' },
        avatar(name, 'tiny'),
        h('div', {},
          h('div', { class: 'head' }, h('a', { href: '#/author/' + c.user_id }, name), ' · ' + fmtDate(c.created_at),
            canDelete ? h('button', {
              class: 'linkbtn danger', style: 'margin-left:8px',
              onclick: async () => { await db.from('comments').delete().eq('id', c.id); loadComments(); loadSidebars(); },
            }, 'delete') : null),
          h('p', {}, c.content)));
    }));
  }

  let commentForm;
  if (me) {
    const ta = h('textarea', { placeholder: 'Write a comment...', maxLength: 3000, required: true });
    const msg = h('p', { class: 'msg' });
    const btn = h('button', { class: 'btn teal', type: 'submit' }, 'Send comment');
    commentForm = h('form', {
      class: 'form',
      onsubmit: async (e) => {
        e.preventDefault();
        const content = ta.value.trim();
        if (!content) return;
        btn.disabled = true;
        const { error: err } = await db.from('comments').insert({ work_id: id, content });
        btn.disabled = false;
        if (err) { setMsg(msg, err.message); return; }
        ta.value = ''; setMsg(msg, '');
        loadComments(); loadSidebars();
      },
    }, ta, h('div', {}, btn), msg);
  } else {
    commentForm = h('p', { class: 'rank' }, h('a', { href: '#/login' }, 'Sign in'), ' to leave a comment.');
  }

  show(
    h('a', { href: '#/works', class: 'rank' }, '← All publications'),
    h('h2', { class: 'work-title' }, w.title),
    h('div', { class: 'chips' },
      h('a', { href: '#/author/' + w.user_id }, h('b', {}, authorName)),
      h('span', { class: 'genre' }, GENRES[w.genre] || w.genre),
      h('span', {}, fmtDate(w.created_at)),
      h('span', {}, '👁 ' + plural(w.views, 'read'))),
    tools,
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
  const { data: works } = await db.from('work_stats').select('*').eq('user_id', id).order('created_at', { ascending: false });
  const mine = me && me.id === id;
  const meta = [a.birth_year ? 'born ' + a.birth_year : null, a.city, 'member since ' + fmtDate(a.created_at)].filter(Boolean).join(' · ');

  show(
    h('div', { class: 'author-head' },
      avatar(a.name, 'big'),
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
          h('a', { class: 'btn small teal', href: '#/write' }, '+ New work')) : null)),
    a.bio ? h('p', { style: 'white-space:pre-wrap' }, a.bio) : (mine ? h('p', { class: 'rank' }, 'Tell readers about yourself: click “Edit my profile”.') : null),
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
  const title = h('input', { maxLength: 150, required: true, value: work ? work.title : '' });
  const genre = h('select', {}, ...Object.entries(GENRES).map(([k, v]) => h('option', { value: k }, v)));
  genre.value = work ? work.genre : 'poetry';
  const content = h('textarea', { class: 'big', maxLength: 100000, required: true, value: work ? work.content : '' });
  const msg = h('p', { class: 'msg' });
  const btn = h('button', { class: 'btn', type: 'submit' }, work ? 'Save changes' : 'Publish');

  show(
    h('h2', {}, work ? 'Edit work' : 'Publish a work'),
    h('form', {
      class: 'form',
      onsubmit: async (e) => {
        e.preventDefault();
        btn.disabled = true;
        const row = { title: title.value.trim(), genre: genre.value, content: content.value.replace(/\s+$/, '') };
        const res = work
          ? await db.from('works').update(row).eq('id', work.id).select('id').single()
          : await db.from('works').insert(row).select('id').single();
        btn.disabled = false;
        if (res.error) { setMsg(msg, res.error.message); return; }
        loadSidebars();
        location.hash = '#/work/' + res.data.id;
      },
    },
      h('label', {}, 'Title', title),
      h('label', {}, 'Genre', genre),
      h('label', {}, 'Text', content),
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
      ...qa('Can I delete things?', 'Yes. You can edit or delete your works, and delete your comments. Authors can also delete comments under their own works.')));
}

// ---------- header, sidebars, banner ----------
function drawAccount() {
  const box = $('account');
  if (me) {
    const name = myProfile ? myProfile.name : me.email;
    box.replaceChildren('Hi, ', h('a', { href: '#/author/' + me.id }, h('b', {}, name)),
      h('span', { class: 'dot' }, '•'),
      h('button', { class: 'linkbtn', onclick: () => db.auth.signOut() }, 'Sign out'));
  } else {
    box.replaceChildren(h('a', { href: '#/login' }, 'Sign in'), h('span', { class: 'dot' }, '•'), h('a', { href: '#/signup' }, 'Sign up'));
  }
}

async function loadSidebars() {
  const [{ data: authors }, { data: read }, { data: comments }] = await Promise.all([
    db.from('profiles').select('id, name, created_at').order('created_at', { ascending: false }).limit(5),
    db.from('work_stats').select('id, title, author, views').order('views', { ascending: false }).limit(5),
    db.from('comments').select('id, content, work_id, profiles!comments_user_id_fkey(name), works!comments_work_id_fkey(title)').order('created_at', { ascending: false }).limit(5),
  ]);
  const none = (t) => [h('li', { class: 'sub' }, t)];
  $('side-authors').replaceChildren(...(authors && authors.length ? authors.map((a) =>
    h('li', {}, h('a', { href: '#/author/' + a.id }, a.name), h('span', { class: 'sub' }, 'joined ' + fmtDate(a.created_at)))) : none('Nobody yet')));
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
  const { data } = await db.from('work_stats').select('id, title, author').order('created_at', { ascending: false }).limit(5);
  if (!data || !data.length) return;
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
