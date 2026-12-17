// Shared by the main app (index.html) and the admin page (admin.html).
(function () {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PAL = { k: '#14102a', s: '#cfd5de', g: '#7b8494', r: '#e2353d', y: '#ffce3a', b: '#2f6fdf', w: '#fff6d0', o: '#e08a2c' };
const ICON = {
  car: ["..ww......k.....", ".kaak.....kk....", "kaaaaaaaaaaaaak.", "kaaaaaaaaaaaaaak", "kaakkkaaaaakkkak", ".kkgsgkkkkkgsgk.", "...kkk.....kkk.."],
  wheel: ["..kkkkkk..", ".kksssskk.", "kksgssgskk", "kssskksssk", "ksskrrkssk", "ksskrrkssk", "kssskksssk", "kksgssgskk", ".kksssskk.", "..kkkkkk.."],
  engine: [".kkkkkkkk.", ".krrrrrrk.", ".kryryryk.", "kkkkkkkkkk", "kssssssssk", "ksgsgsgssk", "kssssssssk", "kkkkkkkkkk", ".k......k."],
  susp: ["..kkkkkk..", "....ss....", "..rrrrrr..", "....ss....", "..rrrrrr..", "....ss....", "..rrrrrr..", "...kkkk...", "...kkkk...", "..kkkkkk.."],
  seat: ["..kkk.....", ".kaak.....", ".kaak.....", ".kaak.....", ".kaak.....", ".kaakkkkk.", ".kaaaaaaak", ".kkkkkkkkk", "..k....k..", ".kkk..kkk."],
  body: ["......kkk.", "....kkaak.", "..kkaaaak.", ".kaaaaaak.", "kaaaaaaak.", "kaakkkaak.", "kak...kak.", "kk.....kk."],
  elec: [".....kkkk.", "....kyyk..", "...kyyk...", "..kyykkkk.", ".kyyyyyyk.", ".kkkkyyk..", "....kyk...", "...kyk....", "..kyk.....", "..kk......"],
  crate: ["kkkkkkkkkk", "kooooooook", "kkkkkkkkkk", "kooooooook", "koookkoook", "kooooooook", "kkkkkkkkkk", "kooooooook", "kkkkkkkkkk"],
  group: ["..kk....kk..", ".kaak..kbbk.", ".kaak..kbbk.", "..kk....kk..", ".kkkk..kkkk.", "kaaaakkbbbbk", "kaaaakkbbbbk", "kaaaakkbbbbk", "kkkkkkkkkkkk"],
  garage: ["....kk....", "...kaak...", "..kaaaak..", ".kaaaaaak.", "kkkkkkkkkk", ".kssssssk.", ".kggggggk.", ".kssssssk.", ".kkkkkkkk."],
  tag: ["....kkkkkk", "...kyyyyyk", "..kyyyyyyk", ".kyyykyyyk", "kyyyyyyyyk", ".kyyyyyyyk", "..kyyyyyk.", "...kyyyk..", "....kkk..."],
  gavel: ["....kkkk..", "...kaaaak.", "..kaaaak..", ".kaaaak...", "..kkkkk...", "...ko.....", "..ko......", ".ko.......", "kkkkkk....", "kkkkkk...."],
  bell: ["....kk....", "...kyyk...", "..kyyyyk..", "..kyyyyk..", ".kyyyyyyk.", ".kyyyyyyk.", "kyyyyyyyyk", "kkkkkkkkkk", "....kk...."]
};
const px = (n, a = '#e2353d') => {
  const m = ICON[n]; let r = '';
  m.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = row[x]; if (c === '.') continue; const f = c === 'a' ? a : PAL[c]; if (f) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${f}"/>`; } });
  return `<svg viewBox="0 0 ${m[0].length} ${m.length}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
};

const CATS = [{ k: 'engine', n: 'Engine & performance', i: 'engine' }, { k: 'susp', n: 'Suspension', i: 'susp' }, { k: 'wheels', n: 'Wheels & tyres', i: 'wheel' }, { k: 'body', n: 'Body & exterior', i: 'body' }, { k: 'interior', n: 'Interior', i: 'seat' }, { k: 'elec', n: 'Electrical', i: 'elec' }, { k: 'car', n: 'Whole car', i: 'car' }, { k: 'misc', n: 'Misc', i: 'crate' }];
const catOf = k => CATS.find(c => c.k === k) || CATS[7];
const GENS = ['NA', 'NB', 'NC', 'ND'], GCOL = { NA: '#e2353d', NB: '#2f6fdf', NC: '#e0941a', ND: '#9a4fd0' };
const KINDS = { sell: 'FOR SALE', trade: 'TRADE', want: 'WANTED', auction: 'AUCTION' };
const STATUS = { active: 'ACTIVE', reserved: 'RESERVED', sold: 'SOLD' };
const COND = ['New', 'Like new', 'Used, good', 'Used, fair', 'For parts'];
const STATES = ['Kuala Lumpur', 'Selangor', 'Putrajaya', 'Penang', 'Johor', 'Perak', 'Negeri Sembilan', 'Melaka', 'Pahang', 'Kedah', 'Kelantan', 'Terengganu', 'Perlis', 'Sabah', 'Sarawak', 'Labuan', 'Singapore'];
// Ride colours for member avatars. Keep existing hex values: members' saved colours point at them.
const AVC = [['Classic Red', '#e2353d'], ['Soul Red', '#a8102a'], ['Velocity Red', '#c42430'], ['Copper Red', '#9c3a22'], ['Merlot', '#5e1a2e'],
  ['Racing Orange', '#f2752c'], ['Sunburst Yellow', '#ffce3a'], ['Zircon Sand', '#b9ad8f'], ['Crystal White', '#f4f1e8'], ['Ceramic', '#cfd3cf'],
  ['Silver', '#aeb6c2'], ['Machine Gray', '#6b7078'], ['Titanium Gray', '#8b8f94'], ['Brilliant Black', '#1e1e24'],
  ['Mariner Blue', '#2f6fdf'], ['Laguna Blue', '#3aa6dd'], ['Eternal Blue', '#3b5a7e'], ['Deep Crystal Blue', '#1c2a55'],
  ['Racing Green', '#1f7a4a'], ['Lime', '#9bd33a'], ['Bubblegum Pink', '#ff7ad9'], ['Ultra Violet', '#7b4fd0']];
const avColor = c => AVC.some(a => a[1] === c) ? c : '#aeb6c2';

const money = n => 'RM ' + Number(n).toLocaleString('en-MY', { maximumFractionDigits: 2 });
const ts = d => d ? new Date(d).getTime() : 0;
const ago = d => { const t = ts(d); if (!t) return ''; const m = (Date.now() - t) / 6e4; if (m < 1) return 'just now'; if (m < 60) return Math.floor(m) + 'm ago'; const h = m / 60; if (h < 24) return Math.floor(h) + 'h ago'; const dd = h / 24; if (dd < 30) return Math.floor(dd) + 'd ago'; return new Date(t).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }); };
const left = ms => { if (ms <= 0) return 'ended'; const m = Math.floor(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d}d ${h}h left` : h ? `${h}h ${m % 60}m left` : `${Math.max(1, m % 60)}m left`; };
const fmtDate = d => new Date(d).toLocaleString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const dmy = d => d ? new Date(d).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const toLocalInput = t => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
// WhatsApp contact: a phone number (stored as international digits, e.g. 60123456789)
// or a WhatsApp username (letters, numbers, . and _; must contain a letter).
const waId = v => {
  const s = String(v || '').trim().replace(/^@/, '');
  if (/[a-z]/i.test(s) && /^[A-Za-z0-9._]{3,35}$/.test(s)) return { u: s.toLowerCase() };
  let d = s.replace(/\D/g, '');
  if (d[0] === '0') d = '6' + d;                 // Malaysian local 01x... -> 601x...
  else if (/^1\d{8,9}$/.test(d)) d = '60' + d;   // typed without the leading 0
  return d.length >= 10 && d.length <= 15 ? { n: d } : null;
};
const wa = v => waId(v)?.n || null;
const waStore = v => { const c = waId(v); return c ? (c.n || c.u) : null; };
const waLink = (v, text) => { const c = waId(v); return c ? 'https://wa.me/' + (c.n || c.u) + (text ? '?text=' + encodeURIComponent(text) : '') : null; };
const telLink = v => { const c = waId(v); return c?.n ? 'tel:+' + c.n : null; };
const waLabel = v => { const c = waId(v); return !c ? '' : c.n ? '+' + c.n.replace(/^(60|65)(\d{2})(\d{3,4})(\d{4})$/, '$1 $2-$3 $4') : '@' + c.u; };
const gensHTML = g => (g || []).filter(x => GENS.includes(x)).map(x => `<span class="gb" style="--c:${GCOL[x]}">${x}</span>`).join('');
const safeLink = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || '')) ? String(u) : null;

