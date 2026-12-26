/* Libreria — web app per i libri di casa. Dati in un Google Sheet tramite Apps Script (apps-script/Code.gs). */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fold = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const isPhone = () => innerWidth < 700;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const LS = {get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} }};
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const parseDay = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
const fmtDay = (s, year) => { const d = parseDay(s); return d ? d.toLocaleDateString('it-IT', year ? {day: 'numeric', month: 'long', year: 'numeric'} : {day: 'numeric', month: 'short'}) : ''; };
const daysLate = l => { const d = parseDay(l.due); if (!d || l.returned) return 0; return Math.floor((parseDay(today()) - d) / 864e5); };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const ICON = {
  chev: '<svg class="chev" viewBox="0 0 9 14"><path d="m1.5 1.5 6 5.5-6 5.5"/></svg>',
  down: '<svg viewBox="0 0 12 8" fill="none" stroke="currentColor"><path d="M1 1.5 6 6.5l5-5"/></svg>',
  check: '<svg class="i check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  sort: '<svg class="i" viewBox="0 0 24 24"><path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/></svg>',
  search: '<svg class="i" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5"/></svg>',
  cam: '<svg class="i" viewBox="0 0 24 24"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.4-2h4.6l1.4 2h1.8A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.5"/></svg>',
  photo: '<svg class="i" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 2.5-2 4.5 3.5"/></svg>',
  barcode: '<svg class="i" viewBox="0 0 24 24"><path d="M3.5 8V5.5a2 2 0 0 1 2-2H8M16 3.5h2.5a2 2 0 0 1 2 2V8M20.5 16v2.5a2 2 0 0 1-2 2H16M8 20.5H5.5a2 2 0 0 1-2-2V16M7.5 8v8M10 8v8M12 8v8M14.5 8v8M16.5 8v8"/></svg>',
  mic: '<svg class="i" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  clear: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m8.5 8.5 7 7m0-7-7 7" stroke="var(--bg)" stroke-width="1.8" stroke-linecap="round"/></svg>',
  spin: '<svg class="act" viewBox="0 0 24 24" fill="currentColor">' + [...Array(8)].map((_, i) => `<rect x="11" y="2" width="2" height="6" rx="1" opacity="${(.15 + i * .12).toFixed(2)}" transform="rotate(${i * 45} 12 12)"/>`).join('') + '</svg>',
};
const CLOTH = [['#8e3b36', '#fbf1ea'], ['#2c4a6e', '#eef2f7'], ['#3d5c4a', '#eef4ef'], ['#d9a441', '#2a2112'], ['#2a6f77', '#eef7f7'], ['#ece6da', '#3a332b'], ['#3a3a3c', '#f2f2f7'], ['#c4643c', '#fff5ee'], ['#d8a7a0', '#3a2420'], ['#5e6f82', '#f3f5f8'], ['#6f5a86', '#f5f0fa'], ['#f2d17a', '#3a2f12'], ['#f5f3ee', '#8e3b36'], ['#a2455e', '#fbeef2']];
const AVC = [['#ffb340', '#ff8a00'], ['#6ac4ff', '#0a84ff'], ['#4cd97b', '#25a244'], ['#cf7cff', '#9a3fd1'], ['#ff7a95', '#e0405e'], ['#7d7bff', '#4b49d6'], ['#c3a37d', '#8a6d4d'], ['#5fd4d0', '#1d9d99']];

/* ---------- molla (risposta 0.42 s, smorzamento critico) ---------- */
function springEase(response) {
  const w = 2 * Math.PI / response, x = t => 1 - (1 + w * t) * Math.exp(-w * t);
  let T = .1; while (T < 3 && (1 + w * T) * Math.exp(-w * T) > .001) T += .01;
  const pts = Array.from({length: 41}, (_, i) => +x(T * i / 40).toFixed(4)); pts[40] = 1;
  return {easing: `linear(${pts.join(',')})`, duration: Math.round(T * 1000)};
}
const SPRING = window.CSS?.supports?.('animation-timing-function', 'linear(0, 1)') ? springEase(.42) : {easing: 'cubic-bezier(.2,.9,.25,1)', duration: 560};
document.documentElement.style.setProperty('--spring', SPRING.easing);
document.documentElement.style.setProperty('--spring-d', SPRING.duration + 'ms');
const EXIT = 'cubic-bezier(.32,.72,0,1)';

/* ---------- ISBN, cognomi, ordinamento ---------- */
const digits = s => String(s || '').toUpperCase().replace(/[^0-9X]/g, '');
function normIsbn(s) {
  const d = digits(s);
  if (d.length === 13 && /^97[89]\d{10}$/.test(d)) { let t = 0; for (let i = 0; i < 12; i++) t += +d[i] * (i % 2 ? 3 : 1); return (10 - t % 10) % 10 === +d[12] ? d : null; }
  if (d.length === 10 && /^\d{9}[\dX]$/.test(d)) {
    let t = 0; for (let i = 0; i < 10; i++) t += (d[i] === 'X' ? 10 : +d[i]) * (10 - i); if (t % 11) return null;
    const c = '978' + d.slice(0, 9); let u = 0; for (let i = 0; i < 12; i++) u += +c[i] * (i % 2 ? 3 : 1); return c + (10 - u % 10) % 10;
  }
  return null;
}
const PART = /^(de|di|da|del|della|dei|degli|delle|dal|dalla|lo|la|le|van|von|der|du)$/i;
function surname(n) {
  n = String(n || '').split(/\s*[,;]\s*(?=[A-ZÀ-Ý])/)[0].trim(); if (!n) return '';
  const w = n.split(/\s+/); if (w.length < 2) return n;
  let i = w.length - 1;
  if (PART.test(w[i - 1])) { i--; if (w[i] === w[i].toLowerCase() && i > 1) i--; }
  return w.slice(i).join(' ');
}
const ART = /^(il|lo|la|i|gli|le|un|uno|una|the|a|an)\s+|^(l|un|dell|nell)['’]\s*/i;
const titleKey = t => fold(String(t || '').replace(ART, ''));
function prep(b) {
  b._a = fold(surname(b.author) || b.title); b._t = titleKey(b.title);
  b._hay = fold([b.title, b.subtitle, b.author, b.publisher, b.isbn, b.series, b.subjects, b.shelf, b.year, ...(b.categories || [])].join(' '));
  b.x ||= {};
  return b;
}

/* ---------- parole dette → cifre ---------- */
const IT = [['quattordici', 14], ['diciassette', 17], ['diciannove', 19], ['cinquanta', 50], ['quaranta', 40], ['sessanta', 60], ['settanta', 70], ['novanta', 90], ['ottanta', 80], ['diciotto', 18], ['quindici', 15], ['tredici', 13], ['trenta', 30], ['dodici', 12], ['undici', 11], ['sedici', 16], ['venti', 20], ['dieci', 10], ['cinquant', 50], ['quarant', 40], ['sessant', 60], ['settant', 70], ['novant', 90], ['ottant', 80], ['trent', 30], ['vent', 20], ['quattro', 4], ['cinque', 5], ['cento', 100], ['mille', 1000], ['sette', 7], ['nove', 9], ['otto', 8], ['zero', 0], ['mila', 1000], ['cent', 100], ['uno', 1], ['una', 1], ['due', 2], ['tre', 3], ['sei', 6], ['un', 1]];
function itWord(w) {
  const parts = [];
  const go = i => { if (i === w.length) return true; for (const [m, v] of IT) if (w.startsWith(m, i)) { parts.push(v); if (go(i + m.length)) return true; parts.pop(); } return false; };
  if (!w || !go(0)) return null;
  let total = 0, cur = 0;
  for (const v of parts) { if (v === 100) cur = (cur || 1) * 100; else if (v === 1000) { total += (cur || 1) * 1000; cur = 0; } else cur += v; }
  return total + cur;
}
const EN = {zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9};
function spokenDigits(text) {
  let out = '';
  for (const t of fold(text).split(/[^a-z0-9]+|(?<=\d)(?=[a-z])|(?<=[a-z])(?=\d)/).filter(Boolean)) {
    if (/^\d+$/.test(t)) out += t;
    else if (t === 'x' || t === 'ics') out += 'X';
    else if (t in EN) out += EN[t];
    else if (t !== 'un' && t !== 'una') { const n = itWord(t); if (n != null) out += n; }
  }
  return out;
}

/* ---------- stato ---------- */
const S = {cfg: LS.get('lib.cfg', null), demo: false, me: LS.get('lib.me', ''), tab: LS.get('lib.tab', 'libreria'),
  books: [], loans: [], members: [], shelves: [], categories: null, catF: [], addCats: LS.get('lib.addCats', []), byId: new Map(), loanOf: new Map(),
  q: '', avail: 'all', shelfF: '', langF: '', sort: LS.get('lib.sort', 'author'), view: LS.get('lib.view', 'grid'),
  loanF: '', addShelf: LS.get('lib.addShelf', ''), loaded: false, offline: false, lastLoad: 0};

// versione minima dello script del foglio (VERSION in apps-script/Code.gs) che questa app sa usare
const SCRIPT_MIN = 4;
const WISH_MIN = 6; // la lista dei desideri arriva con la versione 6 dello script
const CAT_MIN = 8; // le categorie arrivano con la versione 8 dello script
// dalla 9 lo script salva colonne e impostazioni generiche (azione "write"): le funzioni nuove di norma non lo richiedono più aggiornato
const GEN_MIN = 9;
const listOf = v => Array.isArray(v) ? v : String(v || '').split(/\s*[,;]\s*/).filter(Boolean);
function setData(d) {
  S.scriptVersion = d.version || 0;
  S.books = (d.books || []).map(b => prep({...b, readBy: listOf(b.readBy), categories: listOf(b.categories)}));
  S.categories = Array.isArray(d.categories) ? d.categories : null;
  S.loans = d.loans || []; S.members = d.members || []; S.shelves = d.shelves || [];
  S.wishes = Array.isArray(d.wishes) ? d.wishes : null;
  S.readOnly = !!d.readOnly; S.libName = d.name || '';
  S.settings = d.settings || {}; S.sheetUrl = d.sheetUrl || ''; S.tables = d.tables || {};
  document.body.classList.toggle('ro', S.readOnly);
  derive();
}
function derive() {
  S.byId = new Map(S.books.map(b => [b.id, b]));
  S.loanOf = new Map(); for (const l of S.loans) if (!l.returned) S.loanOf.set(l.bookId, l);
}
// le risposte alle singole azioni non riportano le colonne aggiuntive (x): si tengono quelle che c'erano
function mergeBook(b) { if (!b) return; const i = S.books.findIndex(x => x.id === b.id); const nb = prep({...b, x: b.x || S.books[i]?.x, readBy: b.readBy || [], categories: listOf(b.categories)}); if (i >= 0) S.books[i] = nb; else S.books.push(nb); derive(); }
function mergeLoan(l) { if (!l) return; const i = S.loans.findIndex(x => x.id === l.id); if (i >= 0) S.loans[i] = {...l, x: l.x || S.loans[i].x}; else S.loans.push(l); derive(); }
function saveCache() { if (!S.demo && !S.viewing) LS.set('lib.cache', {books: S.books.map(({_a, _t, _hay, ...b}) => b), loans: S.loans, members: S.members, shelves: S.shelves, categories: S.categories, wishes: S.wishes, settings: S.settings, sheetUrl: S.sheetUrl, tables: S.tables, version: S.scriptVersion}); }
const FORMATS = ['Kindle', 'Apple Books', 'eBook', 'Audiolibro'];
const gone = b => b.x['Non più in casa'] || '';
const borrowed = b => b.x['Prestato a noi da'] || '';
const owned = b => !gone(b) && !borrowed(b);
const digital = b => !!b.x.Formato && !b.shelf;
function statusOf(b) {
  const l = S.loanOf.get(b.id);
  if (!l && gone(b) === 'Mai stato in casa') return {k: 'held', text: 'Non è tra i libri di casa', short: 'Fuori casa'};
  if (!l && gone(b)) return {k: 'held', text: `Non più in casa · ${gone(b)}`, short: gone(b)};
  if (!l && borrowed(b)) return {k: 'held', text: `Ce l'ha prestato ${borrowed(b)}`, short: `Di ${borrowed(b)}`};
  if (!l && digital(b)) return {k: 'shelf', text: `Su ${b.x.Formato}`, short: b.x.Formato};
  if (l) { const late = daysLate(l); return {k: 'loan', text: `Prestato a ${l.borrowedBy}`, short: `Prestato a ${l.borrowedBy}`, late, l}; }
  if (b.heldBy) return {k: 'held', text: b.heldBy === S.me ? 'Ce l\'hai tu' : `Ce l'ha ${b.heldBy}`, short: b.heldBy === S.me ? 'Ce l\'hai tu' : `Ce l'ha ${b.heldBy}`};
  if (b.lent) return {k: 'loan', text: 'In prestito', short: 'In prestito', late: 0};
  return {k: 'shelf', text: b.shelf ? `In libreria · ${b.shelf}` : 'In libreria', short: ''};
}

/* ---------- server ---------- */
async function fetchJSON(url, opt, ms) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, {...opt, signal: ctl.signal}); const j = await r.json(); if (j.error) throw new Error(j.error); return j; }
  catch (e) { if (e.name === 'AbortError') throw new Error('Il foglio non risponde: riprova tra poco'); throw e; }
  finally { clearTimeout(t); }
}
// letture in POST, con la chiave nel corpo e non nell'indirizzo; con uno script vecchio (prima della versione 5) si torna al GET
async function read(q, ms) {
  if (!LS.get('lib.getReads', false)) {
    try { return await fetchJSON(S.cfg.u, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({...q, token: S.cfg.t})}, ms); }
    catch (e) { if (!/Azione sconosciuta/.test(e.message)) throw e; LS.set('lib.getReads', true); }
  }
  const qs = new URLSearchParams({...q, token: S.cfg.t});
  return fetchJSON(`${S.cfg.u}?${qs}`, {cache: 'no-store'}, ms);
}
const api = {
  load: () => S.demo ? demo.load() : S.viewing ? fetchJSON(S.view.u, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({action: 'publicData', token: S.view.r})}, 45000) : read({action: 'data'}, 45000),
  lookup: isbn => S.demo ? demo.lookup(isbn) : read({action: 'lookup', isbn}, 30000).then(j => j.result),
  call: (action, payload) => S.demo ? demo.call(action, payload) : fetchJSON(S.cfg.u, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({action, token: S.cfg.t, ...payload})}, 60000),
};

/* copertine: le prova il browser, con un tempo massimo, così un sito lento non blocca niente */
function isbn10(i) { if (!/^978\d{10}$/.test(i || '')) return ''; const c = i.slice(3, 12); let s = 0; for (let k = 0; k < 9; k++) s += (10 - k) * +c[k]; const d = (11 - s % 11) % 11; return c + (d === 10 ? 'X' : d); }
function probe(url, ms = 8000) {
  return new Promise(res => {
    const im = new Image(), t = setTimeout(() => { im.src = ''; res(null); }, ms);
    im.referrerPolicy = 'no-referrer';
    im.onload = () => { clearTimeout(t); res({w: im.naturalWidth, h: im.naturalHeight}); };
    im.onerror = () => { clearTimeout(t); res(null); };
    im.src = url;
  });
}
const coverMemo = new Map();
function findCover(isbn) {
  if (!isbn || S.demo) return Promise.resolve('');
  if (coverMemo.has(isbn)) return coverMemo.get(isbn);
  const ten = isbn10(isbn), google = `https://books.google.com/books/content?vid=ISBN${isbn}&printsec=frontcover&img=1&zoom=1&fife=w600`;
  const urls = [`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`, ten && `https://images-na.ssl-images-amazon.com/images/P/${ten}.01.LZZZZZZZ.jpg`, google].filter(Boolean);
  const p = Promise.all(urls.map(u => probe(u))).then(rs => {
    for (let i = 0; i < urls.length; i++) {
      const r = rs[i];
      if (!r || r.w < 50 || r.h < 70) continue; // Amazon risponde con un'immagine 1×1 quando non ha la copertina
      if (urls[i] === google && r.h < r.w * 1.33) continue; // segnaposto "immagine non disponibile" di Google
      return urls[i];
    }
    return '';
  });
  coverMemo.set(isbn, p); return p;
}
async function fillCover(b) {
  if (!b || b.cover || !b.isbn || S.demo || S.offline || S.readOnly) return;
  const url = await findCover(b.isbn); if (!url) return;
  try { const r = await api.call('updateBook', {id: b.id, patch: {cover: url}}); mergeBook(r.book); saveCache(); renderAll(); refreshDetail(); } catch {}
}
let filling = false;
async function fillMissingCovers() {
  if (filling || S.demo || S.offline || S.readOnly) return; filling = true;
  const tried = new Set(LS.get('lib.coverTried', []));
  const todo = S.books.filter(b => b.isbn && !b.cover && !tried.has(b.isbn)).slice(0, 40);
  for (let i = 0; i < todo.length; i += 3) {
    await Promise.all(todo.slice(i, i + 3).map(b => { tried.add(b.isbn); return fillCover(b); }));
    LS.set('lib.coverTried', [...tried].slice(-800));
  }
  filling = false;
}
// senza rete le modifiche che si possono ripetere senza danni restano sul telefono e partono dopo
const QUEUEABLE = ['updateBook', 'setRead', 'write'];
function queueLocally(action, payload) {
  LS.set('lib.outbox', [...LS.get('lib.outbox', []), {action, payload}]);
  const b = S.byId.get(payload.id);
  if (action === 'updateBook') return {book: {...b, ...payload.patch}};
  if (action === 'setRead') return {book: {...b, readBy: [...b.readBy.filter(x => x !== payload.member), ...(payload.read ? [payload.member] : [])]}};
  return {ok: true};
}
let flushing = false;
async function flushOutbox() {
  if (flushing || S.demo || S.viewing || !S.cfg) return; flushing = true;
  let q = LS.get('lib.outbox', []), sent = 0, lost = 0;
  while (q.length) {
    try { await api.call(q[0].action, q[0].payload); sent++; }
    catch (e) { if (e instanceof TypeError || /non risponde/.test(e.message)) break; lost++; console.warn(e); }
    q = LS.get('lib.outbox', []).slice(1); LS.set('lib.outbox', q);
  }
  flushing = false;
  if (lost) toast(`${plural(lost, 'modifica non è passata', 'modifiche non sono passate')}: controlla i libri`, 4200);
  else if (sent && !q.length) toast('Modifiche inviate al foglio');
}
async function act(action, payload, okMsg) {
  try {
    let r;
    try {
      if (LS.get('lib.outbox', []).length && !S.demo) { await flushOutbox(); if (LS.get('lib.outbox', []).length) throw new TypeError('in coda'); }
      r = await api.call(action, payload);
    } catch (e) {
      if (S.demo || !QUEUEABLE.includes(action) || !(e instanceof TypeError || navigator.onLine === false)) throw e;
      r = queueLocally(action, payload); okMsg = 'Salvato sul telefono: parte quando torna la rete';
    }
    if (r.book) mergeBook(r.book);
    if (r.loan) mergeLoan(r.loan);
    if (r.members) S.members = r.members;
    if (r.shelves) S.shelves = r.shelves;
    if (r.categories) S.categories = r.categories;
    if (r.books) r.books.forEach(mergeBook);
    if (action === 'deleteBook') { S.books = S.books.filter(b => b.id !== payload.id); derive(); }
    if (r.wish && S.wishes) { const i = S.wishes.findIndex(w => w.id === r.wish.id); if (i >= 0) S.wishes[i] = r.wish; else S.wishes.push(r.wish); }
    if (r.removedWishes?.length && S.wishes) S.wishes = S.wishes.filter(w => !r.removedWishes.includes(w.id));
    saveCache(); renderAll(); refreshDetail();
    if (okMsg) toast(okMsg);
    return r;
  } catch (e) {
    console.error(e);
    toast(navigator.onLine === false ? 'Sei offline: riprova quando torna la connessione' : (e.message || 'Operazione non riuscita'), 4200);
    if (/non risponde/.test(e.message || '')) refresh(true); // la modifica può essere arrivata lo stesso: rileggo il foglio
    throw e;
  }
}
const genOn = () => S.demo || S.scriptVersion >= GEN_MIN;
const remindersOn = () => genOn() && S.settings?.promemoria === 'si';
const stars = n => n >= 1 && n <= 5 ? '★'.repeat(n) + '☆'.repeat(5 - n) : '';
const emailOf = name => { const k = fold(name).trim(); return k ? [...S.loans].reverse().find(l => fold(l.borrowedBy).trim() === k && l.x?.Email)?.x.Email || '' : ''; };
// scrive colonne o impostazioni con i nomi usati nel foglio, poi allinea la copia sul telefono
function applyOps(ops) {
  for (const o of ops) {
    if (!['Libri', 'Prestiti', 'Impostazioni'].includes(o.table)) {
      const list = S.tables[o.table] ||= [], i = list.findIndex(r => r.ID === o.id), v = Object.fromEntries(Object.entries(o.values || {}).map(([k, x]) => [k, String(x)]));
      if (o.op === 'del') { if (i >= 0) list.splice(i, 1); } else if (i >= 0) Object.assign(list[i], v); else list.push({ID: o.id, ...v});
      continue;
    }
    if (o.table === 'Impostazioni') S.settings = {...S.settings, [o.id]: String(o.values.Valore)};
    const row = o.table === 'Libri' ? S.byId.get(o.id) : o.table === 'Prestiti' ? S.loans.find(l => l.id === o.id) : null;
    if (row) { row.x = {...row.x}; for (const [k, v] of Object.entries(o.values)) if (k === 'Letto da') row.readBy = listOf(v); else if (v === '') delete row.x[k]; else row.x[k] = String(v); }
  }
}
async function write(ops, okMsg) {
  for (let i = 0; i < ops.length; i += 80) { const part = ops.slice(i, i + 80); await act('write', {ops: part}); applyOps(part); }
  saveCache(); renderAll(); refreshDetail();
  if (okMsg) toast(okMsg);
}
const setting = (id, value) => ({table: 'Impostazioni', op: 'set', key: 'Nome', id, upsert: true, values: {Valore: value}});
function openReminders() {
  if (!genOn()) return toast('Prima va aggiornata la libreria: trovi il link in alto nella pagina', 4200);
  const every = S.settings?.['promemoria.giorni'] || '30';
  openModal({title: 'Promemoria dei prestiti', left: {label: 'Fine', fn: closeModal, strong: true}, body: `<p class="sub" style="margin:0 4px 14px">Se vuoi, la libreria manda un'email a chi non ha ancora restituito un libro. Parte dal tuo indirizzo Gmail, anche a telefono spento.</p>
    <div class="group"><label class="row switch"><span>Manda i promemoria</span><input type="checkbox" id="remOn"${remindersOn() ? ' checked' : ''}></label></div>
    <div class="group form"><label class="row"><span>Ogni</span><select id="remEvery">${[7, 14, 30, 60].map(n => `<option value="${n}"${String(n) === String(every) ? ' selected' : ''}>${n} giorni</option>`).join('')}</select></label></div>
    <p class="foot">La prima email parte il giorno dopo la data di rientro, o dopo questi giorni se non l'hai indicata. Poi si ripete, al massimo tre volte. Scrivi l'email quando presti il libro: senza, non parte niente.</p>`});
  $('#remOn').onchange = e => write([setting('promemoria', e.target.checked ? 'si' : 'no'), setting('promemoria.giorni', $('#remEvery').value)], e.target.checked ? 'Promemoria accesi' : 'Promemoria spenti').catch(() => { e.target.checked = !e.target.checked; });
  $('#remEvery').onchange = e => write([setting('promemoria.giorni', e.target.value)], 'Salvato').catch(() => {});
}
async function refresh(quiet) {
  try { await flushOutbox(); if (LS.get('lib.outbox', []).length) throw new Error('Sei offline: le modifiche sono salvate sul telefono'); setData(await api.load()); S.loaded = true; S.offline = false; S.lastLoad = Date.now(); saveCache(); renderAll(); refreshDetail(); setTimeout(fillMissingCovers, 1500); }
  catch (e) { console.warn(e); S.offline = true; S.loaded = true; renderAll(); if (!quiet) toast(e.message && !/fetch/i.test(e.message) ? e.message : 'Non riesco a raggiungere il foglio', 4200); }
}

