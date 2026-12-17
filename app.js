// MX5MY Parts Mart: main app
(function () {
const { autoSignIn, rotateKey, savedKey, forgetKey } = window.MX;
const { $, $$, esc, px, CATS, catOf, GENS, GCOL, KINDS, STATUS, COND, STATES, AVC, avColor, money, ts, ago, left, fmtDate, dmy, toLocalInput, wa, waId, waStore, waLink, telLink, waLabel, gensHTML, safeLink, sb, photoUrl, toast, errText, uploadPhoto, openModal, closeModal, twice, signInModal } = window.MX;

const LCOLS = 'id,owner_id,kind,title,price,negotiable,gens,category,condition,state,description,photos,link,status,start_price,buy_now,min_increment,ends_at,closed_at,winner_id,legacy,seller_name,is_test,created_at,updated_at';
const PCOLS = 'id,handle,avatar,gens,state,role,banned,created_at';

const S = {
  user: null, me: null, listings: [], profiles: {}, bids: [], ccount: {}, gbs: [], joins: [], notes: [],
  f: { q: '', gen: 'ALL', type: 'ALL', st: 'ALL', cat: 'ALL', sort: 'new', view: 'grid' }, af: 'live', gbf: 'open',
  view: 'market', mk: null, ctx: null, draft: null, gdraft: null, loaded: false, busy: false, up: 0, comments: []
};
const isAdmin = () => S.me?.role === 'admin' && !S.me?.banned;
const uid = () => S.user?.id || null;

// ---------- small helpers ----------
const setNotice = t => { const n = $('#notice'); n.hidden = !t; n.textContent = t || ''; };
const prof = id => { const p = S.profiles[id]; return { handle: p?.handle || 'member', av: avColor(p?.avatar), gens: (p?.gens || []).filter(g => GENS.includes(g)), wa: p?.whatsapp || '', state: p?.state || '', has: !!p }; };
const sellerOf = l => l.legacy || !l.owner_id ? { handle: l.seller_name || 'Club member', av: '#aeb6c2', wa: l.seller_contact || '', gens: [], state: '', sheet: true } : prof(l.owner_id);
const listingUrl = id => `${location.origin}${location.pathname}?l=${id}`;
const gbUrl = id => `${location.origin}${location.pathname}?g=${id}`;
const bidsFor = id => S.bids.filter(b => b.listing_id === id).sort((a, b) => b.amount - a.amount || ts(a.created_at) - ts(b.created_at));
function auc(l) {
  const bs = bidsFor(l.id), top = bs[0], ended = !!l.closed_at || ts(l.ends_at) <= Date.now();
  const next = top ? Number(top.amount) + Number(l.min_increment || 10) : Math.max(1, Number(l.start_price || 1));
  return { bs, top, ended, next, count: bs.length, winner: l.winner_id || (ended && top ? top.bidder_id : null) };
}
const priceTxt = l => {
  if (l.kind === 'auction') { const a = auc(l); return a.top ? money(a.top.amount) : (l.start_price != null ? money(l.start_price) : 'No bids'); }
  return l.price != null ? money(l.price) + (l.kind === 'want' ? ' budget' : '') : l.kind === 'trade' ? 'Open to trades' : l.kind === 'want' ? 'Wanted' : 'Make an offer';
};
const canPost = () => {
  if (!sb) { toast('This site is not connected to the database yet.'); return false; }
  if (!S.user) { signInModal(afterSignIn); return false; }
  if (!S.me) { profileForm(true); return false; }
  if (S.me.banned) { toast('Your account is blocked. Contact the club admin.'); return false; }
  return true;
};

// ---------- data ----------
async function loadAll() {
  if (!sb) return;
  const signed = !!S.user;
  const [l, p, b, c, g, j] = await Promise.all([
    sb.from('listings').select(LCOLS + (signed ? ',seller_contact' : '')).order('created_at', { ascending: false, nullsFirst: false }).limit(2000),
    sb.from('profiles').select(signed ? '*' : PCOLS),
    sb.from('bids').select('listing_id,bidder_id,amount,created_at').order('amount', { ascending: false }).limit(10000),
    sb.from('comments').select('listing_id').limit(20000),
    sb.from('group_buys').select('*').order('created_at', { ascending: false }),
    sb.from('gb_joins').select('*')
  ]);
  const err = [l, p, b, c, g, j].find(r => r.error);
  if (err) { setNotice("Couldn't load the club data: " + errText(err.error)); return; }
  S.listings = l.data; S.profiles = Object.fromEntries(p.data.map(x => [x.id, x])); S.bids = b.data;
  S.ccount = {}; for (const r of c.data) S.ccount[r.listing_id] = (S.ccount[r.listing_id] || 0) + 1;
  S.gbs = g.data; S.joins = j.data; S.me = S.user ? S.profiles[S.user.id] || null : null; S.loaded = true;
  if (S.listings.some(x => x.kind === 'auction' && !x.closed_at && ts(x.ends_at) <= Date.now()) && !loadAll.closing) {
    loadAll.closing = true; await sb.rpc('close_due_auctions'); loadAll.closing = false; return loadAll();
  }
  renderAll();
}
let reloadT; const reload = (ms = 400) => { clearTimeout(reloadT); reloadT = setTimeout(loadAll, ms); };

async function loadNotes() {
  if (!S.user) { S.notes = []; renderBell(); return; }
  const { data } = await sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(60);
  S.notes = data || []; renderBell();
}

// ---------- rendering ----------
function photoOr(l, cls = '') {
  const p = (l.photos || [])[0];
  return p ? `<img src="${esc(photoUrl(p))}" alt="" loading="lazy">` : `<div class="ph ${cls}" style="--c:${GCOL[(l.gens || [])[0]] || (l.kind === 'auction' ? '#e0941a' : '#2f6fdf')}">${px(l.kind === 'auction' ? 'gavel' : catOf(l.category).i)}</div>`;
}
function stamp(l) { return l.status === 'sold' ? '<span class="stamp">SOLD</span>' : l.status === 'reserved' ? '<span class="stamp res">RESERVED</span>' : ''; }
function card(l) {
  const p = sellerOf(l), cc = S.ccount[l.id] || 0;
  let meta = `<span class="av">${px('car', p.av)}</span>${esc(p.handle)} · ${ago(l.created_at) || 'from the old sheet'}`;
  let extra = '';
  if (l.kind === 'auction') {
    const a = auc(l);
    extra = `<div class="aucl">${a.count} bid${a.count === 1 ? '' : 's'} · ${a.ended ? 'ENDED' : `<span data-until="${esc(l.ends_at)}">${left(ts(l.ends_at) - Date.now())}</span>`}${l.buy_now && !a.ended ? ` · buy now ${money(l.buy_now)}` : ''}</div>`;
  }
  return `<button class="card${l.status !== 'active' ? ' sold' : ''}" type="button" data-item="${esc(l.id)}">
<div class="cimg">${photoOr(l)}<span class="rib t-${esc(l.kind)}">${KINDS[l.kind] || ''}</span>${l.is_test ? '<span class="rib tst">TEST</span>' : ''}${stamp(l)}</div>
<div class="cbody"><div class="price">${esc(priceTxt(l))}${l.kind !== 'auction' && l.negotiable && l.price != null ? ' <small>neg.</small>' : ''}${l.kind === 'auction' && auc(l).top ? ' <small>top bid</small>' : ''}</div><div class="ttl">${esc(l.title)}</div>${extra}${(l.gens || []).length ? `<div class="gens">${gensHTML(l.gens)}</div>` : ''}
<div class="who">${meta}${cc ? ` · ${cc} comment${cc === 1 ? '' : 's'}` : ''}</div></div></button>`;
}
function renderMarket() {
  const f = S.f, q = f.q.trim().toLowerCase();
  const all = S.listings.filter(l => l.kind !== 'auction');
  let items = all.filter(l => (f.gen === 'ALL' || (l.gens || []).includes(f.gen)) && (f.type === 'ALL' || l.kind === f.type) && (f.st === 'ALL' || l.status === f.st) && (f.cat === 'ALL' || l.category === f.cat)
    && (!q || (l.title + ' ' + l.description + ' ' + sellerOf(l).handle).toLowerCase().includes(q)));
  const pv = l => l.price == null ? null : Number(l.price), rank = { active: 0, reserved: 1, sold: 2 };
  items.sort((a, b) => rank[a.status] - rank[b.status] || (f.sort === 'low' ? (pv(a) ?? 1e12) - (pv(b) ?? 1e12) : f.sort === 'high' ? (pv(b) ?? -1) - (pv(a) ?? -1) : ts(b.created_at) - ts(a.created_at)));
  const lv = f.view === 'list' && items.length; $('#grid').hidden = !!lv; $('#list').hidden = !lv;
  if (lv) $('#list').innerHTML = `<table class="stack"><thead><tr><th>Date</th><th>Item</th><th>Gen</th><th>Price (RM)</th><th>Status</th><th>Seller</th><th>Contact</th><th>Notes</th><th>Photo</th></tr></thead><tbody>${items.map(l => { const p = sellerOf(l); return `<tr data-item="${esc(l.id)}"${l.status !== 'active' ? ' class="sold"' : ''}><td>${dmy(l.created_at)}</td><td><b>${esc(l.title)}</b>${l.kind !== 'sell' ? ` <span class="rib t-${esc(l.kind)}">${KINDS[l.kind]}</span>` : ''}</td><td><span class="gens">${gensHTML(l.gens)}</span></td><td class="pr">${l.price != null ? Number(l.price).toLocaleString('en-MY') : 'Offer'}</td><td>${l.status === 'active' ? 'Available' : `<span class="rib st-${l.status}">${STATUS[l.status]}</span>`}</td><td>${esc(p.handle)}</td><td>${!S.user ? '<span class="mut">Sign in</span>' : waLink(p.wa) ? `<a class="walink" href="${esc(waLink(p.wa, `Hi ${p.handle}, I'm interested in your MX5MY Marketplace post: ${l.title}\n${listingUrl(l.id)}`))}" target="_blank" rel="noopener">WHATSAPP</a> <small>${esc(waLabel(p.wa))}</small>` : '<span class="mut">none</span>'}</td><td class="nt">${esc(l.description)}</td><td>${(l.photos || []).length ? 'Yes' : 'No'}</td></tr>`; }).join('')}</tbody></table>`;
  $('#grid').innerHTML = items.length ? items.map(card).join('') : `<div class="empty pan">${px('crate')}<p>${!S.loaded ? 'Loading the shelf…' : all.length ? 'Nothing matches those filters.' : 'The shelf is empty. Be the first to list a part.'}</p>${S.loaded && !all.length ? '<button class="btn yel" type="button" data-list>+ LIST AN ITEM</button>' : ''}</div>`;
  if (S.loaded) {
    const act = all.filter(l => l.status === 'active').length, live = S.listings.filter(l => l.kind === 'auction' && !auc(l).ended).length, open = S.gbs.filter(g => gbState(g).open).length;
    $('#stats').textContent = `${act} item${act === 1 ? '' : 's'} up for grabs · ${live} live auction${live === 1 ? '' : 's'} · ${open} group buy${open === 1 ? '' : 's'} open`;
  }
}
function renderAuctions() {
  const all = S.listings.filter(l => l.kind === 'auction');
  const live = all.filter(l => !auc(l).ended);
  $('#aucLiveN').textContent = live.length;
  let list = S.af === 'live' ? live.sort((a, b) => ts(a.ends_at) - ts(b.ends_at))
    : S.af === 'ended' ? all.filter(l => auc(l).ended).sort((a, b) => ts(b.ends_at) - ts(a.ends_at))
    : all.filter(l => l.owner_id === uid() || bidsFor(l.id).some(b => b.bidder_id === uid()));
  $('#aucGrid').innerHTML = list.map(card).join('') || `<div class="empty pan">${px('gavel')}<p>${S.af === 'live' ? 'No live auctions right now. Got something rare? Auction it.' : S.af === 'mine' && !S.user ? 'Sign in to see your bids and auctions.' : 'Nothing here yet.'}</p>${S.af === 'live' ? '<button class="btn yel" type="button" data-newauction>+ START AN AUCTION</button>' : ''}</div>`;
}

// group buys
const gbJoins = g => S.joins.filter(j => j.gb_id === g.id).sort((a, b) => ts(a.created_at) - ts(b.created_at));
const gbUnits = g => gbJoins(g).reduce((s, j) => s + j.qty, 0);
function gbState(g) {
  const u = gbUnits(g);
  if (g.status === 'cancelled') return { k: 'cancelled', t: 'CANCELLED', open: false };
  if (g.status === 'closed') return u >= g.min_slots ? { k: 'go', t: 'CLOSED · GOING AHEAD', open: false } : { k: 'closed', t: 'CLOSED', open: false };
  if (g.max_slots && u >= g.max_slots) return { k: 'full', t: 'FULL · GOING AHEAD', open: false };
  if (g.ends_at && Date.now() > ts(g.ends_at)) return u >= g.min_slots ? { k: 'go', t: 'ENDED · GOING AHEAD', open: false } : { k: 'fail', t: 'ENDED · TARGET MISSED', open: false };
  return { k: 'open', t: u >= g.min_slots ? 'TARGET HIT · STILL OPEN' : 'OPEN', open: true };
}
function bar(g) {
  const u = gbUnits(g), tot = g.max_slots || Math.max(g.min_slots, u), pct = Math.min(100, u / tot * 100), mp = Math.min(100, g.min_slots / tot * 100);
  return `<div class="bar" role="img" aria-label="${u} of ${g.max_slots || g.min_slots} slots"><i style="width:${pct}%"></i>${g.max_slots && g.min_slots < g.max_slots ? `<b style="left:calc(${mp}% - 2px)"></b>` : ''}</div><div class="barl"><span>${u} / ${g.max_slots || g.min_slots} slots</span><span>${g.max_slots && g.min_slots < g.max_slots ? 'red line: target ' + g.min_slots : 'target ' + g.min_slots}</span></div>`;
}
function gbCard(g) {
  const p = prof(g.organiser_id), s = gbState(g);
  return `<button class="gcard pan" type="button" data-gb="${esc(g.id)}"><div class="gimg">${g.photos?.[0] ? `<img src="${esc(photoUrl(g.photos[0]))}" alt="" loading="lazy">` : `<div class="ph" style="--c:${GCOL[(g.gens || [])[0]] || '#9a4fd0'}">${px('group', '#e2353d')}</div>`}</div>
<div class="gbody"><div class="dh"><span class="rib st-${s.k}">${s.t}</span>${g.is_test ? '<span class="rib tst">TEST</span>' : ''}</div><div class="ttl">${esc(g.title)}</div><div class="price">${money(g.price)}<small> / slot</small></div>${bar(g)}
<div class="who"><span class="av">${px('car', p.av)}</span>${esc(p.handle)}${g.ends_at && s.open ? ` · <span data-until="${esc(g.ends_at)}">${left(ts(g.ends_at) - Date.now())}</span>` : ''}${gbJoins(g).some(j => j.user_id === uid()) ? " · <b class=\"in\">YOU'RE IN</b>" : ''}</div></div></button>`;
}
function renderGb() {
  const f = S.gbf;
  let l = S.gbs.filter(g => f === 'open' ? gbState(g).open : f === 'done' ? !gbState(g).open : (g.organiser_id === uid() || gbJoins(g).some(j => j.user_id === uid())));
  l.sort((a, b) => f === 'open' ? (ts(a.ends_at) || 9e15) - (ts(b.ends_at) || 9e15) : ts(b.created_at) - ts(a.created_at));
  $('#gbOpenN').textContent = S.gbs.filter(g => gbState(g).open).length;
  $('#gbGrid').innerHTML = l.map(gbCard).join('') || `<div class="empty pan">${px('group')}<p>${f === 'open' ? 'No group buys running. Start one and rally the club.' : 'Nothing here yet.'}</p>${f === 'open' ? '<button class="btn yel" type="button" data-newgb>+ START A GROUP BUY</button>' : ''}</div>`;
}
function rowItem(l) { return `<button class="rowi pan" type="button" data-item="${esc(l.id)}"><span class="rthumb">${photoOr(l)}</span><span class="rt"><b>${esc(l.title)}</b><small>${esc(priceTxt(l))} · ${l.status === 'active' ? KINDS[l.kind] : STATUS[l.status]} · ${ago(l.created_at)}</small></span></button>`; }
function rowGb(g) { return `<button class="rowi pan" type="button" data-gb="${esc(g.id)}"><span class="rthumb">${g.photos?.[0] ? `<img src="${esc(photoUrl(g.photos[0]))}" alt="">` : `<span class="ph" style="--c:#9a4fd0">${px('group')}</span>`}</span><span class="rt"><b>${esc(g.title)}</b><small>${gbUnits(g)}/${g.max_slots || g.min_slots} slots · ${gbState(g).t}</small></span></button>`; }
function renderGarage() {
  const el = $('#garageBody');
  if (!S.user) { el.innerHTML = `<div class="empty pan">${px('garage')}<p>Sign in to get your own garage: a handle, your listings, auctions and group buys.</p><button class="btn yel" type="button" data-join>JOIN</button> <button class="btn" type="button" data-signin>SIGN IN</button></div>`; return; }
  const p = S.me, pp = prof(uid());
  const mine = S.listings.filter(l => l.owner_id === uid()), org = S.gbs.filter(g => g.organiser_id === uid()), joined = S.gbs.filter(g => g.organiser_id !== uid() && gbJoins(g).some(j => j.user_id === uid()));
  const bidOn = S.listings.filter(l => l.kind === 'auction' && l.owner_id !== uid() && bidsFor(l.id).some(b => b.bidder_id === uid()));
  const sec = (t, arr, fn, empty) => `<section><h3 class="sh">${t} <span>${arr.length}</span></h3>${arr.length ? `<div class="rows">${arr.map(fn).join('')}</div>` : `<p class="emptyl">${empty}</p>`}</section>`;
  el.innerHTML = `<section class="pan profc">${p ? `<span class="av xl">${px('car', pp.av)}</span><h2>${esc(pp.handle)}</h2>${p.role === 'admin' ? '<span class="rib">ADMIN</span>' : ''}<div class="gens">${gensHTML(pp.gens) || '<span class="mut">No gens picked</span>'}</div><p class="mut">${esc(pp.state || 'Location not set')} · ${pp.wa ? 'WhatsApp on' : 'No WhatsApp yet'}</p><div class="frow"><button class="btn" type="button" data-prof>EDIT PROFILE</button>${p.role === 'admin' ? '<a class="btn yel" href="admin.html">ADMIN PAGE</a>' : ''}<button class="btn" type="button" data-device>USE ON ANOTHER DEVICE</button><button class="btn ghost" type="button" data-signout>Sign out</button></div>`
    : `<span class="av xl">${px('car', '#e2353d')}</span><h2>NEW DRIVER</h2><p class="mut">Pick a handle to start listing.</p><button class="btn yel" type="button" data-prof>PRESS START</button><button class="btn ghost" type="button" data-signout>Sign out</button>`}</section>
${sec('MY LISTINGS', mine.sort((a, b) => ts(b.created_at) - ts(a.created_at)), rowItem, 'Nothing listed. Clear out that spare parts shelf.')}
${sec("AUCTIONS I'VE BID ON", bidOn, rowItem, 'No bids yet.')}
${sec('GROUP BUYS I RUN', org, rowGb, 'None yet.')}
${sec("GROUP BUYS I'M IN", joined, rowGb, "You haven't joined any yet.")}`;
}
function renderMe() {
  const pp = prof(uid());
  $('#meAv').innerHTML = px('car', S.me ? pp.av : '#ffce3a');
  $('#meName').textContent = S.me ? pp.handle : S.user ? 'PRESS START' : 'JOIN / SIGN IN';
  $('#bellBtn').hidden = !S.user;
}
function renderBell() { const n = S.notes.filter(x => !x.read).length; $('#bellN').hidden = !n; $('#bellN').textContent = n > 9 ? '9+' : n; }
function renderAll() {
  renderMe(); renderMarket(); renderAuctions(); renderGb(); renderGarage(); renderBell();
  if (S.me?.banned) setNotice('Your account is blocked, so you can browse but not post, bid or comment. Contact the club admin if this is a mistake.');
  refreshModal();
}
function refreshModal() {
  if (!S.ctx || !['view', 'gbv'].includes(S.mk) || $('#modal').hidden) return;
  const a = document.activeElement; if (a && a.matches('#mbody input,#mbody textarea,#mbody select')) return;
  const st = $('.mbox').scrollTop; S.mk === 'view' ? openItem(S.ctx.id, true) : openGb(S.ctx.id, true); $('.mbox').scrollTop = st;
}

// WhatsApp + call buttons for a seller/organiser. Numbers only show to signed-in members.
function contactHTML(p, text) {
  if (!S.user) return `<div class="contact"><button class="btn grn" type="button" data-signin>SIGN IN TO CONTACT ${esc(p.handle).toUpperCase()}</button></div>`;
  const w = waLink(p.wa, text), t = telLink(p.wa);
  if (!w) return `<p class="hint">${esc(p.handle)} hasn't added WhatsApp yet. Ask in the comments below.</p>`;
  return `<div class="contact"><a class="btn grn" href="${esc(w)}" target="_blank" rel="noopener">WHATSAPP</a>${t ? `<a class="btn" href="${esc(t)}">CALL</a>` : ''}<span class="num">${esc(waLabel(p.wa))}</span></div><p class="hint">WhatsApp opens with a message that links to this post.${t ? ' CALL uses your phone line; for a WhatsApp call, open the chat and tap the call icon.' : ''}</p>`;
}

// ---------- listing detail ----------
function gallery(ph, fallback) {
  if (!ph?.length) return `<div class="galw"><div class="gal one">${fallback}</div></div>`;
  return `<div class="galw"><div class="gal" id="gal">${ph.map(p => `<img src="${esc(photoUrl(p))}" alt="">`).join('')}</div>${ph.length > 1 ? `<button class="gnav l" type="button" data-act="gal-p" aria-label="Previous photo">◀</button><button class="gnav r" type="button" data-act="gal-n" aria-label="Next photo">▶</button><span class="gcount">${ph.length} photos</span>` : ''}</div>`;
}
async function openItem(id, keep) {
  const l = S.listings.find(x => x.id === id); if (!l) { if (keep) closeModal(); else toast("That listing isn't available any more."); return; }
  S.mk = 'view'; S.ctx = l;
  if (!keep || S.commentsFor !== id) { S.comments = []; S.commentsFor = id; loadComments(id); }
  const p = sellerOf(l), mine = l.owner_id && l.owner_id === uid(), url = listingUrl(l.id);
  const waMsg = `Hi ${p.handle}, I'm interested in your MX5MY Marketplace post: ${l.title}\n${url}`;
  const link = safeLink(l.link);
  let aucHTML = '';
  if (l.kind === 'auction') {
    const a = auc(l), winner = a.winner ? prof(a.winner) : null;
    aucHTML = `<div class="aucbox pan2"><div class="aucrow"><div><small>${a.top ? 'TOP BID' : 'STARTING BID'}</small><b class="price big">${a.top ? money(a.top.amount) : money(l.start_price || 1)}</b></div><div><small>${a.ended ? 'ENDED' : 'CLOSES'}</small><b>${a.ended ? fmtDate(l.closed_at || l.ends_at) : `<span data-until="${esc(l.ends_at)}">${left(ts(l.ends_at) - Date.now())}</span>`}</b></div>${l.buy_now ? `<div><small>BUY NOW</small><b>${money(l.buy_now)}</b></div>` : ''}</div>
${a.ended ? `<p class="win">${winner ? `Won by <b>${esc(winner.handle)}</b>${a.winner === uid() ? ' (that’s you! Contact the seller to arrange payment)' : ''}.` : 'Ended with no bids.'}</p>`
  : mine ? '<p class="hint">This is your auction. Bidders show up below as they come in.</p>'
  : `<div class="joinbox"><span>Your bid RM</span><input id="bidAmt" type="number" inputmode="decimal" min="${a.next}" step="1" value="${a.next}" aria-label="Bid amount"><button class="btn yel" type="button" data-act="bid">BID</button>${l.buy_now ? `<button class="btn grn" type="button" data-act="buynow">BUY NOW ${money(l.buy_now)}</button>` : ''}</div><p class="hint">Minimum next bid ${money(a.next)} (steps of ${money(l.min_increment || 10)}). Bids can't be taken back.</p>`}
<h3>BIDS (${a.count})</h3><ol class="plist">${a.bs.slice(0, 30).map((b, i) => `<li${i === 0 ? ' class="top"' : ''}><span class="av">${px('car', prof(b.bidder_id).av)}</span>${esc(prof(b.bidder_id).handle)}<small>${ago(b.created_at)}</small><b>${money(b.amount)}</b></li>`).join('') || '<li class="mut">No bids yet. Be the first.</li>'}</ol></div>`;
  }
  openModal(`${gallery(l.photos, `<div class="ph" style="--c:${GCOL[(l.gens || [])[0]] || '#2f6fdf'}">${px(l.kind === 'auction' ? 'gavel' : catOf(l.category).i)}</div>`)}
<div class="dh"><span class="rib t-${esc(l.kind)}">${KINDS[l.kind]}</span>${l.kind === 'auction' ? '<span class="rib beta-rib">BETA</span>' : ''}${l.status !== 'active' ? `<span class="rib st-${l.status}">${STATUS[l.status]}</span>` : ''}${l.is_test ? '<span class="rib tst">TEST</span>' : ''}</div>
<h2 tabindex="-1">${esc(l.title)}</h2>${l.kind !== 'auction' ? `<div class="price big">${esc(priceTxt(l))}${l.negotiable && l.price != null ? ' <small>negotiable</small>' : ''}</div>` : ''}
${aucHTML}
<dl class="facts"><dt>Fits</dt><dd>${gensHTML(l.gens) || 'Not specified'}</dd><dt>Category</dt><dd>${catOf(l.category).n}</dd>${l.condition ? `<dt>Condition</dt><dd>${esc(l.condition)}</dd>` : ''}${l.state ? `<dt>Location</dt><dd>${esc(l.state)}</dd>` : ''}<dt>Listed</dt><dd>${l.created_at ? ago(l.created_at) : 'From the old sheet'}</dd>${link ? `<dt>Link</dt><dd><a href="${esc(link)}" target="_blank" rel="noopener nofollow">${esc(link.replace(/^https:\/\//, '').slice(0, 48))}${link.length > 56 ? '…' : ''}</a></dd>` : ''}</dl>
${l.description ? `<p class="desc">${esc(l.description)}</p>` : ''}
<div class="seller pan2"><span class="av lg">${px('car', p.av)}</span><div><b>${esc(p.handle)}</b><small>${p.sheet ? 'Listed on the old Google Sheet' : (p.gens.join(' · ') || 'Club member')}${p.state ? ' · ' + esc(p.state) : ''}</small></div></div>
${!mine ? contactHTML(p, waMsg) : ''}
<div class="mfoot">
${mine || isAdmin() ? `<div class="seg" role="group" aria-label="Status">${['active', 'reserved', 'sold'].map(s => `<button type="button" class="chip" data-act="st" data-v="${s}" aria-pressed="${l.status === s}">${s === 'active' ? 'AVAILABLE' : STATUS[s]}</button>`).join('')}</div>` : ''}
${mine || isAdmin() ? `<button class="btn ghost" type="button" data-act="del">Delete</button><button class="btn" type="button" data-act="edit">Edit</button>` : ''}
<button class="btn" type="button" data-act="share">Copy link</button>
</div>
<h3>COMMENTS (<span id="cN">${S.ccount[l.id] || 0}</span>)</h3>
<p class="hint">Public questions and answers. The seller and everyone who comments gets a notification.</p>
<div id="clist" class="clist">${commentsHTML(l)}</div>
${S.user && S.me && !S.me.banned ? `<form id="cf" class="cform" novalidate><textarea id="cbody" rows="2" maxlength="1000" placeholder="Ask a question or leave a comment…" aria-label="Comment"></textarea><button class="btn yel" type="submit">POST</button></form>`
  : S.user && !S.me ? '<p class="hint"><button class="btn" type="button" data-prof>PICK A HANDLE TO COMMENT</button></p>'
  : !S.user ? '<p class="hint"><button class="btn" type="button" data-signin>SIGN IN TO COMMENT</button> <button class="btn ghost" type="button" data-join>Join</button></p>' : ''}`, r => {
    const cf = $('#cf', r);
    cf && cf.addEventListener('submit', async e => {
      e.preventDefault(); const t = $('#cbody', r), body = t.value.trim(); if (!body || S.busy) return; S.busy = true;
      const { error } = await sb.from('comments').insert({ listing_id: l.id, author_id: uid(), body });
      S.busy = false; if (error) return toast(errText(error));
      t.value = ''; S.ccount[l.id] = (S.ccount[l.id] || 0) + 1; loadComments(l.id);
    });
  });
  if (!keep) history.replaceState(null, '', `?l=${l.id}${location.hash}`);
}
function commentsHTML(l) {
  if (S.commentsFor !== l.id) return '';
  if (!S.comments.length) return '<p class="mut">No comments yet.</p>';
  return S.comments.map(c => { const p = prof(c.author_id), own = c.author_id === uid(), seller = c.author_id === l.owner_id; return `<div class="cmt"><span class="av">${px('car', p.av)}</span><div><b>${esc(p.handle)}</b>${seller ? ' <span class="rib">SELLER</span>' : ''} <small>${ago(c.created_at)}</small><p>${esc(c.body)}</p></div>${own || l.owner_id === uid() || isAdmin() ? `<button class="cdel" type="button" data-act="cdel" data-id="${c.id}" aria-label="Delete comment">×</button>` : ''}</div>`; }).join('');
}
async function loadComments(id) {
  const { data, error } = await sb.from('comments').select('id,listing_id,author_id,body,created_at').eq('listing_id', id).order('created_at');
  if (error || S.commentsFor !== id) return;
  S.comments = data; S.ccount[id] = data.length;
  const el = $('#clist'); if (el && S.ctx?.id === id) { el.innerHTML = commentsHTML(S.ctx); const n = $('#cN'); if (n) n.textContent = data.length; }
}

// ---------- group buy detail ----------
function openGb(id, keep) {
  const g = S.gbs.find(x => x.id === id); if (!g) { if (keep) closeModal(); else toast("That group buy isn't available any more."); return; }
  S.mk = 'gbv'; S.ctx = g;
  const p = prof(g.organiser_id), mine = g.organiser_id === uid(), js = gbJoins(g), my = js.find(j => j.user_id === uid()), s = gbState(g), u = gbUnits(g);
  const rem = g.max_slots ? g.max_slots - u + (my?.qty || 0) : 99;
  openModal(`${gallery(g.photos, `<div class="ph" style="--c:#9a4fd0">${px('group', '#e2353d')}</div>`)}
<div class="dh"><span class="rib st-${s.k}">${s.t}</span>${g.is_test ? '<span class="rib tst">TEST</span>' : ''}</div>
<h2 tabindex="-1">${esc(g.title)}</h2><div class="price big">${money(g.price)} <small>per slot</small></div>${bar(g)}
<dl class="facts"><dt>Organiser</dt><dd><span class="av">${px('car', p.av)}</span>${esc(p.handle)}</dd>${(g.gens || []).length ? `<dt>Fits</dt><dd>${gensHTML(g.gens)}</dd>` : ''}<dt>Goes ahead at</dt><dd>${g.min_slots} slots</dd>${g.max_slots ? `<dt>Closes at</dt><dd>${g.max_slots} slots</dd>` : ''}${g.ends_at ? `<dt>Deadline</dt><dd>${fmtDate(g.ends_at)}${s.open ? ` · <span data-until="${esc(g.ends_at)}">${left(ts(g.ends_at) - Date.now())}</span>` : ''}</dd>` : ''}</dl>
${g.description ? `<p class="desc">${esc(g.description)}</p>` : ''}
<h3>IN THE CAR · ${js.length} driver${js.length === 1 ? '' : 's'}, ${u} slot${u === 1 ? '' : 's'}</h3>
<ol class="plist">${js.map(j => { const q = prof(j.user_id); return `<li><span class="av">${px('car', q.av)}</span>${esc(q.handle)}<b>×${j.qty}</b></li>`; }).join('') || '<li class="mut">Nobody yet. Be the first.</li>'}</ol>
${s.open ? (rem > 0 || my ? `<div class="joinbox"><span>Slots</span><button class="btn sq" type="button" data-act="q-" aria-label="Fewer">−</button><input id="qty" type="number" min="1" max="${Math.max(1, rem)}" value="${my ? my.qty : 1}" inputmode="numeric" aria-label="Slots"><button class="btn sq" type="button" data-act="q+" aria-label="More">+</button><button class="btn yel" type="button" data-act="join">${my ? 'UPDATE' : 'JOIN'}</button>${my ? '<button class="btn ghost" type="button" data-act="leave">Leave</button>' : ''}</div>` : '<p class="hint">All slots taken.</p>') : (my ? `<p class="hint">You're in for ${my.qty} slot${my.qty === 1 ? '' : 's'}. The organiser will be in touch.</p>` : '')}
<div class="mfoot">${mine || isAdmin() ? `<button class="btn ghost" type="button" data-act="gb-del">Delete</button>${s.open ? '<button class="btn ghost" type="button" data-act="gb-cancel">Cancel run</button><button class="btn" type="button" data-act="gb-close">Close now</button><button class="btn" type="button" data-act="gb-edit">Edit</button>' : ''}<button class="btn yel" type="button" data-act="copy">Copy buyer list</button>` : ''}<button class="btn" type="button" data-act="share">Copy link</button></div>${!mine ? `<h3>CONTACT THE ORGANISER</h3>` + contactHTML(p, `Hi ${p.handle}, about the MX5MY Marketplace group buy: ${g.title}\n${gbUrl(g.id)}`) : ''}`);
  if (!keep) history.replaceState(null, '', `?g=${g.id}${location.hash}`);
}

// ---------- forms ----------
function chipsHTML(name, opts, sel, multi) { return `<div class="chips" data-name="${name}"${multi ? ' data-multi' : ''}>${opts.map(([v, l, x]) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${multi ? sel.includes(v) : sel === v}"${x || ''}>${l}</button>`).join('')}</div>`; }
const genOpts = () => GENS.map(g => [g, g, ` style="--c:${GCOL[g]}"`]);
const stateOpts = v => '<option value="">Choose…</option>' + STATES.map(s => `<option${s === v ? ' selected' : ''}>${s}</option>`).join('');
function bindForm(r, d, submit, max, onChange) {
  const f = $('#f', r);
  f.addEventListener('click', e => {
    const c = e.target.closest('.chip');
    if (c && c.parentElement.dataset.name) { const g = c.parentElement, n = g.dataset.name;
      if (g.hasAttribute('data-multi')) { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); d[n] = $$('[aria-pressed=true]', g).map(x => x.dataset.v); }
      else { $$('.chip', g).forEach(x => x.setAttribute('aria-pressed', x === c)); d[n] = c.dataset.v; }
      onChange && onChange(n); return; }
    const rm = e.target.closest('[data-rm]'); if (rm) { d.photos.splice(+rm.dataset.rm, 1); drawThumbs(r, d, max); }
    if (e.target.closest('[data-discard]')) { S[e.target.closest('[data-discard]').dataset.discard] = null; closeModal(); }
  });
  const upd = e => { const t = e.target; if (t.id === 'f-files') { if (e.type === 'change' && t.files.length) addPhotos([...t.files], d, max, r); return; } if (t.name) d[t.name] = t.type === 'checkbox' ? t.checked : t.value; };
  f.addEventListener('input', upd); f.addEventListener('change', upd);
  f.addEventListener('submit', async e => { e.preventDefault(); if (S.busy || S.up) return; const b = $('[type=submit]', f); S.busy = true; b.disabled = true; try { await submit(r); } catch (x) { toast(errText(x)); } finally { S.busy = false; b.disabled = false; } });
  if (max) drawThumbs(r, d, max);
}
function drawThumbs(r, d, max) {
  const t = $('#thumbs', r); if (!t) return;
  t.innerHTML = d.photos.map((p, i) => `<div class="th"><img src="${esc(photoUrl(p))}" alt=""><button type="button" class="thx" data-rm="${i}" aria-label="Remove photo">×</button></div>`).join('')
    + (S.up ? `<div class="th up">UPLOADING ${S.up}…</div>` : '')
    + (!S.up && d.photos.length < max ? `<label class="th add">${px('crate')}<span>+ PHOTOS</span><input type="file" accept="image/*" multiple hidden id="f-files"></label>` : '');
}
async function addPhotos(files, d, max, r) {
  const list = files.slice(0, max - d.photos.length);
  if (files.length > list.length) toast(`Only ${max} photos allowed. Added the first ${list.length}.`);
  for (const f of list) { S.up = list.length - list.indexOf(f); drawThumbs(r, d, max); try { d.photos.push(await uploadPhoto(f, uid())); } catch (e) { toast(errText(e)); } }
  S.up = 0; drawThumbs(r, d, max); saveDrafts();
}
function saveDrafts() { try { localStorage.setItem('mx5my-drafts', JSON.stringify({ draft: S.draft, gdraft: S.gdraft })); } catch { } }
function loadDrafts() { try { const d = JSON.parse(localStorage.getItem('mx5my-drafts') || '{}'); S.draft = d.draft || null; S.gdraft = d.gdraft || null; } catch { } }

function profileForm(first) {
  const p = S.me || {}; const d = S.pd = { handle: p.handle || '', avatar: p.avatar || '#e2353d', gens: [...(p.gens || [])], whatsapp: p.whatsapp || '', state: p.state || '' };
  S.mk = 'prof';
  openModal(`<form id="f" class="form" novalidate>${first ? `<div class="insert"><span class="bigcar">${px('car', '#e2353d')}</span><h2 tabindex="-1">NEW DRIVER</h2><p>Pick a handle. It's how the club sees you on listings, bids and comments.</p></div>` : '<h2 tabindex="-1">EDIT PROFILE</h2>'}
<label class="lbl" for="p-handle">HANDLE</label><input id="p-handle" name="handle" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. popup_pete" value="${esc(d.handle)}"><p class="hint" id="p-err">3 to 16 letters, numbers or _</p>
<label class="lbl">YOUR RIDE COLOUR</label><div class="avc">${chipsHTML('avatar', AVC.map(([n, c]) => [c, `<span class="ci">${px('car', c)}</span>${n}`]), d.avatar)}</div>
<label class="lbl">GENS YOU OWN</label>${chipsHTML('gens', genOpts(), d.gens, 1)}
<label class="lbl" for="p-wa">WHATSAPP PHONE NUMBER <small>required, so members can reach you about your posts</small></label><input id="p-wa" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="012-345 6789" value="${esc(d.whatsapp ? waLabel(d.whatsapp) : '')}"><p class="hint" id="p-wa-ok">The number your WhatsApp is on. Malaysian numbers like 012-345 6789 are fine; other countries start with + and the country code. Only signed-in members see it. Already set up a WhatsApp username? You can type that instead.</p>
<label class="lbl" for="p-state">STATE</label><select id="p-state" name="state">${stateOpts(d.state)}</select>
<div class="mfoot"><button type="button" class="btn ghost" data-x>${first ? 'Just browsing' : 'Cancel'}</button><button class="btn yel" type="submit">${first ? 'START ▶' : 'SAVE'}</button></div></form>`, r => bindForm(r, d, async () => {
    const h = d.handle.trim(), err = $('#p-err', r);
    if (!/^[A-Za-z0-9_]{3,16}$/.test(h)) { err.textContent = 'Handles are 3 to 16 letters, numbers or _'; err.style.color = 'var(--red)'; return; }
    const w = waStore(d.whatsapp);
    if (!w) { const e2 = $('#p-wa-ok', r); e2.textContent = 'Enter the phone number your WhatsApp is on, e.g. 012-345 6789 (or +65 9123 4567 for Singapore).'; e2.style.color = 'var(--red)'; $('#p-wa', r).focus(); return; }
    const row = { id: uid(), handle: h, avatar: d.avatar, gens: d.gens.filter(g => GENS.includes(g)), whatsapp: w, state: d.state || null };
    const { error } = S.me ? await sb.from('profiles').update(row).eq('id', uid()) : await sb.from('profiles').insert(row);
    if (error) { err.textContent = errText(error); err.style.color = 'var(--red)'; return; }
    closeModal(); toast(S.me ? 'Profile saved' : `Welcome to the marketplace, ${h}!`); await loadAll();
  }));
  $('#p-wa').addEventListener('input', e => { const k = $('#p-wa-ok'), c = waId(e.target.value); if (!e.target.value.trim()) return; k.style.color = c ? 'var(--grn)' : 'var(--mut)'; k.textContent = c ? `Members will reach you at ${waLabel(e.target.value)} on WhatsApp.` : 'Keep typing: your full mobile number, e.g. 012-345 6789.'; });
}

function listingForm(edit, kind) {
  if (!canPost()) return;
  if (edit) S.draft = { id: edit.id, kind: edit.kind, title: edit.title, price: edit.price ?? '', negotiable: edit.negotiable, gens: [...(edit.gens || [])], category: edit.category, condition: edit.condition || 'Used, good', state: edit.state || '', description: edit.description || '', link: edit.link || '', photos: [...(edit.photos || [])], start_price: edit.start_price ?? '', buy_now: edit.buy_now ?? '', min_increment: edit.min_increment ?? 10, ends_at: edit.ends_at ? toLocalInput(ts(edit.ends_at)) : '', is_test: edit.is_test, hasBids: bidsFor(edit.id).length > 0 };
  else if (!S.draft || S.draft.id) S.draft = { kind: kind || 'sell', title: '', price: '', negotiable: true, gens: S.me.gens.slice(0, 1), category: '', condition: 'Used, good', state: S.me.state || '', description: '', link: '', photos: [], start_price: '', buy_now: '', min_increment: 10, ends_at: toLocalInput(Date.now() + 7 * 864e5).slice(0, 11) + '21:00', is_test: false };
  if (kind && !edit) S.draft.kind = kind;
  const d = S.draft, locked = d.hasBids;
  S.mk = 'item';
  openModal(`<form id="f" class="form" data-kind="${esc(d.kind)}" novalidate><h2 tabindex="-1">${d.id ? 'EDIT LISTING' : 'NEW LISTING'}</h2>
${d.id ? '' : `<label class="lbl">I WANT TO</label>${chipsHTML('kind', [['sell', 'SELL'], ['trade', 'TRADE'], ['want', 'BUY (WANTED)'], ['auction', 'AUCTION']], d.kind)}`}
<label class="lbl" for="f-title">WHAT IS IT?</label><input id="f-title" name="title" maxlength="80" placeholder="e.g. NB hardtop, black, with latches" value="${esc(d.title)}">
<div class="nonauc"><div class="row2"><div><label class="lbl" for="f-price">PRICE (RM) <small>empty = offers</small></label><input id="f-price" name="price" inputmode="decimal" placeholder="e.g. 1500" value="${esc(d.price)}"></div>
<div><label class="lbl" for="f-cond">CONDITION</label><select id="f-cond" name="condition">${COND.map(c => `<option${c === d.condition ? ' selected' : ''}>${c}</option>`).join('')}</select></div></div>
<label class="chk"><input type="checkbox" id="f-neg" name="negotiable"${d.negotiable ? ' checked' : ''}> Price is negotiable</label></div>
<div class="aucf"><p class="hint"><span class="beta">BETA</span> Auctions are new. Bid alerts only show in the bell inside the site for now, so remind bidders to check back before closing time.</p><p class="hint">${locked ? 'Bidding has started, so the auction terms are locked.' : 'Members bid until the closing time. The top bid wins and the listing becomes RESERVED for them. If you set a buy-now price, a bid at or above it wins straight away.'}</p>
<div class="row2"><div><label class="lbl" for="f-sp">STARTING BID (RM)</label><input id="f-sp" name="start_price" inputmode="decimal" placeholder="e.g. 100" value="${esc(d.start_price)}"${locked ? ' disabled' : ''}></div>
<div><label class="lbl" for="f-bn">BUY-NOW PRICE <small>optional</small></label><input id="f-bn" name="buy_now" inputmode="decimal" placeholder="No buy-now" value="${esc(d.buy_now)}"${locked ? ' disabled' : ''}></div></div>
<div class="row2"><div><label class="lbl" for="f-inc">BID STEP (RM)</label><input id="f-inc" name="min_increment" inputmode="decimal" value="${esc(d.min_increment)}"${locked ? ' disabled' : ''}></div>
<div><label class="lbl" for="f-end">CLOSING DATE &amp; TIME</label><input id="f-end" name="ends_at" type="datetime-local" value="${esc(d.ends_at)}"${locked ? ' disabled' : ''}></div></div>
<label class="lbl" for="f-cond2">CONDITION</label><select id="f-cond2" name="condition">${COND.map(c => `<option${c === d.condition ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
<label class="lbl">FITS</label>${chipsHTML('gens', genOpts(), d.gens, 1)}
<label class="lbl">CATEGORY</label>${chipsHTML('category', CATS.map(c => [c.k, `<span class="ci">${px(c.i)}</span>${c.n}`]), d.category)}
<label class="lbl" for="f-state">LOCATION</label><select id="f-state" name="state">${stateOpts(d.state)}</select>
<label class="lbl" for="f-desc">DETAILS</label><textarea id="f-desc" name="description" rows="5" maxlength="2000" placeholder="Part numbers, mileage, what's included, meet-up or postage…">${esc(d.description)}</textarea>
<label class="lbl" for="f-link">LINK <small>optional, e.g. a video, Yahoo Japan or Facebook post</small></label><input id="f-link" name="link" type="url" inputmode="url" placeholder="https://…" value="${esc(d.link)}">
<label class="lbl">PHOTOS <small>up to 6, pick several at once. Resized on your phone before upload.</small></label><div class="thumbs" id="thumbs"></div>
${isAdmin() && !d.id ? `<label class="chk"><input type="checkbox" name="is_test"${d.is_test ? ' checked' : ''}> Test post (only admins can see it)</label>` : ''}
<div class="mfoot">${d.id ? '<button type="button" class="btn ghost" data-x>Cancel</button>' : '<button type="button" class="btn ghost" data-discard="draft">Discard</button>'}<button class="btn yel" type="submit">${d.id ? 'SAVE' : d.kind === 'auction' ? 'START AUCTION ▶' : 'POST IT ▶'}</button></div></form>`,
    r => bindForm(r, d, saveListing, 6, n => { if (n === 'kind') { $('#f', r).dataset.kind = d.kind; $('[type=submit]', r).textContent = d.kind === 'auction' ? 'START AUCTION ▶' : 'POST IT ▶'; } saveDrafts(); }));
}
const num = v => { const s = String(v ?? '').replace(/[^\d.]/g, ''); return s ? Number(s) : null; };
async function saveListing(r) {
  const d = S.draft, t = String(d.title).trim();
  if (!t) { toast('Give it a title'); $('#f-title', r).focus(); return; }
  if (!d.category) { toast('Pick a category'); return; }
  const link = String(d.link || '').trim(); if (link && !safeLink(link)) { toast('Links must start with https://'); return; }
  const row = { title: t.slice(0, 80), gens: d.gens.filter(g => GENS.includes(g)), category: d.category, condition: d.condition || null, state: d.state || null, description: String(d.description).slice(0, 2000), link: link || null, photos: d.photos.slice(0, 6) };
  if (d.kind === 'auction') {
    if (!d.hasBids) {
      const sp = num(d.start_price), bn = num(d.buy_now), inc = num(d.min_increment) || 10, end = d.ends_at ? new Date(d.ends_at).getTime() : 0;
      if (!(sp >= 1)) return toast('Set a starting bid');
      if (bn != null && bn <= sp) return toast('Buy-now must be higher than the starting bid');
      if (!end || end < Date.now() + 15 * 6e4) return toast('Set a closing time at least 15 minutes from now');
      if (end > Date.now() + 30 * 864e5) return toast('Auctions can run for up to 30 days');
      Object.assign(row, { start_price: sp, buy_now: bn, min_increment: inc, ends_at: new Date(end).toISOString() });
    }
  } else Object.assign(row, { price: num(d.price), negotiable: !!d.negotiable });
  let res;
  if (d.id) res = await sb.from('listings').update(row).eq('id', d.id).select('id').single();
  else res = await sb.from('listings').insert({ ...row, kind: d.kind, owner_id: uid(), is_test: isAdmin() && !!d.is_test }).select('id').single();
  if (res.error) throw res.error;
  const wasEdit = !!d.id; S.draft = null; saveDrafts(); closeModal();
  toast(wasEdit ? 'Listing updated' : d.kind === 'auction' ? 'Auction is live!' : 'Listed! Good luck with the sale.');
  await loadAll(); openItem(res.data.id);
}

function gbForm(edit) {
  if (!canPost()) return;
  if (edit) S.gdraft = { id: edit.id, title: edit.title, price: edit.price, min_slots: edit.min_slots, max_slots: edit.max_slots ?? '', ends_at: edit.ends_at ? toLocalInput(ts(edit.ends_at)) : '', gens: [...(edit.gens || [])], description: edit.description, photos: [...(edit.photos || [])] };
  else if (!S.gdraft || S.gdraft.id) S.gdraft = { title: '', price: '', min_slots: 5, max_slots: '', ends_at: toLocalInput(Date.now() + 14 * 864e5).slice(0, 11) + '23:59', gens: [], description: '', photos: [], is_test: false };
  const d = S.gdraft; S.mk = 'gbf';
  openModal(`<form id="f" class="form" novalidate><h2 tabindex="-1">${d.id ? 'EDIT GROUP BUY' : 'START A GROUP BUY'}</h2>
<label class="lbl" for="g-title">WHAT ARE WE BUYING?</label><input id="g-title" name="title" maxlength="80" placeholder="e.g. Polyurethane bush kit, NA/NB" value="${esc(d.title)}">
<label class="lbl" for="g-price">PRICE PER SLOT (RM)</label><input id="g-price" name="price" inputmode="decimal" placeholder="e.g. 380" value="${esc(d.price)}">
<div class="row2"><div><label class="lbl" for="g-min">GOES AHEAD AT <small>slots</small></label><input id="g-min" name="min_slots" type="number" min="1" inputmode="numeric" value="${esc(d.min_slots)}"></div>
<div><label class="lbl" for="g-max">CLOSES WHEN FULL AT <small>optional</small></label><input id="g-max" name="max_slots" type="number" min="1" inputmode="numeric" placeholder="No cap" value="${esc(d.max_slots)}"></div></div>
<label class="lbl" for="g-until">DEADLINE <small>optional if you set a cap</small></label><input id="g-until" name="ends_at" type="datetime-local" value="${esc(d.ends_at)}">
<p class="hint">It closes on whichever comes first: the cap fills or the deadline passes. At the end it goes ahead if the target is met.</p>
<label class="lbl">FITS</label>${chipsHTML('gens', genOpts(), d.gens, 1)}
<label class="lbl" for="g-desc">DETAILS</label><textarea id="g-desc" name="description" rows="5" maxlength="2000" placeholder="Supplier, what's included, payment and collection plan…">${esc(d.description)}</textarea>
<label class="lbl">PHOTOS <small>up to 3</small></label><div class="thumbs" id="thumbs"></div>
${isAdmin() && !d.id ? `<label class="chk"><input type="checkbox" name="is_test"${d.is_test ? ' checked' : ''}> Test post (only admins can see it)</label>` : ''}
<div class="mfoot">${d.id ? '<button type="button" class="btn ghost" data-x>Cancel</button>' : '<button type="button" class="btn ghost" data-discard="gdraft">Discard</button>'}<button class="btn yel" type="submit">${d.id ? 'SAVE' : 'LAUNCH ▶'}</button></div></form>`, r => bindForm(r, d, async () => {
    const t = String(d.title).trim(), min = parseInt(d.min_slots), max = String(d.max_slots).trim() ? parseInt(d.max_slots) : null, until = d.ends_at ? new Date(d.ends_at).getTime() : null, price = num(d.price);
    if (!t) return toast('Give the group buy a title'); if (!(price > 0)) return toast('Set a price per slot'); if (!(min >= 1)) return toast('Target must be at least 1 slot');
    if (max != null && !(max >= min)) return toast('The cap must be at least the target'); if (max == null && !until) return toast('Set a cap, a deadline, or both');
    if (until && !d.id && until < Date.now()) return toast('The deadline is already in the past');
    const row = { title: t.slice(0, 80), price, min_slots: min, max_slots: max, ends_at: until ? new Date(until).toISOString() : null, gens: d.gens.filter(g => GENS.includes(g)), description: String(d.description).slice(0, 2000), photos: d.photos.slice(0, 3) };
    const res = d.id ? await sb.from('group_buys').update(row).eq('id', d.id).select('id').single() : await sb.from('group_buys').insert({ ...row, organiser_id: uid(), is_test: isAdmin() && !!d.is_test }).select('id').single();
    if (res.error) throw res.error;
    const wasEdit = !!d.id; S.gdraft = null; saveDrafts(); closeModal(); toast(wasEdit ? 'Group buy updated' : 'Group buy is live. Share the link with the club!'); await loadAll(); openGb(res.data.id);
  }, 3, saveDrafts));
}

// ---------- devices ----------
function deviceModal() {
  S.mk = 'device';
  openModal(`<h2 tabindex="-1">USE ON ANOTHER DEVICE</h2>
<p>To sign in on another phone or computer, make a device key here, then on the other device tap <b>SIGN IN → I ALREADY JOINED</b> and type your handle and the key.</p>
<p class="hint">Each new key replaces the last one. This device stays signed in.</p>
<div id="keyOut"></div>
<div class="mfoot"><button class="btn ghost" type="button" data-x>Close</button><button class="btn yel" type="button" id="mkKey">MAKE A DEVICE KEY</button></div>`, r => {
    $('#mkKey', r).onclick = async e => { e.target.disabled = true; try { const k = await rotateKey(S.me.handle); $('#keyOut', r).innerHTML = `<div class="keybox"><small>HANDLE</small><b>${esc(S.me.handle)}</b><small>DEVICE KEY</small><b class="key">${esc(k)}</b></div><p class="hint">Write it down or screenshot it. You only need it when signing in on a new device.</p>`; e.target.textContent = 'MAKE ANOTHER'; } catch (x) { toast(errText(x)); } e.target.disabled = false; };
  });
}
function signOutModal() {
  S.mk = 'signout'; const s = savedKey();
  openModal(`<h2 tabindex="-1">SIGN OUT?</h2><p>To get back in on this device you'll need your handle and a device key.</p>
${s?.key ? `<div class="keybox"><small>HANDLE</small><b>${esc(s.handle)}</b><small>YOUR CURRENT DEVICE KEY</small><b class="key">${esc(s.key)}</b></div><p class="hint">Save this before signing out.</p>` : '<p class="hint">You can get a key from Garage → Use on another device, or from a club admin.</p>'}
<div class="mfoot"><button class="btn ghost" type="button" data-x>Stay signed in</button><button class="btn red" type="button" id="soGo">SIGN OUT</button></div>`, r => {
    $('#soGo', r).onclick = async () => { forgetKey(); await sb.auth.signOut(); closeModal(); toast('Signed out'); };
  });
}

// ---------- notifications ----------
function notesPanel() {
  S.mk = 'notes';
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  openModal(`<h2 tabindex="-1">NOTIFICATIONS</h2>
<div class="frow" style="margin:6px 0 10px"><button class="btn" type="button" data-act="readall">Mark all read</button>${perm === 'default' ? '<button class="btn yel" type="button" data-act="perm">Turn on pop-up alerts</button>' : ''}</div>
<p class="hint">${perm === 'granted' ? 'Pop-up alerts are on: you’ll get a pop-up on this device while the site is open in a tab.' : perm === 'denied' ? 'Pop-up alerts are blocked in this browser’s settings.' : perm === 'unsupported' ? 'This browser can’t show pop-up alerts. New alerts still appear here.' : 'Pop-up alerts show on this device while the site is open in a tab.'}</p>
<div class="nlist">${S.notes.map(n => `<button type="button" class="note${n.read ? '' : ' unread'}" data-note="${n.id}"><span>${esc(n.message)}</span><small>${ago(n.created_at)}</small></button>`).join('') || '<p class="mut">Nothing yet. Comments, bids, outbids, wins and group buy updates show up here.</p>'}</div>`);
}
async function openNote(id) {
  const n = S.notes.find(x => x.id === id); if (!n) return;
  if (!n.read) { n.read = true; renderBell(); sb.from('notifications').update({ read: true }).eq('id', id).then(); }
  closeModal(); if (n.listing_id) openItem(n.listing_id); else if (n.gb_id) openGb(n.gb_id);
}
function popup(n) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
  try { const x = new Notification('MX5MY Parts Mart', { body: n.message, tag: 'mx5my-' + n.id }); x.onclick = () => { window.focus(); openNote(n.id); }; } catch { }
}

// ---------- realtime ----------
let chan;
function subscribe() {
  if (!sb) return; if (chan) sb.removeChannel(chan);
  chan = sb.channel('mx5my-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bids' }, () => reload())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, p => { const id = p.new?.listing_id || p.old?.listing_id; if (id && S.ctx?.id === id && S.mk === 'view') loadComments(id); else reload(1500); });
  if (S.user) chan.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${S.user.id}` }, p => { S.notes.unshift(p.new); renderBell(); popup(p.new); toast(p.new.message); reload(800); });
  chan.subscribe();
}

// ---------- actions ----------
document.addEventListener('click', async e => {
  const t = e.target;
  const item = t.closest('[data-item]'); if (item && !t.closest('#modal .mfoot')) { openItem(item.dataset.item); return; }
  const gb = t.closest('[data-gb]'); if (gb) { openGb(gb.dataset.gb); return; }
  const note = t.closest('[data-note]'); if (note) { openNote(+note.dataset.note); return; }
  if (t.closest('[data-signin]')) { signInModal(afterSignIn); return; }
  if (t.closest('[data-join]')) { signInModal(afterSignIn, null, true); return; }
  if (t.closest('[data-device]')) { deviceModal(); return; }
  if (t.closest('[data-signout]')) { signOutModal(); return; }
  if (t.closest('[data-prof]')) { if (S.user) profileForm(!S.me); else signInModal(afterSignIn); return; }
  if (t.closest('[data-list]')) { listingForm(); return; }
  if (t.closest('[data-newauction]')) { listingForm(null, 'auction'); return; }
  if (t.closest('[data-newgb]')) { gbForm(); return; }
  const a = t.closest('#mbody [data-act]'); if (!a) return;
  const k = a.dataset.act, c = S.ctx;
  try {
    switch (k) {
      case 'gal-p': case 'gal-n': { const g = $('#gal'); g && g.scrollBy({ left: (k === 'gal-n' ? 1 : -1) * g.clientWidth, behavior: 'smooth' }); break; }
      case 'share': { const url = S.mk === 'gbv' ? gbUrl(c.id) : listingUrl(c.id); try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { prompt('Copy this link:', url); } break; }
      case 'edit': listingForm(c); break;
      case 'st': { if (a.getAttribute('aria-pressed') === 'true') break; const { error } = await sb.from('listings').update({ status: a.dataset.v }).eq('id', c.id); if (error) throw error; toast(a.dataset.v === 'active' ? 'Back on the shelf' : `Marked ${a.dataset.v}`); await loadAll(); break; }
      case 'del': { if (!twice(a)) return; const { error } = await sb.from('listings').delete().eq('id', c.id); if (error) throw error; closeModal(); toast('Listing deleted'); await loadAll(); break; }
      case 'bid': case 'buynow': {
        if (!canPost()) return;
        const amt = k === 'buynow' ? Number(c.buy_now) : num($('#bidAmt').value);
        if (k === 'buynow' && !twice(a)) return;
        if (!amt) return toast('Enter a bid amount');
        a.disabled = true; const { data, error } = await sb.rpc('place_bid', { p_listing: c.id, p_amount: amt }); a.disabled = false;
        if (error) throw error;
        toast(data?.won ? 'You won it! Contact the seller to arrange payment.' : `Bid placed: ${money(amt)}`); await loadAll(); break;
      }
      case 'cdel': { if (!twice(a)) return; const { error } = await sb.from('comments').delete().eq('id', +a.dataset.id); if (error) throw error; loadComments(c.id); break; }
      case 'q-': case 'q+': { const q = $('#qty'); q.value = Math.max(1, Math.min(+q.max || 99, (parseInt(q.value) || 1) + (k === 'q+' ? 1 : -1))); break; }
      case 'join': { if (!canPost()) return; const v = Math.max(1, parseInt($('#qty').value) || 1); a.disabled = true; const { error } = await sb.rpc('join_gb', { p_gb: c.id, p_qty: v }); a.disabled = false; if (error) throw error; toast(`You're in for ${v} slot${v === 1 ? '' : 's'}!`); await loadAll(); break; }
      case 'leave': { if (!twice(a)) return; const { error } = await sb.from('gb_joins').delete().eq('gb_id', c.id).eq('user_id', uid()); if (error) throw error; toast('You left the group buy'); await loadAll(); break; }
      case 'gb-close': case 'gb-cancel': { if (!twice(a)) return; const { error } = await sb.from('group_buys').update({ status: k === 'gb-close' ? 'closed' : 'cancelled' }).eq('id', c.id); if (error) throw error; toast(k === 'gb-close' ? 'Group buy closed' : 'Group buy cancelled'); await loadAll(); break; }
      case 'gb-edit': gbForm(c); break;
      case 'gb-del': { if (!twice(a)) return; const { error } = await sb.from('group_buys').delete().eq('id', c.id); if (error) throw error; closeModal(); toast('Group buy deleted'); await loadAll(); break; }
      case 'copy': { const js = gbJoins(c); const txt = `${c.title} (${gbUnits(c)}/${c.max_slots || c.min_slots} slots, ${money(c.price)} each)\n` + js.map((j, i) => { const q = prof(j.user_id); return `${i + 1}. ${q.handle} ×${j.qty}${waLabel(q.wa) ? ' · ' + waLabel(q.wa) : ''}`; }).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Buyer list copied. Paste it in your WhatsApp group.'); } catch { prompt('Copy the buyer list:', txt); } break; }
      case 'readall': { await sb.from('notifications').update({ read: true }).eq('user_id', uid()).eq('read', false); S.notes.forEach(n => n.read = true); renderBell(); notesPanel(); break; }
      case 'perm': { await Notification.requestPermission(); notesPanel(); break; }
    }
  } catch (err) { toast(errText(err)); a.disabled = false; }
});
document.addEventListener('keydown', e => { if ($('#modal').hidden || !$('#gal') || e.target.matches('input,textarea,select')) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const g = $('#gal'); g.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * g.clientWidth, behavior: 'smooth' }); } });
window.addEventListener('mx5my:modalclosed', () => { S.mk = null; S.ctx = null; if (/[?&][lg]=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash); });