const CFG = Object.assign({}, window.MX5MY_CONFIG || {});
// Accept the URL however it was copied: with /rest/v1/, trailing slashes or spaces.
CFG.SUPABASE_URL = String(CFG.SUPABASE_URL || '').trim().replace(/\/(rest|auth|storage)\/v1\/?.*$/, '').replace(/\/+$/, '');
CFG.SUPABASE_ANON_KEY = String(CFG.SUPABASE_ANON_KEY || '').trim();
const configured = /^https:\/\/.+\.supabase\.co$/.test(CFG.SUPABASE_URL || '') && (CFG.SUPABASE_ANON_KEY || '').length > 20 && !/YOUR-/.test(CFG.SUPABASE_ANON_KEY);
const sb = configured && window.supabase ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
// Plain-language reason when the site can't connect, shown in the yellow bar.
const setupProblem = !window.MX5MY_CONFIG ? "config.js didn't load. Check it's uploaded next to index.html, named exactly config.js."
  : !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(CFG.SUPABASE_URL) ? `The URL in config.js isn't right. It says "${CFG.SUPABASE_URL || '(empty)'}" but should look like https://abcdefgh.supabase.co`
  : !(CFG.SUPABASE_ANON_KEY.length > 20) || /YOUR-/.test(CFG.SUPABASE_ANON_KEY) ? "The key in config.js is missing. Paste the publishable (or anon public) key."
  : !window.supabase ? "The Supabase library didn't load. Check your internet connection, or turn off ad blockers or strict privacy settings for this site, then reload."
  : '';