/* ---------- copertine ---------- */
function colorsOf(b) { const [c, t] = CLOTH[hash((b.id || '') + b.title) % CLOTH.length]; return {c, t}; }
const coverInner = b => `<span class="gc"><b>${esc(b.title)}</b><i>${esc(b.author)}</i></span>${/^https:\/\//.test(b.cover || '') ? `<img src="${esc(b.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}`;
function cvHTML(b) { const k = colorsOf(b); return `<span class="cv" style="--c:${k.c};--t:${k.t}">${coverInner(b)}</span>`; }
function cellHTML(b, cap) {
  const st = statusOf(b), caption = cap !== undefined ? cap : st.short;
  return `<button type="button" class="cell${D.open && D.open.id === b.id ? ' held' : ''}" data-id="${esc(b.id)}" aria-label="${esc(b.title + (b.author ? ', di ' + b.author : '') + (st.short ? ', ' + st.short : ''))}"><span class="cbox">${cvHTML(b)}</span><span class="ct">${esc(b.title)}</span><span class="ca">${esc(b.author || ' ')}</span>${caption ? `<span class="cs ${st.k}">${esc(caption)}</span>` : ''}</button>`;
}
function rowHTML(b, extra) {
  const st = statusOf(b);
  const badges = [b.shelf && !st.k.startsWith('l') ? `<span class="badge">${esc(b.shelf)}</span>` : '', b.series ? `<span class="badge series">${esc(b.series)}${b.seriesNo ? ' · ' + esc(b.seriesNo) : ''}</span>` : '',
    st.k === 'loan' ? `<span class="badge ${st.late > 0 ? 'late' : 'loan'}">${esc(st.short)}${st.late > 0 ? ' · in ritardo' : ''}</span>` : st.k === 'held' ? `<span class="badge held">${esc(st.short)}</span>` : '', b.copies > 1 ? `<span class="badge">${b.copies} copie</span>` : ''].join('');
  return `<button type="button" class="row brow${D.open && D.open.id === b.id ? ' held' : ''}" data-id="${esc(b.id)}"><span class="cbox">${cvHTML(b)}</span><span class="rt"><b>${esc(b.title)}</b><span>${esc(extra || b.author || 'Autore non indicato')}</span>${badges ? `<span class="badges">${badges}</span>` : ''}</span>${ICON.chev}</button>`;
}
const avatar = (name, size) => { const [a1, a2] = AVC[hash(name || '?') % AVC.length]; const ini = String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase(); return `<span class="av${name ? '' : ' none'}" style="--a1:${a1};--a2:${a2};--s:${size || 32}px" aria-hidden="true">${esc(name ? ini : '?')}</span>`; };

/* ---------- viste ---------- */
const TABS = {io: 'Io', libreria: 'Libreria', persone: 'Persone', prestiti: 'Prestiti', desideri: 'Desideri'};
let largeObs;
function setTab(t) {
  if (!TABS[t] || (S.readOnly && t !== 'libreria' && t !== 'desideri')) t = 'libreria';
  S.tab = t; if (!S.viewing) LS.set('lib.tab', t);
  $$('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + t));
  $('#barTitle').textContent = S.readOnly && t === 'libreria' && S.libName ? S.libName : TABS[t];
  renderAll(); scrollTo(0, 0);
}
$$('.tab').forEach(b => b.onclick = () => setTab(b.dataset.tab));
function renderAll() {
  if (S.readOnly && S.tab !== 'libreria' && S.tab !== 'desideri') return setTab('libreria');
  $('#meBtn').innerHTML = avatar(S.me, 30); $('#meBtn').setAttribute('aria-label', S.me ? `Sei ${S.me}: cambia persona` : 'Chi sei?');
  ({io: renderIo, libreria: renderLib, persone: renderPersone, prestiti: renderPrestiti, desideri: renderDesideri})[S.tab]();
  const v = $('.view.on .large');
  largeObs?.disconnect();
  if (v) { largeObs = new IntersectionObserver(([e]) => $('#bar').classList.toggle('scrolled', !e.isIntersecting), {rootMargin: `-${52 + (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0)}px 0px 0px 0px`}); largeObs.observe(v); }
  if (S.tab !== 'libreria') { $('#index').hidden = true; document.body.classList.remove('has-index'); }
}
const notice = () => S.readOnly ? `<p class="warn">Stai sfogliando ${S.libName ? `«${esc(S.libName)}»` : 'una libreria'} in sola lettura. <a href="guida.html" target="_blank" rel="noopener">Fanne una tua</a></p>` : S.demo ? '<p class="warn">Libri d\'esempio: le modifiche non vengono salvate. Collega il tuo foglio dal menu ⋯ → Collegamento.</p>' : S.offline ? '<p class="warn">Sei offline o il foglio non risponde: vedi l\'ultima copia salvata. Letture, scaffali e voti che cambi restano sul telefono e partono dopo; per aggiungere e prestare serve la rete.</p>'
  : S.scriptVersion && S.scriptVersion < GEN_MIN ? `<p class="warn">${S.scriptVersion < SCRIPT_MIN ? 'La tua libreria va aggiornata: qualcosa potrebbe non funzionare.' : 'Ci sono novità: Sto leggendo e Da leggere, voti e note, promemoria dei prestiti.'} Bastano cinque minuti al computer, una volta, per chi ha creato il foglio. <a href="aggiorna.html" target="_blank" rel="noopener">Aggiorna la libreria</a></p>` : '';

/* libreria */
function libList() {
  let l = S.books.filter(S.scope === 'gone' ? gone : S.scope === 'borrowed' ? borrowed : owned);
  if (S.avail === 'home') l = l.filter(b => !S.loanOf.has(b.id)); else if (S.avail === 'lent') l = l.filter(b => S.loanOf.has(b.id));
  if (S.shelfF) l = l.filter(b => (b.shelf || '') === (S.shelfF === '—' ? '' : S.shelfF));
  if (S.langF) l = l.filter(b => (b.lang || '') === S.langF);
  S.catF = S.catF.filter(c => c === '—' ? S.books.some(b => !b.categories.length) : categoriesAll().includes(c));
  if (S.catF.length) l = l.filter(b => S.catF.some(c => c === '—' ? !b.categories.length : b.categories.includes(c)));
  const terms = fold(S.q).trim().split(/\s+/).filter(Boolean).map(t => /^[\d-]+$/.test(t) ? t.replace(/-/g, '') : t);
  const n = /\d/.test(S.q) && (normIsbn(S.q) || normIsbn(spokenDigits(S.q)));
  if (n) l = l.filter(b => b.isbn === n); else if (terms.length) l = l.filter(b => terms.every(t => b._hay.includes(t)));
  const k = S.sort === 'title' ? b => b._t + '\u0001' + b._a : b => b._a + '\u0001' + b._t;
  return S.sort === 'recent' ? l.slice().sort((a, b) => (b.added || '').localeCompare(a.added || '') || a._t.localeCompare(b._t)) : l.slice().sort((a, b) => k(a).localeCompare(k(b)));
}
function letterOf(b) { const c = ((S.sort === 'title' ? b._t : b._a)[0] || '').toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; }
function renderLib() {
  const v = $('#v-libreria'), list = S.loaded ? libList() : [];
  if (!v.dataset.built) {
    v.dataset.built = '1';
    v.innerHTML = `<h1 class="large">Libreria</h1><p class="sub" id="libSub"></p>
    <div class="sf">${ICON.search}<input id="q" type="search" placeholder="Titolo, autore, ISBN, scaffale" autocomplete="off" aria-label="Cerca nella libreria"><button type="button" class="sclear" id="qClear" aria-label="Cancella" hidden>${ICON.clear}</button></div>
    <div class="tools"><div class="seg" id="availSeg" role="radiogroup" aria-label="Disponibilità" style="--n:3;--i:0"><i class="thumb"></i><button type="button" role="radio" data-v="all" aria-checked="true">Tutti</button><button type="button" role="radio" data-v="home" aria-checked="false">In casa</button><button type="button" role="radio" data-v="lent" aria-checked="false">Prestati</button></div>
    <button type="button" class="pd" id="shelfPd"></button><button type="button" class="pd" id="langPd"></button><button type="button" class="ibs" id="sortBtn" aria-label="Ordina e visualizza">${ICON.sort}</button></div>
    <div class="chips" id="catBar" role="group" aria-label="Categorie" hidden></div><div id="libNotice"></div><div id="libBody"></div>`;
    $('#q', v).addEventListener('input', e => { S.q = e.target.value; $('#qClear').hidden = !S.q; renderLib(); });
    $('#qClear').onclick = () => { S.q = ''; $('#q').value = ''; $('#qClear').hidden = true; renderLib(); $('#q').focus(); };
    $('#availSeg').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { S.avail = b.dataset.v; setSeg($('#availSeg'), S.avail); renderLib(); } };
    $('#catBar').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; const c = b.dataset.f; S.catF = !c ? [] : S.catF.includes(c) ? S.catF.filter(x => x !== c) : [...S.catF, c]; renderLib(); };
    $('#shelfPd').onclick = e => popMenu(e.currentTarget, [{label: 'Tutti gli scaffali', on: !S.shelfF, fn: () => { S.shelfF = ''; renderLib(); }}, ...shelvesAll().map(s => ({label: `${s || 'Senza scaffale'} (${S.books.filter(b => (b.shelf || '') === s).length})`, on: S.shelfF === (s || '—'), fn: () => { S.shelfF = s || '—'; renderLib(); }}))]);
    $('#langPd').onclick = e => popMenu(e.currentTarget, [{label: 'Tutte le lingue', on: !S.langF, fn: () => { S.langF = ''; renderLib(); }}, ...[...new Set(S.books.map(b => b.lang).filter(Boolean))].sort().map(l => ({label: l, on: S.langF === l, fn: () => { S.langF = l; renderLib(); }}))]);
    $('#sortBtn').onclick = e => popMenu(e.currentTarget, [{head: 'Ordina per'}, ...[['author', 'Autore'], ['title', 'Titolo'], ['recent', 'Aggiunti di recente']].map(([k, l]) => ({label: l, on: S.sort === k, fn: () => { S.sort = k; LS.set('lib.sort', k); renderLib(); }})), ...(S.books.some(b => !owned(b)) ? [{head: 'Quali libri'}, ...[['', 'La nostra libreria'], ['borrowed', 'Prestati a noi'], ['gone', 'Non più in casa']].map(([k, l]) => ({label: l, on: (S.scope || '') === k, fn: () => { S.scope = k; renderLib(); }}))] : []), {head: 'Mostra'}, ...[['grid', 'Copertine'], ['list', 'Elenco']].map(([k, l]) => ({label: l, on: S.view === k, fn: () => { S.view = k; LS.set('lib.view', k); renderLib(); }}))]);
  }
  const n = S.books.filter(S.scope === 'gone' ? gone : S.scope === 'borrowed' ? borrowed : owned).length;
  $('#libSub').textContent = !S.loaded ? 'Apro la libreria…' : `${S.scope === 'gone' ? 'Non più in casa · ' : S.scope === 'borrowed' ? 'Prestati a noi · ' : ''}${plural(n, 'libro', 'libri')}${list.length !== n ? ` · ${list.length} mostrati` : ''}`;
  const bar = $('#catBar'), cats = categoriesAll(), x = bar.scrollLeft;
  const toggle = (f, label, on) => `<button type="button" class="pd${on ? ' on' : ''}" data-f="${esc(f)}" aria-pressed="${on}">${esc(label)}</button>`;
  bar.hidden = !cats.length;
  bar.innerHTML = toggle('', 'Tutte', !S.catF.length) + cats.map(c => toggle(c, c, S.catF.includes(c))).join('') + (S.books.some(b => !b.categories.length) ? toggle('—', 'Senza categoria', S.catF.includes('—')) : '');
  bar.scrollLeft = x;
  $('#shelfPd').className = 'pd' + (S.shelfF ? ' on' : ''); $('#shelfPd').innerHTML = `<span>${esc(S.shelfF ? (S.shelfF === '—' ? 'Senza scaffale' : S.shelfF) : 'Scaffale')}</span>${ICON.down}`;
  $('#langPd').className = 'pd' + (S.langF ? ' on' : ''); $('#langPd').innerHTML = `<span>${esc(S.langF || 'Lingua')}</span>${ICON.down}`;
  $('#langPd').hidden = new Set(S.books.map(b => b.lang).filter(Boolean)).size < 2 && !S.langF;
  $('#libNotice').innerHTML = notice();
  const body = $('#libBody'), idx = $('#index');
  if (!S.loaded) { body.innerHTML = `<div class="grid">${'<div class="sk"></div>'.repeat(12)}</div>`; idx.hidden = true; return; }
  if (!n) { body.innerHTML = `<div class="empty"><b>La libreria è vuota</b>Tocca + per aggiungere il primo libro: puoi scansionare il codice a barre, scrivere o dettare l'ISBN.</div>`; idx.hidden = true; return; }
  if (!list.length) { body.innerHTML = `<p class="empty">Nessun libro corrisponde.</p>`; idx.hidden = true; document.body.classList.remove('has-index'); return; }
  const show = list.slice(0, 1500);
  body.innerHTML = S.view === 'list' ? `<div class="group">${show.map(b => rowHTML(b)).join('')}</div>` : `<div class="grid">${show.map(b => cellHTML(b)).join('')}</div>`;
  S.firsts = new Map(); if (S.sort !== 'recent') for (const b of show) { const L = letterOf(b); if (!S.firsts.has(L)) S.firsts.set(L, b.id); }
  idx.innerHTML = [...S.firsts.keys()].map(L => `<span data-l="${L}">${L}</span>`).join('');
  idx.hidden = S.firsts.size < 4 || S.tab !== 'libreria'; document.body.classList.toggle('has-index', !idx.hidden);
}
const shelvesAll = () => { const s = [...S.shelves]; for (const b of S.books) if (!s.includes(b.shelf || '')) s.push(b.shelf || ''); return s.filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)); };

/* categorie: quelle del foglio, più quelle scritte a mano sui libri */
const catsOn = () => S.demo || (Array.isArray(S.categories) && S.scriptVersion >= CAT_MIN);
const categoriesAll = () => [...new Set([...(S.categories || []), ...S.books.flatMap(b => b.categories || [])])].sort((a, b) => a.localeCompare(b));
const cleanCat = n => String(n || '').replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
const catChip = (c, on) => `<button type="button" class="pd${on ? ' on' : ''}" data-cat="${esc(c)}" aria-pressed="${on}">${esc(c)}</button>`;
const catPicker = sel => `<div class="chips cats" data-cats>${categoriesAll().map(c => catChip(c, sel.includes(c))).join('')}<button type="button" class="pd" data-catnew>+ Nuova</button></div>`;
const pickedCats = root => [...root.querySelectorAll('[data-cat][aria-pressed=true]')].map(b => b.dataset.cat);
function bindCats(root, change) {
  const box = root.querySelector('[data-cats]'); if (!box) return;
  const changed = () => change?.(pickedCats(box));
  box.onclick = e => {
    const chip = e.target.closest('[data-cat]');
    if (chip) { const on = chip.getAttribute('aria-pressed') !== 'true'; chip.setAttribute('aria-pressed', String(on)); chip.classList.toggle('on', on); return changed(); }
    const add = e.target.closest('[data-catnew]'); if (!add) return;
    const inp = document.createElement('input'); inp.className = 'catin'; inp.placeholder = 'Nome, poi Invio'; inp.setAttribute('aria-label', 'Nuova categoria');
    add.hidden = true; box.append(inp); inp.focus();
    let busy = false;
    const done = async () => {
      if (busy) return; busy = true;
      let n = cleanCat(inp.value);
      if (n) {
        n = categoriesAll().find(c => fold(c) === fold(n)) || n;
        if (!categoriesAll().includes(n)) { try { await act('addCategory', {name: n}); } catch { busy = false; return; } }
        let chip = [...box.querySelectorAll('[data-cat]')].find(x => x.dataset.cat === n);
        if (!chip) { add.insertAdjacentHTML('beforebegin', catChip(n, false)); chip = add.previousElementSibling; }
        chip.setAttribute('aria-pressed', 'true'); chip.classList.add('on'); changed();
      }
      inp.remove(); add.hidden = false;
    };
    inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); done(); } };
    inp.onblur = done;
  };
}
const setAddCats = c => { S.addCats = c; LS.set('lib.addCats', c); };
const addCats = () => catsOn() ? S.addCats.filter(c => categoriesAll().includes(c)) : [];

