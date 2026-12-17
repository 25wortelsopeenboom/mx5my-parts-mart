// MX5MY Parts Mart: admin page
(function () {
const { $, $$, esc, px, CATS, catOf, KINDS, STATUS, money, ts, ago, dmy, toLocalInput, wa, waLabel, waLink, sb, toast, errText, twice, signInModal } = window.MX;
const A = { user: null, me: null, view: 'overview', members: [], listings: [], comments: [], gbs: [], joins: [], profiles: {}, q: '', lf: 'all' };
const app = $('#app');
const h = id => A.profiles[id]?.handle || (id ? 'member' : '');
const setNotice = t => { const n = $('#notice'); n.hidden = !t; n.textContent = t || ''; };

async function load() {
  const [m, l, c, g, j, p] = await Promise.all([
    sb.rpc('admin_members'),
    sb.from('listings').select('*').order('created_at', { ascending: false, nullsFirst: false }).limit(5000),
    sb.from('comments').select('*').order('created_at', { ascending: false }).limit(500),
    sb.from('group_buys').select('*').order('created_at', { ascending: false }),
    sb.from('gb_joins').select('*'),
    sb.from('profiles').select('id,handle')
  ]);
  const e = [m, l, c, g, j, p].find(r => r.error); if (e) { setNotice(errText(e.error)); return; }
  A.members = m.data; A.listings = l.data; A.comments = c.data; A.gbs = g.data; A.joins = j.data;
  A.profiles = Object.fromEntries(p.data.map(x => [x.id, x]));
  render();
}

const head = (t, sub, btn = '') => `<div class="bar-h"><div><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${btn}</div>`;
function render() {
  $$('.tab[data-v]').forEach(t => t.setAttribute('aria-current', t.dataset.v === A.view ? 'page' : 'false'));
  ({ overview, members, listings, comments, gbs, tests })[A.view]();
}

function overview() {
  const L = A.listings, live = L.filter(l => l.kind === 'auction' && !l.closed_at && ts(l.ends_at) > Date.now()).length;
  const s = [['Members', A.members.length], ['Blocked', A.members.filter(m => m.banned).length], ['Admins', A.members.filter(m => m.role === 'admin').length],
    ['Available', L.filter(l => l.status === 'active' && l.kind !== 'auction').length], ['Reserved', L.filter(l => l.status === 'reserved').length], ['Sold', L.filter(l => l.status === 'sold').length],
    ['Live auctions', live], ['From old sheet', L.filter(l => l.legacy).length], ['Comments', A.comments.length], ['Open group buys', A.gbs.filter(g => g.status === 'open').length], ['Test posts', L.filter(l => l.is_test).length + A.gbs.filter(g => g.is_test).length]];
  const ic = ['car', 'car', 'garage', 'crate', 'tag', 'tag', 'gavel', 'crate', 'bell', 'group', 'tag'];
  app.innerHTML = `${head('Club control room', 'Everything happening on the marketplace at a glance.')}<div class="stats">${s.map(([k, v], i) => `<div class="stat pan"><span class="si">${px(ic[i] || 'crate', '#e2353d')}</span><b>${v}</b><span>${k}</span></div>`).join('')}</div>
<div class="box pan"><h2>Newest members</h2>${A.members.slice(0, 8).map(m => `<p>${esc(m.handle)} <span class="mut">· joined ${ago(m.created_at)}</span></p>`).join('') || '<p class="mut">No members yet.</p>'}</div>
<div class="box pan"><h2>Latest comments</h2>${A.comments.slice(0, 6).map(c => `<p><b>${esc(h(c.author_id))}</b> on <a href="index.html?l=${esc(c.listing_id)}">${esc(A.listings.find(l => l.id === c.listing_id)?.title || 'listing')}</a>: ${esc(c.body.slice(0, 120))}</p>`).join('') || '<p class="mut">No comments yet.</p>'}</div>`;
}

function members() {
  const q = A.q.toLowerCase();
  const rows = A.members.filter(m => !q || (m.handle + ' ' + (m.whatsapp || '')).toLowerCase().includes(q));
  app.innerHTML = `${head(`Members (${A.members.length})`, 'Block troublemakers, make admins, and move members to a new account if they lose their phone.')}
<div class="filters pan"><input class="search" id="aq" type="search" placeholder="Search handle or phone" value="${esc(A.q)}" aria-label="Search members"></div>
<div class="tbl pan"><table class="at stack"><thead><tr><th>Handle</th><th>WhatsApp</th><th>Joined</th><th>Last sign-in</th><th>Posts</th><th>Comments</th><th>Role</th><th>Actions</th></tr></thead><tbody>
${rows.map(m => `<tr class="${m.banned ? 'banned' : ''}"><td><b>${esc(m.handle)}</b>${m.banned ? ' <span class="rib t-want">BLOCKED</span>' : ''}</td><td>${waLink(m.whatsapp) ? `<a class="walink" href="${waLink(m.whatsapp)}" target="_blank" rel="noopener">WA</a> ${esc(waLabel(m.whatsapp))}` : '<span class="mut">none</span>'}</td><td>${dmy(m.created_at)}</td><td>${ago(m.last_sign_in)}</td><td>${m.listings}</td><td>${m.comments}</td><td>${m.role === 'admin' ? '<span class="rib">ADMIN</span>' : 'member'}</td>
<td class="act">${m.id === A.user.id ? '<span class="mut">you</span>' : `<button class="btn${m.banned ? '' : ' red'}" type="button" data-a="ban" data-id="${m.id}">${m.banned ? 'Unblock' : 'Block'}</button> <button class="btn" type="button" data-a="role" data-id="${m.id}">${m.role === 'admin' ? 'Remove admin' : 'Make admin'}</button> <button class="btn ghost" type="button" data-a="theirs" data-id="${m.id}">Posts</button> <button class="btn ghost" type="button" data-a="move" data-id="${m.id}">Move to new account</button>`}</td></tr>`).join('') || '<tr><td colspan="8" class="mut">No members match.</td></tr>'}
</tbody></table></div>
<p class="emptyl">Blocking stops someone posting, bidding, commenting and joining group buys. Their existing posts stay up until you delete them.</p>`;
  $('#aq').oninput = e => { A.q = e.target.value; const p = e.target.selectionStart; members(); const n = $('#aq'); n.focus(); n.setSelectionRange(p, p); };
}

function listings() {
  const q = A.q.toLowerCase(), f = A.lf;
  const rows = A.listings.filter(l => (f === 'all' || (f === 'test' && l.is_test) || (f === 'legacy' && l.legacy) || (f === 'auction' && l.kind === 'auction') || (f.startsWith('owner:') && l.owner_id === f.slice(6)))
    && (!q || (l.title + ' ' + (l.seller_name || '') + ' ' + h(l.owner_id)).toLowerCase().includes(q)));
  const memberOpts = A.members.filter(m => !m.banned).map(m => `<option value="${m.id}">${esc(m.handle)}</option>`).join('');
  app.innerHTML = `${head(`Listings (${A.listings.length})`, 'Change status, hide as test, delete, or hand old-sheet listings to their owners.')}
<div class="filters pan"><div class="frow"><input class="search" id="aq" type="search" placeholder="Search title or seller" value="${esc(A.q)}" aria-label="Search listings">
<select id="lf" aria-label="Filter"><option value="all">All listings</option><option value="legacy"${f === 'legacy' ? ' selected' : ''}>From the old sheet</option><option value="auction"${f === 'auction' ? ' selected' : ''}>Auctions</option><option value="test"${f === 'test' ? ' selected' : ''}>Test posts</option>${f.startsWith('owner:') ? `<option value="${esc(f)}" selected>Posts by ${esc(h(f.slice(6)))}</option>` : ''}</select></div></div>
<div class="tbl pan"><table class="at stack"><thead><tr><th>Date</th><th>Item</th><th>Type</th><th>Price</th><th>Seller</th><th>Status</th><th>Actions</th></tr></thead><tbody>
${rows.map(l => `<tr><td>${dmy(l.created_at)}</td><td><a href="index.html?l=${l.id}" target="_blank" rel="noopener"><b>${esc(l.title)}</b></a>${l.is_test ? ' <span class="rib tst">TEST</span>' : ''}${l.legacy ? ' <span class="rib smp">OLD SHEET</span>' : ''}</td><td>${KINDS[l.kind] || ''}</td><td>${l.kind === 'trade' ? 'Swap: ' + esc(l.trade_for || 'open') : l.price != null ? money(l.price) : l.start_price != null ? 'from ' + money(l.start_price) : ''}</td>
<td>${l.legacy ? esc(l.seller_name || '') + (l.seller_contact ? `<br><small>${esc(l.seller_contact)}</small>` : '') : esc(h(l.owner_id))}</td>
<td><select data-a="status" data-id="${l.id}" aria-label="Status">${['active', 'reserved', 'sold'].map(s => `<option value="${s}"${l.status === s ? ' selected' : ''}>${s === 'active' ? 'Available' : STATUS[s]}</option>`).join('')}</select></td>
<td class="act">${l.legacy ? `<select data-a="assign" data-id="${l.id}" aria-label="Give this listing to a member"><option value="">Give to member…</option>${memberOpts}</select> ` : ''}<button class="btn" type="button" data-a="test" data-id="${l.id}">${l.is_test ? 'Make public' : 'Make test'}</button> <button class="btn red" type="button" data-a="delL" data-id="${l.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="7" class="mut">No listings match.</td></tr>'}
</tbody></table></div>
<p class="emptyl">"Give to member" hands an old-sheet listing to that member's account, so they can edit it, mark it sold and get notifications.</p>`;
  $('#aq').oninput = e => { A.q = e.target.value; const p = e.target.selectionStart; listings(); const n = $('#aq'); n.focus(); n.setSelectionRange(p, p); };
  $('#lf').onchange = e => { A.lf = e.target.value; listings(); };
}

function comments() {
  app.innerHTML = `${head(`Comments (${A.comments.length})`, 'Newest first. Hidden comments disappear for members but stay here.')}
<div class="tbl pan"><table class="at stack"><thead><tr><th>When</th><th>Member</th><th>Listing</th><th>Comment</th><th>Actions</th></tr></thead><tbody>
${A.comments.map(c => `<tr class="${c.hidden ? 'banned' : ''}"><td>${ago(c.created_at)}</td><td>${esc(h(c.author_id))}</td><td><a href="index.html?l=${esc(c.listing_id)}" target="_blank" rel="noopener">${esc(A.listings.find(l => l.id === c.listing_id)?.title || 'listing')}</a></td><td class="nt">${esc(c.body)}</td>
<td class="act"><button class="btn" type="button" data-a="hide" data-id="${c.id}">${c.hidden ? 'Unhide' : 'Hide'}</button> <button class="btn red" type="button" data-a="delC" data-id="${c.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="5" class="mut">No comments yet.</td></tr>'}
</tbody></table></div><p class="emptyl">Hidden comments disappear for members but stay here, so you can bring them back.</p>`;
}

function gbs() {
  app.innerHTML = `${head(`Group buys (${A.gbs.length})`, 'Cancel or delete any group buy.')}
<div class="tbl pan"><table class="at stack"><thead><tr><th>Started</th><th>Title</th><th>Organiser</th><th>Slots</th><th>Status</th><th>Actions</th></tr></thead><tbody>
${A.gbs.map(g => { const u = A.joins.filter(j => j.gb_id === g.id).reduce((s, j) => s + j.qty, 0); return `<tr><td>${dmy(g.created_at)}</td><td><a href="index.html?g=${g.id}" target="_blank" rel="noopener"><b>${esc(g.title)}</b></a>${g.is_test ? ' <span class="rib tst">TEST</span>' : ''}</td><td>${esc(h(g.organiser_id))}</td><td>${u} / ${g.max_slots || g.min_slots}</td><td>${esc(g.status)}</td>
<td class="act">${g.status === 'open' ? `<button class="btn" type="button" data-a="gbCancel" data-id="${g.id}">Cancel</button> ` : ''}<button class="btn red" type="button" data-a="delG" data-id="${g.id}">Delete</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="mut">No group buys yet.</td></tr>'}
</tbody></table></div>`;
}

function tests() {
  const tl = A.listings.filter(l => l.is_test), tg = A.gbs.filter(g => g.is_test);
  app.innerHTML = `${head('Test posts', 'Only admins see these. Try features without bothering members.')}
<div class="box pan"><h2>Add a test listing</h2><p class="mut">Only admins can see test posts. Use them to try features without bothering members.</p>
<form id="tf" class="mini form" novalidate><label>TYPE<select id="t-kind"><option value="sell">For sale</option><option value="trade">Trade</option><option value="want">Wanted</option><option value="auction">Auction</option></select></label>
<label>TITLE<input id="t-title" value="TEST: NB hardtop latch kit"></label><label>PRICE / START BID (RM)<input id="t-price" inputmode="decimal" value="100"></label>
<label>CATEGORY<select id="t-cat">${CATS.map(c => `<option value="${c.k}">${c.n}</option>`).join('')}</select></label>
<label>AUCTION CLOSES<input id="t-end" type="datetime-local" value="${toLocalInput(Date.now() + 864e5)}"></label><button class="btn yel" type="submit">ADD TEST LISTING</button></form></div>
<div class="box pan"><h2>Add a test group buy</h2><form id="tg" class="mini form" novalidate><label>TITLE<input id="g-title" value="TEST: Bush kit run"></label><label>PRICE PER SLOT<input id="g-price" inputmode="decimal" value="380"></label><label>TARGET SLOTS<input id="g-min" type="number" value="3"></label><label>CAP<input id="g-max" type="number" value="5"></label><button class="btn yel" type="submit">ADD TEST GROUP BUY</button></form></div>
<div class="box pan"><h2>Current test posts (${tl.length + tg.length})</h2>${tl.map(l => `<p><a href="index.html?l=${l.id}" target="_blank" rel="noopener">${esc(l.title)}</a> <button class="btn red" type="button" data-a="delL" data-id="${l.id}">Delete</button></p>`).join('')}${tg.map(g => `<p><a href="index.html?g=${g.id}" target="_blank" rel="noopener">${esc(g.title)}</a> <button class="btn red" type="button" data-a="delG" data-id="${g.id}">Delete</button></p>`).join('') || (tl.length ? '' : '<p class="mut">None.</p>')}
${tl.length + tg.length ? '<button class="btn red" type="button" data-a="delTests">DELETE ALL TEST POSTS</button>' : ''}</div>`;
  $('#tf').onsubmit = async e => {
    e.preventDefault(); const kind = $('#t-kind').value, price = Number($('#t-price').value) || 100;
    const row = { owner_id: A.user.id, kind, title: $('#t-title').value.trim() || 'TEST listing', category: $('#t-cat').value, is_test: true, description: 'Test post created from the admin page.' };
    if (kind === 'auction') Object.assign(row, { start_price: price, min_increment: 10, ends_at: new Date($('#t-end').value).toISOString() }); else row.price = price;
    const { error } = await sb.from('listings').insert(row); if (error) return toast(errText(error)); toast('Test listing added'); await load();
  };
  $('#tg').onsubmit = async e => {
    e.preventDefault(); const min = parseInt($('#g-min').value) || 1, max = parseInt($('#g-max').value) || null;
    const { error } = await sb.from('group_buys').insert({ organiser_id: A.user.id, title: $('#g-title').value.trim() || 'TEST group buy', price: Number($('#g-price').value) || 100, min_slots: min, max_slots: max && max >= min ? max : null, ends_at: new Date(Date.now() + 7 * 864e5).toISOString(), is_test: true, description: 'Test post created from the admin page.' });
    if (error) return toast(errText(error)); toast('Test group buy added'); await load();
  };
}

// actions
app.addEventListener('click', async e => {
  const b = e.target.closest('button[data-a]'); if (!b) return;
  const id = b.dataset.id, k = b.dataset.a;
  try {
    let r;
    switch (k) {
      case 'ban': { const m = A.members.find(x => x.id === id); if (!m.banned && !twice(b)) return; r = await sb.from('profiles').update({ banned: !m.banned }).eq('id', id); break; }
      case 'role': { const m = A.members.find(x => x.id === id); if (!twice(b)) return; r = await sb.from('profiles').update({ role: m.role === 'admin' ? 'member' : 'admin' }).eq('id', id); break; }
      case 'move': {
        const m = A.members.find(x => x.id === id);
        const opts = A.members.filter(x => x.id !== id).map(x => `<option value="${x.id}">${esc(x.handle)} (joined ${ago(x.created_at)})</option>`).join('');
        MX.openModal(`<form id="mvf" class="form" novalidate><h2 tabindex="-1">MOVE TO NEW ACCOUNT</h2>
<p>For when <b>${esc(m.handle)}</b> lost their phone or cleared their browser. Ask them to join again with a temporary handle, then pick it here.</p>
<label class="lbl" for="mvto">THEIR NEW ACCOUNT</label><select id="mvto"><option value="">Choose…</option>${opts}</select>
<p class="hint">Everything moves across: listings, bids, comments, group buys and notifications. The new account takes the handle <b>${esc(m.handle)}</b> and the old one is removed.</p><p class="hint" id="mverr"></p>
<div class="mfoot"><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn yel" type="submit">MOVE</button></div></form>`, r => {
          $('#mvf', r).onsubmit = async ev => { ev.preventDefault(); const to = $('#mvto', r).value; if (!to) { $('#mverr', r).textContent = 'Pick their new account.'; return; }
            const { error } = await sb.rpc('admin_move_member', { p_from: id, p_to: to });
            if (error) { $('#mverr', r).textContent = errText(error); $('#mverr', r).style.color = 'var(--red)'; return; }
            MX.closeModal(); toast(`Moved. ${m.handle} is back on their new device.`); await load(); };
        });
        return;
      }
      case 'theirs': A.lf = 'owner:' + id; A.q = ''; A.view = 'listings'; location.hash = 'listings'; return;
      case 'test': { const l = A.listings.find(x => x.id === id); r = await sb.from('listings').update({ is_test: !l.is_test }).eq('id', id); break; }
      case 'delL': if (!twice(b)) return; r = await sb.from('listings').delete().eq('id', id); break;
      case 'hide': { const c = A.comments.find(x => String(x.id) === id); r = await sb.from('comments').update({ hidden: !c.hidden }).eq('id', id); break; }
      case 'delC': if (!twice(b)) return; r = await sb.from('comments').delete().eq('id', id); break;
      case 'gbCancel': if (!twice(b)) return; r = await sb.from('group_buys').update({ status: 'cancelled' }).eq('id', id); break;
      case 'delG': if (!twice(b)) return; r = await sb.from('group_buys').delete().eq('id', id); break;
      case 'delTests': if (!twice(b)) return;
        r = await sb.from('listings').delete().eq('is_test', true); if (r.error) break;
        r = await sb.from('group_buys').delete().eq('is_test', true); break;
      default: return;
    }
    if (r?.error) throw r.error; toast('Done'); await load();
  } catch (x) { toast(errText(x)); }
});
app.addEventListener('change', async e => {
  const s = e.target.closest('select[data-a]'); if (!s) return;
  const id = s.dataset.id;
  try {
    if (s.dataset.a === 'status') { const { error } = await sb.from('listings').update({ status: s.value }).eq('id', id); if (error) throw error; toast('Status updated'); }
    if (s.dataset.a === 'assign' && s.value) { const { error } = await sb.from('listings').update({ owner_id: s.value, legacy: false }).eq('id', id); if (error) throw error; toast(`Listing given to ${h(s.value)}`); }
    await load();
  } catch (x) { toast(errText(x)); }
});

$$('.tab[data-v]').forEach(t => t.onclick = () => { location.hash = t.dataset.v; });
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (['overview', 'members', 'listings', 'comments', 'gbs', 'tests'].includes(v)) { A.view = v; if (v !== 'listings') A.q = ''; render(); } });

async function boot() {
  $('#logoCar').innerHTML = px('car', '#ffce3a');
  $$('[data-ic]').forEach(e => e.innerHTML = px(e.dataset.ic, e.dataset.ic === 'group' ? '#e2353d' : '#ffce3a'));
  new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while (p = p.previousElementSibling) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(app, { childList: true, subtree: true });
  if (!sb) { app.innerHTML = `<p class="emptyl">Setup needed: ${esc(window.MX.setupProblem || 'add your Supabase details to config.js (see README).')}</p>`; return; }
  let { data: { session } } = await sb.auth.getSession();
  if (!session && await MX.autoSignIn()) ({ data: { session } } = await sb.auth.getSession());
  A.user = session?.user || null;
  if (!A.user) { app.innerHTML = `<div class="empty pan">${px('garage')}<p>Admins only. Open this page in the same browser you joined the marketplace with.</p><a class="btn" href="index.html">Back to the marketplace</a></div>`; return; }
  const { data: me } = await sb.from('profiles').select('*').eq('id', A.user.id).maybeSingle(); A.me = me;
  if (!me || me.role !== 'admin' || me.banned) { app.innerHTML = `<div class="empty pan">${px('garage')}<p>This account isn't an admin. See README step 6 for making yourself admin.</p><a class="btn" href="index.html">Back to the site</a></div>`; return; }
  const v = location.hash.slice(1); if (['overview', 'members', 'listings', 'comments', 'gbs', 'tests'].includes(v)) A.view = v;
  await load();
}
boot();
})();
