/* Sellit app — client-side prototype backed by localStorage.
   Keep all rendering pure from state S; persist on mutations via save(). */
(() => {
  'use strict';

  /* ---------- Photo Upload & Media Helpers ---------- */
  const MAX_PHOTO_SIDE = 800;
  const PHOTO_QUALITY = 0.8;

  function readListingPhoto(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('Please select an image file (JPG, PNG, or WebP).'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const width = img.width || 1;
          const height = img.height || 1;
          const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(width, height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(width * scale));
          canvas.height = Math.max(1, Math.round(height * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            try {
              resolve(canvas.toDataURL('image/jpeg', PHOTO_QUALITY));
              return;
            } catch (_err) {
              // Fall back to original data URL if canvas export is restricted
            }
          }
          resolve(typeof reader.result === 'string' ? reader.result : '');
        };
        img.onerror = () => reject(new Error('Could not load that image file.'));
        img.src = typeof reader.result === 'string' ? reader.result : '';
      };
      reader.onerror = () => reject(new Error('Could not read that file from disk.'));
      reader.readAsDataURL(file);
    });
  }

  /* ---------- DOM & Format Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
  const money = n => '$' + (Number(n) % 1 === 0 ? Number(n).toFixed(0) : Number(n).toFixed(2));
  const slug = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? d : JSON.parse(v);
      } catch (_e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (_e) {
        // Ignore storage quota errors in restricted/private mode
      }
    }
  };

  function renderMedia(item, fallbackHtml) {
    const src = (item && (item.photo || (typeof item.img === 'string' && item.img.startsWith('data:image/') ? item.img : ''))) || '';
    if (src) {
      return `<img src="${src}" alt="${esc(item.title || 'Listing photo')}" loading="lazy">`;
    }
    return fallbackHtml;
  }

  /* ---------- Catalog & Reference Data ---------- */
  const CATS = ['All', 'Women', 'Men', 'Vintage', 'Streetwear', 'Shoes', 'Accessories'];
  const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'UK 6', 'UK 9', 'One size'];
  const CONDITIONS = ['New with tags', 'Like new', 'Good', 'Fair'];
  const KIND_CAT = {
    tee: 'Men',
    jacket: 'Vintage',
    dress: 'Women',
    hoodie: 'Streetwear',
    bag: 'Accessories',
    shoe: 'Shoes',
    jeans: 'Women',
    cap: 'Accessories'
  };

  const BG = [
    ['#e8eef5', '#c8d6e5'],
    ['#f5ece3', '#e2ccb5'],
    ['#e5f2ec', '#c3dfd2'],
    ['#f7e8ec', '#e5c5ce'],
    ['#ece8f7', '#d0c6ec'],
    ['#f7f1d9', '#e6d89c'],
    ['#e3f1f5', '#bddbe4'],
    ['#f2e9e4', '#d8c3b8']
  ];

  const SELLERS = [
    { h: '@maya.thrifts', n: 'Maya Lin', r: 4.9, c: 212, col: '#2a6f97', bio: 'Curated basics, dresses & weekend layers from Austin.' },
    { h: '@oldsoulvintage', n: 'Devon Brooks', r: 4.8, c: 98, col: '#9c4a27', bio: '90s denim, workwear jackets & heavyweight tees.' },
    { h: '@lenas.closet', n: 'Lena Novak', r: 5.0, c: 41, col: '#2d7a5f', bio: 'Minimalist wardrobe staples, barely worn.' },
    { h: '@jun.streetwear', n: 'Jun Park', r: 4.7, c: 150, col: '#5b4b8a', bio: 'Hoodies, court sneakers & graphic streetwear drops.' },
    { h: '@priya.picks', n: 'Priya Nair', r: 4.9, c: 77, col: '#b0416e', bio: 'Structured bags, caps & everyday accessories.' },
    { h: '@tomsrack', n: 'Tom Gallagher', r: 4.6, c: 33, col: '#7c5c28', bio: 'Rotational sneakers, tees & easy layers.' }
  ];

  const RAW = [
    ['t1', 'Washed black band tee', 'tee', 'Gildan', 'M', 28, 0, 'Good', '@oldsoulvintage', '#2d3138', 0, 19, 2, 'Soft faded charcoal cotton tee with relaxed boxy fit and slight vintage wash.'],
    ['t2', 'Corduroy trucker jacket', 'jacket', "Levi's", 'L', 74, 90, 'Like new', '@oldsoulvintage', '#8c5332', 1, 44, 1, 'Warm tan corduroy jacket with button front, chest pockets, and clean collar.'],
    ['t3', 'Floral slip midi dress', 'dress', 'Reformation', 'S', 58, 0, 'Like new', '@maya.thrifts', '#b85d79', 3, 37, 1, 'Lightweight bias-cut midi dress with delicate floral print and adjustable straps.'],
    ['t4', 'Oversized grey hoodie', 'hoodie', 'Champion', 'XL', 40, 0, 'Good', '@jun.streetwear', '#6e7785', 2, 24, 3, 'Heavyweight fleece pullover hoodie with roomy sleeves and soft brushed interior.'],
    ['t5', 'Leather shoulder bag', 'bag', 'Coach', 'One size', 95, 120, 'Like new', '@priya.picks', '#5c3a28', 4, 61, 1, 'Smooth leather shoulder bag with zip top closure and clean strap hardware.'],
    ['t6', 'Retro court sneakers', 'shoe', 'Adidas', 'UK 9', 55, 0, 'Good', '@jun.streetwear', '#2b547e', 6, 31, 4, 'Low-top retro court shoes in crisp white and navy accents with light outsole wear.'],
    ['t7', 'Straight leg light jeans', 'jeans', "Levi's", 'S', 45, 0, 'Good', '@lenas.closet', '#6b9ac4', 0, 29, 2, 'Classic high-rise straight leg denim in a sun-washed light blue finish.'],
    ['t8', 'Embroidered dad cap', 'cap', 'Nike', 'One size', 18, 0, 'New with tags', '@priya.picks', '#2e6f5e', 5, 15, 1, 'Unstructured six-panel cotton cap with tonal stitching and adjustable strap.'],
    ['t9', 'Sage linen tee', 'tee', 'Uniqlo', 'L', 22, 0, 'Like new', '@lenas.closet', '#5b8266', 2, 18, 3, 'Breathable linen-blend crewneck tee in soft sage green for warm weather.'],
    ['t10', 'Chore jacket, faded navy', 'jacket', 'Carhartt', 'M', 88, 0, 'Good', '@oldsoulvintage', '#243b55', 6, 52, 2, 'Durable workwear chore coat in faded navy with utility pockets and sturdy weave.'],
    ['t11', 'Black satin mini dress', 'dress', 'Zara', 'XS', 26, 35, 'New with tags', '@maya.thrifts', '#23262d', 3, 22, 5, 'Sleek satin mini dress with cowl neckline; tags still attached.'],
    ['t12', 'Purple zip hoodie', 'hoodie', 'Stüssy', 'M', 62, 0, 'Like new', '@jun.streetwear', '#6a4c93', 4, 41, 2, 'Full-zip fleece hoodie in rich plum purple with ribbed cuffs and hem.'],
    ['t13', 'Chunky white trainers', 'shoe', 'New Balance', 'UK 6', 48, 0, 'Good', '@maya.thrifts', '#4b5563', 0, 27, 4, 'Cushioned everyday runners in white and neutral grey with plenty of tread left.'],
    ['t14', 'Baggy dark denim', 'jeans', 'Carhartt', 'L', 50, 0, 'Good', '@tomsrack', '#29384c', 1, 33, 3, 'Loose-fit dark wash denim trousers with relaxed leg opening.'],
    ['t15', 'Mini tote, mustard', 'bag', 'Vintage', 'One size', 30, 0, 'Good', '@priya.picks', '#b5891c', 5, 20, 6, 'Compact everyday tote in warm mustard tone with double carry handles.'],
    ['t16', 'Faded red tee', 'tee', 'Fruit of the Loom', 'S', 20, 0, 'Fair', '@tomsrack', '#9e3b33', 7, 12, 7, 'Well-loved vintage-style red tee with soft patina and minor hem wear.']
  ];

  const DEFAULT_ITEMS = RAW.map(([id, title, kind, brand, size, price, was, cond, seller, col, bgIdx, likes, days, desc]) => ({
    id,
    title,
    kind,
    cat: KIND_CAT[kind] || 'All',
    brand,
    size,
    price,
    was,
    cond,
    seller,
    col,
    bg: Number(bgIdx) || 0,
    likes,
    days,
    desc,
    photo: ''
  }));

  /* ---------- Illustration Generator (art) ---------- */
  function art(kind, col = '#2a6f97', bgIdx = 0) {
    const [c1, c2] = BG[Number(bgIdx) % BG.length] || BG[0];
    const safeCol = esc(col);
    const gid = 'g' + Math.abs(slug(`${kind}-${col}-${bgIdx}`).split('').reduce((a, ch) => ((a << 5) - a) + ch.charCodeAt(0), 0));
    let body = '';

    if (kind === 'tee') {
      body = `<path d="M22 24h20l8 7-6 6-4-3v18H24V34l-4 3-6-6 8-7z" fill="${safeCol}" stroke="#172033" stroke-width="2" stroke-linejoin="round"/><path d="M27 24c0 3 2.2 5 5 5s5-2 5-5" fill="none" stroke="#172033" stroke-width="2"/>`;
    } else if (kind === 'jacket') {
      body = `<path d="M23 20l9 5 9-5 9 8-4 8-4-2v21H20V34l-4 2-4-8 11-8z" fill="${safeCol}" stroke="#172033" stroke-width="2" stroke-linejoin="round"/><line x1="32" y1="25" x2="32" y2="52" stroke="#172033" stroke-width="1.8"/><rect x="23" y="34" width="6" height="7" rx="1.5" fill="none" stroke="#172033" stroke-width="1.6"/><rect x="35" y="34" width="6" height="7" rx="1.5" fill="none" stroke="#172033" stroke-width="1.6"/>`;
    } else if (kind === 'dress') {
      body = `<path d="M25 16v6l-4 7 6 3-5 22h20l-5-22 6-3-4-7v-6" fill="${safeCol}" stroke="#172033" stroke-width="2" stroke-linejoin="round"/><line x1="25" y1="22" x2="39" y2="22" stroke="#172033" stroke-width="1.8"/>`;
    } else if (kind === 'hoodie') {
      body = `<path d="M21 22c0-5 5-8 11-8s11 3 11 8l7 7-5 6-4-3v20H18V32l-4 3-5-6 12-7z" fill="${safeCol}" stroke="#172033" stroke-width="2" stroke-linejoin="round"/><path d="M25 22c1.5 4 4 6 7 6s5.5-2 7-6" fill="none" stroke="#172033" stroke-width="1.8"/><line x1="29" y1="28" x2="29" y2="37" stroke="#172033" stroke-width="1.6"/><line x1="35" y1="28" x2="35" y2="37" stroke="#172033" stroke-width="1.6"/>`;
    } else if (kind === 'bag') {
      body = `<path d="M24 26v-5a8 8 0 0 1 16 0v5" fill="none" stroke="#172033" stroke-width="2.2" stroke-linecap="round"/><rect x="16" y="25" width="32" height="25" rx="5" fill="${safeCol}" stroke="#172033" stroke-width="2"/><line x1="16" y1="33" x2="48" y2="33" stroke="#172033" stroke-width="1.6"/><circle cx="32" cy="33" r="2.2" fill="#ffd43b" stroke="#172033" stroke-width="1.4"/>`;
    } else if (kind === 'shoe') {
      body = `<path d="M13 42l8-11 7 4 6-5 15 6c2.5 1 3.5 3.5 3 6H13z" fill="${safeCol}" stroke="#172033" stroke-width="2" stroke-linejoin="round"/><rect x="12" y="42" width="40" height="5" rx="2.5" fill="#ffffff" stroke="#172033" stroke-width="2"/><path d="M31 32l4 3M35 30l4 3" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>`;
    } else if (kind === 'jeans') {
      body = `<path d="M20 17h24l2 35H35l-3-21-3 21H18l2-35z" fill="${safeCol}" stroke="#172033" stroke-width="2" stroke-linejoin="round"/><line x1="20" y1="23" x2="44" y2="23" stroke="#172033" stroke-width="1.6"/><line x1="32" y1="23" x2="32" y2="31" stroke="#172033" stroke-width="1.6"/>`;
    } else {
      body = `<path d="M16 38c0-10 7-17 16-17s16 7 16 17H16z" fill="${safeCol}" stroke="#172033" stroke-width="2" stroke-linejoin="round"/><path d="M12 38h40c0 3-4 5-20 5s-20-2-20-5z" fill="#ffffff" stroke="#172033" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="21" r="2.2" fill="#172033"/>`;
    }

    return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="64" height="64" fill="url(#${gid})"/>${body}</svg>`;
  }

  /* ---------- Persistent State (S) ---------- */
  const STORAGE_KEY = 'sellit.v1.state';
  const DEMO_USER = { h: '@demo.buyer', n: 'Demo Shopper', bio: 'Thrift hunter & occasional seller.' };

  function defaultState() {
    return {
      user: null,
      users: [DEMO_USER],
      own: [],
      likes: [],
      bag: [],
      orders: [],
      soldIds: [],
      threads: {
        '@maya.thrifts:t3': [
          { from: '@maya.thrifts', text: 'Hey! The slip midi dress is in great shape with zero snags.', time: 'Yesterday' }
        ]
      },
      ptab: 'shop',
      draftPhoto: '',
      draftName: ''
    };
  }

  const S = Object.assign(defaultState(), store.get(STORAGE_KEY, {}));
  if (!Array.isArray(S.own)) S.own = [];
  if (!Array.isArray(S.likes)) S.likes = [];
  if (!Array.isArray(S.bag)) S.bag = [];
  if (!Array.isArray(S.orders)) S.orders = [];
  if (!Array.isArray(S.soldIds)) S.soldIds = [];
  if (!S.threads || typeof S.threads !== 'object') S.threads = {};
  if (typeof S.draftPhoto !== 'string') S.draftPhoto = '';
  if (typeof S.draftName !== 'string') S.draftName = '';

  function save() {
    store.set(STORAGE_KEY, {
      user: S.user,
      users: S.users,
      own: S.own,
      likes: S.likes,
      bag: S.bag,
      orders: S.orders,
      soldIds: S.soldIds,
      threads: S.threads,
      ptab: S.ptab
    });
  }

  /* Bring over data saved by the earlier version of the app (keys 'sellit_*'),
     so listings posted before the rewrite still show up. Safe to run every load. */
  (function importOldData() {
    const old = k => store.get('sellit_' + k, null);
    let changed = false;
    const mergeById = (list, incoming, fix) => {
      if (!Array.isArray(incoming)) return;
      const have = new Set(list.map(x => x && x.id));
      incoming.forEach(x => {
        if (x && x.id && !have.has(x.id)) { list.push(fix ? fix(x) : x); have.add(x.id); changed = true; }
      });
    };
    const mergeIds = (list, incoming) => {
      if (!Array.isArray(incoming)) return;
      incoming.forEach(id => { if (!list.includes(id)) { list.push(id); changed = true; } });
    };
    mergeById(S.own, old('own'), x => Object.assign({ photo: x.img || '', seller: '@demo.buyer' }, x,
      { seller: x.seller ? (String(x.seller).startsWith('@') ? x.seller : '@' + x.seller) : '@demo.buyer' }));
    mergeById(S.orders, old('orders'));
    mergeIds(S.bag, old('bag'));
    mergeIds(S.soldIds, old('sold'));
    if (changed) save();
  })();

  function allItems() {
    return [...S.own, ...DEFAULT_ITEMS];
  }

  function item(id) {
    return allItems().find(x => x.id === id) || null;
  }

  function seller(handle) {
    return SELLERS.find(s => s.h === handle) || {
      h: handle || '@seller',
      n: (handle || 'Seller').replace(/^@/, ''),
      r: 4.8,
      c: 12,
      col: '#2a6f97',
      bio: 'Independent seller on Sellit.'
    };
  }

  function bagItems() {
    return S.bag.map(id => item(id)).filter(Boolean);
  }

  function isSold(id) {
    return S.soldIds.includes(id);
  }

  function initials(name) {
    const parts = String(name || 'U').trim().split(/\s+/);
    return ((parts[0] && parts[0][0]) || '') + ((parts[1] && parts[1][0]) || (parts[0] && parts[0][1]) || '');
  }

  function stars(r) {
    const full = Math.round(Number(r) || 4.8);
    return '★'.repeat(Math.max(1, Math.min(5, full))) + '☆'.repeat(Math.max(0, 5 - full));
  }

  /* ---------- Navigation & Toast ---------- */
  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function nav(hash) {
    const target = hash.startsWith('#') ? hash : '#' + hash;
    if (location.hash === target) {
      render();
    } else {
      location.hash = target;
    }
  }

  function route() {
    const raw = (location.hash || '#/').replace(/^#/, '').split('?')[0];
    const parts = raw.split('/').filter(Boolean);
    return {
      path: parts[0] || '',
      arg: parts[1] ? decodeURIComponent(parts[1]) : ''
    };
  }

  function need(returnHash) {
    if (S.user) return true;
    const next = encodeURIComponent(returnHash || location.hash || '#/');
    nav(`#/login?next=${next}`);
    return false;
  }

  /* ---------- Component Builders ---------- */
  function cardHtml(x, opts = {}) {
    const sold = isSold(x.id);
    const liked = S.likes.includes(x.id);
    const fallbackSvg = art(x.kind, x.col, x.bg);
    const mediaContent = renderMedia(x, fallbackSvg);
    const priceTag = x.was > x.price
      ? `<span class="tag">${money(x.price)} <s>${money(x.was)}</s></span>`
      : `<span class="tag">${money(x.price)}</span>`;
    const linkHref = opts.staticCard ? 'javascript:void(0)' : `#/item/${encodeURIComponent(x.id)}`;

    return `<li class="card">
      <div class="${sold ? 'is-sold' : ''}">
        <div class="media">${mediaContent}${priceTag}</div>
        ${opts.noLike ? '' : `<button type="button" class="like" data-like="${esc(x.id)}" aria-label="${liked ? 'Unlike' : 'Like'} ${esc(x.title)}" aria-pressed="${liked}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.2-4.6-9.5-9.2C.7 8.1 3.1 4 7.1 4c2.1 0 3.9 1.1 4.9 2.7C13 5.1 14.8 4 16.9 4c4 0 6.4 4.1 4.6 7.8C19.2 16.4 12 21 12 21z"/></svg>
        </button>`}
        <h3><a href="${linkHref}">${esc(x.title)}</a></h3>
        <p class="meta">${esc(x.brand)}, size ${esc(x.size)}</p>
      </div>
    </li>`;
  }

  /* ---------- Chrome & Views ---------- */
  function syncChrome(currentPath) {
    const q = new URLSearchParams((location.hash.split('?')[1]) || '').get('q') || '';
    const searchInp = $('#q');
    if (searchInp && document.activeElement !== searchInp && searchInp.value !== q) {
      searchInp.value = q;
    }

    const catsEl = $('#cats');
    if (catsEl) {
      const activeCat = new URLSearchParams((location.hash.split('?')[1]) || '').get('cat') || 'All';
      catsEl.innerHTML = CATS.map(c => {
        const pressed = c.toLowerCase() === activeCat.toLowerCase();
        const href = c === 'All' ? '#/shop' : `#/shop?cat=${encodeURIComponent(c)}`;
        return `<a class="chip" href="${href}" aria-pressed="${pressed}">${esc(c)}</a>`;
      }).join('');
    }

    const bagCount = bagItems().length;
    const msgCount = Object.keys(S.threads).length;
    $$('[data-bag-badge]').forEach(b => {
      b.textContent = String(bagCount);
      b.hidden = bagCount === 0;
    });
    $$('[data-msg-badge]').forEach(b => {
      b.textContent = String(msgCount);
      b.hidden = msgCount === 0;
    });

    const acctEl = $('#acct');
    if (acctEl) {
      if (S.user) {
        acctEl.innerHTML = `<a class="acct-btn av" href="#/me" style="background:${esc(S.user.col || '#2a6f97')}" aria-label="Your profile">${esc(initials(S.user.n))}</a>`;
      } else {
        acctEl.innerHTML = `
          <a class="btn btn-line acct-login" href="#/login">Log in</a>
          <a class="icon-btn acct-icon-only" href="#/login" aria-label="Log in">
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
          </a>`;
      }
    }

    $$('.site-header .icon-btn, .tabbar a').forEach(el => {
      const href = el.getAttribute('href') || '';
      const matched =
        (currentPath === '' && href === '#/') ||
        (currentPath === 'likes' && href === '#/likes') ||
        (currentPath === 'inbox' && href === '#/inbox') ||
        (currentPath === 'bag' && href === '#/bag') ||
        (currentPath === 'me' && href === '#/me') ||
        (currentPath === 'sell' && href === '#/sell');
      if (matched) {
        el.setAttribute('aria-current', 'page');
      } else {
        el.removeAttribute('aria-current');
      }
    });
  }

  function viewHome() {
    const heroShowcase = DEFAULT_ITEMS.slice(0, 3).map(x => `
      <a class="hero-tag" href="#/item/${encodeURIComponent(x.id)}">
        <div class="media">
          ${renderMedia(x, art(x.kind, x.col, x.bg))}
          <span class="tag">${x.was > x.price ? `${money(x.price)} <s>${money(x.was)}</s>` : money(x.price)}</span>
        </div>
      </a>`).join('');

    const sellersHtml = SELLERS.map(s => `
      <li>
        <a class="seller" href="#/shop?seller=${encodeURIComponent(s.h)}">
          <span class="av" style="background:${esc(s.col)}">${esc(initials(s.n))}</span>
          <span class="seller-name">${esc(s.h)}</span>
          <span class="seller-rate"><span class="stars">${stars(s.r)}</span> ${s.r.toFixed(1)} (${s.c})</span>
        </a>
      </li>`).join('');

    const listingsHtml = allItems().map(x => cardHtml(x)).join('');

    return `
      <section class="hero">
        <div>
          <h1>Sell it fast. Buy it pre-loved.</h1>
          <p class="lede">Clothes from real closets. List an item in a minute, take offers, and chat with buyers before you ship.</p>
          <div class="hero-cta">
            <a class="btn btn-go btn-lg" href="#/shop">Shop all items</a>
            <a class="btn btn-line btn-lg" href="#/sell">List an item</a>
          </div>
          <ul class="perks">
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>Free to list</li>
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>Make offers on anything</li>
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>Message sellers first</li>
          </ul>
        </div>
        <div class="hero-tags" aria-label="Featured price tags">${heroShowcase}</div>
      </section>

      <section class="sec">
        <div class="sec-head">
          <h2>Top sellers</h2>
          <a href="#/shop">See all</a>
        </div>
        <ul class="sellers">${sellersHtml}</ul>
      </section>

      <section class="sec">
        <div class="sec-head">
          <h2>New listings</h2>
          <a href="#/shop">Filter and sort</a>
        </div>
        <ul class="grid">${listingsHtml}</ul>
      </section>`;
  }

  function viewShop() {
    const params = new URLSearchParams((location.hash.split('?')[1]) || '');
    const cat = params.get('cat') || 'All';
    const q = (params.get('q') || '').trim().toLowerCase();
    const sellerFilter = params.get('seller') || '';
    const condFilter = params.get('cond') || '';
    const sortBy = params.get('sort') || 'new';

    let items = allItems().filter(x => {
      if (cat !== 'All' && x.cat.toLowerCase() !== cat.toLowerCase()) return false;
      if (sellerFilter && x.seller !== sellerFilter) return false;
      if (condFilter && x.cond !== condFilter) return false;
      if (q) {
        const hay = `${x.title} ${x.brand} ${x.size} ${x.cat} ${x.cond} ${x.seller}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'low') items = [...items].sort((a, b) => a.price - b.price);
    else if (sortBy === 'high') items = [...items].sort((a, b) => b.price - a.price);
    else if (sortBy === 'popular') items = [...items].sort((a, b) => b.likes - a.likes);
    else items = [...items].sort((a, b) => a.days - b.days);

    const heading = sellerFilter ? `Listings from ${sellerFilter}` : (cat === 'All' ? 'Shop all items' : cat);

    return `
      <div class="page-head">
        <div>
          <h1 tabindex="-1">${esc(heading)}</h1>
          <p class="muted">Browse pre-loved pieces, filter by condition or price, and make an offer.</p>
        </div>
      </div>

      <form class="filters" id="filterForm">
        <div class="field">
          <label for="fCat">Category</label>
          <select id="fCat" name="cat">
            ${CATS.map(c => `<option value="${esc(c)}" ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="fCond">Condition</label>
          <select id="fCond" name="cond">
            <option value="">Any condition</option>
            ${CONDITIONS.map(c => `<option value="${esc(c)}" ${c === condFilter ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="fSort">Sort by</label>
          <select id="fSort" name="sort">
            <option value="new" ${sortBy === 'new' ? 'selected' : ''}>Newest first</option>
            <option value="low" ${sortBy === 'low' ? 'selected' : ''}>Price: low to high</option>
            <option value="high" ${sortBy === 'high' ? 'selected' : ''}>Price: high to low</option>
            <option value="popular" ${sortBy === 'popular' ? 'selected' : ''}>Most liked</option>
          </select>
        </div>
        <button type="submit" class="btn btn-ink">Apply</button>
        <a class="btn btn-line" href="#/shop">Reset</a>
      </form>

      <p class="count">${items.length} ${items.length === 1 ? 'item' : 'items'}${q ? ` matching “${esc(q)}”` : ''}</p>
      ${items.length
        ? `<ul class="grid">${items.map(x => cardHtml(x)).join('')}</ul>`
        : `<div class="empty"><h2>No items found</h2><p>Try clearing your search or changing the category filter.</p><a class="btn btn-go" href="#/shop">Show all items</a></div>`}`;
  }

  function viewItem(id) {
    const x = item(id);
    if (!x) {
      return `<div class="empty"><h2>Item not found</h2><p>This listing may have been removed.</p><a class="btn btn-go" href="#/">Back home</a></div>`;
    }
    const sl = seller(x.seller);
    const liked = S.likes.includes(x.id);
    const sold = isSold(x.id);
    const inBag = S.bag.includes(x.id);
    const mediaHtml = renderMedia(x, art(x.kind, x.col, x.bg));

    return `
      <a class="back" href="#/shop">
        <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
        Back to items
      </a>
      <div class="detail">
        <div class="media ${sold ? 'is-sold' : ''}">
          ${mediaHtml}
          <button type="button" class="like" data-like="${esc(x.id)}" aria-label="${liked ? 'Unlike' : 'Like'} ${esc(x.title)}" aria-pressed="${liked}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.2-4.6-9.5-9.2C.7 8.1 3.1 4 7.1 4c2.1 0 3.9 1.1 4.9 2.7C13 5.1 14.8 4 16.9 4c4 0 6.4 4.1 4.6 7.8C19.2 16.4 12 21 12 21z"/></svg>
          </button>
        </div>
        <div class="buybox">
          <div class="brand">${esc(x.brand)}</div>
          <h1 tabindex="-1">${esc(x.title)}</h1>
          <span class="tag tag-lg">${x.was > x.price ? `${money(x.price)} <s>${money(x.was)}</s>` : money(x.price)}</span>
          <ul class="facts">
            <li><span>Size</span>${esc(x.size)}</li>
            <li><span>Condition</span>${esc(x.cond)}</li>
            <li><span>Category</span>${esc(x.cat)}</li>
          </ul>
          <p class="desc">${esc(x.desc)}</p>
          <p class="listed">Listed ${x.days === 0 ? 'today' : `${x.days}d ago`} · ${x.likes + (liked ? 1 : 0)} likes</p>

          <div class="buy-actions">
            ${sold
              ? `<button type="button" class="btn btn-line btn-lg" disabled>Sold</button>`
              : `<button type="button" class="btn btn-go btn-lg" data-add-bag="${esc(x.id)}">${inBag ? 'In your bag — Go to bag' : 'Add to bag'}</button>
                 <button type="button" class="btn btn-line" data-open-offer="${esc(x.id)}">Make an offer</button>
                 <a class="btn btn-line" href="#/inbox/${encodeURIComponent(x.id)}">Message seller</a>`}
          </div>

          <div class="who">
            <span class="av" style="background:${esc(sl.col)}">${esc(initials(sl.n))}</span>
            <div>
              <a href="#/shop?seller=${encodeURIComponent(sl.h)}">${esc(sl.h)}</a>
              <p class="muted small"><span class="stars">${stars(sl.r)}</span> ${sl.r.toFixed(1)} (${sl.c} reviews) · ${esc(sl.bio)}</p>
            </div>
          </div>
        </div>
      </div>`;
  }

  function viewSell() {
    if (!need('#/sell')) return '';
    const previewItem = {
      id: 'preview',
      title: S.draftName.trim() || 'Your item title',
      kind: 'jacket',
      cat: 'Vintage',
      brand: 'Brand',
      size: 'M',
      price: 35,
      was: 0,
      cond: 'Like new',
      seller: S.user.h,
      col: '#2a6f97',
      bg: 1,
      likes: 0,
      days: 0,
      desc: '',
      photo: S.draftPhoto
    };

    const thumbHtml = S.draftPhoto
      ? `<img class="drop-thumb" src="${S.draftPhoto}" alt="Selected listing photo">`
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;

    return `
      <div class="page-head">
        <div>
          <h1 tabindex="-1">List an item</h1>
          <p class="muted">Upload a photo from your device, set your price, and publish right to your closet.</p>
        </div>
      </div>

      <div class="sell-grid">
        <form class="panel" id="lform" novalidate>
          <h2>Item details</h2>

          <div class="field">
            <label for="lphoto">Listing photo</label>
            <label class="drop" for="lphoto">
              ${thumbHtml}
              <strong>${S.draftPhoto ? 'Change uploaded photo' : 'Click to upload a photo from your device'}</strong>
              <span class="hint">JPG, PNG, or WebP — automatically resized for fast local saving</span>
              <input id="lphoto" name="photo" type="file" accept="image/*">
            </label>
            ${S.draftPhoto ? `<button type="button" class="link-btn" id="clearPhotoBtn">Remove photo</button>` : ''}
          </div>

          <div class="field">
            <label for="lt">Title</label>
            <input class="input" id="lt" name="title" type="text" placeholder="e.g. Sun-faded surf hoodie" value="${esc(S.draftName)}">
          </div>
          <div class="err" id="lerr" role="alert"></div>

          <div class="two">
            <div class="field">
              <label for="lc">Category</label>
              <select id="lc" name="cat">
                ${CATS.filter(c => c !== 'All').map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="lpr">Price (USD)</label>
              <input class="input" id="lpr" name="price" type="number" step="0.01" min="1" max="10000" placeholder="25">
            </div>
          </div>

          <div class="two">
            <div class="field">
              <label for="lb">Brand</label>
              <input class="input" id="lb" name="brand" type="text" placeholder="e.g. Carhartt, Uniqlo">
            </div>
            <div class="field">
              <label for="ls">Size</label>
              <select id="ls" name="size">
                ${SIZES.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="field">
            <label for="lo">Condition</label>
            <select id="lo" name="cond">
              ${CONDITIONS.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label for="ld">Description</label>
            <textarea id="ld" name="desc" placeholder="Share fit notes, fabric details, or minor wear."></textarea>
          </div>

          <button type="submit" class="btn btn-go btn-lg btn-block">Publish listing</button>
        </form>

        <aside class="panel preview">
          <h2>Live card preview</h2>
          <p class="preview-label">How it will look in New listings</p>
          <ul class="grid">${cardHtml(previewItem, { noLike: true, staticCard: true })}</ul>
        </aside>
      </div>`;
  }

  function viewLikes() {
    if (!need('#/likes')) return '';
    const likedItems = allItems().filter(x => S.likes.includes(x.id));
    return `
      <div class="page-head">
        <div>
          <h1 tabindex="-1">Saved items</h1>
          <p class="muted">Pieces you have liked while browsing.</p>
        </div>
      </div>
      ${likedItems.length
        ? `<ul class="grid">${likedItems.map(x => cardHtml(x)).join('')}</ul>`
        : `<div class="empty"><h2>No saved items yet</h2><p>Tap the heart icon on any listing to save it here.</p><a class="btn btn-go" href="#/shop">Browse items</a></div>`}`;
  }

  function viewBag() {
    if (!need('#/bag')) return '';
    const items = bagItems();
    const subtotal = items.reduce((sum, x) => sum + Number(x.price || 0), 0);
    const shipping = items.length ? 5 : 0;
    const total = subtotal + shipping;

    const linesHtml = items.map(x => `
      <div class="line">
        <a class="media" href="#/item/${encodeURIComponent(x.id)}">${renderMedia(x, art(x.kind, x.col, x.bg))}</a>
        <div>
          <a href="#/item/${encodeURIComponent(x.id)}">${esc(x.title)}</a>
          <p class="muted small">${esc(x.brand)}, size ${esc(x.size)} · ${esc(x.seller)}</p>
          <button type="button" class="link-btn" data-remove-bag="${esc(x.id)}">Remove</button>
        </div>
        <div class="price">${money(x.price)}</div>
      </div>`).join('');

    return `
      <div class="page-head">
        <div>
          <h1 tabindex="-1">Your bag</h1>
          <p class="muted">${items.length} ${items.length === 1 ? 'item' : 'items'} ready for checkout.</p>
        </div>
      </div>
      ${items.length
        ? `<div class="checkout">
            <div class="panel">${linesHtml}</div>
            <form class="panel sum" id="cform" novalidate>
              <h2>Delivery details</h2>
              <div class="field">
                <label for="cn">Full name</label>
                <input class="input" id="cn" type="text" value="${esc(S.user.n)}">
              </div>
              <div class="field">
                <label for="ca">Street address</label>
                <input class="input" id="ca" type="text" placeholder="123 Palm Way">
              </div>
              <div class="two">
                <div class="field">
                  <label for="cc">City</label>
                  <input class="input" id="cc" type="text" placeholder="Rexburg">
                </div>
                <div class="field">
                  <label for="cz">ZIP code</label>
                  <input class="input" id="cz" type="text" placeholder="83440">
                </div>
              </div>
              <div class="err" id="cerr" role="alert"></div>
              <dl>
                <dt>Items</dt><dd>${money(subtotal)}</dd>
                <dt>Shipping</dt><dd>${money(shipping)}</dd>
                <dt class="total">Total</dt><dd class="total">${money(total)}</dd>
              </dl>
              <button type="submit" class="btn btn-go btn-lg btn-block">Place demo order</button>
              <p class="secure muted">Prototype checkout — no real card charge occurs.</p>
            </form>
          </div>`
        : `<div class="empty"><h2>Your bag is empty</h2><p>Add an item from any listing page to start an order.</p><a class="btn btn-go" href="#/shop">Shop items</a></div>`}`;
  }

  function viewInbox(activeId) {
    if (!need('#/inbox')) return '';
    const threadKeys = Object.keys(S.threads);
    const currentId = activeId || (threadKeys[0] ? threadKeys[0].split(':')[1] : 't3');
    const targetItem = item(currentId) || DEFAULT_ITEMS[2];
    const threadKey = `${targetItem.seller}:${targetItem.id}`;
    const messages = S.threads[threadKey] || [];

    const threadsList = (threadKeys.length ? threadKeys : [threadKey]).map(k => {
      const [h, iid] = k.split(':');
      const it = item(iid) || targetItem;
      const msgs = S.threads[k] || [];
      const last = msgs[msgs.length - 1];
      return `<li>
        <a class="thread" href="#/inbox/${encodeURIComponent(it.id)}" aria-current="${it.id === targetItem.id ? 'true' : 'false'}">
          <div class="media">${renderMedia(it, art(it.kind, it.col, it.bg))}</div>
          <div>
            <strong>${esc(h)}</strong>
            <span class="muted small">${esc(it.title)}</span>
            <span class="small ${last && last.from !== S.user.h ? 'unread' : 'muted'}">${esc(last ? last.text : 'Start a conversation')}</span>
          </div>
        </a>
      </li>`;
    }).join('');

    const msgsHtml = messages.map(m => {
      const isMe = m.from === S.user.h;
      return `<div class="msg ${isMe ? 'me' : ''} ${m.offer ? 'offer' : ''}">
        <small>${esc(isMe ? 'You' : m.from)}${m.offer ? ` · Offer ${money(m.offer)}` : ''}</small>
        <div>${esc(m.text)}</div>
      </div>`;
    }).join('');

    return `
      <div class="page-head">
        <div>
          <h1 tabindex="-1">Messages</h1>
          <p class="muted">Chat with sellers and review offers on listings.</p>
        </div>
      </div>
      <div class="inbox chatting">
        <ul class="threads">${threadsList}</ul>
        <div class="chat">
          <div class="chat-head">
            <a class="btn btn-line back-to-list" href="#/inbox">All chats</a>
            <div class="media">${renderMedia(targetItem, art(targetItem.kind, targetItem.col, targetItem.bg))}</div>
            <div>
              <strong><a href="#/item/${encodeURIComponent(targetItem.id)}">${esc(targetItem.title)}</a></strong>
              <div class="muted small">${esc(targetItem.seller)} · ${money(targetItem.price)}</div>
            </div>
          </div>
          <div class="msgs">${msgsHtml || '<p class="muted small">No messages yet. Say hello or make an offer.</p>'}</div>
          <form class="send" id="mform">
            <input class="input" id="mt" type="text" placeholder="Write a message…">
            <button type="submit" class="btn btn-go">Send</button>
          </form>
        </div>
      </div>`;
  }

  function viewProfile() {
    if (!need('#/me')) return '';
    const shopItems = S.own;
    return `
      <div class="panel prof">
        <span class="av" style="background:${esc(S.user.col || '#2a6f97')}">${esc(initials(S.user.n))}</span>
        <div>
          <h1 tabindex="-1">${esc(S.user.n)}</h1>
          <p class="muted">${esc(S.user.h)}</p>
        </div>
        <div class="prof-body">
          <p>${esc(S.user.bio || 'Thrift hunter & occasional seller.')}</p>
          <ul class="stats">
            <li><b>${shopItems.length}</b><span>Listings</span></li>
            <li><b>${S.likes.length}</b><span>Saved</span></li>
            <li><b>${S.orders.length}</b><span>Orders</span></li>
          </ul>
          <div class="prof-actions">
            <a class="btn btn-go" href="#/sell">List an item</a>
            <button type="button" class="btn btn-line" id="editProfileBtn">Edit profile</button>
            <button type="button" class="btn btn-line" id="logoutBtn">Log out</button>
          </div>
        </div>
      </div>

      <div class="tabs" role="tablist">
        <button type="button" role="tab" data-ptab="shop" aria-selected="${S.ptab === 'shop'}">Your listings (${shopItems.length})</button>
        <button type="button" role="tab" data-ptab="orders" aria-selected="${S.ptab === 'orders'}">Orders (${S.orders.length})</button>
      </div>

      ${S.ptab === 'shop'
        ? (shopItems.length
            ? `<ul class="grid">${shopItems.map(x => cardHtml(x)).join('')}</ul>`
            : `<div class="empty"><h2>No listings yet</h2><p>Create your first listing with a photo to see it here.</p><a class="btn btn-go" href="#/sell">List an item</a></div>`)
        : (S.orders.length
            ? `<div class="panel">${S.orders.map(o => `<div class="line"><div><strong>${esc(o.title)}</strong><p class="muted small">Order ${esc(o.no)} · ${esc(o.date)}</p></div><div class="price">${money(o.price)}</div></div>`).join('')}</div>`
            : `<div class="empty"><h2>No orders yet</h2><p>Orders placed from your bag appear here.</p><a class="btn btn-go" href="#/shop">Shop items</a></div>`)}`;
  }

  function viewLogin() {
    const nextHash = decodeURIComponent(new URLSearchParams((location.hash.split('?')[1]) || '').get('next') || '#/me');
    return `
      <div class="panel auth">
        <h1 tabindex="-1">Log in</h1>
        <p class="muted">Sign in to save items, list clothes with photos, message sellers, and check out.</p>
        <form id="lginForm" data-next="${esc(nextHash)}" novalidate>
          <div class="field">
            <label for="lemail">Email</label>
            <input class="input" id="lemail" type="email" value="demo@sellit.test">
          </div>
          <div class="field">
            <label for="lpass">Password</label>
            <input class="input" id="lpass" type="password" value="demo123">
          </div>
          <div class="err" id="lgerr" role="alert"></div>
          <button type="submit" class="btn btn-go btn-lg btn-block">Log in</button>
        </form>
        <div class="demo">
          <strong>Demo credentials:</strong> <code>demo@sellit.test</code> / <code>demo123</code>
        </div>
      </div>`;
  }

  /* ---------- Dialog & Messaging Helpers ---------- */
  function openOfferDialog(itemId) {
    const x = item(itemId);
    const dlg = $('#dlg');
    if (!x || !dlg) return;
    dlg.innerHTML = `
      <form id="oform" data-id="${esc(x.id)}" novalidate>
        <h2>Make an offer</h2>
        <p class="muted small">Listed at ${money(x.price)} · ${esc(x.title)}</p>
        <div class="field">
          <label for="oa">Your offer (USD)</label>
          <input class="input" id="oa" type="number" step="1" min="1" placeholder="${Math.max(1, Math.round(x.price * 0.8))}">
        </div>
        <div class="err" id="oerr" role="alert"></div>
        <div class="two">
          <button type="button" class="btn btn-line" id="cancelDlgBtn">Cancel</button>
          <button type="submit" class="btn btn-go">Send offer</button>
        </div>
      </form>`;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  function openEditProfileDialog() {
    const dlg = $('#dlg');
    if (!S.user || !dlg) return;
    dlg.innerHTML = `
      <form id="eform" novalidate>
        <h2>Edit profile</h2>
        <div class="field">
          <label for="en">Display name</label>
          <input class="input" id="en" type="text" value="${esc(S.user.n)}">
        </div>
        <div class="field">
          <label for="eb">Bio</label>
          <textarea id="eb">${esc(S.user.bio || '')}</textarea>
        </div>
        <div class="err" id="eerr" role="alert"></div>
        <div class="two">
          <button type="button" class="btn btn-line" id="cancelDlgBtn">Cancel</button>
          <button type="submit" class="btn btn-go">Save changes</button>
        </div>
      </form>`;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  function closeDlg() {
    const dlg = $('#dlg');
    if (!dlg) return;
    if (typeof dlg.close === 'function' && dlg.open) dlg.close();
    else dlg.removeAttribute('open');
  }

  function sendMsg(itemId, text, isOffer = false, offerAmt = 0) {
    const x = item(itemId) || DEFAULT_ITEMS[2];
    const key = `${x.seller}:${x.id}`;
    if (!S.threads[key]) S.threads[key] = [];
    S.threads[key].push({
      from: S.user ? S.user.h : '@demo.buyer',
      text,
      time: 'Just now',
      offer: isOffer ? offerAmt : 0
    });
    save();
  }

  function fail(errId, msg, fieldId) {
    const errEl = $('#' + errId);
    if (errEl) errEl.textContent = msg;
    if (fieldId) {
      const f = $('#' + fieldId);
      if (f) {
        f.setAttribute('aria-invalid', 'true');
        f.focus();
      }
    }
    return false;
  }

  /* ---------- Main Render ---------- */
  function render(preserveScroll = false) {
    const r = route();
    const app = $('#main');
    syncChrome(r.path);
    if (!app) return;

    const prevY = preserveScroll ? window.scrollY : 0;
    let html = '';
    if (r.path === '') html = viewHome();
    else if (r.path === 'shop') html = viewShop();
    else if (r.path === 'item') html = viewItem(r.arg);
    else if (r.path === 'sell') html = viewSell();
    else if (r.path === 'likes') html = viewLikes();
    else if (r.path === 'bag') html = viewBag();
    else if (r.path === 'inbox') html = viewInbox(r.arg);
    else if (r.path === 'me') html = viewProfile();
    else if (r.path === 'login') html = viewLogin();
    else html = viewHome();

    app.innerHTML = html;
    if (preserveScroll) {
      window.scrollTo(0, prevY);
    } else {
      window.scrollTo(0, 0);
    }
  }

  /* ---------- Global Event Listeners ---------- */
  window.addEventListener('hashchange', () => render());

  document.addEventListener('click', e => {
    const likeBtn = e.target.closest('[data-like]');
    if (likeBtn) {
      if (!need(location.hash || '#/')) return;
      const id = likeBtn.getAttribute('data-like');
      const idx = S.likes.indexOf(id);
      if (idx >= 0) {
        S.likes.splice(idx, 1);
        toast('Removed from saved');
      } else {
        S.likes.push(id);
        toast('Saved to likes');
      }
      save();
      render(true);
      return;
    }

    const addBagBtn = e.target.closest('[data-add-bag]');
    if (addBagBtn) {
      if (!need(location.hash || '#/shop')) return;
      const id = addBagBtn.getAttribute('data-add-bag');
      if (S.bag.includes(id)) {
        nav('#/bag');
        return;
      }
      S.bag.push(id);
      save();
      toast('Added to bag');
      render(true);
      return;
    }

    const remBagBtn = e.target.closest('[data-remove-bag]');
    if (remBagBtn) {
      const id = remBagBtn.getAttribute('data-remove-bag');
      S.bag = S.bag.filter(x => x !== id);
      save();
      render(true);
      return;
    }

    const offerBtn = e.target.closest('[data-open-offer]');
    if (offerBtn) {
      if (!need(location.hash || '#/shop')) return;
      openOfferDialog(offerBtn.getAttribute('data-open-offer'));
      return;
    }

    if (e.target.closest('#clearPhotoBtn')) {
      S.draftPhoto = '';
      render(true);
      toast('Photo removed');
      return;
    }

    if (e.target.closest('#cancelDlgBtn')) {
      closeDlg();
      return;
    }

    if (e.target.closest('#editProfileBtn')) {
      openEditProfileDialog();
      return;
    }

    if (e.target.closest('#logoutBtn')) {
      S.user = null;
      save();
      toast('Logged out');
      nav('#/');
      return;
    }

    const tabBtn = e.target.closest('[data-ptab]');
    if (tabBtn) {
      S.ptab = tabBtn.getAttribute('data-ptab') || 'shop';
      save();
      render(true);
    }
  });

  document.addEventListener('input', e => {
    if (e.target && e.target.id === 'lt') {
      S.draftName = e.target.value;
      const previewTitle = $('.preview .card h3 a');
      if (previewTitle) {
        previewTitle.textContent = S.draftName.trim() || 'Your item title';
      }
    }
  });

  document.addEventListener('change', async e => {
    if (e.target && e.target.id === 'lphoto') {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        S.draftPhoto = await readListingPhoto(file);
        toast('Photo attached');
        render(true);
      } catch (err) {
        fail('lerr', err && err.message ? err.message : 'Could not load that photo.', 'lphoto');
      }
    }
  });

  document.addEventListener('submit', e => {
    const f = e.target;
    if (!(f instanceof HTMLFormElement)) return;
    e.preventDefault();

    if (f.id === 'searchForm') {
      const qVal = ($('#q') && $('#q').value.trim()) || '';
      nav(qVal ? `#/shop?q=${encodeURIComponent(qVal)}` : '#/shop');
      return;
    }

    if (f.id === 'filterForm') {
      const params = new URLSearchParams();
      const catVal = ($('#fCat') && $('#fCat').value) || 'All';
      const condVal = ($('#fCond') && $('#fCond').value) || '';
      const sortVal = ($('#fSort') && $('#fSort').value) || 'new';
      const curQ = new URLSearchParams((location.hash.split('?')[1]) || '').get('q') || '';
      const curSeller = new URLSearchParams((location.hash.split('?')[1]) || '').get('seller') || '';
      if (catVal !== 'All') params.set('cat', catVal);
      if (condVal) params.set('cond', condVal);
      if (sortVal !== 'new') params.set('sort', sortVal);
      if (curQ) params.set('q', curQ);
      if (curSeller) params.set('seller', curSeller);
      const qs = params.toString();
      nav(qs ? `#/shop?${qs}` : '#/shop');
      return;
    }

    if (f.id === 'lginForm') {
      const email = ($('#lemail') && $('#lemail').value.trim()) || '';
      const pass = ($('#lpass') && $('#lpass').value) || '';
      if (!email || !pass) return fail('lgerr', 'Enter your email and password.', 'lemail');
      S.user = Object.assign({}, DEMO_USER, { email });
      save();
      toast('Welcome back!');
      nav(f.dataset.next || '#/me');
      return;
    }

    if (f.id === 'lform') {
      if (!need('#/sell')) return;
      const t = ($('#lt') && $('#lt').value.trim()) || '';
      const p = Number($('#lpr') && $('#lpr').value);
      if (!t) return fail('lerr', 'Enter a title for your item.', 'lt');
      if (!(p >= 1)) return fail('lerr', 'Enter a price of at least $1.', 'lpr');
      if (p > 10000) return fail('lerr', 'Prices can be up to $10,000.', 'lpr');

      const c = ($('#lc') && $('#lc').value) || 'Vintage';
      const brand = (($('#lb') && $('#lb').value.trim()) || 'Unbranded');
      const size = (($('#ls') && $('#ls').value) || 'M');
      const cond = (($('#lo') && $('#lo').value) || 'Good');
      const desc = (($('#ld') && $('#ld').value.trim()) || 'Pre-loved item listed on Sellit.');
      const kindEntry = Object.entries(KIND_CAT).find(([, catName]) => catName === c);
      const kind = kindEntry ? kindEntry[0] : 'jacket';

      S.own.unshift({
        id: 'u' + Date.now(),
        title: t,
        cat: c,
        kind,
        brand,
        size,
        price: Math.round(p * 100) / 100,
        was: 0,
        cond,
        seller: S.user.h,
        col: '#2a6f97',
        bg: S.own.length + 2,
        likes: 0,
        days: 0,
        desc,
        photo: S.draftPhoto || '',
        img: S.draftPhoto || ''
      });
      S.draftPhoto = '';
      S.draftName = '';
      save();
      toast('Listing posted');
      S.ptab = 'shop';
      nav('#/me');
      return;
    }

    if (f.id === 'cform') {
      if (!need('#/bag')) return;
      const missing = ['cn', 'ca', 'cc', 'cz'].find(i => !($('#' + i) && $('#' + i).value.trim()));
      if (missing) return fail('cerr', 'Fill in every delivery field.', missing);
      if (!/^\d{5}(-\d{4})?$/.test($('#cz').value.trim())) return fail('cerr', 'Enter a 5-digit ZIP code.', 'cz');
      const list = bagItems();
      const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      list.forEach((x, i) => {
        S.soldIds.push(x.id);
        S.orders.unshift({
          id: x.id,
          title: x.title,
          price: x.price,
          date,
          no: 'SL' + String(Date.now() + i).slice(-6)
        });
      });
      S.bag = [];
      save();
      toast('Order placed (demo)');
      S.ptab = 'orders';
      nav('#/me');
      return;
    }

    if (f.id === 'oform') {
      const amt = Number($('#oa') && $('#oa').value);
      const x = item(f.dataset.id);
      if (!x) return;
      if (!(amt >= 1)) return fail('oerr', 'Enter an offer of at least $1.', 'oa');
      if (amt >= x.price) return fail('oerr', `Offers need to be below the listed price of ${money(x.price)}.`, 'oa');
      closeDlg();
      sendMsg(x.id, `Would you take ${money(amt)}?`, true, amt);
      toast('Offer sent');
      nav('#/inbox/' + encodeURIComponent(x.id));
      return;
    }

    if (f.id === 'mform') {
      const v = ($('#mt') && $('#mt').value.trim()) || '';
      if (!v) return;
      sendMsg(route().arg, v, false);
      render(true);
      const mt = $('#mt');
      if (mt) mt.focus();
      return;
    }

    if (f.id === 'eform') {
      const n = ($('#en') && $('#en').value.trim()) || '';
      if (!n) return fail('eerr', 'Enter your name.', 'en');
      S.user.n = n;
      S.user.bio = ($('#eb') && $('#eb').value.trim()) || '';
      const u = S.users.find(u => u.h === S.user.h);
      if (u) {
        u.n = n;
        u.bio = S.user.bio;
      }
      save();
      closeDlg();
      render(true);
      toast('Profile saved');
    }
  });

  /* ---------- Start ---------- */
  S.bag = S.bag.filter(id => item(id));
  render();
})();