/* io */
const MONTHS = ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D'];
const sinceLabel = iso => { if (!parseDay(iso)) return ''; const d = Math.round((parseDay(today()) - parseDay(iso)) / 864e5); return d <= 0 ? 'da oggi' : d === 1 ? 'da ieri' : d < 60 ? `da ${d} giorni` : `dal ${fmtDay(iso)}`; };
// quando ho finito un libro: l'ultima data segnata, se c'è
const finishedOn = id => rowsOf('Letture').reduce((m, r) => r['ID libro'] === id && r.Finito > m ? r.Finito : m, '');
function nowHTML(b, reading) {
  const since = reading ? sinceLabel(reading.Iniziato) : '', where = b.heldBy === S.me ? '' : statusOf(b).short;
  const meta = [since && since[0].toUpperCase() + since.slice(1), where].filter(Boolean).join(' · ');
  return `<article class="now${reading ? '' : ' next'}" data-id="${esc(b.id)}"><span class="cbox">${cvHTML(b)}</span><div class="now-b">
    <p class="now-k">${reading ? 'Stai leggendo' : 'Il prossimo della tua lista'}</p><p class="now-t"><b>${esc(b.title)}</b><span>${esc(b.author)}</span></p>${meta ? `<p class="now-w">${esc(meta)}</p>` : ''}
    <div class="now-a">${reading ? `<button type="button" class="bt fill sm" data-io="done">Finito</button><button type="button" class="bt gray sm" data-io="stop">Smetto</button>` : `<button type="button" class="bt fill sm" data-io="start">Inizio a leggerlo</button>`}</div></div></article>`;
}
function yearHTML(total) {
  const year = today().slice(0, 4), now = +today().slice(5, 7) - 1, per = new Array(12).fill(0);
  for (const r of rowsOf('Letture')) if ((r.Finito || '').startsWith(year)) per[+r.Finito.slice(5, 7) - 1]++;
  const n = finishedThisYear(), top = Math.max(1, ...per);
  return `<section class="year" aria-label="Il tuo ${year}: ${plural(n, 'libro finito', 'libri finiti')}"><p class="year-n"><b>${n}</b><span>${n === 1 ? 'libro letto' : 'libri letti'} nel ${year}</span></p>
    <div class="bars" aria-hidden="true">${per.map((v, m) => `<span class="mbar${m === now ? ' cur' : ''}${m > now ? ' fut' : ''}"><em>${v || ''}</em><i style="height:${v ? Math.max(5, Math.round(v / top * 34)) : 3}px"></i><small>${MONTHS[m]}</small></span>`).join('')}</div>
    <button type="button" class="year-all" data-go="read">${plural(total, 'libro', 'libri')} in tutto ›</button></section>`;
}
function renderIo() {
  const v = $('#v-io');
  if (!S.me) {
    v.innerHTML = `<h1 class="large">I miei libri</h1><p class="sub">Dimmi chi sei per vedere i tuoi libri.</p>${notice()}${chooserHTML()}`;
    bindChooser(v, () => renderAll()); return;
  }
  const byId = r => S.byId.get(r['ID libro']), gen = genOn();
  const held = S.books.filter(b => b.heldBy === S.me), lent = S.loans.filter(l => !l.returned && l.lentBy === S.me);
  const read = S.books.filter(b => b.readBy.includes(S.me));
  const reading = gen ? myReading().filter(byId).sort((a, b) => b.Iniziato.localeCompare(a.Iniziato)) : [];
  const next = gen ? myToRead().map(byId).filter(b => b && !readingOf(b.id)) : [];
  const recent = S.books.filter(b => owned(b) && b.added).sort((a, b) => b.added.localeCompare(a.added)).slice(0, 18);
  const wishes = (wishesOn() && S.wishes || []).slice().sort((a, b) => (b.wantedBy === S.me) - (a.wantedBy === S.me) || (b.added || '').localeCompare(a.added || ''));
  const section = (id, title, n, cells, extra) => cells ? `<section id="s-${id}"><div class="shelf-h"><h2>${title}</h2><span class="shelf-r">${n ? `<span class="cnt">${n}</span>` : ''}${extra || ''}</span></div><div class="strip">${cells}</div></section>` : '';
  const cells = (list, cap) => list.map(b => cellHTML(b, cap ? cap(b) : undefined)).join('');
  const pills = [[reading.length, 'in lettura', 'now'], [next.length, 'da leggere', 'next'], [held.length, 'con te', 'held'], [lent.length, lent.length === 1 ? 'prestato' : 'prestati', 'lent']]
    .filter(p => p[0]).map(([n, label, go]) => `<button type="button" class="ipill" data-go="${go}"><b>${n}</b><span>${label}</span></button>`).join('');
  // Letti: un gruppo per anno, dal più recente; quelli senza data in fondo
  const years = new Map();
  for (const b of read.slice().sort((a, b) => finishedOn(b.id).localeCompare(finishedOn(a.id)) || a._t.localeCompare(b._t))) { const y = finishedOn(b.id).slice(0, 4); if (!years.has(y)) years.set(y, []); years.get(y).push(b); }
  const readHTML = !read.length ? '' : `<section id="s-read"><div class="shelf-h"><h2>Letti</h2><span class="shelf-r"><span class="cnt">${read.length}</span></span></div>${[...years].map(([y, list]) => `${years.size > 1 || y ? `<h3 class="yr">${y || 'Senza data'} <small>${plural(list.length, 'libro', 'libri')}</small></h3>` : ''}<div class="strip">${cells(list, b => y ? fmtDay(finishedOn(b.id)) : '')}</div>`).join('')}</section>`;
  const nows = reading.length ? reading.map(r => nowHTML(byId(r), r)).join('') : next.length ? nowHTML(next[0]) : '';
  v.innerHTML = `<h1 class="large">I miei libri</h1>${notice()}
    ${pills ? `<div class="pills">${pills}</div>` : ''}
    ${nows ? `<section id="s-now"><div class="nows${reading.length > 1 ? ' many' : ''}">${nows}</div></section>` : ''}
    ${gen && read.length ? yearHTML(read.length) : ''}
    ${section('next', 'Da leggere', next.length, cells(next), next.length > 1 ? '<button type="button" class="tb" id="reorder">Ordina</button>' : '')}
    ${section('held', 'Con te', held.length, cells(held, b => b.shelf ? `Posto: ${b.shelf}` : ''))}
    ${section('wish', 'Da comprare', wishes.length, wishes.map(wishCellHTML).join(''), '<button type="button" class="tb" id="wishAll">Vedi tutti</button>')}
    ${section('lent', 'Hai prestato', lent.length, lent.map(l => ({b: S.byId.get(l.bookId) || stubBook(l), l})).map(({b, l}) => cellHTML(b, `a ${l.borrowedBy}${daysLate(l) > 0 ? ' · in ritardo' : l.date ? ' · ' + sinceLabel(l.date) : ''}`)).join(''))}
    ${readHTML}
    ${!held.length && !lent.length && !read.length && !next.length && !reading.length ? '<div class="empty"><b>Ancora niente qui</b>Apri un libro dalla Libreria e scegli «Sto leggendo», «Aggiungi a Da leggere» o «Segna come letto».<div class="btns"><button type="button" class="bt fill" id="toLib">Apri la Libreria</button></div></div>' : ''}
    ${section('recent', 'Aggiunti di recente', 0, cells(recent, b => fmtDay(b.added)))}`;
  $('#reorder', v)?.addEventListener('click', openReorder);
  $('#wishAll', v)?.addEventListener('click', () => setTab('desideri'));
  $('#toLib', v)?.addEventListener('click', () => setTab('libreria'));
  v.querySelectorAll('[data-wish]').forEach(c => c.onclick = () => openWish(c.dataset.wish));
  v.querySelectorAll('[data-go]').forEach(s => s.onclick = () => $('#s-' + s.dataset.go)?.scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth', block: 'start'}));
  v.querySelectorAll('[data-io]').forEach(btn => btn.onclick = e => {
    e.stopPropagation();
    const b = S.byId.get(btn.closest('[data-id]').dataset.id); btn.disabled = true;
    Promise.resolve(btn.dataset.io === 'done' ? toggleRead(b, true) : toggleReading(b)).finally(() => { btn.disabled = false; });
  });
}
const stubBook = l => prep({id: l.bookId || 'stub-' + l.id, title: l.title, author: '', readBy: [], copies: 1, stub: true});

/* persone */
function memberStats(m) { return {held: S.books.filter(b => b.heldBy === m).length, lent: S.loans.filter(l => !l.returned && l.lentBy === m).length, read: S.books.filter(b => b.readBy.includes(m)).length}; }
function renderPersone() {
  const v = $('#v-persone');
  v.innerHTML = `<h1 class="large">Persone</h1><p class="sub">${S.members.length ? plural(S.members.length, 'persona', 'persone') + ' in casa' : 'Aggiungi chi vive in casa'}</p>${notice()}
    <div class="group">${S.members.map(m => { const s = memberStats(m); return `<button type="button" class="row brow" data-m="${esc(m)}">${avatar(m, 40)}<span class="rt"><b>${esc(m)}${m === S.me ? ' <span class="badge held">Tu</span>' : ''}</b><span>${[s.held && `${s.held} in mano`, s.lent && `${s.lent} prestati`, s.read && `${s.read} letti`].filter(Boolean).join(' · ') || 'Nessun libro'}</span></span>${ICON.chev}</button>`; }).join('')}
    <form class="row" id="addMember"><input name="n" placeholder="Aggiungi persona" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px" aria-label="Nome"><button class="tb strong">Aggiungi</button></form></div>`;
  v.querySelectorAll('[data-m]').forEach(b => b.onclick = () => openMember(b.dataset.m));
  $('#addMember').onsubmit = async e => { e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return; await act('addMember', {name: n}, `${n} aggiunto`).catch(() => {}); if (!S.me) { S.me = n; LS.set('lib.me', n); renderAll(); } };
}
function openMember(m) {
  const s = memberStats(m), held = S.books.filter(b => b.heldBy === m), lent = S.loans.filter(l => !l.returned && l.lentBy === m), read = S.books.filter(b => b.readBy.includes(m));
  const sec = (t, rows) => rows.length ? `<p class="gh">${t}</p><div class="group">${rows.join('')}</div>` : '';
  openModal({title: m, left: {label: 'Chiudi', fn: closeModal}, body: `<div class="hello" style="justify-content:center;flex-direction:column;text-align:center">${avatar(m, 72)}<b style="font-size:22px">${esc(m)}</b><p>${s.held} in mano · ${s.lent} prestati · ${s.read} letti</p></div>
    ${sec('Ha in mano', held.map(b => rowHTML(b)))}${sec('Ha prestato', lent.map(l => rowHTML(S.byId.get(l.bookId) || stubBook(l), `a ${l.borrowedBy} · dal ${fmtDay(l.date)}`)))}${sec('Ha letto', read.map(b => rowHTML(b)))}
    <div class="group">${m !== S.me ? `<button type="button" class="row" id="beMe">Sono ${esc(m)}</button>` : ''}<button type="button" class="row red" id="rmMember">Rimuovi ${esc(m)}</button></div>`});
  $('#mBody').querySelectorAll('[data-id]').forEach(b => b.onclick = () => { const bk = S.byId.get(b.dataset.id); if (bk) { closeModal().then(() => openDetail(bk, null)); } });
  $('#beMe')?.addEventListener('click', () => { S.me = m; LS.set('lib.me', m); renderAll(); closeModal(); toast(`Ciao, ${m}`); });
  $('#rmMember').onclick = async e => { const t = e.currentTarget; if (!t.dataset.armed) { t.dataset.armed = 1; t.textContent = 'Tocca di nuovo per rimuovere'; t.classList.add('strong'); return; } await act('removeMember', {name: m}, `${m} rimosso`).catch(() => {}); if (S.me === m) { S.me = ''; LS.del('lib.me'); } closeModal(); renderAll(); };
}

/* prestiti */
function renderPrestiti() {
  const v = $('#v-prestiti'), active = S.loans.filter(l => !l.returned), late = active.filter(l => daysLate(l) > 0);
  const lenders = [...new Set(active.map(l => l.lentBy).filter(Boolean))];
  if (S.loanF && !lenders.includes(S.loanF)) S.loanF = '';
  const shown = active.filter(l => !S.loanF || l.lentBy === S.loanF).sort((a, b) => (daysLate(b) > 0) - (daysLate(a) > 0) || daysLate(b) - daysLate(a) || (a.date || '').localeCompare(b.date || ''));
  const back = S.loans.filter(l => l.returned).sort((a, b) => (b.returned || '').localeCompare(a.returned || '')).slice(0, 8);
  const lrow = l => { const b = S.byId.get(l.bookId) || stubBook(l), d = daysLate(l); return `<button type="button" class="row brow" data-id="${esc(b.id)}" data-loan="${esc(l.id)}"><span class="cbox">${cvHTML(b)}</span><span class="rt"><b>${esc(b.title)}</b><span>${esc(l.lentBy || '—')} → ${esc(l.borrowedBy)}</span><span>${l.returned ? `restituito il ${fmtDay(l.returned)}` : `dal ${fmtDay(l.date)}${l.due ? ` · rientro ${fmtDay(l.due)}` : ''}`}</span>${d > 0 ? `<span class="badges"><span class="badge late">In ritardo di ${plural(d, 'giorno', 'giorni')}</span></span>` : ''}${l.notes ? `<span>${esc(l.notes)}</span>` : ''}</span>${ICON.chev}</button>`; };
  v.innerHTML = `<h1 class="large">Prestiti</h1><p class="sub">${active.length ? `${plural(active.length, 'prestito in corso', 'prestiti in corso')}${late.length ? ` · ${late.length} in ritardo` : ''}` : 'Nessun libro in prestito'}</p>${notice()}
    <div class="btns" style="margin-bottom:16px"><button type="button" class="bt gray sm" id="newLoan" style="flex:none">Nuovo prestito</button></div>
    ${lenders.length > 1 ? `<div class="chips"><button type="button" class="pd${!S.loanF ? ' on' : ''}" data-f="">Tutti</button>${lenders.map(n => `<button type="button" class="pd${S.loanF === n ? ' on' : ''}" data-f="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    ${shown.length ? `<div class="group">${shown.map(lrow).join('')}</div>` : ''}
    ${back.length ? `<p class="gh">Restituiti di recente</p><div class="group">${back.map(lrow).join('')}</div>` : ''}`;
  v.querySelectorAll('.chips .pd').forEach(b => b.onclick = () => { S.loanF = b.dataset.f; renderPrestiti(); });
  $('#newLoan').onclick = openLoanPicker;
}
function openLoanPicker() {
  const draw = q => { const t = fold(q).trim(); const l = S.books.filter(b => owned(b) && !digital(b) && !S.loanOf.has(b.id) && (!t || b._hay.includes(t))).sort((a, b) => a._t.localeCompare(b._t)).slice(0, 60); $('#pickList').innerHTML = l.length ? `<div class="group">${l.map(b => rowHTML(b)).join('')}</div>` : '<p class="empty">Nessun libro disponibile.</p>'; };
  openModal({title: 'Nuovo prestito', left: {label: 'Annulla', fn: closeModal}, body: `<div class="sf" style="margin-bottom:16px">${ICON.search}<input id="pickQ" type="search" placeholder="Cerca il libro da prestare" autocomplete="off"></div><div id="pickList"></div>`});
  draw(''); $('#pickQ').oninput = e => draw(e.target.value);
  $('#pickList').onclick = e => { const r = e.target.closest('[data-id]'); const b = r && S.byId.get(r.dataset.id); if (b) closeModal().then(() => openDetail(b, null, 'lend')); };
  if (!isPhone()) setTimeout(() => $('#pickQ')?.focus(), 50);
}

/* clic su libri ovunque */
document.addEventListener('click', e => {
  const c = e.target.closest('.view [data-id]'); if (!c) return;
  const b = S.byId.get(c.dataset.id) || (c.dataset.loan && (() => { const l = S.loans.find(x => x.id === c.dataset.loan); return l && stubBook(l); })());
  if (b) openDetail(b, c);
});

/* segmenti e indice */
function setSeg(seg, v) { const bs = [...seg.querySelectorAll('button')], i = bs.findIndex(b => b.dataset.v === v); seg.style.setProperty('--i', Math.max(0, i)); seg.dataset.on = String(i >= 0); bs.forEach((b, k) => b.setAttribute('aria-checked', String(k === i))); }
let lastL = '';
function scrub(e) {
  const ix = $('#index'), r = ix.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, Math.min(r.bottom - 2, Math.max(r.top + 2, e.clientY)))?.closest('[data-l]');
  if (!el || el.dataset.l === lastL) return; lastL = el.dataset.l;
  const id = S.firsts?.get(lastL); if (id) $(`#libBody [data-id="${CSS.escape(id)}"]`)?.scrollIntoView({block: 'start'});
}
$('#index').addEventListener('pointerdown', e => { e.preventDefault(); $('#index').setPointerCapture(e.pointerId); lastL = ''; scrub(e); $('#index').onpointermove = scrub; });
$('#index').addEventListener('pointerup', () => { $('#index').onpointermove = null; });
$('#index').addEventListener('pointercancel', () => { $('#index').onpointermove = null; });

/* ---------- menu a comparsa ---------- */
const menu = $('#menu');
function popMenu(anchor, items) {
  menu.innerHTML = items.map((it, i) => it.head ? `<div class="mh">${esc(it.head)}</div>` : `<button type="button" role="menuitem" data-i="${i}" class="${it.red ? 'red' : ''}"><span>${esc(it.label)}</span>${it.on ? ICON.check : ''}</button>`).join('');
  const r = anchor.getBoundingClientRect(); menu.hidden = false;
  const w = menu.offsetWidth, left = Math.min(Math.max(8, r.right - w), innerWidth - w - 8), down = r.bottom + 6 + menu.offsetHeight < innerHeight - 8;
  Object.assign(menu.style, {left: left + 'px', top: (down ? r.bottom + 6 : Math.max(8, r.top - 6 - menu.offsetHeight)) + 'px', transformOrigin: `${r.left + r.width / 2 - left}px ${down ? 0 : '100%'}`});
  if (!RM.matches) menu.animate([{transform: 'scale(.9)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 180, easing: 'cubic-bezier(.2,.9,.3,1)'});
  menu.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; menu.hidden = true; items[+b.dataset.i].fn(); };
}
document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#menu') && !e.target.closest('.pd,.ibs,.ib,.shelfpick')) menu.hidden = true; }, true);
$('#moreBtn').onclick = e => popMenu(e.currentTarget, S.viewing ? [
  {label: 'Aggiorna', fn: () => refresh().then(() => toast('Libreria aggiornata'))},
  {label: 'Copia l\'elenco (CSV)', fn: copyCsv},
  {label: S.cfg ? 'Torna alla mia libreria' : 'Chiudi questa libreria', fn: () => { LS.del('lib.viewCfg'); location.href = location.pathname; }},
] : [
  {label: 'Aggiorna', fn: () => refresh().then(() => toast('Libreria aggiornata'))},
  {label: 'Condividi la libreria', fn: openShare},
  {label: 'Scaffali', fn: openShelves},
  {label: 'Categorie', fn: openCategories},
  {label: 'Promemoria prestiti', fn: openReminders},
  {label: 'Importa da Goodreads', fn: openImport},
  {label: 'Copia l\'elenco (CSV)', fn: copyCsv},
  {label: 'Collegamento', fn: openConnection},
]);
$('#meBtn').onclick = () => openChooser(() => {});
$('#addBtn').onclick = () => S.tab === 'desideri' ? openWishAdd() : openAdd();

/* ---------- chi sei? ---------- */
const chooserHTML = () => `<div class="group">${S.members.map(m => `<button type="button" class="row brow" data-pick="${esc(m)}">${avatar(m, 40)}<span class="rt"><b>${esc(m)}</b></span>${m === S.me ? ICON.check : ''}</button>`).join('')}<form class="row" data-newm><input name="n" placeholder="${S.members.length ? 'Non ci sei? Scrivi il tuo nome' : 'Scrivi il tuo nome'}" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px" aria-label="Il tuo nome"><button class="tb strong">Sono io</button></form></div>`;
function bindChooser(root, done) {
  root.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { S.me = b.dataset.pick; LS.set('lib.me', S.me); done(S.me); });
  const f = root.querySelector('[data-newm]');
  if (f) f.onsubmit = async e => { e.preventDefault(); const n = f.n.value.trim(); if (!n) return; try { if (!S.members.includes(n)) await act('addMember', {name: n}); S.me = n; LS.set('lib.me', n); done(n); } catch {} };
}
function openChooser(then) {
  openModal({title: 'Chi sei?', left: {label: 'Chiudi', fn: closeModal}, body: `<p class="sub" style="margin:0 4px 14px">Serve per sapere chi prende, presta o legge un libro. Resta ricordato su questo dispositivo.</p>${chooserHTML()}`});
  bindChooser($('#mBody'), n => { closeModal(); renderAll(); refreshDetail(); toast(`Ciao, ${n}`); then && then(n); });
}

/* ---------- scheda del libro ---------- */
let locks = 0;
const lock = () => { if (!locks++) document.documentElement.classList.add('lock'); };
const unlock = () => { if (locks && !--locks) document.documentElement.classList.remove('lock'); };
const inView = r => r && r.bottom > 0 && r.top < innerHeight && r.width > 0;
const D = {open: null, anims: [], closing: false, mode: 'view'};
const det = $('#detail'), dsheet = $('#dsheet'), scrim = $('#scrim'), fly = $('#fly'), dInfo = $('#dInfo'), dSlot = $('#dSlot');
const srcCv = id => $(`.view.on [data-id="${CSS.escape(id)}"] .cv`);
const placeFly = (r, b) => { fly.innerHTML = coverInner(b); const k = colorsOf(b); fly.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:${k.c};--c:${k.c};--t:${k.t}`; fly.hidden = false; };
const toward = (a, b) => `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`;
async function openDetail(b, cell, mode) {
  if (!b || D.open) return;
  menu.hidden = true;
  D.open = {id: b.id, b}; D.closing = false; D.mode = mode || 'view'; D.pending = null;
  dSlot.innerHTML = cvHTML(b); dInfo.innerHTML = infoHTML(b); dInfo.scrollTop = 0;
  det.hidden = false; lock();
  const src = cell?.querySelector('.cv'), r0 = src?.getBoundingClientRect(), slot = dSlot.querySelector('.cv'), r1 = slot.getBoundingClientRect();
  const rm = RM.matches, opt = {duration: rm ? 200 : SPRING.duration, easing: rm ? 'ease' : SPRING.easing, fill: 'both'};
  const anims = [dsheet.animate(rm ? [{opacity: 0}, {opacity: 1}] : isPhone() ? [{transform: 'translateY(100%)'}, {transform: 'none'}] : [{transform: 'translateY(24px) scale(.96)', opacity: 0}, {transform: 'none', opacity: 1}], opt), scrim.animate([{opacity: 0}, {opacity: 1}], {duration: 280, easing: 'ease-out', fill: 'both'})];
  cell?.classList.add('held');
  if (!rm && inView(r0)) { placeFly(r1, b); slot.style.visibility = 'hidden'; anims.push(fly.animate([{transform: toward(r0, r1)}, {transform: 'none'}], opt)); }
  D.anims = anims;
  await Promise.all(anims.map(a => a.finished)).catch(() => {});
  if (D.closing || !D.open) return;
  anims.forEach(a => a.cancel()); D.anims = []; slot.style.visibility = ''; fly.hidden = true;
  bindInfo();
  if (D.mode === 'lend') $('#lendWho')?.focus(); else $('#dClose').focus({preventScroll: true});
}
async function closeDetail(fade) {
  if (!D.open || D.closing) return; D.closing = true;
  if (D.anims.length) { D.anims.forEach(a => a.reverse()); await Promise.all(D.anims.map(a => a.finished)).catch(() => {}); return finishClose(); }
  const b = D.open.b, slot = dSlot.querySelector('.cv'), r1 = slot.getBoundingClientRect(), src = srcCv(D.open.id), r0 = src?.getBoundingClientRect();
  const rm = RM.matches || fade, cur = getComputedStyle(dsheet).transform, op = getComputedStyle(scrim).opacity, opt = {duration: rm ? 200 : 440, easing: EXIT, fill: 'both'};
  const anims = [dsheet.animate(rm ? [{opacity: 1}, {opacity: 0}] : isPhone() ? [{transform: cur === 'none' ? 'none' : cur}, {transform: 'translateY(100%)'}] : [{transform: 'none', opacity: 1}, {transform: 'translateY(24px) scale(.96)', opacity: 0}], opt), scrim.animate([{opacity: op}, {opacity: 0}], {...opt, easing: 'ease-out'})];
  dsheet.style.transform = ''; scrim.style.opacity = '';
  if (!rm && inView(r0)) { placeFly(r1, b); slot.style.visibility = 'hidden'; anims.push(fly.animate([{transform: 'none'}, {transform: toward(r0, r1)}], opt)); }
  await Promise.all(anims.map(a => a.finished)).catch(() => {});
  finishClose();
}
function finishClose() {
  [dsheet, scrim, fly].forEach(el => el.getAnimations().forEach(a => a.cancel()));
  dsheet.style.transform = ''; scrim.style.opacity = ''; fly.hidden = true; det.hidden = true;
  const id = D.open?.id; D.open = null; D.anims = []; D.closing = false; unlock();
  $$('.held').forEach(c => c.classList.remove('held'));
  if (id) $(`.view.on [data-id="${CSS.escape(id)}"]`)?.focus({preventScroll: true});
}
function renderInfo() { const st = dInfo.scrollTop; dInfo.innerHTML = infoHTML(D.open.b); dInfo.scrollTop = st; bindInfo(); }
function refreshDetail() {
  if (!D.open || D.closing) return;
  const b = S.byId.get(D.open.id);
  if (!b) { if (!D.open.b.stub) closeDetail(true); else renderInfo(); return; }
  if (b.cover !== D.open.b.cover && !D.anims.length) dSlot.innerHTML = cvHTML(b);
  D.open.b = b; if (!['cats', 'readnotes', 'mail', 'more'].includes(D.mode)) renderInfo();
}
const setMode = m => { D.mode = m; if (D.open && !D.closing) renderInfo(); };
$('#dClose').onclick = () => closeDetail();
scrim.onclick = () => closeDetail();

/* trascinare giù la scheda per chiuderla (telefono) */
const project = v => v / 1000 * .998 / (1 - .998);
const rubber = (o, dim) => o * dim * .55 / (dim + .55 * Math.abs(o));
let drag = null;
$('#dHead').addEventListener('pointerdown', e => { if (!isPhone() || !D.open || D.closing || D.anims.length) return; drag = {y0: e.clientY, dy: 0, on: false, h: [], H: dsheet.offsetHeight}; $('#dHead').setPointerCapture(e.pointerId); });
$('#dHead').addEventListener('pointermove', e => {
  if (!drag) return; const dy = e.clientY - drag.y0; if (!drag.on && Math.abs(dy) < 8) return;
  drag.on = true; drag.dy = dy; const y = dy >= 0 ? dy : -rubber(-dy, drag.H);
  dsheet.style.transform = `translateY(${y}px)`; scrim.style.opacity = String(1 - Math.max(0, y) / drag.H * .9);
  drag.h.push([performance.now(), e.clientY]); if (drag.h.length > 6) drag.h.shift();
});
function endDrag() {
  const d = drag; drag = null; if (!d || !d.on) return;
  const a = d.h[0], z = d.h[d.h.length - 1], v = a && z && z[0] > a[0] ? (z[1] - a[1]) / (z[0] - a[0]) * 1000 : 0;
  if (d.dy + project(v) > d.H * .32) return closeDetail();
  const cur = dsheet.style.transform, op = scrim.style.opacity; dsheet.style.transform = ''; scrim.style.opacity = '';
  dsheet.animate([{transform: cur}, {transform: 'none'}], {duration: SPRING.duration, easing: SPRING.easing}); scrim.animate([{opacity: op}, {opacity: 1}], {duration: 240});
}
$('#dHead').addEventListener('pointerup', endDrag); $('#dHead').addEventListener('pointercancel', endDrag);

const shelfOptions = (cur, none) => `${none ? `<option value="">${none}</option>` : ''}${shelvesAll().filter(Boolean).map(s => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('')}<option value="__new">Nuovo scaffale…</option>`;
const inforow = (k, v) => v ? `<div class="row plain"><span>${k}</span><span class="rv">${esc(v)}</span></div>` : '';
function infoReadOnly(b, st) {
  const head = `<h2 id="dTitle">${esc(b.title)}</h2>${b.subtitle ? `<p class="dsub">${esc(b.subtitle)}</p>` : ''}<p class="dau">${esc(b.author || 'Autore non indicato')}</p>
    <div class="dbadges">${b.series ? `<span class="badge series">${esc(b.series)}${b.seriesNo ? ' · ' + esc(b.seriesNo) : ''}</span>` : ''}${b.lang ? `<span class="badge">${esc(b.lang)}</span>` : ''}</div>`;
  return head + `<div class="group">${inforow('Scaffale', b.shelf)}${b.copies > 1 ? inforow('Copie', String(b.copies)) : ''}${inforow('Editore', b.publisher)}${inforow('Anno', b.year)}${inforow('Pagine', b.pages)}${inforow('ISBN', b.isbn)}${inforow('Categorie', b.categories.join(', '))}${inforow('Argomenti', b.subjects)}${inforow('Voto', stars(+b.x.Voto))}${inforow('Note di lettura', b.x['Note di lettura'])}${b.lent ? inforow('Stato', 'In prestito') : ''}</div>`;
}
function infoHTML(b) {
  const st = statusOf(b), l = st.l, mineRead = S.me && b.readBy.includes(S.me), ro = false;
  if (S.readOnly) return infoReadOnly(b, st);
  const head = `${b.stub ? '<span class="badge">Non è nel catalogo</span>' : ''}<h2 id="dTitle">${esc(b.title)}</h2>${b.subtitle ? `<p class="dsub">${esc(b.subtitle)}</p>` : ''}<p class="dau">${b.author ? authorsOf(b).map(a => `<button type="button" class="alink" data-act="author" data-n="${esc(a)}">${esc(a)}</button>`).join(', ') : 'Autore non indicato'}</p>
    <div class="dbadges">${b.series ? `<button type="button" class="badge series alink" data-act="series">${esc(b.series)}${b.seriesNo ? ' · ' + esc(b.seriesNo) : ''} ›</button>` : ''}${b.lang ? `<span class="badge">${esc(b.lang)}</span>` : ''}</div>`;
  const status = `<div class="status ${st.k}"><span class="dotc"></span><span><b>${esc(st.text)}</b>${l ? `<small>${esc(l.lentBy ? `da ${l.lentBy} · ` : '')}dal ${fmtDay(l.date, true)}${l.due ? ` · rientro ${fmtDay(l.due, true)}` : ''}${st.late > 0 ? ` · in ritardo di ${plural(st.late, 'giorno', 'giorni')}` : ''}${l.notes ? ` · ${esc(l.notes)}` : ''}</small>` : st.k === 'held' && b.shelf && owned(b) ? `<small>Il suo posto è ${esc(b.shelf)}</small>` : ''}</span></div>`;
  if (D.mode === 'who') return head + `<p class="gh">Chi sei?</p>${chooserHTML()}<div class="group"><button type="button" class="row" data-act="back">Annulla</button></div>`;
  if (D.mode === 'lend') return head + status + `<p class="gh">Presta a qualcuno</p><form id="lendF"><div class="group form">
      <label class="row"><span>A chi</span><input id="lendWho" name="who" autocomplete="off" placeholder="Nome" list="borrowers" required></label><datalist id="borrowers">${[...new Set([...S.loans].reverse().map(l => l.borrowedBy).filter(Boolean))].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <label class="row"><span>Rientro</span><input name="due" type="date" min="${today()}"></label>
      ${remindersOn() ? '<label class="row"><span>Email</span><input name="email" type="email" placeholder="Per il promemoria" autocomplete="off"></label>' : ''}
      <label class="row"><span>Note</span><input name="notes" autocomplete="off" placeholder="Facoltative"></label></div>
      <p class="foot">Lo presta ${esc(S.me)}.</p><div class="btns"><button type="button" class="bt gray" data-act="back">Annulla</button><button class="bt fill">Presta</button></div></form>`;
  if (D.mode === 'shelf' || D.mode === 'confirm') {
    const p = D.pending || {}, home = b.shelf || (l && '') || '';
    if (D.mode === 'confirm' && home) return head + status + `<div class="group" style="padding:16px"><b>Rimetterlo in ${esc(home)}?</b></div><div class="btns"><button type="button" class="bt gray" data-act="otherShelf">Altro scaffale</button><button type="button" class="bt fill" data-act="confirmShelf">Sì, in ${esc(home)}</button></div><div class="group"><button type="button" class="row" data-act="back">Annulla</button></div>`;
    const title = p.kind === 'copy' ? 'In quale scaffale va la nuova copia?' : p.kind === 'move' ? 'Sposta in' : 'Dove lo rimetti?';
    return head + status + `<p class="gh">${title}</p><div class="group">${shelvesAll().filter(s => s && !(p.kind === 'copy' && s === b.shelf)).map(s => `<button type="button" class="row plain" data-shelf="${esc(s)}"><span>${esc(s)}</span>${s === b.shelf && p.kind !== 'copy' ? ICON.check : ''}</button>`).join('')}
      <form class="row" data-newshelf><input name="n" placeholder="Nuovo scaffale" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px"><button class="tb strong">Usa</button></form></div><div class="group"><button type="button" class="row" data-act="back">Annulla</button></div>`;
  }
  if (D.mode === 'readnotes') return head + `<p class="gh">Note di lettura</p><form id="rnF"><div class="group form"><label class="row"><textarea name="t" rows="8" maxlength="5000" placeholder="Cosa ti è rimasto, le frasi da ricordare…">${esc(b.x['Note di lettura'] || '')}</textarea></label></div><div class="btns"><button type="button" class="bt gray" data-act="back">Annulla</button><button class="bt fill">Salva</button></div></form>`;
  if (D.mode === 'mail' && l) return head + status + `<p class="gh">Promemoria via email</p><form id="mailF"><div class="group form"><label class="row"><span>Email</span><input name="email" type="email" value="${esc(l.x?.Email || emailOf(l.borrowedBy))}" placeholder="di ${esc(l.borrowedBy)}" autocomplete="off"></label></div><p class="foot">Lascia vuoto per non mandare niente.</p><div class="btns"><button type="button" class="bt gray" data-act="back">Annulla</button><button class="bt fill">Salva</button></div></form>`;
  if (D.mode === 'more') { const opt = (cur, list, none) => `<option value="">${none}</option>${list.map(f => `<option${f === cur ? ' selected' : ''}>${f}</option>`).join('')}`; return head + `<form id="moreF"><div class="group form"><label class="row"><span>Formato</span><select name="f">${opt(b.x.Formato, FORMATS, 'Di carta')}</select></label><label class="row"><span>È di</span><input name="p" value="${esc(borrowed(b))}" placeholder="Vuoto se è nostro" autocomplete="off"></label><label class="row"><span>Dato via</span><select name="g">${opt(gone(b), ['Regalato', 'Venduto', 'Perso', 'Mai stato in casa'], 'No, è in casa')}</select></label></div><p class="foot">Per un libro solo digitale, lascialo anche senza scaffale.</p><div class="btns"><button type="button" class="bt gray" data-act="back">Annulla</button><button class="bt fill">Salva</button></div></form>`; }
  if (D.mode === 'cats') return head + `<p class="gh">Categorie</p>${catPicker(b.categories)}<div class="btns"><button type="button" class="bt fill wide" data-act="back">Fine</button></div>`;
  const acts = [];
  if (!b.stub) {
    if (st.k === 'loan') acts.push(`<button type="button" class="row strong" data-act="return">Segna restituito</button>`, remindersOn() ? `<button type="button" class="row" data-act="mail">${l?.x?.Email ? 'Promemoria a ' + esc(l.x.Email) : 'Aggiungi l\'email per il promemoria'}</button>` : '');
    else if (owned(b) && !digital(b)) {
      if (st.k === 'held') acts.push(`<button type="button" class="row strong" data-act="putback">Rimetti a posto</button>`);
      if (!S.me || b.heldBy !== S.me) acts.push(`<button type="button" class="row" data-act="take">Lo prendo io</button>`);
      acts.push(`<button type="button" class="row" data-act="lend">Presta a qualcuno</button>`);
    }
    acts.push(`<button type="button" class="row" data-act="read">${mineRead ? 'Letto da te · togli' : 'Segna come letto'}</button>`);
  } else if (l) acts.push(`<button type="button" class="row strong" data-act="return">Segna restituito</button>`);
  const mine = b.stub || !genOn() ? '' : `<div class="group"><div class="row plain"><span>Voto</span><span class="stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-act="star" data-n="${n}" aria-label="${plural(n, 'stella', 'stelle')}" aria-pressed="${+b.x.Voto >= n}"${ro ? ' disabled' : ''}>★</button>`).join('')}</span></div>${b.x['Note di lettura'] ? `<div class="rnote">${esc(b.x['Note di lettura'])}</div>` : ''}${ro ? '' : `<button type="button" class="row" data-act="readnotes">${b.x['Note di lettura'] ? 'Modifica le note di lettura' : 'Scrivi una nota di lettura'}</button>`}</div>`;
  const reading = readingOf(b.id), wanted = toReadRow(b.id);
  const states = b.stub || !genOn() ? '' : `<div class="group"><button type="button" class="row" data-act="toread">${wanted ? 'Nella tua lista Da leggere · togli' : 'Aggiungi a Da leggere'}</button><button type="button" class="row" data-act="reading">${reading ? `Lo stai leggendo dal ${fmtDay(reading.Iniziato, true)} · smetti` : 'Sto leggendo'}</button><button type="button" class="row" data-act="more">Digitale, prestato a noi, non più in casa</button></div>`;
  const info = b.stub ? '' : `<div class="group">${inforow('Scaffale', b.shelf || 'Nessuno')}${catsOn() ? inforow('Categorie', b.categories.join(', ') || 'Nessuna') : ''}<div class="row plain"><span>Copie</span><span class="stepper"><button type="button" data-act="minus" aria-label="Una copia in meno"${b.copies <= 1 ? ' disabled' : ''}>−</button><button type="button" disabled style="font-size:16px;color:var(--label);width:40px">${b.copies}</button><button type="button" data-act="plus" aria-label="Una copia in più">+</button></span></div>
    ${inforow('Letto da', b.readBy.join(', '))}${inforow('Editore', b.publisher)}${inforow('Anno', b.year)}${inforow('Pagine', b.pages)}${inforow('ISBN', b.isbn)}${inforow('Argomenti', b.subjects)}${inforow('Note', b.notes)}${inforow('Aggiunto', fmtDay(b.added, true))}</div>
    <div class="group"><button type="button" class="row" data-act="move">Cambia scaffale</button>${catsOn() && !ro ? '<button type="button" class="row" data-act="cats">Scegli le categorie</button>' : ''}<button type="button" class="row" data-act="copy">Aggiungi una copia in un altro scaffale</button><button type="button" class="row" data-act="edit">Modifica</button><button type="button" class="row red" data-act="del">Rimuovi dalla libreria</button></div>`;
  return head + status + (ro ? '<p class="warn">Sei offline: le modifiche tornano disponibili quando il foglio risponde.</p>' : `<div class="group">${acts.join('')}</div>`) + states + mine + info;
}
function needMe(then) { if (S.me) return then(); D.after = then; setMode('who'); }
function bindInfo() {
  if (!D.open) return;
  const b = D.open.b;
  if (D.mode === 'cats') { let queue = Promise.resolve(); bindCats(dInfo, categories => { queue = queue.then(() => api.call('updateBook', {id: b.id, patch: {categories}})).then(r => { mergeBook(r.book); D.open && D.open.id === b.id && (D.open.b = S.byId.get(b.id)); saveCache(); renderAll(); }).catch(e => toast(e.message || 'Operazione non riuscita', 4200)); }); }
  if (D.mode === 'who') bindChooser(dInfo, () => { renderAll(); const t = D.after; D.after = null; D.mode = 'view'; refreshDetail(); t && t(); });
  const lf = $('#lendF', dInfo);
  if (lf) {
    // chi ha già ricevuto un promemoria non deve ridare l'email
    if (lf.email) lf.who.onchange = () => { if (!lf.email.value) lf.email.value = emailOf(lf.who.value.trim()); };
    lf.onsubmit = async e => {
      e.preventDefault(); const f = e.target, btn = f.querySelector('.fill'), email = f.email?.value.trim(); btn.disabled = true;
      try {
        const r = await act('lend', {id: b.id, borrowedBy: f.who.value.trim(), due: f.due.value, notes: f.notes.value.trim(), lentBy: S.me}, `Prestato a ${f.who.value.trim()}`);
        D.mode = 'view'; refreshDetail();
        if (email) await write([{table: 'Prestiti', op: 'set', id: r.loan.id, values: {Email: email}}]);
      } catch { btn.disabled = false; }
    };
  }
  const rn = $('#rnF', dInfo);
  if (rn) rn.onsubmit = async e => { e.preventDefault(); const t = rn.t.value.trim(); rn.querySelector('.fill').disabled = true; try { await write([{table: 'Libri', op: 'set', id: b.id, values: {'Note di lettura': t}}], 'Nota salvata'); D.mode = 'view'; refreshDetail(); } catch { rn.querySelector('.fill').disabled = false; } };
  const mo = $('#moreF', dInfo);
  if (mo) mo.onsubmit = async e => { e.preventDefault(); if (mo.g.value && S.loanOf.has(b.id)) return toast('È in prestito: segna prima la restituzione', 3600); try { await write([{table: 'Libri', op: 'set', id: b.id, values: {Formato: mo.f.value, 'Prestato a noi da': mo.p.value.trim(), 'Non più in casa': mo.g.value}}], 'Salvato'); D.mode = 'view'; refreshDetail(); } catch {} };
  const mf = $('#mailF', dInfo);
  if (mf) mf.onsubmit = async e => { e.preventDefault(); const l = S.loanOf.get(b.id); if (!l) return; try { await write([{table: 'Prestiti', op: 'set', id: l.id, values: {Email: mf.email.value.trim()}}], 'Salvato'); D.mode = 'view'; refreshDetail(); } catch {} };
  const ns = $('[data-newshelf]', dInfo);
  if (ns) ns.onsubmit = async e => { e.preventDefault(); const n = ns.n.value.trim(); if (!n) return; await act('addShelf', {name: n}).catch(() => {}); chooseShelf(n); };
  dInfo.querySelectorAll('[data-shelf]').forEach(x => x.onclick = () => chooseShelf(x.dataset.shelf));
}
async function chooseShelf(shelf) {
  const b = D.open.b, p = D.pending || {}, l = S.loanOf.get(b.id);
  D.mode = 'view'; D.pending = null;
  try {
    if (p.kind === 'return') await act('returnLoan', {loanId: l.id, shelf}, `Restituito · in ${shelf}`);
    else if (p.kind === 'putback') await change(b, {heldBy: '', shelf}, `Rimesso in ${shelf}`);
    else if (p.kind === 'copy') await act('addCopy', {id: b.id, shelf}, `Copia aggiunta in ${shelf}`);
    else await change(b, {shelf}, `Spostato in ${shelf}`);
  } catch {}
  refreshDetail();
}
dInfo.addEventListener('click', async e => {
  const t = e.target.closest('[data-act]'); if (!t || !D.open) return;
  const b = D.open.b, a = t.dataset.act, l = S.loanOf.get(b.id);
  if (a === 'back') { D.mode = 'view'; D.pending = null; return refreshDetail(); }
  if (a === 'cats') return setMode('cats');
  if (a === 'readnotes' || a === 'mail') return setMode(a);
  if (a === 'star') { const old = +b.x.Voto || '', vote = v => write([{table: 'Libri', op: 'set', id: b.id, values: {Voto: v}}]); return vote(old === +t.dataset.n ? '' : +t.dataset.n).then(() => undoable('Voto salvato', () => vote(old))).catch(() => {}); } // ritoccare il voto lo toglie
  if (a === 'take') return needMe(() => change(b, {heldBy: S.me}, 'Ce l\'hai tu'));
  if (a === 'author') { const n = t.dataset.n; await closeDetail(true); return openAuthor(n); }
  if (a === 'series') { await closeDetail(true); return openSeries(b.series); }
  if (a === 'more') return setMode('more');
  if (a === 'toread') return needMe(() => toggleToRead(b));
  if (a === 'reading') return needMe(() => toggleReading(b));
  if (a === 'lend') return needMe(() => { setMode('lend'); setTimeout(() => $('#lendWho')?.focus(), 30); });
  if (a === 'putback') { D.pending = {kind: 'putback'}; return setMode(b.shelf ? 'confirm' : 'shelf'); }
  if (a === 'return') { D.pending = {kind: 'return'}; if (b.stub) return setMode('shelf'); return setMode(b.shelf ? 'confirm' : 'shelf'); }
  if (a === 'confirmShelf') return chooseShelf(b.shelf);
  if (a === 'otherShelf') return setMode('shelf');
  if (a === 'move') { D.pending = {kind: 'move'}; return setMode('shelf'); }
  if (a === 'copy') { D.pending = {kind: 'copy'}; return setMode('shelf'); }
  if (a === 'read') return needMe(() => toggleRead(b));
  if (a === 'minus' || a === 'plus') return change(b, {copies: Math.max(1, b.copies + (a === 'plus' ? 1 : -1))}, 'Copie aggiornate');
  if (a === 'edit') { await closeDetail(); return openEdit(b); }
  if (a === 'del') {
    if (!t.dataset.armed) { t.dataset.armed = 1; t.textContent = 'Tocca di nuovo per rimuovere'; t.classList.add('strong'); return; }
    if (l) return toast('Il libro è in prestito: segna prima la restituzione', 3600);
    await closeDetail(true); act('deleteBook', {id: b.id}, `«${b.title}» rimosso`).catch(() => {});
  }
});

/* ---------- foglio modale ---------- */
const modal = $('#modal'), card = $('.card', modal), mscrim = $('.scrim', modal);
function setBtn(el, o) { el.hidden = !o; if (!o) return; el.textContent = o.label; el.disabled = !!o.disabled; el.className = 'tb' + (o.strong ? ' strong' : '') + (o.red ? ' red' : ''); el.onclick = o.fn; }
function setModal(o) { if (o.title !== undefined) $('#mTitle').textContent = o.title; if ('left' in o) setBtn($('#mLeft'), o.left); if ('right' in o) setBtn($('#mRight'), o.right); if (o.body !== undefined) { $('#mBody').innerHTML = o.body; $('#mBody').scrollTop = 0; } }
function openModal(o) {
  setModal({left: null, right: null, ...o}); M.onClose = o.onClose || null;
  if (!modal.hidden) return;
  modal.hidden = false; lock(); menu.hidden = true;
  const rm = RM.matches;
  card.animate(rm ? [{opacity: 0}, {opacity: 1}] : isPhone() ? [{transform: 'translateY(100%)'}, {transform: 'none'}] : [{transform: 'translateY(24px) scale(.96)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: rm ? 200 : SPRING.duration, easing: rm ? 'ease' : SPRING.easing});
  mscrim.animate([{opacity: 0}, {opacity: 1}], {duration: 260, easing: 'ease-out'});
}
const M = {onClose: null};
async function closeModal() {
  if (modal.hidden || modal.dataset.closing) return;
  modal.dataset.closing = '1'; stopDictation();
  const rm = RM.matches, o = {duration: rm ? 160 : 380, easing: EXIT, fill: 'both'};
  await Promise.all([card.animate(rm ? [{opacity: 1}, {opacity: 0}] : isPhone() ? [{transform: 'none'}, {transform: 'translateY(100%)'}] : [{transform: 'none', opacity: 1}, {transform: 'translateY(24px) scale(.96)', opacity: 0}], o).finished, mscrim.animate([{opacity: 1}, {opacity: 0}], o).finished]).catch(() => {});
  [card, mscrim].forEach(el => el.getAnimations().forEach(a => a.cancel()));
  modal.hidden = true; delete modal.dataset.closing; unlock(); $('#mBody').onclick = $('#mBody').onsubmit = null;
  const f = M.onClose; M.onClose = null; f && f();
}
mscrim.onclick = () => closeModal();

/* ---------- aggiungere libri ---------- */
const BOOK_FIELDS = [['title', 'Titolo', 'Obbligatorio'], ['subtitle', 'Sottotitolo', ''], ['author', 'Autore', 'Nome Cognome, …'], ['publisher', 'Editore', ''], ['year', 'Anno', ''], ['pages', 'Pagine', ''], ['lang', 'Lingua', 'Italiano'], ['subjects', 'Argomenti', ''], ['series', 'Serie', ''], ['seriesNo', 'N. serie', ''], ['isbn', 'ISBN', ''], ['cover', 'Copertina', 'Link https://…'], ['notes', 'Note', '']];
function formHTML(b, withShelf) {
  const f = k => esc(b[k] === 0 ? '' : b[k] ?? '');
  const row = ([k, l, ph]) => `<label class="row"><span>${l}</span><input name="${k}" value="${f(k)}" placeholder="${esc(ph)}" autocomplete="off"${k === 'year' || k === 'pages' || k === 'isbn' ? ' inputmode="numeric"' : ''}></label>`;
  return `<div class="rvcov"><div class="cbox" id="fCov">${cvHTML(b)}</div></div>
    <div class="group form">${BOOK_FIELDS.slice(0, 3).map(row).join('')}</div>
    ${withShelf ? `<div class="group form"><label class="row"><span>Scaffale</span><select name="shelf">${shelfOptions(b.shelf, 'Nessuno')}</select></label></div>` : ''}
    ${catsOn() ? `<p class="gh">Categorie</p>${catPicker(listOf(b.categories))}` : ''}
    <div class="group form">${BOOK_FIELDS.slice(3, 10).map(row).join('')}</div>
    <div class="group form">${BOOK_FIELDS.slice(10).map(row).join('')}</div>`;
}
function readForm(root) { const o = {}; root.querySelectorAll('input[name],select[name]').forEach(i => { o[i.name] = i.value.trim(); }); if (root.querySelector('[data-cats]')) o.categories = pickedCats(root); return o; }
function bindShelfSelect(root) {
  root.querySelectorAll('select[name=shelf]').forEach(sel => sel.onchange = async () => {
    if (sel.value !== '__new') { if (sel.id === 'addShelfSel') { S.addShelf = sel.value; LS.set('lib.addShelf', sel.value); } return; }
    sel.value = '';
    openShelfInline(sel);
  });
}
function openShelfInline(sel) {
  const wrap = sel.closest('.group');
  if (wrap.querySelector('[data-newshelf]')) return;
  wrap.insertAdjacentHTML('beforeend', `<form class="row" data-newshelf><input name="n" placeholder="Nome del nuovo scaffale" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px"><button class="tb strong">Aggiungi</button></form>`);
  const f = wrap.querySelector('[data-newshelf]'); f.n.focus();
  f.onsubmit = async e => { e.preventDefault(); const n = f.n.value.trim(); if (!n) return; try { await act('addShelf', {name: n}); } catch { return; } sel.innerHTML = shelfOptions(n, sel.id === 'addShelfSel' ? 'Nessuno' : 'Nessuno'); sel.value = n; sel.dispatchEvent(new Event('change')); f.remove(); };
}
function liveCover(root, base) {
  const upd = () => { const v = readForm(root); $('#fCov', root).innerHTML = cvHTML({...base, ...v, id: base.id || 'nuovo'}); };
  ['title', 'author', 'cover'].forEach(k => root.querySelector(`[name=${k}]`)?.addEventListener('input', upd));
}

function openAdd(prefill) {
  S.addMode = 'book';
  const shelfOk = S.addShelf && shelvesAll().includes(S.addShelf);
  openModal({title: 'Aggiungi libri', left: {label: 'Chiudi', fn: closeModal}, body: `
    <div class="group form"><label class="row"><span>Scaffale</span><select name="shelf" id="addShelfSel">${shelfOptions(shelfOk ? S.addShelf : '', 'Nessuno')}</select></label></div>
    <p class="foot" style="margin-top:-14px">I libri che aggiungi adesso vanno in questo scaffale.</p>
    ${catsOn() ? `<p class="gh">Categorie</p><div id="addCatsBox">${catPicker(addCats())}</div><p class="foot">Facoltative: valgono per i libri che aggiungi adesso.</p>` : ''}
    <div class="hero drop" id="addDrop">${ICON.barcode}<b>Scansiona il codice a barre</b><span>Con la fotocamera puoi passare un libro dopo l'altro: ogni codice letto viene aggiunto subito.</span></div>
    <div class="btns"><button type="button" class="bt fill" id="goScan">${ICON.cam}Scansiona</button><button type="button" class="bt gray" id="goPhoto">${ICON.photo}Da una foto</button></div>
    <p class="gh">Oppure scrivi o detta l'ISBN</p>
    <form class="group isbn" id="isbnF"><input id="isbnIn" autocomplete="off" placeholder="978 88 …" aria-label="ISBN"><button type="button" class="mic" id="micBtn" aria-label="Detta l'ISBN" aria-pressed="false"${SR ? '' : ' hidden'}>${ICON.mic}</button><button class="tb strong">Cerca</button></form>
    <p class="heard" id="heard" hidden></p><p class="ferr" id="isbnErr" hidden></p>
    <div class="group"><button type="button" class="row" id="goManual">Senza ISBN: inserisci a mano</button></div>`});
  bindShelfSelect($('#mBody'));
  const box = $('#addCatsBox'); if (box) bindCats(box, setAddCats);
  if (!shelfOk) S.addShelf = '';
  $('#goScan').onclick = () => { const sh = $('#addShelfSel').value; S.addShelf = sh; LS.set('lib.addShelf', sh); closeModal().then(() => openScanner()); };
  $('#goPhoto').onclick = () => $('#photoIn').click();
  $('#goManual').onclick = () => openReview({isbn: ''}, null);
  $('#isbnF').onsubmit = e => { e.preventDefault(); const raw = $('#isbnIn').value, n = normIsbn(raw) || normIsbn(spokenDigits(raw)); if (!n) return isbnErr('Non sembra un ISBN valido: controlla le 13 (o 10) cifre.'); findIsbn(n); };
  $('#micBtn').onclick = toggleDictation;
  dropZone($('#addDrop'), f => photoToIsbn(f));
  if (prefill?.isbn) { $('#isbnIn').value = prefill.isbn; }
}
const isbnErr = m => { const e = $('#isbnErr'); if (e) { e.textContent = m; e.hidden = !m; } };
function dropZone(el, fn) {
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('over'); const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/')); if (f) fn(f); });
}
$('#photoIn').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) photoToIsbn(f); });
async function photoToIsbn(file) {
  setModal({body: `<div class="work">${ICON.spin}<p>Leggo il codice a barre…</p></div>`});
  let n = null;
  try { const im = await blobImg(file); n = await decodeImage(im); URL.revokeObjectURL(im.src); } catch (e) { console.warn(e); }
  if (!n) { S.addMode === 'wish' ? openWishAdd() : openAdd(); return isbnErr('In questa foto non trovo un codice ISBN leggibile: prova più da vicino o scrivilo.'); }
  findIsbn(n);
}
async function findIsbn(isbn) {
  if (S.addMode === 'wish') return findWishIsbn(isbn);
  const shelf = $('#addShelfSel')?.value ?? S.addShelf; S.addShelf = shelf; LS.set('lib.addShelf', shelf); stopDictation();
  const dup = S.books.filter(b => b.isbn === isbn);
  setModal({title: 'Aggiungi libri', right: null, body: `<div class="work">${ICON.spin}<p>Cerco ${isbn} nei cataloghi…</p></div>`});
  let meta = null, failed = '';
  const cover = findCover(isbn);
  try { meta = await api.lookup(isbn); } catch (e) { console.warn(e); failed = e.message; }
  if (meta && !meta.cover) meta.cover = await cover;
  openReview({...(meta || {}), isbn, shelf, categories: addCats()}, meta ? 'found' : failed ? 'failed' : 'notfound', dup);
}
function openReview(base, how, dup) {
  base = {title: '', author: '', shelf: S.addShelf, categories: addCats(), ...base};
  const dupHtml = dup?.length ? `<p class="gh">Già in libreria</p><div class="group">${dup.map(b => `<div class="row plain"><span>${esc(b.shelf || 'Senza scaffale')}</span><span class="rv">${plural(b.copies, 'copia', 'copie')}</span></div>`).join('')}</div><p class="foot">Aggiungendolo di nuovo nello stesso scaffale ne conto una copia in più.</p>` : '';
  const note = how === 'found' ? '<p class="foot" style="margin-top:0">Dati trovati nei cataloghi (SBN, Open Library). Controllali prima di aggiungere.</p>' : how === 'notfound' ? '<p class="foot" style="margin-top:0">Questo ISBN non è nei cataloghi: completa i dati a mano.</p>' : how === 'failed' ? '<p class="foot" style="margin-top:0">I cataloghi non rispondono adesso: puoi completare i dati a mano o tornare indietro e riprovare.</p>' : '';
  openModal({title: how ? 'Nuovo libro' : 'Inserisci a mano', left: {label: 'Indietro', fn: () => openAdd()}, right: {label: 'Aggiungi', strong: true, fn: () => $('#revF').requestSubmit()},
    body: `${dupHtml}${note}<form id="revF">${formHTML(base, true)}<p class="ferr" id="revErr" hidden></p><button class="bt fill wide">Aggiungi alla libreria</button></form>`});
  const f = $('#revF'); bindShelfSelect(f); bindCats(f); liveCover(f, base);
  if (!base.title) setTimeout(() => f.title.focus(), 40);
  f.onsubmit = async e => {
    e.preventDefault(); const v = readForm(f); if (!v.title) { const er = $('#revErr'); er.textContent = 'Serve almeno il titolo.'; er.hidden = false; return; }
    if (v.shelf === '__new') v.shelf = '';
    S.addShelf = v.shelf; LS.set('lib.addShelf', v.shelf);
    if (v.categories) setAddCats(v.categories);
    $$('#mRight, #revF .bt').forEach(x => x.disabled = true);
    try { const r = await act('addBook', {book: {...v, subjects: v.subjects}}, null); toast(r.bumped ? `Una copia in più di «${v.title}»` : `«${v.title}» aggiunto`); openAdd(); fillCover(S.byId.get(r.book.id)); }
    catch { $$('#mRight, #revF .bt').forEach(x => x.disabled = false); }
  };
}
function openEdit(b) {
  openModal({title: 'Modifica', left: {label: 'Annulla', fn: closeModal}, right: {label: 'Salva', strong: true, fn: () => $('#edF').requestSubmit()}, body: `<form id="edF">${formHTML(b, true)}<button class="bt fill wide">Salva le modifiche</button></form>`});
  const f = $('#edF'); bindShelfSelect(f); bindCats(f); liveCover(f, b);
  f.onsubmit = async e => { e.preventDefault(); const v = readForm(f); if (!v.title) return f.title.focus(); if (v.shelf === '__new') v.shelf = b.shelf; if (await change(S.byId.get(b.id) || b, v, 'Modifiche salvate')) closeModal(); };
}