$('#addBtn').onclick = () => listingForm(null, S.view === 'auctions' ? 'auction' : null);
$('#newAuction').onclick = () => listingForm(null, 'auction');
$('#newGb').onclick = () => gbForm();
$('#bellBtn').onclick = () => notesPanel();
$('#meBtn').onclick = () => { if (!S.user) signInModal(afterSignIn, null, true); else if (!S.me) profileForm(true); else location.hash = 'garage'; };
$$('.tab[data-v]').forEach(t => t.onclick = () => { location.hash = t.dataset.v; });
const pick = (id, fn) => $(id).addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; $$('.chip', $(id)).forEach(x => x.setAttribute('aria-pressed', x === c)); fn(c.dataset.v); });
pick('#genF', v => { S.f.gen = v; renderMarket(); fCount(); }); pick('#typeF', v => { S.f.type = v; renderMarket(); fCount(); }); pick('#stF', v => { S.f.st = v; renderMarket(); fCount(); });
pick('#catF', v => { S.f.cat = v; renderMarket(); fCount(); }); pick('#viewF', v => { S.f.view = v; renderMarket(); });
pick('#aucF', v => { S.af = v; renderAuctions(); }); pick('#gbF', v => { S.gbf = v; renderGb(); });
$('#fBtn').onclick = () => { const o = $('#mFilters').classList.toggle('open'); $('#fBtn').setAttribute('aria-expanded', o); fCount(); };
function fCount() { const f = S.f, n = ['gen', 'type', 'st', 'cat'].filter(k => f[k] !== 'ALL').length; $('#fBtn').textContent = n ? `FILTERS (${n})` : 'FILTERS'; $('#fBtn').setAttribute('aria-pressed', n > 0); }
$('#q').addEventListener('input', e => { S.f.q = e.target.value; renderMarket(); }); $('#sort').addEventListener('change', e => { S.f.sort = e.target.value; renderMarket(); });
new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while (p = p.previousElementSibling) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe($('#list'), { childList: true, subtree: true });

