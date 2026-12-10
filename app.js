/* Sellit app
   A single-page prototype. Pages are addressed by the URL hash (#/item/s3),
   so the browser's back button, refresh and shared links all work.
   Data is saved in this browser only (localStorage). */
(() => {
'use strict';

/* ---------- Helpers ---------- */
const $ = (s, root = document) => root.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => { const v = Number(n) || 0; return '$' + (v % 1 ? v.toFixed(2) : v.toFixed(0)); };
const store = {
  get(k, d) { try { const v = localStorage.getItem('sellit_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('sellit_' + k, JSON.stringify(v)); return true; } catch { return false; } }
};
const svg = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
const ICON = {
  heart: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
  bag: svg('<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
  home: svg('<path d="M4 11 12 4l8 7v9H4z"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 'style="stroke-width:2.6"'),
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  back: svg('<path d="M15 6l-6 6 6 6"/>')
};

/* ---------- Sample data ---------- */
const CATS = ['All', 'Women', 'Men', 'Vintage', 'Streetwear', 'Shoes', 'Accessories'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'UK 6', 'UK 8', 'UK 9', 'UK 10', 'One size'];
const CONDITIONS = ['Brand new', 'Like new', 'Good', 'Fair'];
const BG = ['#d9efe9', '#fdebc4', '#f6d9d2', '#d7ecdc', '#d3e6f2', '#f3e7d3', '#f1d8e2', '#e2efd9', '#d9e2f4'];
const KIND_CAT = { Women: 'dress', Men: 'tee', Vintage: 'jacket', Streetwear: 'hoodie', Shoes: 'shoe', Accessories: 'bag' };

function art(kind, bg, c) {
  const k = '#1b1a18', h = 'rgba(255,255,255,.28)', s = 'rgba(0,0,0,.14)';
  const hook = y => `<path d="M120 ${y}V${y - 12}c0-5 7-5 7-10s-7-6-9-1" fill="none" stroke="#7a5230" stroke-width="3" stroke-linecap="round"/>`;
  const g = {
    tee: `${hook(40)}<path d="M70 52l30-14h40l30 14 26 34-24 14-12-14v108H80V86L68 100 44 86z" fill="${c}"/><path d="M100 38c4 12 36 12 40 0" fill="none" stroke="${s}" stroke-width="6"/><path d="M80 120h20v88H80z" fill="${h}"/>`,
    hoodie: `${hook(44)}<path d="M66 60l28-18h52l28 18 22 70-24 6-10-40v118H78V96l-10 40-24-6z" fill="${c}"/><path d="M96 42c0 26 48 26 48 0" fill="${s}"/><rect x="96" y="150" width="48" height="26" rx="6" fill="${s}"/><path d="M112 72v34M128 72v34" stroke="#fff" stroke-width="3"/>`,
    jeans: `<path d="M80 34h80l10 186h-36l-14-130-14 130H70z" fill="${c}"/><path d="M80 34h80v14H80z" fill="${s}"/><path d="M120 48v40" stroke="${s}" stroke-width="3"/><path d="M84 54c8 10 22 10 26 0M130 54c4 10 18 10 26 0" fill="none" stroke="#f2c14e" stroke-width="2"/><path d="M78 60h16v150H74z" fill="${h}"/>`,
    dress: `${hook(32)}<path d="M104 30h32l-4 40 10 0 38 150H60L98 70h10z" fill="${c}"/><path d="M98 70h44l-6 14h-32z" fill="${s}"/><path d="M98 84 66 220h22l26-136z" fill="${h}"/><path d="M104 30v-8M136 30v-8" stroke="${c}" stroke-width="4"/>`,
    jacket: `${hook(40)}<path d="M72 50l34-12 14 20 14-20 34 12 24 140-26 4-8-90v118H80V104l-8 90-26-4z" fill="${c}"/><path d="M106 38l14 20 14-20 6 30-20 40-20-40z" fill="${s}"/><path d="M120 108v104" stroke="${k}" stroke-width="2" opacity=".4"/><circle cx="112" cy="130" r="3" fill="${k}"/><circle cx="112" cy="160" r="3" fill="${k}"/><path d="M82 140h26v16H82z" fill="${s}"/>`,
    shoe: `<path d="M44 150c0-30 12-62 12-62h46c4 20 20 28 50 36s52 18 52 36v6H44z" fill="${c}"/><path d="M40 166h168v16H40z" fill="${k}"/><path d="M40 166h168v5H40z" fill="#fff" opacity=".7"/><path d="M104 104l12-8M112 116l14-8M122 126l14-8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M56 88h46v10H56z" fill="${s}"/>`,
    bag: `<path d="M90 92c0-40 60-40 60 0" fill="none" stroke="${k}" stroke-width="7"/><path d="M62 92h116l-8 112H70z" fill="${c}"/><path d="M62 92h116v20H62z" fill="${s}"/><rect x="108" y="118" width="24" height="14" rx="3" fill="#f2c14e"/><path d="M70 112h18l-6 92H70z" fill="${h}"/>`,
    cap: `<path d="M60 140c0-50 30-76 60-76s60 26 60 76z" fill="${c}"/><path d="M150 140h54c4 0 4 12-2 14l-52 6z" fill="${c}"/><path d="M150 140h54c4 0 4 12-2 14l-52 6z" fill="${s}"/><circle cx="120" cy="66" r="6" fill="${k}"/><path d="M120 66v74M90 74c-10 20-12 44-12 66" stroke="${s}" stroke-width="3" fill="none"/><path d="M70 120c6-30 22-44 40-50" stroke="${h}" stroke-width="10" fill="none" stroke-linecap="round"/>`
  }[kind] || '';
  return `<svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="240" height="240" fill="${bg}"/><rect width="240" height="240" fill="url(#glow)"/><ellipse cx="120" cy="226" rx="84" ry="7" fill="#3c2814" opacity=".12"/>${g}</svg>`;
}

const SELLERS = [
  { h: 'maya.thrifts', n: 'Maya R.', c: '#c2410c', loc: 'Brooklyn, NY', bio: '90s and Y2K finds. Ships in 2 days.', r: 4.9, rev: 212, sold: 340, fol: 5120 },
  { h: 'oldsoulvintage', n: 'Omar K.', c: '#0f766e', loc: 'Austin, TX', bio: 'Workwear, denim, real vintage only.', r: 4.8, rev: 98, sold: 156, fol: 2210 },
  { h: 'lenas.closet', n: 'Lena P.', c: '#be185d', loc: 'Denver, CO', bio: 'Clearing out my wardrobe, mostly size S.', r: 5, rev: 41, sold: 63, fol: 640 },
  { h: 'jun.streetwear', n: 'Jun T.', c: '#1d4ed8', loc: 'Seattle, WA', bio: 'Streetwear and sneakers. Offers welcome.', r: 4.7, rev: 150, sold: 278, fol: 3890 },
  { h: 'priya.picks', n: 'Priya S.', c: '#a16207', loc: 'Chicago, IL', bio: 'Dresses, bags and pretty things.', r: 4.9, rev: 77, sold: 120, fol: 1470 },
  { h: 'tomsrack', n: 'Tom W.', c: '#15803d', loc: 'Portland, OR', bio: 'Outdoor gear and fleeces.', r: 4.6, rev: 33, sold: 52, fol: 410 }
];
const RAW = [
  ['Washed black band tee', 'Vintage', 'tee', 'Gildan', 'M', 28, 0, 'Good', 'maya.thrifts', '#3a3a3a', 1],
  ['Corduroy trucker jacket', 'Vintage', 'jacket', 'Levi’s', 'L', 74, 90, 'Good', 'oldsoulvintage', '#b5713a', 3],
  ['Floral slip midi dress', 'Women', 'dress', 'Reformation', 'S', 58, 0, 'Like new', 'lenas.closet', '#c75b7a', 4],
  ['Oversized grey hoodie', 'Streetwear', 'hoodie', 'Champion', 'XL', 40, 0, 'Good', 'jun.streetwear', '#8f9399', 0],
  ['Leather shoulder bag', 'Accessories', 'bag', 'Coach', 'One size', 95, 120, 'Good', 'priya.picks', '#7a3e2b', 2],
  ['Retro court sneakers', 'Shoes', 'shoe', 'Adidas', 'UK 9', 55, 0, 'Like new', 'jun.streetwear', '#f4f1ea', 5],
  ['Straight leg light jeans', 'Women', 'jeans', 'Levi’s', 'S', 45, 0, 'Good', 'maya.thrifts', '#7fa3c9', 6],
  ['Embroidered dad cap', 'Accessories', 'cap', 'Nike', 'One size', 18, 0, 'Like new', 'tomsrack', '#2f5d3a', 7],
  ['Sage linen tee', 'Men', 'tee', 'Uniqlo', 'L', 22, 0, 'Like new', 'tomsrack', '#9bb59a', 8],
  ['Chore jacket, faded navy', 'Men', 'jacket', 'Carhartt', 'M', 88, 0, 'Fair', 'oldsoulvintage', '#2e3f66', 0],
  ['Black satin mini dress', 'Women', 'dress', 'Zara', 'XS', 26, 35, 'Like new', 'priya.picks', '#1f1f24', 2],
  ['Purple zip hoodie', 'Streetwear', 'hoodie', 'Stüssy', 'M', 62, 0, 'Good', 'jun.streetwear', '#6d4bb0', 3],
  ['Chunky white trainers', 'Shoes', 'shoe', 'New Balance', 'UK 6', 48, 0, 'Good', 'lenas.closet', '#ecebe4', 1],
  ['Baggy dark denim', 'Men', 'jeans', 'Carhartt', 'L', 50, 0, 'Good', 'oldsoulvintage', '#2f3c56', 4],
  ['Mini tote, mustard', 'Accessories', 'bag', 'Vintage', 'One size', 30, 0, 'Fair', 'maya.thrifts', '#d29b2a', 5],
  ['Faded red tee', 'Vintage', 'tee', 'Fruit of the Loom', 'S', 20, 0, 'Fair', 'maya.thrifts', '#b9473b', 6]
];
const LIKES = [12, 40, 23, 8, 61, 34, 19, 5, 9, 47, 15, 28, 11, 30, 7, 14];
const SEED = RAW.map((r, i) => ({
  id: 's' + (i + 1), title: r[0], cat: r[1], kind: r[2], brand: r[3], size: r[4], price: r[5], was: r[6], cond: r[7],
  seller: r[8], col: r[9], bg: r[10], likes: LIKES[i], days: i,
  desc: 'Great condition for its age. Measurements on request. Smoke-free home, posted within 2 days.'
}));

/* ---------- State ---------- */
const S = {
  users: store.get('users', [{ n: 'Demo User', h: 'demo', email: 'demo@sellit.test', pass: 'demo123', bio: 'Just here for the vintage.', c: '#0f766e' }]),
  me: store.get('me', null),
  own: store.get('own', []),
  liked: store.get('liked', ['s3', 's5']),
  follow: store.get('follow', ['maya.thrifts']),
  bag: store.get('bag', []),
  threads: store.get('threads', {}),
  soldIds: store.get('sold', []),
  orders: store.get('orders', []),
  q: '', cat: 'All', size: '', sort: 'new', max: '',
  ptab: 'shop', draftImg: '', after: null, depth: 0
};
let storageWarned = false;
function save() {
  let ok = true;
  for (const k of ['users', 'me', 'own', 'liked', 'follow', 'bag', 'threads', 'orders']) ok = store.set(k, S[k]) && ok;
  ok = store.set('sold', S.soldIds) && ok;
  if (!ok && !storageWarned) { storageWarned = true; toast('Your browser storage is full, so recent changes may not be kept.'); }
}

const items = () => [...S.own, ...SEED];
const item = id => items().find(x => x.id === id);
const seller = h => {
  const s = SELLERS.find(s => s.h === h);
  if (s) return s;
  const u = S.users.find(u => u.h === h);
  return { h, n: u ? u.n : h, c: u?.c || '#556070', loc: '', bio: u?.bio || '', r: 0, rev: 0, sold: 0, fol: 0 };
};
const isSold = id => S.soldIds.includes(id);
const likes = x => x.likes + (S.liked.includes(x.id) ? 1 : 0);
const unread = () => Object.values(S.threads).filter(t => t.unread).length;
const bagItems = () => S.bag.map(item).filter(x => x && !isSold(x.id));
const firstName = () => (S.me?.n || '').split(' ')[0];

/* ---------- Small UI pieces ---------- */
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 2600);
}
const av = (s, style = '') => `<span class="av" style="background:${esc(s.c)};${style}" aria-hidden="true">${esc((s.n || s.h || '?')[0].toUpperCase())}</span>`;
const stars = r => r
  ? `<span class="stars" aria-label="Rated ${r} out of 5">${'★'.repeat(Math.round(r))}${'☆'.repeat(5 - Math.round(r))}</span>`
  : '<span class="muted small">New seller</span>';
const pic = x => x.img ? `<img src="${esc(x.img)}" alt="">` : art(x.kind, BG[x.bg % BG.length], x.col);
const tag = (x, cls = '') => `<span class="tag ${cls}">${x.was ? `<s aria-label="was ${money(x.was)}">${money(x.was)}</s>` : ''}<span>${money(x.price)}</span></span>`;
const likeBtn = x => {
  const on = S.liked.includes(x.id);
  return `<button type="button" class="like" data-action="like" data-id="${esc(x.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove from likes' : 'Save to likes'}: ${esc(x.title)}">${ICON.heart}</button>`;
};
const card = x => `<li class="card${isSold(x.id) ? ' is-sold' : ''}">
  <div class="media">${pic(x)}${tag(x)}${likeBtn(x)}</div>
  <h3><a href="#/item/${encodeURIComponent(x.id)}">${esc(x.title)}</a></h3>
  <p class="meta">${esc(x.brand)}, size ${esc(x.size)}</p>
</li>`;
const grid = (list, emptyTitle = 'No items match', emptyText = 'Try another size, price or search word.', emptyAction = '') =>
  list.length
    ? `<ul class="grid">${list.map(card).join('')}</ul>`
    : `<div class="empty"><h3>${emptyTitle}</h3><p>${emptyText}</p>${emptyAction}</div>`;

/* ---------- Routing ---------- */
const VIEWS = ['home', 'search', 'item', 'shop', 'sell', 'bag', 'inbox', 'me', 'likes', 'login'];
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const view = VIEWS.includes(parts[0]) ? parts[0] : 'home';
  return { view, arg: decodeURIComponent(parts[1] || '') };
}
function nav(path) {
  if (location.hash === path) render(true);
  else location.hash = path;
}
function need(after) {
  if (S.me) return true;
  S.after = after || location.hash || '#/';
  nav('#/login');
  toast('Log in to continue');
  return false;
}

/* ---------- Header, categories, tab bar ---------- */
function chrome(r) {
  const u = unread(), b = bagItems().length;
  const inbox = $('#inboxLink'), bag = $('#bagLink'), likesLink = $('.actions [data-nav="likes"]');
  likesLink.innerHTML = ICON.heart;
  inbox.innerHTML = ICON.chat + (u ? `<span class="badge">${u}</span>` : '');
  inbox.setAttribute('aria-label', u ? `Messages, ${u} unread` : 'Messages');
  bag.innerHTML = ICON.bag + (b ? `<span class="badge">${b}</span>` : '');
  bag.setAttribute('aria-label', b ? `Bag, ${b} item${b === 1 ? '' : 's'}` : 'Bag');
  for (const a of document.querySelectorAll('.actions [data-nav]')) a.dataset.nav === r.view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');

  $('#acct').innerHTML = S.me
    ? `<a class="acct-btn hide-sm" href="#/me" aria-label="Your profile">${av({ n: S.me.n, c: S.me.c && S.me.c !== '#172033' ? S.me.c : '#0f766e' }, 'width:34px;height:34px;font-size:.875rem')}</a>`
    : `<a class="btn btn-line acct-login" href="#/login">Log in</a>`;

  const catOn = ['home', 'search'].includes(r.view);
  $('#cats').innerHTML = CATS.map(c =>
    `<button type="button" class="chip" data-action="cat" data-cat="${c}" aria-pressed="${catOn && c === S.cat}">${c}</button>`).join('');

  const tabs = [['home', '#/', 'Home', ICON.home], ['search', '#/search', 'Search', ICON.search],
    ['sell', '#/sell', 'Sell', `<span class="plus">${ICON.plus}</span>`], ['inbox', '#/inbox', 'Inbox', ICON.chat],
    [S.me ? 'me' : 'login', S.me ? '#/me' : '#/login', 'Profile', ICON.user]];
  $('#tabbar').innerHTML = tabs.map(([v, href, label, icon]) =>
    `<a href="${href}"${r.view === v ? ' aria-current="page"' : ''}>${icon}<span>${label}</span>${v === 'inbox' && u ? `<span class="badge" aria-label="${u} unread">${u}</span>` : ''}</a>`).join('');
}

/* ---------- Filtering ---------- */
function filtered() {
  const q = S.q.toLowerCase();
  const list = items().filter(x =>
    (S.cat === 'All' || x.cat === S.cat) &&
    (!S.size || x.size === S.size) &&
    (!S.max || x.price <= +S.max) &&
    (!q || [x.title, x.brand, x.cat, x.size, x.cond].join(' ').toLowerCase().includes(q)));
  if (S.sort === 'low') list.sort((a, b) => a.price - b.price);
  else if (S.sort === 'high') list.sort((a, b) => b.price - a.price);
  else if (S.sort === 'pop') list.sort((a, b) => likes(b) - likes(a));
  // Sold items go last so buyers see what they can still get.
  return list.sort((a, b) => isSold(a.id) - isSold(b.id));
}

/* ---------- Views ---------- */
function profHead(s, count, actions) {
  const fol = s.fol + (S.follow.includes(s.h) ? 1 : 0);
  return `<section class="prof">${av(s)}
    <div><h1>@${esc(s.h)}</h1><p class="small" style="margin-top:4px">${stars(s.r)} <span class="muted">${s.rev ? s.rev + ' reviews' : ''}${s.loc ? ', ' + esc(s.loc) : ''}</span></p></div>
    <div class="prof-body">
      <ul class="stats"><li><b>${count}</b><span>listings</span></li><li><b>${s.sold}</b><span>sold</span></li><li><b>${fol.toLocaleString()}</b><span>followers</span></li></ul>
      ${s.bio ? `<p>${esc(s.bio)}</p>` : ''}
      <div class="prof-actions">${actions}</div>
    </div></section>`;
}

const V = {
  home() {
    const list = filtered();
    if (S.cat !== 'All' || S.q) {
      return `<div class="page-head"><div><h1>${esc(S.cat === 'All' ? 'All items' : S.cat)}</h1><p class="muted">${list.length} item${list.length === 1 ? '' : 's'}</p></div>
        <a class="btn btn-line" href="#/search">Filter and sort</a></div>${grid(list)}`;
    }
    const picks = ['s3', 's2', 's6'].map(item);
    return `<section class="hero" aria-labelledby="hero-title">
      <div>
        <h1 id="hero-title">${S.me ? `Welcome back, ${esc(firstName())}.` : 'Sell it fast. Buy it pre-loved.'}</h1>
        <p class="lede">Clothes from real closets. List an item in a minute, take offers, and chat with buyers before you ship.</p>
        <div class="hero-cta">
          <a class="btn btn-ink btn-lg" href="#/search">Shop all items</a>
          <a class="btn btn-line btn-lg" href="#/sell">List an item</a>
        </div>
        <ul class="perks">
          <li>${ICON.check}Free to list</li>
          <li>${ICON.check}Make offers on anything</li>
          <li>${ICON.check}Message sellers first</li>
        </ul>
      </div>
      <div class="hero-tags">${picks.map(x => `<a class="hero-tag" href="#/item/${x.id}" aria-label="${esc(x.title)}, ${money(x.price)}"><div class="media" style="position:relative">${pic(x)}${tag(x)}</div></a>`).join('')}</div>
    </section>

    <section class="sec" aria-labelledby="sellers-title">
      <div class="sec-head"><h2 id="sellers-title">Top sellers</h2></div>
      <ul class="sellers">${SELLERS.map(s => `<li><a class="seller" href="#/shop/${encodeURIComponent(s.h)}">${av(s)}<span class="seller-name">@${esc(s.h)}</span><span class="seller-rate">★ ${s.r} (${s.rev})</span></a></li>`).join('')}</ul>
    </section>

    <section class="sec" aria-labelledby="new-title">
      <div class="sec-head"><h2 id="new-title">New listings</h2><a href="#/search">Filter and sort</a></div>
      ${grid(list)}
    </section>`;
  },

  search() {
    const active = S.size || S.max || S.q || S.cat !== 'All';
    return `<div class="page-head"><h1>${S.q ? `Results for “${esc(S.q)}”` : 'Shop all items'}</h1></div>
      <div class="filters">
        <div class="field"><label for="fsize">Size</label><select id="fsize"><option value="">Any size</option>${SIZES.map(s => `<option${s === S.size ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
        <div class="field"><label for="fmax">Price</label><select id="fmax"><option value="">Any price</option>${[25, 50, 75, 100].map(p => `<option value="${p}"${String(p) === S.max ? ' selected' : ''}>Under $${p}</option>`).join('')}</select></div>
        <div class="field"><label for="fsort">Sort by</label><select id="fsort">${[['new', 'Newest'], ['pop', 'Most liked'], ['low', 'Price, low to high'], ['high', 'Price, high to low']].map(([v, t]) => `<option value="${v}"${v === S.sort ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
        ${active ? '<button type="button" class="btn btn-line" data-action="clear">Clear filters</button>' : ''}
      </div>
      <div id="results">${results()}</div>`;
  },

  item(id) {
    const x = item(id);
    if (!x) return `<div class="empty"><h1 style="font-size:1.5rem">This item isn’t available</h1><p>It may have been deleted by the seller.</p><a class="btn btn-ink" href="#/">Back to shopping</a></div>`;
    const s = seller(x.seller), mine = S.me && x.seller === S.me.h, sold = isSold(x.id), inBag = S.bag.includes(x.id);
    const when = x.days === 0 ? 'today' : x.days === 1 ? 'yesterday' : x.days + ' days ago';
    const actions = mine
      ? `<p class="notice">This is your listing.</p><button type="button" class="btn btn-line btn-block" data-action="delete" data-id="${esc(x.id)}" style="margin-top:10px">Delete listing</button>`
      : sold
        ? `<p class="notice">This item has sold.</p>`
        : `<div class="buy-actions">
            <button type="button" class="btn btn-go btn-lg" data-action="buy" data-id="${esc(x.id)}">Buy now</button>
            <button type="button" class="btn btn-line" data-action="addbag" data-id="${esc(x.id)}"${inBag ? ' disabled' : ''}>${inBag ? 'In your bag' : 'Add to bag'}</button>
            <button type="button" class="btn btn-line" data-action="offer" data-id="${esc(x.id)}">Make an offer</button>
          </div>`;
    const more = items().filter(y => y.seller === s.h && y.id !== x.id).slice(0, 4);
    return `<button type="button" class="back" data-action="back">${ICON.back}Back</button>
      <div class="detail">
        <div class="media${sold ? ' is-sold' : ''}">${pic(x)}${likeBtn(x)}</div>
        <div class="buybox">
          <p class="brand">${esc(x.brand)}</p>
          <h1>${esc(x.title)}</h1>
          ${sold ? '' : tag(x, 'tag-lg')}
          <ul class="facts"><li><span>Size</span>${esc(x.size)}</li><li><span>Condition</span>${esc(x.cond)}</li><li><span>Likes</span>${likes(x)}</li></ul>
          ${actions}
          <div class="who">
            <a href="#/shop/${encodeURIComponent(s.h)}" aria-hidden="true" tabindex="-1">${av(s)}</a>
            <div><a href="#/shop/${encodeURIComponent(s.h)}">@${esc(s.h)}</a><p class="small">${stars(s.r)} <span class="muted">${s.rev ? `(${s.rev})` : ''}</span></p></div>
            ${mine ? '' : `<button type="button" class="btn btn-line" data-action="message" data-id="${esc(x.id)}">Message</button>`}
          </div>
          <h2 style="font-size:1.125rem;margin:24px 0 8px">Description</h2>
          <p class="desc">${esc(x.desc || 'No description.')}</p>
          <p class="listed">Listed ${when} in ${esc(x.cat)}</p>
        </div>
      </div>
      ${more.length ? `<section class="sec"><div class="sec-head"><h2>More from @${esc(s.h)}</h2><a href="#/shop/${encodeURIComponent(s.h)}">See shop</a></div>${grid(more)}</section>` : ''}`;
  },

  shop(h) {
    const s = seller(h), list = items().filter(x => x.seller === s.h), f = S.follow.includes(s.h);
    return `<button type="button" class="back" data-action="back">${ICON.back}Back</button>
      ${profHead(s, list.length, S.me && S.me.h === s.h ? '<a class="btn btn-line" href="#/me">Go to your profile</a>' : `<button type="button" class="btn ${f ? 'btn-line' : 'btn-ink'}" data-action="follow" data-h="${esc(s.h)}" aria-pressed="${f}">${f ? 'Following' : 'Follow'}</button>`)}
      <h2 class="sr-only">Listings</h2>${grid(list, 'No listings yet', 'This seller hasn’t listed anything.')}`;
  },

  me() {
    if (!S.me) { S.after = '#/me'; return V.login(); }
    const u = { ...S.me, c: S.me.c && S.me.c !== '#172033' ? S.me.c : '#0f766e', r: 0, rev: 0, sold: S.orders.length, fol: 0, loc: '' };
    const list = S.own.filter(x => x.seller === S.me.h), tab = S.ptab;
    const body = tab === 'shop'
      ? grid(list, 'Your shop is empty', 'List something you don’t wear any more. It takes about a minute.', '<a class="btn btn-go" href="#/sell">List an item</a>')
      : tab === 'likes'
        ? grid(items().filter(x => S.liked.includes(x.id)), 'No likes yet', 'Tap the heart on any item to save it here.')
        : S.orders.length
          ? `<div class="panel">${S.orders.map(o => { const x = item(o.id) || { kind: 'tee', bg: 0, col: '#999' }; return `<div class="line"><span class="media">${pic(x)}</span><div><strong>${esc(o.title)}</strong><p class="muted small">Order ${esc(o.no)}, ${esc(o.date)}</p></div><span class="price">${money(o.price)}</span></div>`; }).join('')}</div>`
          : `<div class="empty"><h3>No purchases yet</h3><p>Items you buy will show up here.</p><a class="btn btn-ink" href="#/">Start shopping</a></div>`;
    return `${profHead(u, list.length, '<button type="button" class="btn btn-line" data-action="edit">Edit profile</button><button type="button" class="btn btn-line" data-action="logout">Log out</button>')}
      <div class="tabs" role="tablist" aria-label="Profile sections">${[['shop', 'Your shop'], ['likes', 'Likes'], ['orders', 'Purchases']].map(([k, l]) =>
        `<button type="button" role="tab" data-action="ptab" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`).join('')}</div>
      <div role="tabpanel">${body}</div>`;
  },

  likes() {
    return `<div class="page-head"><h1>Likes</h1></div>${grid(items().filter(x => S.liked.includes(x.id)), 'No likes yet', 'Tap the heart on any item to save it here.', '<a class="btn btn-ink" href="#/">Browse items</a>')}`;
  },

  login() {
    const login = (S.authTab || 'login') === 'login';
    return `<div class="auth panel">
      <div class="tabs" role="tablist" aria-label="Account">${[['login', 'Log in'], ['signup', 'Sign up']].map(([k, t]) =>
        `<button type="button" role="tab" data-action="atab" data-tab="${k}" aria-selected="${(S.authTab || 'login') === k}">${t}</button>`).join('')}</div>
      <h1>${login ? 'Welcome back' : 'Create your account'}</h1>
      <p class="muted" style="margin-bottom:18px">${login ? 'Log in to buy, sell and message sellers.' : 'It’s free, and you can list your first item right after.'}</p>
      <form id="aform" novalidate>
        ${login ? '' : `<div class="field"><label for="an">Full name</label><input class="input" id="an" autocomplete="name"></div>
        <div class="field"><label for="ah">Username</label><input class="input" id="ah" autocomplete="username" placeholder="e.g. sam.closet" aria-describedby="ahh"><span class="hint" id="ahh">3 to 20 letters, numbers, dots or underscores.</span></div>`}
        <div class="field"><label for="ae">Email</label><input class="input" id="ae" type="email" autocomplete="email" inputmode="email"></div>
        <div class="field"><label for="ap">Password</label><input class="input" id="ap" type="password" autocomplete="${login ? 'current-password' : 'new-password'}"${login ? '' : ' aria-describedby="aph"'}>${login ? '' : '<span class="hint" id="aph">At least 6 characters.</span>'}</div>
        <p class="err" id="aerr" role="alert"></p>
        <button class="btn btn-ink btn-lg btn-block">${login ? 'Log in' : 'Create account'}</button>
      </form>
      ${login ? '<div class="demo">Trying it out? <button type="button" class="link-btn" data-action="demo">Use the demo account</button></div>' : ''}
    </div>`;
  },

  sell() {
    if (!S.me) {
      return `<div class="empty"><h1 style="font-size:1.5rem">Log in to start selling</h1><p>Listing is free. Create an account or log in to post your first item.</p><button type="button" class="btn btn-ink" data-action="need" data-after="#/sell">Log in or sign up</button></div>`;
    }
    return `<div class="page-head"><div><h1>List an item</h1><p class="muted">Clear photos and an honest description sell faster.</p></div></div>
      <div class="sell-grid">
        <form id="lform" class="panel" novalidate>
          <div class="field"><span style="font-weight:600;font-size:.9375rem">Photo</span>
            <label class="drop" for="lp">${S.draftImg ? `<img class="drop-thumb" src="${esc(S.draftImg)}" alt="Your photo">` : ICON.camera}<strong>${S.draftImg ? 'Change photo' : 'Add a photo'}</strong><span class="hint">Optional. JPG or PNG. Without one, a drawing is used.</span>
            <input id="lp" type="file" accept="image/*"></label></div>
          <div class="field"><label for="lt">Title</label><input class="input" id="lt" maxlength="60" placeholder="e.g. Vintage denim jacket"></div>
          <div class="field"><label for="ld">Description</label><textarea id="ld" maxlength="600" placeholder="Fit, measurements, any flaws"></textarea></div>
          <div class="two">
            <div class="field"><label for="lc">Category</label><select id="lc">${CATS.slice(1).map(c => `<option>${c}</option>`).join('')}</select></div>
            <div class="field"><label for="lb">Brand</label><input class="input" id="lb" maxlength="40" placeholder="e.g. Levi’s"></div>
          </div>
          <div class="two">
            <div class="field"><label for="ls">Size</label><select id="ls">${SIZES.map(s => `<option${s === 'M' ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
            <div class="field"><label for="lo">Condition</label><select id="lo">${CONDITIONS.map(c => `<option${c === 'Good' ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
          </div>
          <div class="field"><label for="lpr">Price (USD)</label><input class="input" id="lpr" type="number" min="1" max="10000" step="1" inputmode="numeric" placeholder="0"></div>
          <p class="err" id="lerr" role="alert"></p>
          <button class="btn btn-go btn-lg btn-block">Post listing</button>
        </form>
        <div class="preview"><p class="preview-label">How buyers will see it</p><ul class="grid" style="grid-template-columns:1fr" id="pv"></ul></div>
      </div>`;
  },

  bag() {
    const list = bagItems();
    if (!list.length) return `<div class="page-head"><h1>Your bag</h1></div><div class="empty"><h3>Your bag is empty</h3><p>Items you add will wait here until you check out.</p><a class="btn btn-ink" href="#/">Start shopping</a></div>`;
    const sub = list.reduce((a, x) => a + x.price, 0), ship = 5.5, total = sub + ship;
    return `<div class="page-head"><h1>Your bag</h1></div>
      <div class="checkout">
        <div>
          <div class="panel" style="margin-bottom:16px">${list.map(x => `<div class="line">
            <a class="media" href="#/item/${encodeURIComponent(x.id)}" tabindex="-1" aria-hidden="true">${pic(x)}</a>
            <div><a href="#/item/${encodeURIComponent(x.id)}">${esc(x.title)}</a><p class="muted small">Size ${esc(x.size)}, from @${esc(x.seller)}</p>
              <button type="button" class="link-btn small" data-action="remove" data-id="${esc(x.id)}">Remove<span class="sr-only"> ${esc(x.title)}</span></button></div>
            <span class="price">${money(x.price)}</span></div>`).join('')}</div>
          <form id="cform" class="panel" novalidate>
            <h2>Delivery address</h2>
            <div class="field"><label for="cn">Full name</label><input class="input" id="cn" autocomplete="name" value="${esc(S.me?.n || '')}"></div>
            <div class="field"><label for="ca">Street address</label><input class="input" id="ca" autocomplete="street-address"></div>
            <div class="two">
              <div class="field"><label for="cc">City</label><input class="input" id="cc" autocomplete="address-level2"></div>
              <div class="field"><label for="cz">ZIP code</label><input class="input" id="cz" autocomplete="postal-code" inputmode="numeric" maxlength="10"></div>
            </div>
            <p class="err" id="cerr" role="alert"></p>
            <button class="btn btn-go btn-lg btn-block">Place order, ${money(total)}</button>
            <p class="secure">${ICON.lock}Demo checkout: no card is asked for and no money moves.</p>
          </form>
        </div>
        <aside class="panel sum" aria-labelledby="sum-title"><h2 id="sum-title">Order summary</h2>
          <dl><dt>Items (${list.length})</dt><dd>${money(sub)}</dd><dt>Shipping</dt><dd>${money(ship)}</dd>
          <dt class="total">Total</dt><dd class="total">${money(total)}</dd></dl></aside>
      </div>`;
  },

  inbox(cur) {
    if (!S.me) return `<div class="empty"><h1 style="font-size:1.5rem">Log in to see messages</h1><p>Your conversations with buyers and sellers show up here.</p><button type="button" class="btn btn-ink" data-action="need" data-after="#/inbox">Log in</button></div>`;
    const ids = Object.keys(S.threads).sort((a, b) => S.threads[b].t - S.threads[a].t);
    if (!ids.length) return `<div class="page-head"><h1>Messages</h1></div><div class="empty"><h3>No messages yet</h3><p>Open any item and tap Message to ask the seller a question.</p><a class="btn btn-ink" href="#/">Browse items</a></div>`;
    cur = cur && S.threads[cur] ? cur : null;
    const th = cur && S.threads[cur], x = cur && item(cur);
    if (th && th.unread) { th.unread = false; save(); }
    return `<div class="page-head"><h1>Messages</h1></div>
      <div class="inbox${cur ? ' chatting' : ''}">
        <ul class="threads" aria-label="Conversations">${ids.map(id => {
          const t = S.threads[id], y = item(id) || { kind: 'tee', bg: 0, col: '#999', title: 'Deleted item' }, last = t.msgs[t.msgs.length - 1];
          return `<li><a class="thread" href="#/inbox/${encodeURIComponent(id)}"${id === cur ? ' aria-current="true"' : ''}><span class="media">${pic(y)}</span>
            <span><strong>@${esc(t.with)}${t.unread ? ' <span class="unread" aria-label="unread">●</span>' : ''}</strong><span class="muted small">${esc(last ? last.text : 'New conversation')}</span></span></a></li>`;
        }).join('')}</ul>
        <div class="chat">${th ? `
          <div class="chat-head">
            <a class="back-to-list icon-btn" href="#/inbox" aria-label="Back to conversations">${ICON.back}</a>
            ${x ? `<a class="media" href="#/item/${encodeURIComponent(cur)}" aria-hidden="true" tabindex="-1">${pic(x)}</a>` : ''}
            <div><strong>@${esc(th.with)}</strong><p class="muted small">${x ? `<a href="#/item/${encodeURIComponent(cur)}">${esc(x.title)}</a>, ${money(x.price)}` : 'This item was deleted'}</p></div>
          </div>
          <div class="msgs" id="msgs" aria-live="polite">${th.msgs.length
            ? th.msgs.map(m => `<div class="msg${m.me ? ' me' : ''}${m.offer ? ' offer' : ''}">${m.offer ? '<small>Offer</small>' : ''}${esc(m.text)}</div>`).join('')
            : '<p class="muted small" style="margin:auto">Say hi and ask about the item.</p>'}</div>
          <form class="send" id="mform"><label class="sr-only" for="mt">Message</label><input class="input" id="mt" placeholder="Write a message" autocomplete="off" maxlength="500"><button class="btn btn-ink">Send</button></form>`
          : '<div class="empty" style="margin:auto;border:0">Pick a conversation</div>'}</div>
      </div>
      <p class="muted small" style="margin-top:12px">Seller replies here are automatic demo replies.</p>`;
  }
};

function results() {
  const list = filtered();
  return `<p class="count" aria-live="polite">${list.length} item${list.length === 1 ? '' : 's'}</p>${grid(list, 'No items match', 'Try another size, price or search word.', '<button type="button" class="btn btn-line" data-action="clear">Clear filters</button>')}`;
}

function preview() {
  const el = $('#pv');
  if (!el) return;
  const c = $('#lc').value;
  el.innerHTML = card({ id: '_pv', title: $('#lt').value || 'Your item', brand: $('#lb').value || 'Brand', size: $('#ls').value, price: +$('#lpr').value || 0, was: 0, kind: KIND_CAT[c], bg: S.own.length + 2, col: '#c75b3a', img: S.draftImg, likes: 0 });
  el.querySelector('.like')?.remove(); // the preview isn't a real item, so it can't be liked
}

/* ---------- Render ---------- */
let lastHash = null;
function render(force) {
  const r = route();
  chrome(r);
  const main = $('#main');
  main.innerHTML = V[r.view](r.arg);
  if (r.view === 'sell' && S.me) preview();
  const m = $('#msgs');
  if (m) m.scrollTop = m.scrollHeight;
  const navigated = location.hash !== lastHash;
  const first = lastHash === null;
  lastHash = location.hash;
  if (navigated && !force) window.scrollTo(0, 0);
  // After moving to a new page, put keyboard and screen-reader focus on its heading.
  if (navigated && !force && !first) {
    const h1 = main.querySelector('h1');
    if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  }
  document.title = (r.view === 'home' ? '' : (main.querySelector('h1')?.textContent.trim() || 'Sellit') + ' | ') + 'Sellit';
  if (r.view === 'home') document.title = 'Sellit: buy and sell pre-loved clothes';
}

/* ---------- Dialog ---------- */
const dlg = $('#dlg');
function dialog(html) {
  dlg.innerHTML = html;
  dlg.showModal();
  const f = dlg.querySelector('input, textarea');
  if (f) { f.focus(); f.select?.(); }
}
const closeDlg = () => dlg.open && dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); }); // click on backdrop

/* ---------- Messages ---------- */
function thread(id) {
  const x = item(id);
  if (!S.threads[id]) S.threads[id] = { with: x.seller, t: Date.now(), msgs: [] };
  return S.threads[id];
}
function sendMsg(id, text, offer, amt) {
  const t = thread(id), x = item(id);
  t.msgs.push({ me: true, text, offer });
  t.t = Date.now();
  save();
  setTimeout(() => {
    const price = x ? x.price : amt;
    t.msgs.push({ me: false, text: offer ? `Thanks for the offer! I can do ${money(Math.round((price + amt) / 2))}. Does that work?` : 'Hi! Yes, it’s still available. Happy to answer anything else.' });
    t.t = Date.now();
    const r = route();
    t.unread = !(r.view === 'inbox' && r.arg === id);
    save();
    const typing = document.activeElement?.id === 'mt' ? $('#mt').value : null;
    render(true);
    if (typing !== null && $('#mt')) { $('#mt').value = typing; $('#mt').focus(); }
  }, 1400);
}

/* ---------- Form helpers ---------- */
function fail(errId, msg, fieldId) {
  document.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
  $('#' + errId).textContent = msg;
  if (fieldId) { const f = $('#' + fieldId); f.setAttribute('aria-invalid', 'true'); f.focus(); }
}
function shrinkImage(file) {
  // Resize photos before saving: a phone photo can be 5 MB or more, which would fill
  // the browser's storage and stop everything else from being saved.
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
    img.src = url;
  });
}

/* ---------- Events ---------- */
window.addEventListener('hashchange', () => { S.depth++; render(); });

document.addEventListener('click', e => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const a = b.dataset.action, id = b.dataset.id;
  switch (a) {
    case 'cat': {
      S.cat = b.dataset.cat;
      const r = route();
      nav(r.view === 'search' ? '#/search' : '#/');
      break;
    }
    case 'back':
      if (S.depth > 0) history.back(); else nav('#/');
      break;
    case 'like': {
      const i = S.liked.indexOf(id);
      i < 0 ? S.liked.push(id) : S.liked.splice(i, 1);
      save();
      const on = i < 0, x = item(id);
      document.querySelectorAll(`.like[data-id="${CSS.escape(id)}"]`).forEach(btn => {
        btn.setAttribute('aria-pressed', on);
        btn.setAttribute('aria-label', `${on ? 'Remove from likes' : 'Save to likes'}: ${x ? x.title : ''}`);
        btn.classList.remove('pop'); void btn.offsetWidth; if (on) btn.classList.add('pop');
      });
      const r = route();
      if (r.view === 'likes' || (r.view === 'me' && S.ptab === 'likes') || r.view === 'item') render(true);
      if (on) toast('Saved to your likes');
      break;
    }
    case 'follow': {
      if (!need()) return;
      const h = b.dataset.h, i = S.follow.indexOf(h);
      i < 0 ? S.follow.push(h) : S.follow.splice(i, 1);
      save(); render(true);
      toast(i < 0 ? `Following @${h}` : `Unfollowed @${h}`);
      break;
    }
    case 'addbag':
      if (!S.bag.includes(id)) S.bag.push(id);
      save(); render(true); toast('Added to your bag');
      break;
    case 'buy':
      if (!S.bag.includes(id)) S.bag.push(id);
      save();
      if (need('#/bag')) nav('#/bag');
      break;
    case 'remove':
      S.bag = S.bag.filter(i => i !== id);
      save(); render(true); toast('Removed from your bag');
      break;
    case 'offer': {
      if (!need()) return;
      const x = item(id);
      dialog(`<h2 id="dlgTitle">Make an offer</h2><p class="muted" style="margin-bottom:16px">Listed at ${money(x.price)}. Sellers often accept 10 to 20% less.</p>
        <form id="oform" data-id="${esc(x.id)}" novalidate>
          <div class="field"><label for="oa">Your offer (USD)</label><input class="input" id="oa" type="number" min="1" step="1" inputmode="numeric" value="${Math.round(x.price * 0.85)}"></div>
          <p class="err" id="oerr" role="alert"></p>
          <div class="two"><button type="button" class="btn btn-line" data-action="close">Cancel</button><button class="btn btn-go">Send offer</button></div>
        </form>`);
      break;
    }
    case 'message':
      if (!need()) return;
      thread(id); save(); nav('#/inbox/' + encodeURIComponent(id));
      break;
    case 'close': closeDlg(); break;
    case 'ptab': S.ptab = b.dataset.tab; render(true); $(`[data-tab="${S.ptab}"]`)?.focus(); break;
    case 'atab': S.authTab = b.dataset.tab; render(true); $(`[data-tab="${S.authTab}"]`)?.focus(); break;
    case 'demo': $('#ae').value = 'demo@sellit.test'; $('#ap').value = 'demo123'; $('#aform').requestSubmit(); break;
    case 'need': S.after = b.dataset.after; nav('#/login'); break;
    case 'logout': S.me = null; save(); toast('You’re logged out'); nav('#/'); break;
    case 'edit':
      dialog(`<h2 id="dlgTitle">Edit profile</h2>
        <form id="eform" novalidate style="margin-top:14px">
          <div class="field"><label for="en">Name</label><input class="input" id="en" maxlength="40" value="${esc(S.me.n)}"></div>
          <div class="field"><label for="eb">Bio</label><textarea id="eb" maxlength="150">${esc(S.me.bio || '')}</textarea></div>
          <p class="err" id="eerr" role="alert"></p>
          <div class="two"><button type="button" class="btn btn-line" data-action="close">Cancel</button><button class="btn btn-ink">Save changes</button></div>
        </form>`);
      break;
    case 'delete': {
      const x = item(id);
      dialog(`<h2 id="dlgTitle">Delete this listing?</h2><p class="muted" style="margin-bottom:18px">“${esc(x.title)}” will be removed from Sellit. This can’t be undone.</p>
        <div class="two"><button type="button" class="btn btn-line" data-action="close">Keep it</button><button type="button" class="btn btn-ink" data-action="confirm-delete" data-id="${esc(id)}">Delete listing</button></div>`);
      break;
    }
    case 'confirm-delete':
      S.own = S.own.filter(x => x.id !== id);
      S.bag = S.bag.filter(i => i !== id);
      save(); closeDlg(); toast('Listing deleted'); S.ptab = 'shop'; nav('#/me');
      break;
    case 'clear':
      S.size = ''; S.max = ''; S.q = ''; S.cat = 'All'; $('#q').value = '';
      render(true);
      break;
  }
});

$('#sform').addEventListener('submit', e => {
  e.preventDefault();
  S.q = $('#q').value.trim();
  $('#q').blur();
  nav('#/search');
});
$('#q').addEventListener('input', e => {
  S.q = e.target.value.trim();
  if (route().view === 'search') {
    // Update only the results so the search box keeps focus while typing.
    const res = $('#results');
    if (res) res.innerHTML = results();
    const h1 = $('#main h1');
    if (h1) h1.textContent = S.q ? `Results for “${S.q}”` : 'Shop all items';
  }
});

document.addEventListener('change', async e => {
  const t = e.target, id = t.id;
  if (id === 'fsize' || id === 'fmax' || id === 'fsort') {
    S[{ fsize: 'size', fmax: 'max', fsort: 'sort' }[id]] = t.value;
    $('#results').innerHTML = results();
    const filters = $('.filters');
    const active = S.size || S.max || S.q || S.cat !== 'All';
    const clear = filters.querySelector('[data-action="clear"]');
    if (active && !clear) filters.insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-line" data-action="clear">Clear filters</button>');
    if (!active && clear) clear.remove();
  }
  if (id === 'lp') {
    const f = t.files[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) return fail('lerr', 'That file isn’t an image. Choose a JPG or PNG photo.');
    if (f.size > 20 * 1024 * 1024) return fail('lerr', 'That photo is over 20 MB. Choose a smaller one.');
    try {
      S.draftImg = await shrinkImage(f);
      const keep = ['lt', 'ld', 'lc', 'lb', 'ls', 'lo', 'lpr'].map(k => [k, $('#' + k).value]);
      render(true);
      keep.forEach(([k, v]) => { $('#' + k).value = v; });
      preview();
      $('#lp').focus();
    } catch {
      fail('lerr', 'That photo couldn’t be read. Try a different one.');
    }
  }
  if (id === 'lc' || id === 'ls') preview();
});
document.addEventListener('input', e => { if (['lt', 'lb', 'lpr'].includes(e.target.id)) preview(); });

document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id === 'sform') return;
  e.preventDefault();

  if (f.id === 'aform') {
    const em = $('#ae').value.trim().toLowerCase(), pw = $('#ap').value;
    const login = (S.authTab || 'login') === 'login';
    if (login) {
      if (!/^\S+@\S+\.\S+$/.test(em)) return fail('aerr', 'Enter your email address, like name@example.com.', 'ae');
      const u = S.users.find(u => u.email === em && u.pass === pw);
      if (!u) return fail('aerr', 'That email and password don’t match an account. Check them and try again.', 'ap');
      S.me = { n: u.n, h: u.h, email: u.email, bio: u.bio, c: u.c };
    } else {
      const n = $('#an').value.trim(), h = $('#ah').value.trim().toLowerCase();
      if (!n) return fail('aerr', 'Enter your full name.', 'an');
      if (!/^[a-z0-9._]{3,20}$/.test(h)) return fail('aerr', 'Usernames use 3 to 20 letters, numbers, dots or underscores.', 'ah');
      if (S.users.some(u => u.h === h) || SELLERS.some(s => s.h === h)) return fail('aerr', 'That username is taken. Try another.', 'ah');
      if (!/^\S+@\S+\.\S+$/.test(em)) return fail('aerr', 'Enter your email address, like name@example.com.', 'ae');
      if (S.users.some(u => u.email === em)) return fail('aerr', 'That email already has an account. Log in instead.', 'ae');
      if (pw.length < 6) return fail('aerr', 'Use a password with at least 6 characters.', 'ap');
      const c = ['#c2410c', '#0f766e', '#be185d', '#1d4ed8', '#15803d'][S.users.length % 5];
      S.users.push({ n, h, email: em, pass: pw, bio: '', c });
      S.me = { n, h, email: em, bio: '', c };
    }
    save();
    toast(`Hi ${firstName()}!`);
    const to = S.after && S.after !== '#/login' ? S.after : '#/';
    S.after = null;
    nav(to);
  }

  if (f.id === 'lform') {
    const t = $('#lt').value.trim(), p = +$('#lpr').value;
    if (!t) return fail('lerr', 'Add a title so buyers know what it is.', 'lt');
    if (!(p >= 1)) return fail('lerr', 'Set a price of at least $1.', 'lpr');
    if (p > 10000) return fail('lerr', 'Prices can be up to $10,000.', 'lpr');
    const c = $('#lc').value;
    S.own.unshift({ id: 'u' + Date.now(), title: t, cat: c, kind: KIND_CAT[c], brand: $('#lb').value.trim() || 'Unbranded', size: $('#ls').value, price: Math.round(p * 100) / 100, was: 0, cond: $('#lo').value, seller: S.me.h, col: '#c75b3a', bg: S.own.length + 2, likes: 0, days: 0, desc: $('#ld').value.trim(), img: S.draftImg });
    S.draftImg = '';
    save();
    toast('Listing posted');
    S.ptab = 'shop';
    nav('#/me');
  }

  if (f.id === 'cform') {
    if (!need('#/bag')) return;
    const missing = ['cn', 'ca', 'cc', 'cz'].find(i => !$('#' + i).value.trim());
    if (missing) return fail('cerr', 'Fill in every delivery field.', missing);
    if (!/^\d{5}(-\d{4})?$/.test($('#cz').value.trim())) return fail('cerr', 'Enter a 5-digit ZIP code.', 'cz');
    const list = bagItems(), date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    list.forEach((x, i) => { S.soldIds.push(x.id); S.orders.unshift({ id: x.id, title: x.title, price: x.price, date, no: 'SL' + String(Date.now() + i).slice(-6) }); });
    S.bag = [];
    save();
    toast('Order placed (demo)');
    S.ptab = 'orders';
    nav('#/me');
  }

  if (f.id === 'oform') {
    const amt = +$('#oa').value, x = item(f.dataset.id);
    if (!(amt >= 1)) return fail('oerr', 'Enter an offer of at least $1.', 'oa');
    if (amt >= x.price) return fail('oerr', `Offers need to be below the listed price of ${money(x.price)}.`, 'oa');
    closeDlg();
    sendMsg(x.id, `Would you take ${money(amt)}?`, true, amt);
    toast('Offer sent');
    nav('#/inbox/' + encodeURIComponent(x.id));
  }

  if (f.id === 'mform') {
    const v = $('#mt').value.trim();
    if (!v) return;
    sendMsg(route().arg, v, false);
    render(true);
    $('#mt').focus();
  }

  if (f.id === 'eform') {
    const n = $('#en').value.trim();
    if (!n) return fail('eerr', 'Enter your name.', 'en');
    S.me.n = n;
    S.me.bio = $('#eb').value.trim();
    const u = S.users.find(u => u.h === S.me.h);
    if (u) { u.n = n; u.bio = S.me.bio; }
    save(); closeDlg(); render(true); toast('Profile saved');
  }
});

/* ---------- Start ---------- */
// Drop bag entries for items that no longer exist (for example, deleted listings).
S.bag = S.bag.filter(id => item(id));
render();
})();