/* dettatura (Web Speech API) */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function stopDictation() { if (rec) { try { rec.stop(); } catch {} rec = null; } $('#micBtn')?.setAttribute('aria-pressed', 'false'); }
function toggleDictation() {
  if (rec) return stopDictation();
  rec = new SR(); rec.lang = 'it-IT'; rec.interimResults = true; rec.continuous = true;
  let said = '';
  const mic = $('#micBtn'), inp = $('#isbnIn'), heard = t => { const h = $('#heard'); if (h) { h.textContent = t; h.hidden = !t; } };
  rec.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) said += ' ' + r[0].transcript; else interim += ' ' + r[0].transcript; }
    if (/\b(cancella|ricomincia)\b/.test(fold(said + interim))) { said = ''; inp.value = ''; heard('Ricomincio: dimmi le cifre.'); return; }
    const all = (said + ' ' + interim).trim(), d = spokenDigits(all).slice(0, 14);
    inp.value = d; heard(all ? `Sento: «${all}»` : '');
    const n = (d.length === 13 || d.length === 10) && normIsbn(d);
    if (n) { stopDictation(); heard(''); findIsbn(n); }
    else if (spokenDigits(said).length >= 13) { stopDictation(); isbnErr('Queste cifre non formano un ISBN valido: correggile o ripeti.'); }
  };
  rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { isbnErr('Microfono non consentito: scrivi l\'ISBN.'); $('#micBtn').hidden = true; } };
  rec.onend = () => { if (rec) { rec = null; mic?.setAttribute('aria-pressed', 'false'); } };
  try { rec.start(); mic.setAttribute('aria-pressed', 'true'); isbnErr(''); inp.value = ''; heard('Ti ascolto: dimmi le cifre dell\'ISBN.'); } catch { rec = null; }
}