const photoUrl = p => /^https:\/\//.test(p) ? p : `${CFG.SUPABASE_URL}/storage/v1/object/public/photos/${String(p).split('/').map(encodeURIComponent).join('/')}`;

function toast(t) { const e = $('#toast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }
function errText(e) {
  const m = String(e?.message || e || '');
  if (/duplicate key.*handle/i.test(m)) return 'That handle is taken. Try another.';
  if (/row-level security|permission denied/i.test(m)) return "You don't have permission to do that. If your account was blocked, contact the club admin.";
  if (/exceeded the maximum allowed size|Payload too large|413/i.test(m)) return 'That photo is too big. Try a different one.';
  if (/rate limit/i.test(m)) return 'Too many tries. Please wait a few minutes and try again.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'No connection. Check your internet and try again.';
  return m.replace(/^.*?ERROR:\s*/, '').slice(0, 200) || 'Something went wrong. Try again.';
}

// Shrink a photo on the phone before upload: max 1400px, JPEG 82%.
// Re-encoding also strips GPS location and other hidden photo data.
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const sc = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(res => c.toBlob(res, 'image/jpeg', .82));
    return b || file;
  } catch { return file; }
}
async function uploadPhoto(file, uid) {
  const blob = await shrink(file);
  if (blob.size > 2 * 1024 * 1024) throw new Error("That photo is too big even after shrinking. Try a screenshot of it instead.");
  const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const path = `${uid}/${id}.jpg`;
  const { error } = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return path;
}

// ---- modal ----
function openModal(html, mount) {
  const m = $('#modal'); const was = !m.hidden;
  $('#mbody').innerHTML = html; m.hidden = false; document.body.classList.add('lock');
  if (!was) { $('.mbox').scrollTop = 0; }
  mount && mount($('#mbody'));
  if (!was) $('#mbody h2')?.focus({ preventScroll: true });
}
function closeModal() { $('#modal').hidden = true; document.body.classList.remove('lock'); window.dispatchEvent(new Event('mx5my:modalclosed')); }
function twice(b) { if (b.dataset.armed) return true; b.dataset.armed = 1; const t = b.textContent; b.textContent = 'Tap again to confirm'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = t; } }, 3000); return false; }