const VIEWS = { market: 'v-market', auctions: 'v-auctions', groupbuys: 'v-gb', garage: 'v-garage' };
function route() { let v = location.hash.slice(1); if (!VIEWS[v]) v = 'market'; S.view = v; for (const [k, id] of Object.entries(VIEWS)) $('#' + id).hidden = k !== v; $$('.tab[data-v]').forEach(t => t.setAttribute('aria-current', t.dataset.v === v ? 'page' : 'false')); }
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
setInterval(() => $$('[data-until]').forEach(e => e.textContent = left(ts(e.dataset.until) - Date.now())), 30000);
setInterval(() => { if (S.mk !== 'item' && S.mk !== 'gbf' && S.mk !== 'prof') { renderAuctions(); renderGb(); } }, 60000);

// ---------- boot ----------
async function afterSignIn() { const { data: { session } } = await sb.auth.getSession(); S.user = session?.user || null; await loadAll(); await loadNotes(); subscribe(); if (!S.me) profileForm(true); else if (!window.MX.justJoined) toast(`Welcome back, ${S.me.handle}`); window.MX.justJoined = false; }
async function boot() {
  $('#logoCar').innerHTML = px('car', '#ffce3a');
  $$('[data-ic]').forEach(e => e.innerHTML = px(e.dataset.ic, e.dataset.ic === 'group' ? '#e2353d' : '#ffce3a'));
  $('#catF').innerHTML = `<button class="chip" type="button" data-v="ALL" aria-pressed="true">ALL PARTS</button>` + CATS.map(c => `<button class="chip" type="button" data-v="${c.k}" aria-pressed="false"><span class="ci">${px(c.i)}</span>${c.n}</button>`).join('');
  route(); loadDrafts(); renderAll();
  if (!sb) { setNotice('Setup needed: ' + (window.MX.setupProblem || 'add your Supabase URL and key to config.js (see README).')); return; }
  let { data: { session } } = await sb.auth.getSession();
  if (!session && await autoSignIn()) ({ data: { session } } = await sb.auth.getSession());
  S.user = session?.user || null;
  sb.auth.onAuthStateChange((ev, s) => { const was = S.user?.id; S.user = s?.user || null; if (was !== S.user?.id) { S.me = null; loadAll(); loadNotes(); subscribe(); } });
  await loadAll(); await loadNotes(); subscribe();
  const qs = new URLSearchParams(location.search);
  if (qs.get('l')) openItem(qs.get('l')); else if (qs.get('g')) openGb(qs.get('g'));
  else if (S.user && !S.me) profileForm(true);
  else if (S.me && !waId(S.me.whatsapp)) { profileForm(false); toast('Add your WhatsApp so members can reach you about your posts.'); }
}
boot();
})();