/* ---------- immagini e codici a barre ---------- */
function blobImg(blob) { return new Promise((res, rej) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => res(im); im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('immagine')); }; im.src = u; }); }
let zx;
function loadZX() {
  return zx ||= new Promise((res, rej) => {
    if (window.ZXing) return res(window.ZXing);
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
    s.integrity = 'sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB'; s.crossOrigin = 'anonymous'; // il browser rifiuta il file se è stato alterato
    s.onload = () => window.ZXing ? res(window.ZXing) : rej(new Error('lettore')); s.onerror = () => { zx = null; rej(new Error('lettore')); };
    document.head.append(s);
  });
}
function drawTo(src, sx, sy, sw, sh, max, rot) {
  const k = Math.min(1, max / Math.max(sw, sh)), W = Math.round(sw * k), H = Math.round(sh * k), c = document.createElement('canvas');
  c.width = rot ? H : W; c.height = rot ? W : H;
  const x = c.getContext('2d', {willReadFrequently: true}); if (rot) { x.translate(H, 0); x.rotate(Math.PI / 2); } x.drawImage(src, sx, sy, sw, sh, 0, 0, W, H);
  return c;
}
async function makeDetector(hard) {
  if ('BarcodeDetector' in window) {
    try { if ((await BarcodeDetector.getSupportedFormats()).includes('ean_13')) { const bd = new BarcodeDetector({formats: ['ean_13']}); return async c => (await bd.detect(c)).map(r => r.rawValue); } } catch {}
  }
  const Z = await loadZX(), rd = new Z.MultiFormatReader();
  const hints = new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13]]]); if (hard) hints.set(Z.DecodeHintType.TRY_HARDER, true);
  rd.setHints(hints);
  return async c => { try { return [rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText()]; } catch { return []; } };
}
async function decodeImage(img) {
  const det = await makeDetector(true), w = img.naturalWidth, h = img.naturalHeight;
  for (const max of [1200, 800, 1600]) for (const rot of [0, 1]) {
    for (const code of await det(drawTo(img, 0, 0, w, h, max, rot))) { const n = normIsbn(code); if (n) return n; }
    await sleep(0);
  }
  return null;
}