// ---- sign in / join with just a handle ----
// Joining needs only a handle + WhatsApp. A random device key is created and kept in
// this browser, so members never type a password. To use another phone or laptop they
// get a short device key (Garage) or an admin makes one (admin page).
// Supabase needs an email-shaped login name: members never see it and nothing is emailed.
// Hidden login address per member, built from one real mailbox the club owns (config.js LOGIN_EMAIL),
// using Gmail-style + tags: club+mx5my.handle@gmail.com. Supabase only accepts real mail domains.
// Nothing is ever sent ("Confirm email" is off); if anything ever were, it would reach the club's own inbox.
const loginEmailFor = handle => {
  const m = String(CFG.LOGIN_EMAIL || '').trim().toLowerCase().match(/^([^@+\s]+)(?:\+[^@\s]*)?@([^@\s]+\.[^@\s]+)$/);
  return m && !/your-|example/.test(m[0]) ? `${m[1]}+mx5my.${handle.toLowerCase()}@${m[2]}` : null;
};
const KEY_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newKey = () => { const a = new Uint32Array(8); crypto.getRandomValues(a); const s = [...a].map(n => KEY_ABC[n % KEY_ABC.length]).join(''); return s.slice(0, 4) + '-' + s.slice(4); };
const normKey = v => { const s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 8 ? s.slice(0, 4) + '-' + s.slice(4) : String(v || '').trim(); };
const saveKey = (handle, key) => { try { localStorage.setItem('mx5my-login', JSON.stringify({ handle, key })); } catch { } };
const savedKey = () => { try { return JSON.parse(localStorage.getItem('mx5my-login') || 'null'); } catch { return null; } };
const forgetKey = () => { try { localStorage.removeItem('mx5my-login'); } catch { } };
async function signInWithKey(handle, key) {
  const { data: email, error: e1 } = await sb.rpc('login_email', { p_handle: handle });
  if (e1) throw e1;
  if (!email) return { notFound: true };
  const { error } = await sb.auth.signInWithPassword({ email, password: normKey(key) });
  if (error) return { badKey: true, error };
  saveKey(handle, normKey(key)); return { ok: true };
}
// Sign back in silently if this browser has a saved key but the session was lost.
async function autoSignIn() { const s = savedKey(); if (!sb || !s?.handle || !s?.key) return false; try { return !!(await signInWithKey(s.handle, s.key)).ok; } catch { return false; } }
// Make a fresh device key for the signed-in member (old keys stop working).
async function rotateKey(handle) { const key = newKey(); const { error } = await sb.auth.updateUser({ password: key }); if (error) throw error; saveKey(handle, key); return key; }

