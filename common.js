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

// ---- join with just a handle: the account is saved in this browser ----
// Uses Supabase anonymous accounts: no email, no password, nothing to type later.
// If a member loses their browser, they join again and an admin moves their old
// account across (admin page → Members → Move to new account).
async function autoSignIn() { return false; }
function signInModal(onDone, note) {
  if (!sb) { toast('The site is not connected to the database yet (see config.js).'); return; }
  openModal(`<form id="sf" class="form" novalidate autocomplete="off">
    <div class="insert"><span class="bigcar">${px('car', '#e2353d')}</span><h2 tabindex="-1">JOIN THE MARKETPLACE</h2>
    <p>${esc(note || 'Just a handle and your WhatsApp. This browser remembers you, so there is nothing to sign in to.')}</p></div>
    <label class="lbl" for="s-handle">HANDLE</label><input id="s-handle" autocapitalize="off" spellcheck="false" maxlength="16" placeholder="e.g. popup_pete">
    <p class="hint">3 to 16 letters, numbers or _. This is how the club sees you.</p>
    <label class="lbl" for="s-wa">WHATSAPP PHONE NUMBER</label><input id="s-wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="012-345 6789">
    <p class="hint" id="s-wa-ok">Shown on your posts so anyone browsing can WhatsApp or call you, even without joining.</p>
    <p class="hint">Already joined on another phone or computer? Join here with a temporary handle (like yourname_2), then ask a club admin to move your old account across.</p>
    <p class="hint" id="s-err"></p>
    <div class="mfoot"><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn yel" type="submit" id="s-go">JOIN ▶</button></div></form>`, r => {
    const f = $('#sf', r), err = $('#s-err', r), waIn = $('#s-wa', r);
    waIn.oninput = () => { const k = $('#s-wa-ok', r), c = waId(waIn.value); k.style.color = c ? 'var(--grn)' : 'var(--mut)'; k.textContent = c ? `Members will reach you at ${waLabel(waIn.value)} on WhatsApp.` : 'Keep typing: your full mobile number, e.g. 012-345 6789.'; };
    f.addEventListener('submit', async e => {
      e.preventDefault(); const b = $('#s-go', r); const handle = $('#s-handle', r).value.trim();
      const fail = m => { err.textContent = m; err.style.color = 'var(--red)'; };
      if (!/^[A-Za-z0-9_]{3,16}$/.test(handle)) return fail('Handles are 3 to 16 letters, numbers or _');
      const w = waStore(waIn.value);
      if (!w) return fail('Enter the phone number your WhatsApp is on, e.g. 012-345 6789.');
      b.disabled = true; err.textContent = '';
      try {
        const { data: taken, error: e0 } = await sb.rpc('handle_taken', { p_handle: handle });
        if (e0) throw e0;
        if (taken) return fail('That handle is taken. Try another.');
        let { data: { session } } = await sb.auth.getSession();
        if (!session) {
          const { data, error } = await sb.auth.signInAnonymously();
          if (error) return fail(/anonymous/i.test(error.message) ? 'Almost there: the club admin needs to turn ON "Allow anonymous sign-ins" in Supabase (README step 7).' : errText(error));
          session = data.session;
        }
        const { error: pe } = await sb.from('profiles').insert({ id: session.user.id, handle, whatsapp: w, avatar: AVC[Math.floor(Math.random() * AVC.length)][1] });
        if (pe) throw pe;
        window.MX.justJoined = true; toast(`Welcome to the marketplace, ${handle}!`);
        closeModal(); onDone && onDone();
      } catch (x) { fail(errText(x)); }
      finally { if (b.isConnected) b.disabled = false; }
    });
  });
}

// ---------- version ----------
// Bump this on every update, so you can see at a glance which build a phone is running.
const APP_VERSION = '1.13', APP_DATE = '18 Dec 2026';
function versionTag() {
  // Shows "v1.12" in the header, next to the MX5MY MARKETPLACE title.
  const t = document.querySelector('.logo > span:last-child');
  if (!t || t.querySelector('.vtag')) return;
  const v = document.createElement('small'); v.className = 'vtag';
  v.textContent = 'v' + APP_VERSION; v.title = `Version ${APP_VERSION}, ${APP_DATE}`;
  t.appendChild(v);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', versionTag); else versionTag();

window.MX = { APP_VERSION, APP_DATE, $, $$, esc, px, ICON, CATS, catOf, GENS, GCOL, KINDS, STATUS, COND, STATES, AVC, avColor, money, ts, ago, left, fmtDate, dmy, toLocalInput, wa, waId, waStore, waLink, telLink, waLabel, gensHTML, safeLink, CFG, configured, sb, setupProblem, photoUrl, toast, errText, shrink, uploadPhoto, openModal, closeModal, twice, signInModal, autoSignIn };

// modal close on backdrop, ×, Escape
document.addEventListener('click', e => { const m = $('#modal'); if (!m || m.hidden) return; if (e.target === m || e.target.closest('#modal [data-x]')) closeModal(); });
document.addEventListener('keydown', e => { const m = $('#modal'); if (m && !m.hidden && e.key === 'Escape') closeModal(); });
})();