/* ---------- scansione dalla fotocamera ---------- */
const SC = {on: false, stream: null, det: null, last: '', lastAt: 0, paused: false, audio: null, busy: 0};
const scanEl = $('#scan'), video = $('#video');
function beep(ok) {
  try {
    const a = SC.audio; if (!a) return; const o = a.createOscillator(), g = a.createGain();
    o.frequency.value = ok ? 1175 : 330; o.type = 'sine'; g.gain.setValueAtTime(.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(.25, a.currentTime + .01); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + .14);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .15);
  } catch {}
  try { navigator.vibrate?.(ok ? 40 : [30, 60, 30]); } catch {}
}
function scanShelfLabel() { $('#scanShelfName').textContent = SC.check ? `Controllo: ${SC.check.shelf}` : SC.wish ? 'Desideri' : S.addShelf || 'Nessuno scaffale'; }
const addedTo = () => [S.addShelf && `in ${S.addShelf}`, addCats().join(', ')].filter(Boolean).join(' · ');
async function openScanner(wish) {
  SC.wish = !!wish; $('#scanShelf').disabled = SC.wish || !!SC.check;
  try { SC.audio ||= new (window.AudioContext || window.webkitAudioContext)(); SC.audio.resume?.(); } catch {}
  scanEl.hidden = false; lock(); scanShelfLabel(); $('#scanLog').innerHTML = ''; $('#scanErr').hidden = true; $('#dupCard').hidden = true; SC.paused = false; SC.on = true;
  if (!navigator.mediaDevices?.getUserMedia) return scanError('Questo browser non può usare la fotocamera: usa «Foto» o scrivi l\'ISBN.');
  try {
    SC.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}, audio: false});
    if (!SC.on) return stopStream();
    // la fotocamera frontale (quella del computer) si mostra a specchio, come FaceTime; quella posteriore del telefono no
    const facing = SC.stream.getVideoTracks()[0]?.getSettings?.().facingMode;
    video.classList.toggle('mirror', facing !== 'environment');
    video.srcObject = SC.stream; await video.play();
  } catch (e) { console.warn(e); return scanError(e?.name === 'NotAllowedError' ? 'Permesso fotocamera negato: abilitalo nelle impostazioni del browser, oppure usa «Foto».' : 'Fotocamera non disponibile: usa «Foto» o scrivi l\'ISBN.'); }
  try { SC.det = await makeDetector(false); } catch { return scanError('Non riesco a caricare il lettore di codici a barre: controlla la connessione.'); }
  loop();
}
function scanError(m) { const e = $('#scanErr'); e.textContent = m; e.hidden = false; $('#scanHint').hidden = true; }
function stopStream() { SC.stream?.getTracks().forEach(t => t.stop()); SC.stream = null; video.srcObject = null; }
function closeScanner() { SC.on = false; stopStream(); scanEl.hidden = true; $('#scanHint').hidden = false; unlock(); renderAll(); const c = SC.check; SC.check = null; if (c) openCheckReport(c); }
$('#scanClose').onclick = closeScanner;
$('#scanShelf').onclick = e => popMenu(e.currentTarget, [...shelvesAll().filter(Boolean).map(s => ({label: s, on: S.addShelf === s, fn: () => { S.addShelf = s; LS.set('lib.addShelf', s); scanShelfLabel(); }})), {label: 'Nessuno scaffale', on: !S.addShelf, fn: () => { S.addShelf = ''; LS.set('lib.addShelf', ''); scanShelfLabel(); }}]);
$('#scanPhoto').onclick = () => $('#scanFile').click();
$('#scanFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const im = await blobImg(f); const n = await decodeImage(im); URL.revokeObjectURL(im.src); if (n) onScan(n); else logScan({k: 'nf', title: 'Nessun codice in questa foto', sub: 'Prova più da vicino'}); } catch {} });
function cropRect() {
  const vw = video.videoWidth, vh = video.videoHeight, vr = video.getBoundingClientRect(), fr = $('#frame').getBoundingClientRect();
  const k = Math.max(vr.width / vw, vr.height / vh), ox = (vr.width - vw * k) / 2, oy = (vr.height - vh * k) / 2;
  let x = (fr.left - vr.left - ox) / k, y = (fr.top - vr.top - oy) / k, w = fr.width / k, h = fr.height / k;
  x -= w * .1; y -= h * .25; w *= 1.2; h *= 1.5;
  x = Math.max(0, x); y = Math.max(0, y); w = Math.min(vw - x, w); h = Math.min(vh - y, h);
  return [x, y, w, h];
}
async function loop() {
  while (SC.on) {
    if (!SC.paused && video.readyState >= 2 && video.videoWidth) {
      try {
        const [x, y, w, h] = cropRect();
        for (const code of await SC.det(drawTo(video, x, y, w, h, 960, 0))) {
          const n = normIsbn(code);
          if (n) { onScan(n); break; }
          if (/^\d{13}$/.test(code) && code !== SC.last) { SC.last = code; SC.lastAt = Date.now(); logScan({k: 'nf', title: 'Questo codice non è un ISBN', sub: code}); beep(false); }
        }
      } catch (e) { console.warn(e); }
    }
    await sleep(140);
  }
}
function logScan(o) {
  const el = document.createElement('div'); el.className = 'slog ' + o.k;
  el.innerHTML = `${o.b ? `<span class="cbox">${cvHTML(o.b)}</span>` : ''}<span class="tx"><b>${esc(o.title)}</b><span>${esc(o.sub || '')}</span></span>${o.btn ? `<button type="button" class="tb">${esc(o.btn)}</button>` : ''}`;
  if (o.fn) el.querySelector('.tb').onclick = o.fn;
  $('#scanLog').prepend(el); return el;
}
async function onScan(isbn) {
  if (isbn === SC.last && Date.now() - SC.lastAt < 5000) return;
  SC.last = isbn; SC.lastAt = Date.now();
  $('#frame').classList.add('hit'); setTimeout(() => $('#frame').classList.remove('hit'), 350);
  if (SC.wish) return onWishScan(isbn);
  if (SC.check) return onCheckScan(isbn);
  const local = S.books.filter(b => b.isbn === isbn);
  if (local.length) { beep(true); return showDup(isbn, local); }
  beep(true);
  const row = logScan({k: '', title: `Cerco ${isbn}…`, sub: addedTo()});
  try {
    const r = await api.call('scanIsbn', {isbn, shelf: S.addShelf, categories: addCats()});
    if (r.status === 'added') { mergeBook(r.book); if (r.removedWishes?.length && S.wishes) S.wishes = S.wishes.filter(w => !r.removedWishes.includes(w.id)); saveCache(); row.replaceWith(logScan({k: 'ok', b: S.byId.get(r.book.id), title: r.book.title, sub: `Aggiunto ${addedTo()}`})); fillCover(S.byId.get(r.book.id)); }
    else if (r.status === 'duplicate') { row.remove(); r.books.forEach(mergeBook); showDup(isbn, S.books.filter(b => b.isbn === isbn)); }
    else { row.replaceWith(logScan({k: 'nf', title: `ISBN ${isbn} non trovato`, sub: 'Non è nei cataloghi', btn: 'Completa', fn: () => { closeScanner(); openAdd(); openReview({isbn, shelf: S.addShelf}, 'notfound'); }})); beep(false); }
  } catch (e) { row.replaceWith(logScan({k: 'nf', title: `Errore con ${isbn}`, sub: e.message || 'Riprova', btn: 'Riprova', fn: () => { SC.last = ''; onScan(isbn); }})); }
}
function showDup(isbn, books) {
  SC.paused = true;
  const c = $('#dupCard'), b0 = books[0], here = books.find(b => (b.shelf || '') === (S.addShelf || ''));
  const draw = () => {
    const list = S.books.filter(b => b.isbn === isbn);
    c.innerHTML = `<h3>Già in libreria</h3><p>${esc(b0.title)}${b0.author ? ' · ' + esc(b0.author) : ''}</p>
      <div class="group">${list.map(b => `<div class="row plain"><span>${esc(b.shelf || 'Senza scaffale')}</span><span class="stepper"><button type="button" data-d="-1" data-id="${esc(b.id)}"${b.copies <= 1 ? ' disabled' : ''} aria-label="Una copia in meno">−</button><button type="button" disabled style="font-size:16px;color:var(--label);width:40px">${b.copies}</button><button type="button" data-d="1" data-id="${esc(b.id)}" aria-label="Una copia in più">+</button></span></div>`).join('')}</div>
      <div class="btns" style="margin:0">${here ? '' : `<button type="button" class="bt gray" id="dupAdd">Aggiungi una copia${S.addShelf ? ' in ' + esc(S.addShelf) : ''}</button>`}<button type="button" class="bt fill" id="dupOk">Chiudi e continua</button></div>`;
    c.querySelectorAll('[data-d]').forEach(x => x.onclick = async () => { const b = S.byId.get(x.dataset.id); await act('updateBook', {id: b.id, patch: {copies: Math.max(1, b.copies + +x.dataset.d)}}).catch(() => {}); draw(); });
    $('#dupAdd', c)?.addEventListener('click', async () => { await act('addCopy', {id: b0.id, shelf: S.addShelf}, 'Copia aggiunta').catch(() => {}); close(); });
    $('#dupOk', c).onclick = close;
  };
  const close = () => { c.hidden = true; SC.paused = false; SC.lastAt = Date.now(); };
  draw(); c.hidden = false;
  logScan({k: 'dup', b: b0, title: b0.title, sub: 'Già in libreria'});
}

/* ---------- desideri ---------- */
// Amazon: per i libri con ISBN che inizia con 978 la pagina del prodotto è l'ISBN a 10 cifre; altrimenti una ricerca nei libri
function amazonUrl(w) {
  const ten = isbn10(w.isbn);
  return ten ? `https://www.amazon.it/dp/${ten}` : `https://www.amazon.it/s?k=${encodeURIComponent(w.isbn || [w.title, w.author].filter(Boolean).join(' '))}&i=stripbooks`;
}
const wishesOn = () => S.demo || (Array.isArray(S.wishes) && S.scriptVersion >= WISH_MIN);
function wishCellHTML(w) {
  return `<button type="button" class="cell wcell" data-wish="${esc(w.id)}" aria-label="${esc(w.title + (w.author ? ', di ' + w.author : ''))}"><span class="cbox">${cvHTML(w)}</span><span class="ct">${esc(w.title)}</span><span class="ca">${esc(w.author || ' ')}</span>${w.wantedBy ? `<span class="cs">per ${esc(w.wantedBy)}</span>` : ''}</button>`;
}
function renderDesideri() {
  const v = $('#v-desideri');
  if (!wishesOn()) {
    v.innerHTML = `<h1 class="large">Desideri</h1>${notice()}<div class="empty"><b>Manca un aggiornamento del foglio</b>Per la lista dei desideri la libreria va aggiornata. <a href="aggiorna.html" target="_blank" rel="noopener">Come si fa</a></div>`;
    return;
  }
  const all = (S.wishes || []).slice().sort((a, b) => (b.added || '').localeCompare(a.added || '') || titleKey(a.title).localeCompare(titleKey(b.title)));
  const who = [...new Set(all.map(w => w.wantedBy).filter(Boolean))];
  if (S.wishF && !who.includes(S.wishF)) S.wishF = '';
  const list = all.filter(w => !S.wishF || w.wantedBy === S.wishF);
  v.innerHTML = `<h1 class="large">Desideri</h1><p class="sub">${all.length ? plural(all.length, 'libro da comprare', 'libri da comprare') : 'I libri che vorreste, con il link per comprarli'}</p>${notice()}
    ${S.readOnly ? '' : '<div class="btns" style="margin-bottom:16px"><button type="button" class="bt gray sm" id="newWish" style="flex:none">Aggiungi un desiderio</button></div>'}
    ${who.length > 1 ? `<div class="chips"><button type="button" class="pd${!S.wishF ? ' on' : ''}" data-f="">Tutti</button>${who.map(n => `<button type="button" class="pd${S.wishF === n ? ' on' : ''}" data-f="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    ${list.length ? `<div class="grid">${list.map(wishCellHTML).join('')}</div>` : `<div class="empty"><b>Nessun desiderio</b>Aggiungi un libro che vorresti: scansiona il codice in libreria, scrivi l'ISBN o inserisci titolo e autore. Ogni desiderio ha il link per comprarlo su Amazon.</div>`}`;
  $('#newWish')?.addEventListener('click', () => openWishAdd());
  v.querySelectorAll('.chips .pd').forEach(b => b.onclick = () => { S.wishF = b.dataset.f; renderDesideri(); });
  v.querySelectorAll('[data-wish]').forEach(c => c.onclick = () => openWish(c.dataset.wish));
}
const memberOptions = cur => `<option value="">Nessuno in particolare</option>${S.members.map(m => `<option${m === cur ? ' selected' : ''}>${esc(m)}</option>`).join('')}`;
function openWish(id) {
  const w = (S.wishes || []).find(x => x.id === id); if (!w) return;
  const own = w.isbn ? S.books.filter(b => b.isbn === w.isbn) : [];
  if (S.readOnly) return openModal({title: 'Desiderio', left: {label: 'Chiudi', fn: closeModal}, body: `
    <div class="whead"><span class="cbox">${cvHTML(w)}</span><h2>${esc(w.title)}</h2><p>${esc(w.author || 'Autore non indicato')}</p>${w.wantedBy ? `<p>Lo vorrebbe ${esc(w.wantedBy)}</p>` : ''}</div>
    <div class="btns"><a class="bt fill wide" href="${esc(amazonUrl(w))}" target="_blank" rel="noopener noreferrer">Compra su Amazon</a></div>
    <p class="foot">Un'idea per un regalo: chi ha il link vede la lista ma non può modificarla.</p>`});
  openModal({title: 'Desiderio', left: {label: 'Chiudi', fn: closeModal}, body: `
    <div class="whead"><span class="cbox">${cvHTML(w)}</span><h2>${esc(w.title)}</h2><p>${esc(w.author || 'Autore non indicato')}</p>${w.publisher || w.year ? `<p>${esc([w.publisher, w.year].filter(Boolean).join(' · '))}</p>` : ''}</div>
    ${own.length ? '<p class="warn">Questo libro c\'è già in libreria.</p>' : ''}
    <div class="btns"><a class="bt fill wide" href="${esc(amazonUrl(w))}" target="_blank" rel="noopener noreferrer">Compra su Amazon</a></div>
    <div class="group form"><label class="row"><span>Lo vuole</span><select id="wWho">${memberOptions(w.wantedBy)}</select></label>
      <label class="row"><span>Note</span><input id="wNotes" value="${esc(w.notes)}" placeholder="Facoltative" autocomplete="off"></label></div>
    <div class="group">${w.isbn ? `<div class="row plain"><span>ISBN</span><span class="rv">${esc(w.isbn)}</span></div>` : ''}<div class="row plain"><span>Aggiunto</span><span class="rv">${esc(fmtDay(w.added, true))}</span></div></div>
    <p class="gh">L'hai comprato o te l'hanno regalato?</p>
    <div class="group form"><label class="row"><span>Scaffale</span><select id="wShelf">${shelfOptions(S.addShelf && shelvesAll().includes(S.addShelf) ? S.addShelf : '', 'Nessuno')}</select></label></div>
    <div class="btns"><button type="button" class="bt gray wide" id="wGot">Mettilo in libreria</button></div>
    <div class="group"><button type="button" class="row red" id="wDel">Togli dai desideri</button></div>`});
  bindShelfSelect($('#mBody'));
  const save = async patch => { try { await act('updateWish', {id: w.id, patch}, 'Salvato'); } catch {} };
  $('#wWho').onchange = e => save({wantedBy: e.target.value});
  $('#wNotes').onchange = e => save({notes: e.target.value.trim()});
  $('#wGot').onclick = async e => {
    const shelf = $('#wShelf').value === '__new' ? '' : $('#wShelf').value; e.currentTarget.disabled = true;
    try { const r = await act('wishToBook', {id: w.id, shelf}, `«${w.title}» è in libreria${shelf ? ' · ' + shelf : ''}`); closeModal(); fillCover(S.byId.get(r.book?.id)); } catch { e.currentTarget.disabled = false; }
  };
  $('#wDel').onclick = async e => { const t = e.currentTarget; if (!t.dataset.armed) { t.dataset.armed = 1; t.textContent = 'Tocca di nuovo per togliere'; t.classList.add('strong'); return; } try { await act('deleteWish', {id: w.id}, 'Tolto dai desideri'); closeModal(); } catch {} };
}
function openWishAdd() {
  S.addMode = 'wish';
  if (!wishesOn()) return toast('Per i desideri va aggiornata la libreria', 3600);
  openModal({title: 'Aggiungi ai desideri', left: {label: 'Chiudi', fn: closeModal}, body: `
    <div class="hero drop" id="addDrop">${ICON.barcode}<b>Scansiona il codice a barre</b><span>In libreria o da un amico: ogni libro inquadrato finisce nei desideri, con il link per comprarlo.</span></div>
    <div class="btns"><button type="button" class="bt fill" id="goScan">${ICON.cam}Scansiona</button><button type="button" class="bt gray" id="goPhoto">${ICON.photo}Da una foto</button></div>
    <p class="gh">Oppure scrivi o detta l'ISBN, o incolla un link di Amazon</p>
    <form class="group isbn" id="isbnF"><input id="isbnIn" autocomplete="off" placeholder="978 88 … o link" aria-label="ISBN o link"><button type="button" class="mic" id="micBtn" aria-label="Detta l'ISBN" aria-pressed="false"${SR ? '' : ' hidden'}>${ICON.mic}</button><button class="tb strong">Cerca</button></form>
    <p class="heard" id="heard" hidden></p><p class="ferr" id="isbnErr" hidden></p>
    <div class="group"><button type="button" class="row" id="goManual">Senza ISBN: titolo e autore</button></div>`});
  $('#goScan').onclick = () => closeModal().then(() => openScanner(true));
  $('#goPhoto').onclick = () => $('#photoIn').click();
  $('#goManual').onclick = () => openWishReview({isbn: ''}, null);
  $('#isbnF').onsubmit = e => { e.preventDefault(); const raw = $('#isbnIn').value; if (/(amazon\.|amzn\.|a\.co\/)/i.test(raw)) return fromAmazon(raw); const n = normIsbn(raw) || normIsbn(spokenDigits(raw)); if (!n) return isbnErr('Non sembra un ISBN valido: controlla le 13 (o 10) cifre.'); findWishIsbn(n); };
  $('#micBtn').onclick = toggleDictation;
  dropZone($('#addDrop'), f => photoToIsbn(f));
}
async function findWishIsbn(isbn) {
  stopDictation();
  setModal({title: 'Aggiungi ai desideri', right: null, body: `<div class="work">${ICON.spin}<p>Cerco ${isbn} nei cataloghi…</p></div>`});
  let meta = null, failed = '';
  const cover = findCover(isbn);
  try { meta = await api.lookup(isbn); } catch (e) { failed = e.message; }
  if (meta && !meta.cover) meta.cover = await cover;
  openWishReview({...(meta || {}), isbn}, meta ? 'found' : failed ? 'failed' : 'notfound');
}
function openWishReview(base, how) {
  base = {title: '', author: '', wantedBy: S.me, ...base};
  const own = base.isbn ? S.books.filter(b => b.isbn === base.isbn) : [], dup = base.isbn && (S.wishes || []).find(w => w.isbn === base.isbn);
  const note = dup ? '<p class="warn">È già nei desideri.</p>' : own.length ? '<p class="warn">Questo libro c\'è già in libreria.</p>' : how === 'notfound' ? '<p class="foot" style="margin-top:0">Questo ISBN non è nei cataloghi: scrivi almeno il titolo.</p>' : how === 'failed' ? '<p class="foot" style="margin-top:0">I cataloghi non rispondono adesso: scrivi almeno il titolo.</p>' : '';
  const row = (k, l, ph) => `<label class="row"><span>${l}</span><input name="${k}" value="${esc(base[k] ?? '')}" placeholder="${esc(ph)}" autocomplete="off"></label>`;
  openModal({title: how ? 'Nuovo desiderio' : 'Desiderio a mano', left: {label: 'Indietro', fn: () => openWishAdd()}, right: {label: 'Aggiungi', strong: true, fn: () => $('#wishF').requestSubmit()},
    body: `${note}<form id="wishF"><div class="rvcov"><div class="cbox" id="fCov">${cvHTML(base)}</div></div>
      <div class="group form">${row('title', 'Titolo', 'Obbligatorio')}${row('author', 'Autore', '')}</div>
      <div class="group form"><label class="row"><span>Lo vuole</span><select name="wantedBy">${memberOptions(base.wantedBy)}</select></label>${row('notes', 'Note', 'Facoltative')}</div>
      <div class="group form">${row('publisher', 'Editore', '')}${row('year', 'Anno', '')}${row('isbn', 'ISBN', '')}${row('cover', 'Copertina', 'Link https://…')}</div>
      <p class="ferr" id="revErr" hidden></p><button class="bt fill wide">Aggiungi ai desideri</button></form>`});
  const f = $('#wishF'); liveCover(f, base);
  if (!base.title) setTimeout(() => f.title.focus(), 40);
  f.onsubmit = async e => {
    e.preventDefault(); const v = readForm(f); if (!v.title) { const er = $('#revErr'); er.textContent = 'Serve almeno il titolo.'; er.hidden = false; return; }
    $$('#mRight, #wishF .bt').forEach(x => x.disabled = true);
    try {
      const r = await act('addWish', {wish: v, force: true}, null);
      toast(r.status === 'duplicate' ? 'Era già nei desideri' : `«${v.title}» nei desideri`); openWishAdd();
    } catch { $$('#mRight, #wishF .bt').forEach(x => x.disabled = false); }
  };
}
async function onWishScan(isbn) {
  beep(true);
  const dup = (S.wishes || []).find(w => w.isbn === isbn);
  if (dup) return logScan({k: 'dup', b: dup, title: dup.title, sub: 'Già nei desideri'});
  const own = S.books.find(b => b.isbn === isbn);
  if (own) return logScan({k: 'dup', b: own, title: own.title, sub: 'Ce l\'avete già in libreria'});
  const row = logScan({k: '', title: `Cerco ${isbn}…`, sub: 'nei desideri'});
  try {
    const r = await api.call('addWish', {wish: {isbn, wantedBy: S.me}});
    if (r.status === 'added') {
      let w = r.wish;
      if (!w.cover) { const c = await findCover(isbn); if (c) { try { w = (await api.call('updateWish', {id: w.id, patch: {cover: c}})).wish; } catch {} } }
      if (S.wishes) S.wishes.push(w); saveCache();
      row.replaceWith(logScan({k: 'ok', b: w, title: w.title, sub: 'Aggiunto ai desideri'}));
    } else if (r.status === 'duplicate') { row.replaceWith(logScan({k: 'dup', b: r.wish, title: r.wish.title, sub: 'Già nei desideri'})); }
    else if (r.status === 'owned') { r.books.forEach(mergeBook); row.replaceWith(logScan({k: 'dup', b: r.books[0], title: r.books[0].title, sub: 'Ce l\'avete già in libreria'})); }
    else { row.replaceWith(logScan({k: 'nf', title: `ISBN ${isbn} non trovato`, sub: 'Non è nei cataloghi', btn: 'Completa', fn: () => { closeScanner(); openWishAdd(); openWishReview({isbn}, 'notfound'); }})); beep(false); }
  } catch (e) { row.replaceWith(logScan({k: 'nf', title: `Errore con ${isbn}`, sub: e.message || 'Riprova', btn: 'Riprova', fn: () => { SC.last = ''; onScan(isbn); }})); }
}

/* ---------- condividere la libreria in sola lettura ---------- */
async function openShare() {
  if (S.demo) return toast('Nella prova con i libri d\'esempio non si può condividere');
  if (S.scriptVersion < 7) return toast('Per condividere va aggiornata la libreria', 3600);
  openModal({title: 'Condividi la libreria', left: {label: 'Fine', fn: closeModal, strong: true}, body: `<div class="work">${ICON.spin}<p>Preparo il link…</p></div>`});
  let info;
  try { info = await api.call('shareInfo', {}); } catch (e) { return setModal({body: `<p class="warn">${esc(e.message || 'Non riesco a preparare il link')}</p>`}); }
  const draw = () => {
    const link = info.r ? location.origin + location.pathname + '#view=' + btoa(JSON.stringify({u: S.cfg.u, r: info.r})).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '';
    setModal({body: `<p class="sub" style="margin:0 4px 14px">Chi ha questo link vede i tuoi libri e gli scaffali, e non può cambiare niente. Non vede mai le persone di casa né a chi hai prestato un libro.</p>
      ${genOn() ? `<p class="gh">Cosa vede chi ha il link</p><div class="group">${[['desideri', 'I desideri', 'si'], ['voto', 'I voti', 'no'], ['note', 'Le note di lettura', 'no'], ['prestiti', 'Quali libri sono in prestito', 'no']].map(([k, label, def]) => `<label class="row switch"><span>${label}</span><input type="checkbox" data-pub="${k}"${(S.settings?.['pubblico.' + k] || def) === 'si' ? ' checked' : ''}></label>`).join('')}</div>` : ''}
      <div class="group form"><label class="row"><span>Nome</span><input id="shName" value="${esc(info.name)}" placeholder="La libreria di ${esc(S.me || '…')}" autocomplete="off"></label></div>
      ${link ? `<div class="group"><div class="row plain" style="word-break:break-all;font-size:13px;color:var(--label2);padding:10px 16px">${esc(link)}</div></div>
      <div class="btns"><button type="button" class="bt fill" id="shCopy">Copia il link</button>${navigator.share ? '<button type="button" class="bt gray" id="shSend">Invia…</button>' : ''}</div>
      <div class="group"><button type="button" class="row" id="shRotate">Cambia link (quello vecchio smette di funzionare)</button><button type="button" class="row red" id="shOff">Smetti di condividere</button></div>`
      : `<div class="btns"><button type="button" class="bt fill wide" id="shOn">Crea il link</button></div>`}`});
    const name = () => $('#shName').value.trim();
    $$('#mBody [data-pub]').forEach(c => c.onchange = () => write([setting('pubblico.' + c.dataset.pub, c.checked ? 'si' : 'no')], 'Salvato').catch(() => { c.checked = !c.checked; }));
    $('#shName').onchange = async () => { try { info = await api.call('shareInfo', {name: name()}); S.libName = info.name; } catch {} };
    $('#shCopy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); toast('Link copiato'); } catch { toast('Copia non riuscita'); } });
    $('#shSend')?.addEventListener('click', () => navigator.share({title: name() || 'La mia libreria', text: 'Ecco la mia libreria', url: link}).catch(() => {}));
    $('#shRotate')?.addEventListener('click', async () => { try { info = await api.call('shareInfo', {rotate: true, name: name()}); draw(); toast('Link nuovo pronto'); } catch {} });
    $('#shOff')?.addEventListener('click', async () => { try { info = await api.call('shareInfo', {off: true}); draw(); toast('Condivisione spenta'); } catch {} });
    $('#shOn')?.addEventListener('click', async () => { try { info = await api.call('shareInfo', {rotate: true, name: name()}); draw(); } catch {} });
  };
  draw();
}

/* ---------- scaffali, collegamento, CSV ---------- */
function openShelves() {
  const draw = () => setModal({body: `<p class="sub" style="margin:0 4px 14px">Gli scaffali di casa: ogni libro ne ha uno.</p><div class="group">${shelvesAll().filter(Boolean).map(s => { const n = S.books.filter(b => b.shelf === s).length; return `<div class="row plain"><span>${esc(s)}</span><span class="rv">${plural(n, 'libro', 'libri')}</span>${n ? `<button type="button" class="tb" data-check="${esc(s)}">Controlla</button>` : ''}${!n && S.shelves.includes(s) ? `<button type="button" class="tb red" data-rm="${esc(s)}">Rimuovi</button>` : ''}</div>`; }).join('')}
    <form class="row" id="shF"><input name="n" placeholder="Nuovo scaffale (es. Libreria bianca - studio)" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px"><button class="tb strong">Aggiungi</button></form></div>`});
  openModal({title: 'Scaffali', left: {label: 'Fine', fn: closeModal, strong: true}});
  draw();
  $('#mBody').onsubmit = async e => { if (e.target.id !== 'shF') return; e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return; await act('addShelf', {name: n}, `${n} aggiunto`).catch(() => {}); draw(); };
  $('#mBody').onclick = async e => { const c = e.target.closest('[data-check]'); if (c) return closeModal().then(() => startCheck(c.dataset.check)); const r = e.target.closest('[data-rm]'); if (!r) return; await act('removeShelf', {name: r.dataset.rm}).catch(() => {}); draw(); };
}
function openCategories() {
  if (!catsOn()) return toast('Per le categorie va aggiornata la libreria', 3600);
  let editing = '';
  const field = 'style="flex:1;min-width:0;border:0;background:none;outline:none;min-height:46px;font-size:17px" autocomplete="off"';
  const draw = () => setModal({body: `<p class="sub" style="margin:0 4px 14px">Tocca il nome di una categoria per metterci i libri già registrati. Un libro può stare in più categorie. Rinominandone o rimuovendone una, cambiano anche i libri che la usano.</p><div class="group">${categoriesAll().map(c => c === editing
    ? `<form class="row" data-ren="${esc(c)}"><input name="n" value="${esc(c)}" aria-label="Nuovo nome" ${field}><button class="tb strong">Salva</button></form>`
    : `<div class="row plain catrow"><button type="button" class="tb cn" data-pickfor="${esc(c)}">${esc(c)}</button><span class="rv">${plural(S.books.filter(b => b.categories.includes(c)).length, 'libro', 'libri')}</span><button type="button" class="tb" data-edit="${esc(c)}">Rinomina</button><button type="button" class="tb red" data-rm="${esc(c)}">Rimuovi</button></div>`).join('')}
    <form class="row" id="catF"><input name="n" placeholder="Nuova categoria" aria-label="Nuova categoria" ${field}><button class="tb strong">Aggiungi</button></form></div>`});
  openModal({title: 'Categorie', left: {label: 'Fine', fn: closeModal, strong: true}});
  draw();
  $('#mBody').onsubmit = async e => {
    e.preventDefault(); const f = e.target, n = cleanCat(f.n.value), from = f.dataset.ren;
    if (from === undefined) { if (!n) return; if (categoriesAll().some(c => fold(c) === fold(n))) return toast('C\'è già'); await act('addCategory', {name: n}, `${n} aggiunta`).catch(() => {}); return draw(); }
    if (n && n !== from) { try { await act('renameCategory', {name: from, to: n}, 'Rinominata'); } catch { return; } S.catF = S.catF.map(c => c === from ? n : c); setAddCats(S.addCats.map(c => c === from ? n : c)); }
    editing = ''; draw(); renderAll();
  };
  $('#mBody').onclick = async e => {
    const ed = e.target.closest('[data-edit]'); if (ed) { editing = ed.dataset.edit; draw(); return $('[data-ren] input')?.focus(); }
    const pk = e.target.closest('[data-pickfor]'); if (pk) return openCategoryBooks(pk.dataset.pickfor);
    const r = e.target.closest('[data-rm]'); if (!r) return;
    if (!r.dataset.armed) { r.dataset.armed = 1; r.textContent = 'Confermi?'; return; }
    await act('removeCategory', {name: r.dataset.rm}, 'Categoria rimossa').catch(() => {}); draw(); renderAll();
  };
}
function openCategoryBooks(cat) {
  let q = '', queue = Promise.resolve();
  const chosen = new Map(); // scelte appena fatte, anche se il foglio non ha ancora risposto
  const has = b => chosen.has(b.id) ? chosen.get(b.id) : b.categories.includes(cat);
  const draw = () => {
    const t = fold(q).trim(), l = S.books.filter(b => !t || b._hay.includes(t)).sort((a, b) => a._t.localeCompare(b._t));
    $('#catList').innerHTML = l.length ? `<div class="group">${l.map(b => `<button type="button" class="row brow" data-book="${esc(b.id)}" aria-pressed="${has(b)}"><span class="cbox">${cvHTML(b)}</span><span class="rt"><b>${esc(b.title)}</b><span>${esc(b.author || 'Autore non indicato')}</span></span>${has(b) ? ICON.check : ''}</button>`).join('')}</div>` : '<p class="empty">Nessun libro corrisponde.</p>';
  };
  $('#mBody').onclick = $('#mBody').onsubmit = null;
  setModal({title: cat, left: {label: 'Indietro', fn: () => { $('#mBody').onclick = null; openCategories(); }}, body: `<div class="sf" style="margin-bottom:16px">${ICON.search}<input id="catQ" type="search" placeholder="Cerca un libro" autocomplete="off"></div><div id="catList"></div>`});
  draw(); $('#catQ').oninput = e => { q = e.target.value; draw(); };
  $('#mBody').onclick = e => {
    const row = e.target.closest('[data-book]'), b = row && S.byId.get(row.dataset.book); if (!b) return;
    const on = !has(b); chosen.set(b.id, on); draw();
    // uno alla volta, ripartendo dalle categorie che il libro ha in quel momento
    queue = queue.then(() => {
      const now = S.byId.get(b.id), categories = now.categories.filter(c => c !== cat); if (on) categories.push(cat);
      return act('updateBook', {id: b.id, patch: {categories}});
    }).catch(() => { chosen.delete(b.id); if ($('#catList')) draw(); });
  };
}
function cfgLink() { const s = btoa(JSON.stringify({u: S.cfg.u, t: S.cfg.t})).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return location.origin + location.pathname + '#config=' + s; }
function openConnection() {
  openModal({title: 'Collegamento', left: {label: 'Fine', fn: closeModal, strong: true}, body: S.demo ? `<p class="sub" style="margin:0 4px 14px">Stai guardando libri d'esempio: niente viene salvato.</p><div class="group"><button type="button" class="row" id="cDisc">Collega il mio Google Sheet</button></div>` :
    `<div class="group"><div class="row plain"><span>Foglio</span><span class="rv ok">${S.offline ? 'Non raggiungibile' : 'Collegato'}</span></div><div class="row plain"><span>Persona</span><span class="rv">${esc(S.me || '—')}</span></div></div>
    <div class="group"><button type="button" class="row" id="cCopy">Copia il link per un altro dispositivo</button></div><p class="foot">Il link contiene la chiave per modificare il foglio: mandalo solo a chi vive in casa.</p>
    <div class="group"><button type="button" class="row red" id="cDisc">Scollega questo dispositivo</button></div>`});
  $('#cCopy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(cfgLink()); toast('Link copiato'); } catch { toast('Copia non riuscita'); } });
  $('#cDisc').onclick = () => { LS.del('lib.cfg'); LS.del('lib.cache'); S.cfg = null; S.demo = false; location.hash = ''; location.reload(); };
}
async function copyCsv() {
  const rows = [['Titolo', 'Sottotitolo', 'Autore', 'Editore', 'Anno', 'Lingua', 'ISBN', 'Scaffale', 'Categorie', 'Copie', "Ce l'ha", 'Prestato a', 'Letto da']].concat(S.books.slice().sort((a, b) => (a._a + a._t).localeCompare(b._a + b._t)).map(b => [b.title, b.subtitle, b.author, b.publisher, b.year, b.lang, b.isbn, b.shelf, b.categories.join(', '), b.copies, b.heldBy, S.loanOf.get(b.id)?.borrowedBy || '', b.readBy.join(', ')]));
  const csv = rows.map(r => r.map(v => /[",\n;]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? '')).join(',')).join('\n');
  try { await navigator.clipboard.writeText(csv); toast('Elenco copiato: incollalo in un foglio di calcolo'); } catch { toast('Copia non riuscita'); }
}

/* ---------- toast ---------- */
let tt;
function toast(m, ms = 2600) {
  const t = $('#toast'); t.textContent = m; t.classList.remove('undo'); clearTimeout(tt);
  if (t.hidden) { t.hidden = false; if (!RM.matches) t.animate([{transform: 'translateY(-16px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: SPRING.duration, easing: SPRING.easing}); }
  tt = setTimeout(async () => { if (!RM.matches) await t.animate([{transform: 'none', opacity: 1}, {transform: 'translateY(-16px)', opacity: 0}], {duration: 260, easing: EXIT}).finished.catch(() => {}); t.hidden = true; }, ms);
}

/* ---------- Annulla ---------- */
function undoable(msg, undo) {
  toast(msg, 6000);
  const t = $('#toast'), btn = document.createElement('button');
  btn.type = 'button'; btn.textContent = 'Annulla'; t.classList.add('undo'); t.append(btn);
  btn.onclick = () => { btn.disabled = true; Promise.resolve(undo()).then(() => toast('Annullato')).catch(() => {}); };
}
// una modifica a un libro che si può disfare
async function change(b, patch, msg) {
  const before = Object.fromEntries(Object.keys(patch).map(k => [k, Array.isArray(b[k]) ? [...b[k]] : b[k] ?? '']));
  const queued = LS.get('lib.outbox', []).length;
  try { await act('updateBook', {id: b.id, patch}); } catch { return false; }
  undoable(LS.get('lib.outbox', []).length > queued ? 'Salvato sul telefono' : msg, () => act('updateBook', {id: b.id, patch: before}));
  return true;
}

/* ---------- letture ---------- */
const newRowId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const rowsOf = name => (S.tables?.[name] || []).filter(r => r.Persona === S.me);
const myReading = () => rowsOf('Letture').filter(r => r.Iniziato && !r.Finito);
const readingOf = id => myReading().find(r => r['ID libro'] === id);
const myToRead = () => rowsOf('DaLeggere').sort((a, b) => +a.Ordine - +b.Ordine);
const toReadRow = id => myToRead().find(r => r['ID libro'] === id);
const finishedThisYear = () => rowsOf('Letture').filter(r => (r.Finito || '').startsWith(today().slice(0, 4))).length;
const addRow = (table, values, id) => ({table, op: 'add', id: id || newRowId(table[0]), values});
const delRow = (table, id) => ({table, op: 'del', id, values: {}});
const rowValues = ({ID, ...v}) => v;
async function step(ops, back, msg) { try { await write(ops); undoable(msg, () => write(back)); } catch {} }
function toggleToRead(b) {
  const r = toReadRow(b.id);
  if (r) return step([delRow('DaLeggere', r.ID)], [addRow('DaLeggere', rowValues(r), r.ID)], 'Tolto da Da leggere');
  const id = newRowId('D'), last = Math.max(0, ...myToRead().map(x => +x.Ordine || 0));
  return step([addRow('DaLeggere', {'ID libro': b.id, Persona: S.me, Ordine: last + 1}, id)], [delRow('DaLeggere', id)], 'In Da leggere');
}
function toggleReading(b) {
  const r = readingOf(b.id);
  if (r) return step([delRow('Letture', r.ID)], [addRow('Letture', rowValues(r), r.ID)], 'Lettura interrotta');
  const id = newRowId('R'), want = toReadRow(b.id), ops = [addRow('Letture', {'ID libro': b.id, Persona: S.me, Iniziato: today(), Finito: ''}, id)], back = [delRow('Letture', id)];
  if (want) { ops.push(delRow('DaLeggere', want.ID)); back.push(addRow('DaLeggere', rowValues(want), want.ID)); }
  return step(ops, back, 'Buona lettura');
}
// finish: «Finito» segna letto anche un libro già letto una volta (rilettura)
async function toggleRead(b, finish) {
  const was = b.readBy.includes(S.me), read = finish || !was, ops = [], back = [];
  if (genOn()) {
    const open = readingOf(b.id), want = toReadRow(b.id);
    if (read) {
      if (open) { ops.push({table: 'Letture', op: 'set', id: open.ID, values: {Finito: today()}}); back.push({table: 'Letture', op: 'set', id: open.ID, values: {Finito: ''}}); }
      else { const id = newRowId('R'); ops.push(addRow('Letture', {'ID libro': b.id, Persona: S.me, Iniziato: '', Finito: today()}, id)); back.push(delRow('Letture', id)); }
      if (want) { ops.push(delRow('DaLeggere', want.ID)); back.push(addRow('DaLeggere', rowValues(want), want.ID)); }
    } else for (const r of rowsOf('Letture').filter(r => r['ID libro'] === b.id && r.Finito)) { ops.push(delRow('Letture', r.ID)); back.push(addRow('Letture', rowValues(r), r.ID)); }
  }
  const set = v => act('setRead', {id: b.id, member: S.me, read: v});
  try { await set(read); if (ops.length) await write(ops); } catch { return; }
  undoable(read ? 'Segnato come letto' : 'Tolto dai letti', async () => { if (was !== read) await set(was); if (back.length) await write(back); });
}
function openReorder() {
  const draw = () => setModal({body: `<div class="group">${myToRead().map((r, i) => `<div class="row plain"><span>${esc(S.byId.get(r['ID libro'])?.title || 'Libro rimosso')}</span>${i ? `<button type="button" class="tb" data-up="${i}">Su</button>` : ''}</div>`).join('')}</div>`});
  openModal({title: 'Da leggere', left: {label: 'Fine', fn: closeModal, strong: true}}); draw();
  $('#mBody').onclick = async e => {
    const u = e.target.closest('[data-up]'); if (!u) return; u.disabled = true;
    const list = myToRead(), i = +u.dataset.up; [list[i - 1], list[i]] = [list[i], list[i - 1]];
    try { await write(list.map((r, n) => ({table: 'DaLeggere', op: 'set', id: r.ID, values: {Ordine: n + 1}}))); } catch {} draw();
  };
}

/* ---------- autori e serie ---------- */
const authorsOf = b => String(b.author || '').split(/\s*[,;]\s*/).filter(Boolean);
function openBookList(title, books, note) {
  openModal({title, left: {label: 'Chiudi', fn: closeModal}, body: `${note ? `<p class="sub" style="margin:0 4px 14px">${esc(note)}</p>` : ''}<div class="group">${books.map(b => rowHTML(b)).join('')}</div>`});
  $('#mBody').onclick = e => { const r = e.target.closest('[data-id]'), b = r && S.byId.get(r.dataset.id); if (b) closeModal().then(() => openDetail(b, null)); };
}
function openAuthor(name) {
  const l = S.books.filter(b => authorsOf(b).some(a => fold(a) === fold(name))).sort((a, b) => a._t.localeCompare(b._t));
  openBookList(name, l, `${plural(l.filter(owned).length, 'libro', 'libri')} in casa`);
}
function openSeries(name) {
  const l = S.books.filter(b => fold(b.series) === fold(name)).sort((a, b) => (+a.seriesNo || 1e9) - (+b.seriesNo || 1e9));
  const have = new Set(l.filter(owned).map(b => +b.seriesNo).filter(n => n > 0 && n < 500)), missing = [];
  for (let i = 1; i < Math.max(0, ...have); i++) if (!have.has(i)) missing.push(i);
  openBookList(name, l, missing.length ? `Mancano i volumi: ${missing.join(', ')}` : '');
}

/* ---------- controllo di uno scaffale ---------- */
function startCheck(shelf) { SC.check = {shelf, seen: new Set()}; openScanner(); }
function onCheckScan(isbn) {
  const c = SC.check, list = S.books.filter(b => b.isbn === isbn && owned(b));
  if (c.seen.has(isbn)) return;
  c.seen.add(isbn);
  const here = list.find(b => b.shelf === c.shelf), b = here || list[0];
  beep(!!here);
  logScan(!b ? {k: 'nf', title: isbn, sub: 'Non è in libreria'} : {k: here ? 'ok' : 'dup', b, title: b.title, sub: here ? 'Al suo posto' : `Sarebbe in: ${b.shelf || 'nessuno scaffale'}`});
}
function openCheckReport(c) {
  const mine = S.books.filter(owned), here = mine.filter(b => b.shelf === c.shelf);
  const missing = here.filter(b => b.isbn && !c.seen.has(b.isbn) && !S.loanOf.has(b.id) && !b.heldBy);
  const elsewhere = [...c.seen].filter(i => !here.some(b => b.isbn === i)).map(i => mine.find(b => b.isbn === i)).filter(Boolean);
  const unknown = [...c.seen].filter(i => !mine.some(b => b.isbn === i)), blind = here.filter(b => !b.isbn);
  const group = (title, books) => books.length ? `<p class="gh">${title}</p><div class="group">${books.map(b => rowHTML(b)).join('')}</div>` : '';
  openModal({title: c.shelf, left: {label: 'Fine', fn: closeModal, strong: true}, body: `${!missing.length && !elsewhere.length && !unknown.length ? '<p class="warn">Tutto al suo posto.</p>' : ''}
    ${group('Mancano all\'appello', missing)}${group('Trovati qui ma di un altro scaffale', elsewhere)}${elsewhere.length ? '<div class="btns"><button type="button" class="bt fill wide" id="moveAll">Spostali tutti qui</button></div>' : ''}
    ${unknown.length ? `<p class="gh">Non sono in libreria</p><div class="group">${unknown.map(i => `<div class="row plain"><span>${esc(i)}</span></div>`).join('')}</div>` : ''}${group('Senza codice: guardali a occhio', blind)}`});
  $('#mBody').onclick = e => { const r = e.target.closest('[data-id]'), b = r && S.byId.get(r.dataset.id); if (b) closeModal().then(() => openDetail(b, null)); };
  $('#moveAll')?.addEventListener('click', async e => { e.target.disabled = true; for (const b of elsewhere) await act('updateBook', {id: b.id, patch: {shelf: c.shelf}}).catch(() => {}); toast('Spostati'); closeModal(); });
}

/* ---------- link di Amazon ---------- */
async function fromAmazon(text) {
  let url = (text.match(/https?:\/\/\S+/) || [''])[0].replace(/^http:/, 'https:').split('?')[0];
  try { if (/\/\/(amzn\.eu|amzn\.to|a\.co)\//.test(url)) url = (await api.call('resolveLink', {url})).url || ''; } catch { return isbnErr('Questo link corto non lo so aprire: incolla l\'indirizzo completo della pagina o l\'ISBN.'); }
  const asin = (url.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i) || [])[1];
  if (!asin) return isbnErr('In questo link non trovo un libro.');
  const n = normIsbn(asin);
  if (n) return findWishIsbn(n);
  openWishReview({isbn: '', notes: url.split('?')[0]}, 'notfound');
}

/* ---------- importazione da Goodreads ---------- */
function parseCsv(text) {
  const rows = [[]]; let cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
    else if (c === '"') q = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell.replace(/\r$/, '')); rows.push([]); cell = ''; }
    else cell += c;
  }
  rows.at(-1).push(cell);
  const [head, ...rest] = rows;
  return rest.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] || ''])));
}
function importPlan(rows) {
  const ops = [], found = new Set(); let order = Math.max(0, ...myToRead().map(x => +x.Ordine || 0));
  for (const r of rows) {
    const isbn = normIsbn(r.ISBN13) || normIsbn(r.ISBN), title = titleKey(String(r.Title || '').replace(/\s*\(.*\)$/, '')), who = fold(surname(r.Author));
    const b = S.books.find(x => isbn && x.isbn === isbn) || S.books.find(x => x._t === title && (!who || fold(x.author).includes(who)));
    if (!b || found.has(b.id)) continue;
    found.add(b.id);
    const shelf = r['Exclusive Shelf'], done = (r['Date Read'] || '').replace(/\//g, '-');
    if (shelf === 'read') {
      if (!b.readBy.includes(S.me)) ops.push({table: 'Libri', op: 'set', id: b.id, values: {'Letto da': [...b.readBy, S.me].join(', ')}});
      if (done && !rowsOf('Letture').some(x => x['ID libro'] === b.id && x.Finito === done)) ops.push(addRow('Letture', {'ID libro': b.id, Persona: S.me, Iniziato: '', Finito: done}));
    } else if (shelf === 'to-read' && !toReadRow(b.id)) ops.push(addRow('DaLeggere', {'ID libro': b.id, Persona: S.me, Ordine: ++order}));
    else if (shelf === 'currently-reading' && !readingOf(b.id)) ops.push(addRow('Letture', {'ID libro': b.id, Persona: S.me, Iniziato: today(), Finito: ''}));
  }
  return {ops, found: found.size, total: rows.length};
}
function openImport() {
  if (!genOn()) return toast('Prima va aggiornata la libreria', 3600);
  if (!S.me) return openChooser(openImport);
  openModal({title: 'Importa da Goodreads', left: {label: 'Chiudi', fn: closeModal}, body: `<p class="sub" style="margin:0 4px 14px">Su Goodreads, dal computer: My Books → Import and export → Export Library. Scegli qui il file: segno come letti, Da leggere o in lettura i libri che hai in casa, a nome di ${esc(S.me)}.</p><div class="group"><label class="row"><span>File CSV</span><input type="file" id="csvIn" accept=".csv,text/csv"></label></div><div id="impOut"></div>`});
  $('#csvIn').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const plan = importPlan(parseCsv(await f.text()));
    $('#impOut').innerHTML = `<p class="warn">${plan.found} dei ${plan.total} libri del file sono in libreria.</p>${plan.ops.length ? '<div class="btns"><button type="button" class="bt fill wide" id="impGo">Importa</button></div>' : '<p class="foot">Non c\'è niente di nuovo da segnare.</p>'}`;
    $('#impGo')?.addEventListener('click', async ev => { ev.target.disabled = true; try { await write(plan.ops, 'Importato'); closeModal(); } catch { ev.target.disabled = false; } });
  };
}

/* ---------- tastiera ---------- */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!menu.hidden) { menu.hidden = true; return; } if (!scanEl.hidden) return closeScanner(); if (!modal.hidden) return closeModal(); if (D.open) return closeDetail(); }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  if (e.key === '/' && !typing && modal.hidden && !D.open && S.tab === 'libreria') { e.preventDefault(); $('#q')?.focus(); }
});

/* ---------- libri d'esempio ---------- */
const demo = (() => {
  const shelves = ['Soggiorno', 'Studio', 'Camera'], members = ['Anna', 'Marco', 'Giulia'];
  const raw = [['Il nome della rosa', 'Umberto Eco', 'Bompiani', '1980', 'Soggiorno', '', 'Anna, Marco'], ['Le città invisibili', 'Italo Calvino', 'Einaudi', '1972', 'Studio', '', 'Giulia'], ['Lessico famigliare', 'Natalia Ginzburg', 'Einaudi', '1963', 'Soggiorno', 'Anna', ''],
    ['Il sistema periodico', 'Primo Levi', 'Einaudi', '1975', 'Studio', '', 'Marco'], ['La Storia', 'Elsa Morante', 'Einaudi', '1974', 'Soggiorno', '', ''], ['Il Gattopardo', 'Giuseppe Tomasi di Lampedusa', 'Feltrinelli', '1958', 'Camera', '', 'Anna, Giulia'],
    ['Seta', 'Alessandro Baricco', 'Rizzoli', '1996', 'Camera', 'Giulia', 'Giulia'], ['Il deserto dei Tartari', 'Dino Buzzati', 'Mondadori', '1940', 'Studio', '', ''], ['Sostiene Pereira', 'Antonio Tabucchi', 'Feltrinelli', '1994', 'Soggiorno', '', 'Marco'],
    ['La luna e i falò', 'Cesare Pavese', 'Einaudi', '1950', 'Studio', '', ''], ['Le otto montagne', 'Paolo Cognetti', 'Einaudi', '2016', 'Camera', 'Marco', ''], ['Il giorno della civetta', 'Leonardo Sciascia', 'Einaudi', '1961', 'Studio', '', 'Anna'],
    ['Montedidio', 'Erri De Luca', 'Feltrinelli', '2001', 'Soggiorno', '', ''], ['Sette brevi lezioni di fisica', 'Carlo Rovelli', 'Adelphi', '2014', 'Studio', '', 'Marco, Giulia'], ['La forma dell\'acqua', 'Andrea Camilleri', 'Sellerio', '1994', 'Camera', '', '', 'Commissario Montalbano', '1'],
    ['Il cane di terracotta', 'Andrea Camilleri', 'Sellerio', '1996', 'Camera', '', '', 'Commissario Montalbano', '2'], ['L\'amica geniale', 'Elena Ferrante', 'e/o', '2011', 'Soggiorno', '', 'Anna', 'L\'amica geniale', '1'], ['Una questione privata', 'Beppe Fenoglio', 'Garzanti', '1963', 'Studio', '', '']];
  const CATS = {0: ['Classici'], 1: ['Classici'], 5: ['Classici'], 7: ['Classici', 'Avventura'], 14: ['Gialli'], 15: ['Gialli'], 13: ['Saggistica']};
  const db = {categories: ['Avventura', 'Classici', 'Fantascienza', 'Gialli', 'Poesia', 'Romanzi', 'Saggistica'], shelves: [...shelves], members: [...members], books: raw.map(([title, author, publisher, year, shelf, heldBy, readBy, series, seriesNo], i) => ({id: 'd' + i, isbn: '', title, subtitle: '', author, publisher, year, pages: '', lang: 'Italiano', subjects: '', series: series || '', seriesNo: seriesNo || '', shelf, copies: 1, heldBy, readBy: readBy ? readBy.split(', ') : [], notes: '', cover: '', categories: [...(CATS[i] || [])], added: `2026-0${1 + i % 9}-1${i % 9}`})),
    wishes: [{id: 'w1', isbn: '9788806219352', title: 'Se questo è un uomo', author: 'Primo Levi', publisher: 'Einaudi', year: '2014', cover: '', wantedBy: 'Giulia', notes: 'Per la scuola', added: '2026-12-01'},
      {id: 'w2', isbn: '', title: 'Lessico del tempo', author: 'Anna Rossi', publisher: '', year: '', cover: '', wantedBy: 'Marco', notes: '', added: '2026-11-20'}],
    loans: [{id: 'p1', bookId: 'd4', title: 'La Storia', lentBy: 'Marco', borrowedBy: 'Luca', date: '2026-10-02', due: '2026-11-15', returned: '', notes: ''}, {id: 'p2', bookId: 'd9', title: 'La luna e i falò', lentBy: 'Anna', borrowedBy: 'Sara', date: '2026-11-28', due: '', returned: '', notes: 'Le piace Pavese'}]};
  const LOOK = {'9788854500570': {title: 'Shantaram', author: 'Gregory David Roberts', publisher: 'Neri Pozza', year: '2005', lang: 'Italiano', cover: ''}, '9791255022077': {title: 'L\'ombra della montagna', author: 'Gregory David Roberts', publisher: 'Neri Pozza', year: '2024', pages: 432, lang: 'Italiano', cover: ''},
    '9788806219352': {title: 'Se questo è un uomo', author: 'Primo Levi', publisher: 'Einaudi', year: '2014', pages: 219, lang: 'Italiano', cover: 'https://covers.openlibrary.org/b/id/12311586-L.jpg'}};
  const clone = o => JSON.parse(JSON.stringify(o)), id = p => p + Math.random().toString(36).slice(2, 8), find = i => { const b = db.books.find(x => x.id === i); if (!b) throw new Error('Libro non trovato'); return b; };
  return {
    load: async () => { await sleep(250); return clone(db); },
    lookup: async isbn => { await sleep(500); return LOOK[isbn] ? {...LOOK[isbn], isbn} : null; },
    call: async (a, p) => {
      await sleep(250);
      if (a === 'write') { for (const o of p.ops) { const row = (o.table === 'Libri' ? db.books : o.table === 'Prestiti' ? db.loans : []).find(r => r.id === o.id); if (row) { row.x = {...row.x, ...o.values}; if ('Letto da' in o.values) row.readBy = o.values['Letto da'].split(', '); } else if (o.table === 'Impostazioni') (db.settings ||= {})[o.id] = o.values.Valore; else if (!['Libri', 'Prestiti'].includes(o.table)) { const l = (db.tables ||= {})[o.table] ||= [], i = l.findIndex(r => r.ID === o.id); if (o.op === 'del') { if (i >= 0) l.splice(i, 1); } else if (i >= 0) Object.assign(l[i], o.values); else l.push({ID: o.id, ...o.values}); } } return {ok: true}; }
      if (a === 'addBook') { const f = p.book; const same = f.isbn && db.books.find(b => b.isbn === f.isbn && b.shelf === (f.shelf || '')); if (same) { same.copies++; return {book: clone(same), bumped: true}; } const b = {copies: 1, readBy: [], heldBy: '', categories: [], ...f, id: id('d'), added: today()}; db.books.push(b); return {book: clone(b)}; }
      if (a === 'scanIsbn') { const ex = db.books.filter(b => b.isbn === p.isbn); if (ex.length) return {status: 'duplicate', books: clone(ex)}; const m = LOOK[p.isbn]; if (!m) return {status: 'notfound', isbn: p.isbn}; const b = {copies: 1, readBy: [], heldBy: '', subtitle: '', subjects: '', series: '', seriesNo: '', notes: '', ...m, categories: [...(p.categories || [])], isbn: p.isbn, shelf: p.shelf, id: id('d'), added: today()}; db.books.push(b); return {status: 'added', book: clone(b)}; }
      if (a === 'addCopy') { const s = find(p.id), same = db.books.find(b => b.shelf === p.shelf && (s.isbn ? b.isbn === s.isbn : b.id === s.id)); if (same) { same.copies++; return {book: clone(same)}; } const b = {...clone(s), id: id('d'), shelf: p.shelf, copies: 1, heldBy: '', readBy: [], added: today()}; db.books.push(b); return {book: clone(b)}; }
      if (a === 'updateBook') { const b = find(p.id); Object.assign(b, p.patch); if (p.patch.copies) b.copies = Math.max(1, +p.patch.copies); return {book: clone(b)}; }
      if (a === 'deleteBook') { db.books = db.books.filter(b => b.id !== p.id); return {ok: true}; }
      if (a === 'setRead') { const b = find(p.id); b.readBy = b.readBy.filter(x => x !== p.member); if (p.read) b.readBy.push(p.member); return {book: clone(b)}; }
      if (a === 'lend') { const b = find(p.id); if (!p.borrowedBy) throw new Error('Scrivi a chi lo presti.'); b.heldBy = ''; const l = {id: id('p'), bookId: b.id, title: b.title, lentBy: p.lentBy, borrowedBy: p.borrowedBy, date: today(), due: p.due || '', returned: '', notes: p.notes || ''}; db.loans.push(l); return {loan: clone(l), book: clone(b)}; }
      if (a === 'returnLoan') { const l = db.loans.find(x => x.id === p.loanId); l.returned = today(); const b = db.books.find(x => x.id === l.bookId); if (b && p.shelf !== undefined) b.shelf = p.shelf; return {loan: clone(l), book: b ? clone(b) : null}; }
      if (a === 'addWish') { const f = {...p.wish}; if (f.isbn) { const d = db.wishes.find(w => w.isbn === f.isbn); if (d) return {status: 'duplicate', wish: clone(d)}; if (!p.force && db.books.some(x => x.isbn === f.isbn)) return {status: 'owned', books: clone(db.books.filter(x => x.isbn === f.isbn))}; if (!f.title) { const m = LOOK[f.isbn]; if (!m) return {status: 'notfound', isbn: f.isbn}; Object.assign(f, {title: m.title, author: m.author, publisher: m.publisher, year: m.year, cover: m.cover}); } } if (!f.title) throw new Error('Serve almeno il titolo.'); const w = {isbn: '', author: '', publisher: '', year: '', cover: '', wantedBy: '', notes: '', ...f, id: id('w'), added: today()}; db.wishes.push(w); return {status: 'added', wish: clone(w)}; }
      if (a === 'updateWish') { const w = db.wishes.find(x => x.id === p.id); Object.assign(w, p.patch); return {wish: clone(w)}; }
      if (a === 'deleteWish') { db.wishes = db.wishes.filter(x => x.id !== p.id); return {ok: true, removedWishes: [p.id]}; }
      if (a === 'wishToBook') { const w = db.wishes.find(x => x.id === p.id); const b = {copies: 1, readBy: [], heldBy: '', subtitle: '', subjects: '', series: '', seriesNo: '', notes: '', categories: [], lang: '', pages: '', isbn: w.isbn, title: w.title, author: w.author, publisher: w.publisher, year: w.year, cover: w.cover, shelf: p.shelf || '', id: id('d'), added: today()}; db.books.push(b); db.wishes = db.wishes.filter(x => x.id !== p.id); return {book: clone(b), removedWishes: [p.id]}; }
      if (a === 'addMember') { if (!db.members.includes(p.name)) db.members.push(p.name); return {members: [...db.members]}; }
      if (a === 'removeMember') { db.members = db.members.filter(x => x !== p.name); return {members: [...db.members]}; }
      if (a === 'addCategory') { if (!db.categories.includes(p.name)) db.categories.push(p.name); return {categories: [...db.categories]}; }
      if (a === 'renameCategory' || a === 'removeCategory') { const to = a === 'renameCategory' ? p.to : ''; db.categories = [...new Set(db.categories.map(c => c === p.name ? to : c).filter(Boolean))]; const hit = db.books.filter(b => (b.categories || []).includes(p.name)); hit.forEach(b => { b.categories = [...new Set(b.categories.map(c => c === p.name ? to : c).filter(Boolean))]; }); return {categories: [...db.categories], books: clone(hit)}; }
      if (a === 'addShelf') { if (!db.shelves.includes(p.name)) db.shelves.push(p.name); return {shelves: [...db.shelves]}; }
      if (a === 'removeShelf') { db.shelves = db.shelves.filter(x => x !== p.name); return {shelves: [...db.shelves]}; }
      throw new Error('Azione sconosciuta');
    },
  };
})();

/* ---------- avvio ---------- */
function readHashView() {
  const m = location.hash.match(/#view=([\w-]+)/); if (!m) return null;
  try { const j = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); if (/^https:\/\/script\.google\.com\//.test(j.u) && j.r) return {u: j.u, r: j.r}; } catch {}
  return null;
}
function readHashConfig() {
  const m = location.hash.match(/#config=([\w-]+)/); if (!m) return null;
  try { const j = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); if (/^https:\/\/script\.google(usercontent)?\.com\//.test(j.u) && j.t) return {u: j.u, t: j.t}; } catch {}
  return null;
}
function parseCfgInput(v) {
  v = v.trim(); const m = v.match(/#config=([\w-]+)/);
  if (m) { try { const j = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); if (/^https:\/\/script\.google\.com\//.test(j.u) && j.t) return {u: j.u, t: j.t}; } catch {} }
  const p = v.split(/\s+/); if (p.length === 2 && /^https:\/\/script\.google\.com\//.test(p[0])) return {u: p[0], t: p[1]};
  return null;
}
/* benvenuto: compare una volta sola per dispositivo */
function showWelcome() {
  return new Promise(done => {
    if (LS.get('lib.welcomed', false)) return done();
    const w = $('#welcome'); w.hidden = false; w.classList.add('in'); lock();
    $('#wGo').onclick = async () => {
      LS.set('lib.welcomed', true);
      if (!RM.matches) await w.animate([{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'scale(1.03)'}], {duration: 280, easing: EXIT}).finished.catch(() => {});
      w.hidden = true; unlock(); done();
    };
  });
}
function startApp() {
  $('#onb').hidden = true; $('#app').hidden = false;
  const cache = !S.demo && !S.viewing && LS.get('lib.cache', null);
  if (cache) { setData(cache); S.loaded = true; }
  setTab(S.tab);
  refresh(!!cache);
  if (S.justLinked) { S.justLinked = false; setTimeout(() => toast('Libreria collegata'), 300); }
  if (!S.me && !S.demo && !S.viewing) whoAfterLoad();
}
// la prima volta su un dispositivo collegato: dopo il benvenuto chiedi chi sei, appena ci sono le persone
async function whoAfterLoad() {
  for (let i = 0; i < 60 && !S.loaded; i++) await sleep(250);
  if (!S.me && !S.offline && $('#modal').hidden && !LS.get('lib.askedWho', false)) { LS.set('lib.askedWho', true); openChooser(); }
}
async function boot() {
  if (S.cfg && LS.get('lib.cache', null)) LS.set('lib.welcomed', true); // chi usa già l'app non rivede il benvenuto
  const fromHash = readHashConfig();
  if (fromHash) { S.cfg = fromHash; LS.set('lib.cfg', fromHash); LS.del('lib.getReads'); history.replaceState(null, '', location.pathname + location.search); S.justLinked = true; }
  if (new URLSearchParams(location.search).has('demo')) S.demo = true;
  if (S.demo) return startApp();
  // link di sola lettura: si apre subito, senza benvenuto né collegamento
  const view = readHashView();
  if (view) { LS.set('lib.viewCfg', view); history.replaceState(null, '', location.pathname + location.search); }
  const savedView = view || (!S.cfg && LS.get('lib.viewCfg', null));
  if (savedView) { S.view = savedView; S.viewing = true; S.tab = 'libreria'; S.me = ''; return startApp(); }
  await showWelcome();
  if (S.cfg) return startApp();
  $('#onb').hidden = false;
  $('#cfgForm').onsubmit = e => { e.preventDefault(); const c = parseCfgInput($('#cfgIn').value); if (!c) { const er = $('#cfgErr'); er.textContent = 'Non riconosco il link: copialo dal foglio, menu Libreria → Link per collegare l\'app.'; er.hidden = false; return; } S.cfg = c; LS.set('lib.cfg', c); LS.del('lib.getReads'); startApp(); };
  $('#demoBtn').onclick = () => { S.demo = true; S.me = S.me || ''; startApp(); };
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (S.cfg || S.demo || S.viewing) && Date.now() - S.lastLoad > 60000 && !$('#app').hidden) refresh(true); });
addEventListener('online', () => { if (S.cfg) refresh(true); });
// copertine che non si caricano: resta quella disegnata (niente gestori inline, per la Content Security Policy)
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.closest('.cv, #fly')) t.remove(); }, true);
addEventListener('hashchange', () => { if (/#(config|view)=/.test(location.hash)) location.reload(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
boot();
}