function signInModal(onDone, note, startJoin) {
  if (!sb) { toast('The site is not connected to the database yet (see config.js).'); return; }
  let mode = startJoin ? 'join' : 'in';
  const draw = () => openModal(`<form id="sf" class="form" novalidate autocomplete="off">
    <div class="insert"><span class="bigcar">${px('car', '#e2353d')}</span><h2 tabindex="-1">${mode === 'join' ? 'JOIN THE MARKETPLACE' : 'SIGN IN ON THIS DEVICE'}</h2>
    <p>${esc(note || (mode === 'join' ? 'Just a handle and your WhatsApp. No password, no email. This browser remembers you.' : 'Type your handle and the device key from your other phone or computer (Garage → Use on another device), or from a club admin.'))}</p></div>
    <div class="seg" role="tablist" style="margin:6px 0 4px"><button type="button" class="chip" data-mode="join" aria-pressed="${mode === 'join'}">NEW MEMBER</button><button type="button" class="chip" data-mode="in" aria-pressed="${mode === 'in'}">I ALREADY JOINED</button></div>
    <label class="lbl" for="s-handle">HANDLE</label><input id="s-handle" autocapitalize="off" spellcheck="false" maxlength="16" placeholder="e.g. popup_pete">
    ${mode === 'join' ? '<p class="hint">3 to 16 letters, numbers or _. This is how the club sees you.</p><label class="lbl" for="s-wa">WHATSAPP PHONE NUMBER</label><input id="s-wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="012-345 6789"><p class="hint" id="s-wa-ok">So members can WhatsApp or call you about your posts. Only signed-in members see it.</p>'
      : '<label class="lbl" for="s-key">DEVICE KEY</label><input id="s-key" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="e.g. K7QM-3XRA" style="text-transform:uppercase;letter-spacing:.12em"><p class="hint">Lost access to your old device? Ask a club admin for a new key on WhatsApp.</p>'}
    <p class="hint" id="s-err"></p>
    <div class="mfoot"><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn yel" type="submit" id="s-go">${mode === 'join' ? 'JOIN ▶' : 'SIGN IN ▶'}</button></div></form>`, r => {
    const f = $('#sf', r), err = $('#s-err', r);
    $$('[data-mode]', r).forEach(b => b.onclick = () => { const h = $('#s-handle', r).value; mode = b.dataset.mode; draw(); $('#s-handle').value = h; });
    const waIn = $('#s-wa', r); if (waIn) waIn.oninput = () => { const k = $('#s-wa-ok', r), c = waId(waIn.value); k.style.color = c ? 'var(--grn)' : 'var(--mut)'; k.textContent = c ? `Members will reach you at ${waLabel(waIn.value)} on WhatsApp.` : 'Keep typing: your full mobile number, e.g. 012-345 6789.'; };
    f.addEventListener('submit', async e => {
      e.preventDefault(); const b = $('#s-go', r); const handle = $('#s-handle', r).value.trim();
      const fail = m => { err.textContent = m; err.style.color = 'var(--red)'; };
      if (!/^[A-Za-z0-9_]{3,16}$/.test(handle)) return fail('Handles are 3 to 16 letters, numbers or _');
      b.disabled = true; err.textContent = '';
      try {
        if (mode === 'in') {
          const key = $('#s-key', r).value;
          if (normKey(key).length !== 9) return fail('Device keys look like K7QM-3XRA (8 letters and numbers).');
          const res = await signInWithKey(handle, key);
          if (res.notFound) return fail(`No member called "${handle}". Check the spelling, or tap NEW MEMBER.`);
          if (res.badKey) return fail(/invalid/i.test(res.error.message) ? "That key doesn't match. Keys change each time a new one is made, so use the latest one." : errText(res.error));
        } else {
          const w = waStore(waIn.value);
          if (!w) return fail('Enter the phone number your WhatsApp is on, e.g. 012-345 6789.');
          const { data: taken, error: e0 } = await sb.rpc('handle_taken', { p_handle: handle });
          if (e0) throw e0;
          if (taken) return fail('That handle is taken. Try another, or tap I ALREADY JOINED.');
          const email = loginEmailFor(handle);
          if (!email) return fail('Setup needed: the club admin must add LOGIN_EMAIL to config.js (README step 5).');
          const key = newKey();
          const { data, error } = await sb.auth.signUp({ email, password: key });
          if (error) throw error;
          if (!data.session) return fail('Almost there: the club admin needs to turn off "Confirm email" in Supabase (README step 7). Then try again.');
          const { error: pe } = await sb.from('profiles').insert({ id: data.user.id, handle, whatsapp: w, avatar: AVC[Math.floor(Math.random() * AVC.length)][1] });
          if (pe) throw pe;
          saveKey(handle, key); window.MX.justJoined = true;
          toast(`Welcome to the marketplace, ${handle}!`);
        }
        closeModal(); onDone && onDone();
      } catch (x) { fail(errText(x)); }
      finally { if (b.isConnected) b.disabled = false; }
    });
  });
  draw();
}

window.MX = { $, $$, esc, px, ICON, CATS, catOf, GENS, GCOL, KINDS, STATUS, COND, STATES, AVC, avColor, money, ts, ago, left, fmtDate, dmy, toLocalInput, wa, waId, waStore, waLink, telLink, waLabel, gensHTML, safeLink, CFG, configured, sb, setupProblem, photoUrl, toast, errText, shrink, uploadPhoto, openModal, closeModal, twice, signInModal, autoSignIn, rotateKey, savedKey, forgetKey, newKey };

// modal close on backdrop, ×, Escape
document.addEventListener('click', e => { const m = $('#modal'); if (!m || m.hidden) return; if (e.target === m || e.target.closest('#modal [data-x]')) closeModal(); });
document.addEventListener('keydown', e => { const m = $('#modal'); if (m && !m.hidden && e.key === 'Escape') closeModal(); });
})();
