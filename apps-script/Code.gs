/**
 * @OnlyCurrentDoc  lo script può aprire solo il foglio in cui vive, non gli altri file del tuo Drive
 *
 * Libreria di casa — server su Google Apps Script.
 *
 * Questo script vive dentro il Google Sheet della libreria (Estensioni → Apps Script)
 * e fa da server per la web app https://filmauri.github.io/libreria/.
 * Istruzioni passo passo: https://github.com/filmauri/libreria
 *
 * Fogli usati (creati da "Libreria → Prepara il foglio"):
 *   Libri     un libro per riga (ogni copia su uno scaffale diverso ha la sua riga)
 *   Prestiti  un prestito per riga; "Restituito" vuoto = prestito in corso
 *   Persone   le persone di casa
 *   Scaffali  gli scaffali / le librerie di casa
 *   Categorie le categorie dei libri (classici, avventura…), modificabili dall'app
 *   Impostazioni le scelte fatte nell'app (promemoria, cosa vede chi ha il link)
 *
 * Le funzioni nuove dell'app salvano i loro dati con l'azione generica "write", che crea da sé
 * colonne e fogli mancanti: così di norma questo script non va aggiornato.
 * Le colonne si riconoscono dal nome, quindi si possono riordinare a mano.
 */

const APP_URL = 'https://filmauri.github.io/libreria/';
const VERSION = 9; // da alzare quando cambiano le azioni; se l'app ne ha bisogno, alzare anche SCRIPT_MIN in app.js

const SPEC = {
  books: {name: 'Libri', cols: [
    ['id', 'ID'], ['isbn', 'ISBN'], ['title', 'Titolo'], ['subtitle', 'Sottotitolo'], ['author', 'Autore'],
    ['publisher', 'Editore'], ['year', 'Anno'], ['pages', 'Pagine'], ['lang', 'Lingua'], ['subjects', 'Argomenti'],
    ['series', 'Serie'], ['seriesNo', 'N. serie'], ['shelf', 'Scaffale'], ['copies', 'Copie'], ['heldBy', "Ce l'ha"],
    ['readBy', 'Letto da'], ['notes', 'Note'], ['cover', 'Copertina'], ['added', 'Aggiunto'], ['categories', 'Categorie']]},
  loans: {name: 'Prestiti', cols: [
    ['id', 'ID'], ['bookId', 'ID libro'], ['title', 'Titolo'], ['lentBy', 'Prestato da'], ['borrowedBy', 'A chi'],
    ['date', 'Data'], ['due', 'Restituzione prevista'], ['returned', 'Restituito'], ['notes', 'Note']]},
  members: {name: 'Persone', cols: [['name', 'Nome']]},
  shelves: {name: 'Scaffali', cols: [['name', 'Nome']]},
  categories: {name: 'Categorie', cols: [['name', 'Nome']]},
  settings: {name: 'Impostazioni', cols: [['name', 'Nome'], ['value', 'Valore']]},
  wishes: {name: 'Desideri', cols: [
    ['id', 'ID'], ['isbn', 'ISBN'], ['title', 'Titolo'], ['author', 'Autore'], ['publisher', 'Editore'], ['year', 'Anno'],
    ['cover', 'Copertina'], ['wantedBy', 'Chi lo vuole'], ['notes', 'Note'], ['added', 'Aggiunto']]},
};
const DEFAULT_CATEGORIES = ['Classici', 'Romanzi', 'Avventura', 'Gialli', 'Fantascienza', 'Poesia', 'Saggistica'];
const TEXT_COLS = ['ID', 'ISBN', 'ID libro', 'Data', 'Restituzione prevista', 'Restituito', 'Aggiunto', 'N. serie', 'Anno'];

/* ---------------- menu e preparazione ---------------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Libreria')
    .addItem('Prepara il foglio', 'setup')
    .addItem("Link per collegare l'app", 'showAppLink')
    .addSeparator()
    .addItem('Cambia chiave (scollega tutti i dispositivi)', 'rotateKey')
    .addToUi();
}

function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SPEC).forEach(function (k) { ensureSheet_(ss, SPEC[k]); });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('WRITE_TOKEN')) props.setProperty('WRITE_TOKEN', newKey_());
  const first = ss.getSheetByName('Foglio1') || ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  ensureReminderTrigger_();
  try { showAppLink(); } catch (e) { /* eseguito dall'editor: niente finestre */ }
}

function newKey_() {
  // 2 UUID = 244 bit casuali
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
}

function rotateKey() {
  const ui = SpreadsheetApp.getUi();
  const ok = ui.alert('Cambiare la chiave?', 'Tutti i link e i dispositivi collegati smettono subito di funzionare. ' +
    'Poi ti do il link nuovo, da riaprire sui telefoni di casa. Serve se un link è finito a qualcuno che non deve averlo.', ui.ButtonSet.OK_CANCEL);
  if (ok !== ui.Button.OK) return;
  PropertiesService.getScriptProperties().setProperty('WRITE_TOKEN', newKey_());
  showAppLink();
}

function showAppLink() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('WRITE_TOKEN');
  if (!token) { ui.alert('Prima usa Libreria → Prepara il foglio.'); return; }
  // L'URL si chiede a chi distribuisce: ScriptApp.getService().getUrl() a volte restituisce /dev o un indirizzo che non è quello della distribuzione.
  const url = props.getProperty('WEBAPP_URL') || '';
  const data = JSON.stringify({app: APP_URL, token: token, url: url}).replace(/</g, '\\u003c');
  const html = HtmlService.createHtmlOutput(
    '<div style="font:14px -apple-system,system-ui,sans-serif;line-height:1.45">' +
    (url ? '' : '<p style="margin-top:0"><b>Il foglio è pronto.</b> Manca un passo: pubblicare lo script come app web.</p>' +
      '<ol style="padding-left:20px;margin:0 0 12px">' +
      '<li><a href="https://script.google.com/d/' + ScriptApp.getScriptId() + '/edit" target="_blank">Apri lo script</a> e premi <b>Esegui il deployment → Nuovo deployment</b> <span style="color:#777">(Deploy → New deployment)</span>.</li>' +
      '<li>Con l\'ingranaggio scegli <b>Applicazione web</b> <span style="color:#777">(Web app)</span>. Esegui come: <b>Me</b>. Utenti autorizzati ad accedere: <b>Chiunque</b> <span style="color:#777">(Anyone)</span>.</li>' +
      '<li>Premi <b>Esegui il deployment</b>, autorizza se richiesto e copia l\'URL dell\'app web.</li></ol>') +
    '<p style="margin-top:0">Incolla qui l\'<b>URL dell\'app web</b>: finisce con <code>/exec</code>' + (url ? '' : ' (lo ritrovi in Esegui il deployment → Gestisci deployment)') + '.</p>' +
    '<input id="u" style="width:100%;box-sizing:border-box;font:13px monospace;padding:6px" placeholder="https://script.google.com/macros/s/…/exec">' +
    '<p id="e" style="color:#c5221f;min-height:1.2em;margin:6px 0"></p>' +
    '<p style="margin:0 0 4px">Apri questo link su ogni telefono o computer di casa:</p>' +
    '<textarea id="l" readonly style="width:100%;box-sizing:border-box;height:84px;font:12px monospace" onclick="this.select()"></textarea>' +
    '<p><a id="a" target="_blank" style="visibility:hidden">Apri la libreria</a></p>' +
    '<p style="color:#777;margin-bottom:0">Il link contiene la chiave che permette di modificare il foglio: mandalo solo a chi vive in casa.</p></div>' +
    '<script>var D=' + data + ',saved=D.url,u=document.getElementById("u"),e=document.getElementById("e"),l=document.getElementById("l"),a=document.getElementById("a");' +
    'function b64(s){return btoa(unescape(encodeURIComponent(s))).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");}' +
    'function upd(){var v=u.value.trim(),ok=/^https:\\/\\/script\\.google\\.com\\/(a\\/macros\\/[^\\/]+\\/|macros\\/)s\\/[\\w-]+\\/exec$/.test(v);' +
    'e.textContent=v&&!ok?"Deve iniziare con https://script.google.com/ e finire con /exec (non /dev).":"";' +
    'var link=ok?D.app+"#config="+b64(JSON.stringify({u:v,t:D.token})):"";l.value=link;a.href=link||"#";a.style.visibility=ok?"visible":"hidden";' +
    'if(ok&&v!==saved){saved=v;try{google.script.run.saveWebAppUrl(v);}catch(x){}}}' +
    'u.value=D.url;u.oninput=upd;upd();</script>')
    .setWidth(500).setHeight(url ? 380 : 560);
  ui.showModalDialog(html, "Collega l'app");
}

function saveWebAppUrl(url) {
  if (/^https:\/\/script\.google\.com\/(a\/macros\/[^\/]+\/|macros\/)s\/[\w-]+\/exec$/.test(String(url))) {
    PropertiesService.getScriptProperties().setProperty('WEBAPP_URL', String(url));
  }
}

function ensureSheet_(ss, spec) {
  let sh = ss.getSheetByName(spec.name);
  const created = !sh;
  if (created) sh = ss.insertSheet(spec.name);
  const lastCol = Math.max(1, sh.getLastColumn());
  const header = sh.getLastRow() ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
  const have = header.map(norm_);
  let next = header.filter(function (h) { return h; }).length;
  spec.cols.forEach(function (c) {
    if (have.indexOf(norm_(c[1])) < 0) { next++; sh.getRange(1, next).setValue(c[1]); }
  });
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold');
  const map = colMap_(sh, spec);
  TEXT_COLS.forEach(function (label) {
    const c = spec.cols.filter(function (x) { return x[1] === label; })[0];
    if (c && map[c[0]] !== undefined) sh.getRange(2, map[c[0]] + 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('@');
  });
  // le categorie di partenza si scrivono solo quando il foglio nasce: chi le toglie non se le ritrova
  if (created && spec === SPEC.categories) DEFAULT_CATEGORIES.forEach(function (n) { sh.appendRow([n]); });
  return sh;
}

/* ---------------- web app ---------------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'ping') return json_({ok: true, version: VERSION});
    auth_(p.token);
    if (p.action === 'lookup') return json_({result: lookupIsbn_(isbn13_(p.isbn))});
    return json_(readAll_());
  } catch (err) {
    return json_({error: String(err && err.message || err)});
  }
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (x) { return json_({error: 'Richiesta non valida'}); }
  try {
    // link di sola lettura: con la chiave di condivisione si legge solo il catalogo, senza persone né prestiti
    if (body.action === 'publicData') { authRead_(body.token); return json_(readPublic_()); }
    auth_(body.token);
    // letture: la chiave viaggia nel corpo della richiesta, non nell'indirizzo
    if (body.action === 'data') return json_(readAll_());
    if (body.action === 'lookup') return json_({result: lookupIsbn_(isbn13_(body.isbn))});
    if (body.action === 'shareInfo') return json_(shareInfo_(body));
    if (body.action === 'resolveLink') return json_({url: resolveLink_(body.url)});
    const lock = LockService.getScriptLock();
    lock.waitLock(25000);
    try { return json_(dispatch_(body)); } finally { lock.releaseLock(); }
  } catch (err) {
    return json_({error: String(err && err.message || err)});
  }
}

function authRead_(token) {
  const want = PropertiesService.getScriptProperties().getProperty('READ_TOKEN');
  if (!want) throw new Error('La condivisione non è attiva: chiedi un link nuovo.');
  const got = String(token || '');
  let diff = got.length === want.length ? 0 : 1;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i % want.length);
  if (diff) throw new Error('Link di condivisione non più valido: chiedine uno nuovo.');
}

// chiave di condivisione (sola lettura) e nome della libreria; rotate:true la cambia, off:true la spegne
function shareInfo_(b) {
  const props = PropertiesService.getScriptProperties();
  if (b.name !== undefined) props.setProperty('LIBRARY_NAME', str_(b.name).slice(0, 80));
  if (b.off) { props.deleteProperty('READ_TOKEN'); return {r: '', name: props.getProperty('LIBRARY_NAME') || ''}; }
  if (b.rotate || !props.getProperty('READ_TOKEN')) props.setProperty('READ_TOKEN', newKey_());
  return {r: props.getProperty('READ_TOKEN'), name: props.getProperty('LIBRARY_NAME') || ''};
}

// Chi ha il link di sola lettura riceve solo i campi elencati qui; il proprietario può aggiungerne altri
// (colonne del solo foglio Libri) dall'app, con le impostazioni "pubblico.*".
const PUBLIC_BOOK = ['id', 'isbn', 'title', 'subtitle', 'author', 'publisher', 'year', 'pages', 'lang', 'subjects', 'series', 'seriesNo', 'shelf', 'copies', 'cover', 'added', 'categories'];

function readPublic_() {
  const ss = book_();
  const props = PropertiesService.getScriptProperties();
  const set = settings_(ss);
  const extra = list_(set['pubblico.colonne']).map(norm_);
  if (set['pubblico.note'] === 'si') extra.push(norm_('Note di lettura'));
  if (set['pubblico.voto'] === 'si') extra.push(norm_('Voto'));
  const out = {};
  const lent = {};
  if (set['pubblico.prestiti'] === 'si') table_(ss, SPEC.loans, true).rows.forEach(function (r) { if (!day_(r.obj.returned)) lent[str_(r.obj.bookId)] = true; });
  const wishes = set['pubblico.desideri'] === 'no' ? [] : table_(ss, SPEC.wishes, true).rows.map(function (r) {
    const w = toWish_(r.obj);
    return {id: w.id, isbn: w.isbn, title: w.title, author: w.author, publisher: w.publisher, year: w.year, cover: w.cover, wantedBy: w.wantedBy, added: w.added};
  });
  out.readOnly = true;
  out.name = props.getProperty('LIBRARY_NAME') || '';
  // i libri dati via e quelli che ci hanno prestato non sono «la nostra libreria»
  out.books = table_(ss, SPEC.books, true).rows.filter(function (r) { return !r.extra['Non più in casa'] && !r.extra['Prestato a noi da']; }).map(function (r) {
    const b = toBook_(r.obj), o = {x: {}};
    PUBLIC_BOOK.forEach(function (k) { o[k] = b[k]; });
    Object.keys(r.extra).forEach(function (h) { if (h === 'Formato' || extra.indexOf(norm_(h)) >= 0) o.x[h] = r.extra[h]; });
    if (lent[b.id]) o.lent = true;
    return o;
  });
  out.wishes = wishes;
  out.loans = []; out.members = [];
  out.categories = table_(ss, SPEC.categories).rows.map(function (r) { return str_(r.obj.name); }).filter(String);
  out.shelves = table_(ss, SPEC.shelves).rows.map(function (r) { return str_(r.obj.name); }).filter(String);
  out.version = VERSION;
  return out;
}

// i link corti di Amazon (quelli di «Condividi») dicono il libro solo dopo il rimando: si seguono solo quei domini
function resolveLink_(url) {
  url = String(url || '');
  if (!/^https:\/\/(amzn\.eu|amzn\.to|a\.co)\/[\w\/-]+$/.test(url)) throw new Error('Link non riconosciuto');
  const h = UrlFetchApp.fetch(url, {followRedirects: false, muteHttpExceptions: true}).getHeaders();
  const to = String(h.Location || h.location || '');
  return /^https:\/\/(www\.)?amazon\.[a-z.]+\//.test(to) ? to : '';
}

function auth_(token) {
  const want = PropertiesService.getScriptProperties().getProperty('WRITE_TOKEN');
  const got = String(token || '');
  // confronto a tempo costante
  let diff = want && got.length === want.length ? 0 : 1;
  for (let i = 0; i < got.length && want; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i % want.length);
  if (diff) throw new Error('Chiave non valida: ricollega l\'app con il link dal foglio.');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function dispatch_(b) {
  const ss = book_();
  // un foglio preparato prima delle categorie non ha ancora la colonna: la aggiungo alla prima modifica
  const libri = ss.getSheetByName(SPEC.books.name);
  if (!libri || colMap_(libri, SPEC.books).categories === undefined) ensureSheet_(ss, SPEC.books);
  switch (b.action) {
    case 'write': return write2_(ss, b.ops || []);
    case 'addBook': return addBook_(ss, b);
    case 'scanIsbn': return scanIsbn_(ss, b);
    case 'addCopy': return addCopy_(ss, b);
    case 'updateBook': return {book: updateBook_(ss, b.id, b.patch || {})};
    case 'deleteBook': return deleteBook_(ss, b.id);
    case 'setRead': return setRead_(ss, b);
    case 'lend': return lend_(ss, b);
    case 'returnLoan': return returnLoan_(ss, b);
    case 'addMember': return {members: addName_(ss, SPEC.members, b.name)};
    case 'removeMember': return {members: removeName_(ss, SPEC.members, b.name)};
    case 'addShelf': return {shelves: addName_(ss, SPEC.shelves, b.name)};
    case 'removeShelf': return {shelves: removeName_(ss, SPEC.shelves, b.name)};
    case 'addCategory': return {categories: addName_(ss, SPEC.categories, catName_(b.name))};
    case 'renameCategory': return changeCategory_(ss, str_(b.name), catName_(b.to));
    case 'removeCategory': return changeCategory_(ss, str_(b.name), '');
    case 'addWish': return addWish_(ss, b);
    case 'updateWish': return updateWish_(ss, b.id, b.patch || {});
    case 'deleteWish': return deleteWish_(ss, b.id);
    case 'wishToBook': return wishToBook_(ss, b);
    default: throw new Error('Azione sconosciuta: ' + b.action);
  }
}

/* ---------------- lettura ---------------- */

function book_() {
  // lo script è legato al foglio: anche come app web getActive() restituisce proprio quello
  const ss = SpreadsheetApp.getActive();
  if (!ss) throw new Error('Foglio non trovato: usa Libreria → Prepara il foglio.');
  return ss;
}

function readAll_() {
  const ss = book_();
  return {
    books: table_(ss, SPEC.books, true).rows.map(function (r) { return withExtra_(toBook_(r.obj), r); }),
    loans: table_(ss, SPEC.loans, true).rows.map(function (r) { return withExtra_(toLoan_(r.obj), r); }),
    settings: settings_(ss),
    tables: otherTables_(ss),
    sheetUrl: ss.getUrl(),
    members: table_(ss, SPEC.members).rows.map(function (r) { return str_(r.obj.name); }).filter(String),
    shelves: table_(ss, SPEC.shelves).rows.map(function (r) { return str_(r.obj.name); }).filter(String),
    wishes: table_(ss, SPEC.wishes, true).rows.map(function (r) { return toWish_(r.obj); }),
    categories: table_(ss, SPEC.categories).rows.map(function (r) { return str_(r.obj.name); }).filter(String),
    updatedAt: new Date().toISOString(),
    version: VERSION,
  };
}

function table_(ss, spec, withIds) {
  const sh = ss.getSheetByName(spec.name) || ensureSheet_(ss, spec);
  const values = sh.getDataRange().getValues();
  const map = colMap_(sh, spec, values[0]);
  const known = Object.keys(map).map(function (k) { return map[k]; });
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row.some(function (v) { return v !== '' && v !== null; })) continue;
    const obj = {};
    spec.cols.forEach(function (c) { obj[c[0]] = map[c[0]] === undefined ? '' : row[map[c[0]]]; });
    if (withIds && !str_(obj.id) && map.id !== undefined) {
      obj.id = newId_(spec === SPEC.loans ? 'P' : spec === SPEC.wishes ? 'D' : 'L');
      sh.getRange(i + 1, map.id + 1).setValue(obj.id);
    }
    // le colonne che questo script non conosce (aggiunte dall'app o a mano) si tengono con il loro nome
    const extra = {};
    values[0].forEach(function (h, j) { if (known.indexOf(j) < 0 && str_(h) && row[j] !== '') extra[str_(h)] = str_(row[j]); });
    rows.push({n: i + 1, obj: obj, extra: extra});
  }
  return {sh: sh, map: map, rows: rows, width: values[0].length};
}

function withExtra_(obj, r) { obj.x = r.extra; return obj; }

function settings_(ss) {
  const out = {};
  if (!ss.getSheetByName(SPEC.settings.name)) return out;
  table_(ss, SPEC.settings).rows.forEach(function (r) { if (str_(r.obj.name)) out[str_(r.obj.name)] = str_(r.obj.value); });
  return out;
}

// i fogli che questo script non conosce (quelli che potranno creare le funzioni future)
function otherTables_(ss) {
  const mine = Object.keys(SPEC).map(function (k) { return SPEC[k].name; });
  const out = {};
  ss.getSheets().forEach(function (sh) {
    if (mine.indexOf(sh.getName()) >= 0 || sh.getLastRow() < 2) return;
    const v = sh.getDataRange().getValues();
    if (norm_(v[0][0]) !== 'id') return; // solo i fogli creati dall'app, non quelli che hai fatto a mano
    out[sh.getName()] = v.slice(1).map(function (row) {
      const o = {}; v[0].forEach(function (h, j) { if (str_(h)) o[str_(h)] = str_(row[j]); }); return o;
    });
  });
  return out;
}

/* ---------------- scrittura generica ---------------- */

/*
 * ops: [{table: 'Libri', op: 'set' | 'add' | 'del', key: 'ID', id: '…', values: {'Voto': 4}}]
 * Le colonne si indicano con il loro nome nel foglio. "set" con upsert:true aggiunge la riga se non c'è.
 */
function write2_(ss, ops) {
  if (!Array.isArray(ops) || !ops.length || ops.length > 100) throw new Error('Richiesta non valida');
  ops.forEach(function (o) {
    const name = str_(o.table);
    if (!name || name.length > 40 || /[\[\]*?:\/\\]/.test(name)) throw new Error('Foglio non valido');
    const key = str_(o.key) || 'ID';
    const values = o.values || {};
    let sh = ss.getSheetByName(name);
    if (!sh) {
      if (o.op === 'del') return;
      sh = ss.insertSheet(name);
      sh.getRange(1, 1).setValue(key).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    let header = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(norm_);
    const col = function (label) {
      let i = header.indexOf(norm_(label));
      if (i < 0) {
        i = header.length === 1 && !header[0] ? 0 : header.length;
        if (i + 1 > sh.getMaxColumns()) sh.insertColumnAfter(sh.getMaxColumns());
        sh.getRange(1, i + 1).setValue(safe_(str_(label).slice(0, 60))).setFontWeight('bold');
        header[i] = norm_(label);
      }
      return i;
    };
    const put = function (n) {
      Object.keys(values).forEach(function (label) {
        if (norm_(label) === norm_(key) && o.op === 'set') return;
        const v = values[label];
        const cell = sh.getRange(n, col(label) + 1);
        if (typeof v === 'number') cell.setValue(v);
        else cell.setNumberFormat('@').setValue(safe_(String(v === null || v === undefined ? '' : v).slice(0, 5000)));
      });
    };
    const k = col(key);
    const data = sh.getDataRange().getValues();
    let n = 0;
    for (let i = 1; i < data.length && !n; i++) if (str_(data[i][k]) === str_(o.id)) n = i + 1;
    if (o.op === 'del') { if (n && str_(o.id)) sh.deleteRow(n); return; }
    // un «add» ripetuto (la risposta si era persa) aggiorna la stessa riga invece di duplicarla
    if (o.op !== 'del' && n && str_(o.id)) return put(n);
    if (o.op !== 'add' && !o.upsert) throw new Error('Riga non trovata: aggiorna la pagina.');
    n = sh.getLastRow() + 1;
    if (n > sh.getMaxRows()) sh.insertRowAfter(sh.getMaxRows());
    sh.getRange(n, k + 1).setNumberFormat('@').setValue(safe_(str_(o.id) || newId_('X')));
    put(n);
  });
  return {ok: true};
}

/* ---------------- promemoria dei prestiti ---------------- */

const REMINDER_MAX = 3; // oltre tre email per lo stesso prestito non si insiste

function ensureReminderTrigger_() {
  const there = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sendReminders'; });
  if (!there) ScriptApp.newTrigger('sendReminders').timeBased().everyDays(1).atHour(10).create();
}

// Parte ogni mattina. Non manda niente se i promemoria non sono stati accesi dall'app.
function sendReminders() {
  const ss = book_();
  const set = settings_(ss);
  if (set['promemoria'] !== 'si') return;
  const every = Math.max(3, parseInt(set['promemoria.giorni'], 10) || 30);
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const t = table_(ss, SPEC.loans, true);
    const today = today_();
    const days = function (from) { return Math.round((Date.parse(today) - Date.parse(from)) / 864e5); };
    const library = PropertiesService.getScriptProperties().getProperty('LIBRARY_NAME') || '';
    t.rows.forEach(function (r) {
      const email = str_(r.extra['Email']);
      if (day_(r.obj.returned) || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return;
      const due = day_(r.obj.due), date = day_(r.obj.date), last = day_(r.extra['Ultimo promemoria']);
      const sent = num_(r.extra['Promemoria inviati']);
      if (sent >= REMINDER_MAX) return;
      // il primo: il giorno dopo la data di rientro (o dopo N giorni, se non c'è); poi ogni N giorni
      const now = last ? days(last) >= every : due ? days(due) >= 1 : date && days(date) >= every;
      if (!now || MailApp.getRemainingDailyQuota() < 1) return;
      const who = str_(r.obj.lentBy) || 'chi te l\'ha prestato';
      MailApp.sendEmail({
        to: email,
        name: library || 'Libreria di casa',
        subject: 'Un libro da restituire: ' + str_(r.obj.title).slice(0, 80),
        body: 'Ciao ' + str_(r.obj.borrowedBy) + ',\n\nun promemoria: hai ancora «' + str_(r.obj.title) + '», preso in prestito' +
          (date ? ' il ' + date.split('-').reverse().join('/') : '') + ' da ' + who + '.' +
          (due ? '\nDoveva tornare il ' + due.split('-').reverse().join('/') + '.' : '') +
          '\n\nQuando puoi, riportalo. Grazie!\n\nQuesta email è partita da sola dalla libreria di casa; per rispondere, scrivi pure qui.',
      });
      write2_(ss, [{table: SPEC.loans.name, op: 'set', id: str_(r.obj.id), values: {'Ultimo promemoria': today, 'Promemoria inviati': sent + 1}}]);
    });
  } finally { lock.releaseLock(); }
}

function colMap_(sh, spec, headerRow) {
  const header = headerRow || sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
  const norm = header.map(norm_);
  const map = {};
  spec.cols.forEach(function (c) { const i = norm.indexOf(norm_(c[1])); if (i >= 0) map[c[0]] = i; });
  return map;
}

function toBook_(o) {
  return {
    id: str_(o.id), isbn: str_(o.isbn).replace(/[^0-9X]/gi, ''), title: str_(o.title), subtitle: str_(o.subtitle), author: str_(o.author),
    publisher: str_(o.publisher), year: str_(o.year), pages: num_(o.pages), lang: str_(o.lang), subjects: str_(o.subjects),
    series: str_(o.series), seriesNo: str_(o.seriesNo), shelf: str_(o.shelf), copies: num_(o.copies) || 1, heldBy: str_(o.heldBy),
    readBy: str_(o.readBy).split(/\s*[,;]\s*/).filter(String), notes: str_(o.notes), cover: str_(o.cover), added: day_(o.added), categories: list_(o.categories),
  };
}

function toWish_(o) {
  return {id: str_(o.id), isbn: str_(o.isbn).replace(/[^0-9X]/gi, ''), title: str_(o.title), author: str_(o.author), publisher: str_(o.publisher),
    year: str_(o.year), cover: str_(o.cover), wantedBy: str_(o.wantedBy), notes: str_(o.notes), added: day_(o.added)};
}

function toLoan_(o) {
  return {id: str_(o.id), bookId: str_(o.bookId), title: str_(o.title), lentBy: str_(o.lentBy), borrowedBy: str_(o.borrowedBy),
    date: day_(o.date), due: day_(o.due), returned: day_(o.returned), notes: str_(o.notes)};
}

/* ---------------- desideri ---------------- */

const WISH_FIELDS = ['isbn', 'title', 'author', 'publisher', 'year', 'cover', 'wantedBy', 'notes'];

function cleanWish_(fields) {
  const o = {};
  WISH_FIELDS.forEach(function (k) {
    if (fields[k] === undefined) return;
    let v = String(fields[k] === null ? '' : fields[k]).trim().slice(0, 500);
    if (k === 'isbn') v = isbn13_(v) || v.replace(/[^0-9X]/gi, '');
    if (k === 'cover' && v && !/^https:\/\//.test(v)) v = '';
    o[k] = v;
  });
  return o;
}

function findWish_(t, id) {
  const r = t.rows.filter(function (x) { return str_(x.obj.id) === String(id); })[0];
  if (!r) throw new Error('Desiderio non trovato: aggiorna la pagina.');
  return r;
}

function addWish_(ss, b) {
  const f = cleanWish_(b.wish || {});
  const t = table_(ss, SPEC.wishes, true);
  if (f.isbn) {
    const dup = t.rows.filter(function (r) { return isbn13_(r.obj.isbn) === f.isbn; })[0];
    if (dup) return {status: 'duplicate', wish: toWish_(dup.obj)};
    const owned = table_(ss, SPEC.books, true).rows.filter(function (r) { return isbn13_(r.obj.isbn) === f.isbn; });
    if (owned.length && !b.force) return {status: 'owned', books: owned.map(function (r) { return toBook_(r.obj); })};
    if (!f.title) {
      const m = lookupIsbn_(f.isbn);
      if (!m) return {status: 'notfound', isbn: f.isbn};
      ['title', 'author', 'publisher', 'year', 'cover'].forEach(function (k) { if (!f[k] && m[k]) f[k] = str_(m[k]); });
    }
  }
  if (!f.title) throw new Error('Serve almeno il titolo.');
  const obj = Object.assign({}, f, {id: newId_('D'), added: today_()});
  append_(t, SPEC.wishes, obj);
  return {status: 'added', wish: toWish_(obj)};
}

function updateWish_(ss, id, patch) {
  const t = table_(ss, SPEC.wishes, true);
  const r = findWish_(t, id);
  const f = cleanWish_(patch);
  write_(t, r.n, f);
  return {wish: toWish_(Object.assign({}, r.obj, f))};
}

function deleteWish_(ss, id) {
  const t = table_(ss, SPEC.wishes, true);
  const r = findWish_(t, id);
  t.sh.deleteRow(r.n);
  return {ok: true, removedWishes: [String(id)]};
}

// toglie dai desideri i libri appena entrati in libreria
function dropWishes_(ss, isbn) {
  isbn = isbn13_(isbn);
  if (!isbn || !ss.getSheetByName(SPEC.wishes.name)) return [];
  const t = table_(ss, SPEC.wishes, true);
  const hit = t.rows.filter(function (r) { return isbn13_(r.obj.isbn) === isbn; });
  hit.slice().reverse().forEach(function (r) { t.sh.deleteRow(r.n); });
  return hit.map(function (r) { return str_(r.obj.id); });
}

// «L'ho preso»: il desiderio diventa un libro della libreria
function wishToBook_(ss, b) {
  const t = table_(ss, SPEC.wishes, true);
  const w = toWish_(findWish_(t, b.id).obj);
  const book = {isbn: w.isbn, title: w.title, author: w.author, publisher: w.publisher, year: w.year, cover: w.cover, shelf: str_(b.shelf)};
  if (w.isbn) {
    const m = lookupIsbn_(w.isbn);
    if (m) Object.keys(m).forEach(function (k) { if (!book[k] && EDITABLE.indexOf(k) >= 0) book[k] = m[k]; });
  }
  const r = addBook_(ss, {book: book});
  const left = table_(ss, SPEC.wishes, true).rows.filter(function (x) { return str_(x.obj.id) === w.id; })[0];
  if (left) table_(ss, SPEC.wishes, true).sh.deleteRow(left.n);
  r.removedWishes = (r.removedWishes || []).concat(left ? [w.id] : []);
  return r;
}

/* ---------------- scrittura ---------------- */

function fromBook_(b) {
  const o = {};
  SPEC.books.cols.forEach(function (c) { if (b[c[0]] !== undefined) o[c[0]] = b[c[0]]; });
  if (Array.isArray(o.readBy)) o.readBy = o.readBy.join(', ');
  if (Array.isArray(o.categories)) o.categories = o.categories.join(', ');
  return o;
}

// un testo che inizia con = + - @ verrebbe letto da Sheets come formula: l'apostrofo lo tiene testo (e non si vede)
function safe_(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function append_(t, spec, obj) {
  const row = new Array(Math.max(t.width, 1)).fill('');
  Object.keys(obj).forEach(function (k) { if (t.map[k] !== undefined) row[t.map[k]] = obj[k] === null ? '' : safe_(obj[k]); });
  t.sh.appendRow(row);
  const n = t.sh.getLastRow();
  if (t.map.isbn !== undefined && obj.isbn) t.sh.getRange(n, t.map.isbn + 1).setNumberFormat('@').setValue(obj.isbn);
  return n;
}

function write_(t, rowNum, patch) {
  Object.keys(patch).forEach(function (k) {
    if (t.map[k] === undefined) return;
    const cell = t.sh.getRange(rowNum, t.map[k] + 1);
    if (k === 'isbn' || k === 'id') cell.setNumberFormat('@');
    cell.setValue(patch[k] === null || patch[k] === undefined ? '' : safe_(patch[k]));
  });
}

function findBook_(t, id) {
  const r = t.rows.filter(function (x) { return str_(x.obj.id) === String(id); })[0];
  if (!r) throw new Error('Libro non trovato (forse è stato modificato da un altro dispositivo): aggiorna la pagina.');
  return r;
}

const EDITABLE = ['isbn', 'title', 'subtitle', 'author', 'publisher', 'year', 'pages', 'lang', 'subjects', 'series', 'seriesNo',
  'shelf', 'copies', 'heldBy', 'readBy', 'notes', 'cover', 'categories'];

function clean_(fields) {
  const o = {};
  EDITABLE.forEach(function (k) {
    if (fields[k] === undefined) return;
    let v = fields[k];
    if (k === 'readBy') v = (Array.isArray(v) ? v : String(v).split(',')).map(str_).filter(String).join(', ');
    else if (k === 'categories') v = list_(Array.isArray(v) ? v.map(catName_) : v).join(', ');
    else if (k === 'copies') v = Math.max(1, Math.min(99, parseInt(v, 10) || 1));
    else if (k === 'pages') v = parseInt(v, 10) || '';
    else if (k === 'isbn') v = isbn13_(v) || String(v).replace(/[^0-9X]/gi, '');
    else v = String(v === null ? '' : v).trim().slice(0, 500);
    o[k] = v;
  });
  return o;
}

function addBook_(ss, b) {
  const t = table_(ss, SPEC.books, true);
  const f = clean_(b.book || {});
  if (f.isbn && !f.title) { const m = lookupIsbn_(f.isbn); if (m) Object.keys(m).forEach(function (k) { if (!f[k] && EDITABLE.indexOf(k) >= 0) f[k] = m[k]; }); }
  if (!f.title) throw new Error('Serve almeno il titolo.');
  if (f.isbn) {
    const same = t.rows.filter(function (r) { return isbn13_(r.obj.isbn) === f.isbn && str_(r.obj.shelf) === (f.shelf || ''); })[0];
    if (same) {
      const patch = {copies: (num_(same.obj.copies) || 1) + 1};
      if (f.categories) patch.categories = list_(str_(same.obj.categories) + ',' + f.categories).join(', ');
      write_(t, same.n, patch);
      return {book: toBook_(Object.assign({}, same.obj, patch)), bumped: true};
    }
  }
  const obj = Object.assign({copies: 1}, f, {id: newId_('L'), added: today_()});
  append_(t, SPEC.books, fromBook_(obj));
  return {book: toBook_(obj), removedWishes: dropWishes_(ss, f.isbn)};
}

function scanIsbn_(ss, b) {
  const isbn = isbn13_(b.isbn);
  if (!isbn) throw new Error('ISBN non valido.');
  const t = table_(ss, SPEC.books, true);
  const existing = t.rows.filter(function (r) { return isbn13_(r.obj.isbn) === isbn; }).map(function (r) { return toBook_(r.obj); });
  if (existing.length && !b.force) return {status: 'duplicate', isbn: isbn, books: existing};
  const m = lookupIsbn_(isbn);
  if (!m) return {status: 'notfound', isbn: isbn};
  const f = clean_(Object.assign({}, m, {categories: b.categories || []}));
  const obj = Object.assign({copies: 1}, f, {isbn: isbn, shelf: str_(b.shelf), id: newId_('L'), added: today_()});
  append_(t, SPEC.books, fromBook_(obj));
  return {status: 'added', book: toBook_(obj), removedWishes: dropWishes_(ss, isbn)};
}

function addCopy_(ss, b) {
  const t = table_(ss, SPEC.books, true);
  const src = findBook_(t, b.id).obj, shelf = str_(b.shelf);
  const same = t.rows.filter(function (r) {
    if (str_(r.obj.shelf) !== shelf) return false;
    return src.isbn ? isbn13_(r.obj.isbn) === isbn13_(src.isbn) : str_(r.obj.id) === str_(src.id);
  })[0];
  if (same) {
    const copies = (num_(same.obj.copies) || 1) + 1;
    write_(t, same.n, {copies: copies});
    return {book: toBook_(Object.assign({}, same.obj, {copies: copies}))};
  }
  const obj = Object.assign({}, toBook_(src), {id: newId_('L'), shelf: shelf, copies: 1, heldBy: '', readBy: [], added: today_()});
  append_(t, SPEC.books, fromBook_(obj));
  return {book: toBook_(fromBook_(obj))};
}

function updateBook_(ss, id, patch) {
  const t = table_(ss, SPEC.books, true);
  const r = findBook_(t, id);
  const f = clean_(patch);
  write_(t, r.n, f);
  return toBook_(Object.assign({}, r.obj, f));
}

function deleteBook_(ss, id) {
  const t = table_(ss, SPEC.books, true);
  const r = findBook_(t, id);
  const loans = table_(ss, SPEC.loans, true);
  if (loans.rows.some(function (l) { return str_(l.obj.bookId) === String(id) && !day_(l.obj.returned); })) throw new Error('Il libro è in prestito: segna prima la restituzione.');
  t.sh.deleteRow(r.n);
  return {ok: true, id: id};
}

function setRead_(ss, b) {
  const t = table_(ss, SPEC.books, true);
  const r = findBook_(t, b.id);
  const who = str_(b.member);
  let list = str_(r.obj.readBy).split(/\s*[,;]\s*/).filter(String).filter(function (x) { return x !== who; });
  if (b.read) list.push(who);
  const members = table_(ss, SPEC.members).rows.map(function (x) { return str_(x.obj.name); });
  list.sort(function (a, c) { return members.indexOf(a) - members.indexOf(c); });
  write_(t, r.n, {readBy: list.join(', ')});
  return {book: toBook_(Object.assign({}, r.obj, {readBy: list.join(', ')}))};
}

function lend_(ss, b) {
  const books = table_(ss, SPEC.books, true);
  const r = findBook_(books, b.id);
  const loans = table_(ss, SPEC.loans, true);
  if (loans.rows.some(function (l) { return str_(l.obj.bookId) === String(b.id) && !day_(l.obj.returned); })) throw new Error('Questo libro risulta già in prestito.');
  if (!str_(b.borrowedBy)) throw new Error('Scrivi a chi lo presti.');
  const loan = {id: newId_('P'), bookId: str_(b.id), title: str_(r.obj.title), lentBy: str_(b.lentBy), borrowedBy: str_(b.borrowedBy),
    date: today_(), due: day_(b.due), returned: '', notes: str_(b.notes)};
  append_(loans, SPEC.loans, loan);
  write_(books, r.n, {heldBy: ''});
  return {loan: toLoan_(loan), book: toBook_(Object.assign({}, r.obj, {heldBy: ''}))};
}

function returnLoan_(ss, b) {
  const loans = table_(ss, SPEC.loans, true);
  const l = loans.rows.filter(function (x) { return str_(x.obj.id) === String(b.loanId); })[0];
  if (!l) throw new Error('Prestito non trovato: aggiorna la pagina.');
  write_(loans, l.n, {returned: today_()});
  let book = null;
  const books = table_(ss, SPEC.books, true);
  const r = books.rows.filter(function (x) { return str_(x.obj.id) === str_(l.obj.bookId); })[0];
  if (r) {
    const patch = {};
    if (b.shelf !== undefined && str_(b.shelf) !== str_(r.obj.shelf)) patch.shelf = str_(b.shelf);
    write_(books, r.n, patch);
    book = toBook_(Object.assign({}, r.obj, patch));
  } else if (b.shelf !== undefined) {
    const obj = {id: newId_('L'), title: str_(l.obj.title), shelf: str_(b.shelf), copies: 1, added: today_()};
    append_(books, SPEC.books, obj);
    book = toBook_(obj);
    write_(loans, l.n, {bookId: obj.id});
  }
  return {loan: toLoan_(Object.assign({}, l.obj, {returned: today_()}, book ? {bookId: book.id} : {})), book: book};
}

// elenco senza doppioni da un testo separato da virgole (o da un array)
function list_(v) {
  return str_(v).split(/\s*[,;]\s*/).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
}
// le virgole separano le categorie nella cella, quindi non possono stare nel nome
function catName_(v) { return str_(v).replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }

// rinomina (to pieno) o rimuove (to vuoto) una categoria, nell'elenco e su tutti i libri
function changeCategory_(ss, from, to) {
  const c = table_(ss, SPEC.categories);
  const hasTo = c.rows.some(function (r) { return str_(r.obj.name) === to; });
  c.rows.slice().reverse().forEach(function (r) {
    if (str_(r.obj.name) !== from || from === to) return;
    if (to && !hasTo) write_(c, r.n, {name: to}); else c.sh.deleteRow(r.n);
  });
  const t = table_(ss, SPEC.books, true);
  const changed = [];
  t.rows.forEach(function (r) {
    const have = list_(r.obj.categories);
    if (have.indexOf(from) < 0) return;
    const next = list_(have.map(function (x) { return x === from ? to : x; }).join(',')).join(', ');
    write_(t, r.n, {categories: next});
    changed.push(toBook_(Object.assign({}, r.obj, {categories: next})));
  });
  return {categories: table_(ss, SPEC.categories).rows.map(function (r) { return str_(r.obj.name); }).filter(String), books: changed};
}

function addName_(ss, spec, name) {
  name = str_(name).slice(0, 60);
  const t = table_(ss, spec);
  const names = t.rows.map(function (r) { return str_(r.obj.name); });
  if (name && names.indexOf(name) < 0) { append_(t, spec, {name: name}); names.push(name); }
  return names;
}

function removeName_(ss, spec, name) {
  const t = table_(ss, spec);
  const r = t.rows.filter(function (x) { return str_(x.obj.name) === str_(name); })[0];
  if (r) t.sh.deleteRow(r.n);
  return t.rows.map(function (x) { return str_(x.obj.name); }).filter(function (x) { return x !== str_(name); });
}

/* ---------------- ricerca ISBN: SBN, Open Library e Google Books in parallelo ---------------- */
// Le copertine le cerca l'app nel browser (immagini di Open Library, Amazon, Google Books):
// qui si usano solo quelle che i cataloghi indicano già, così la ricerca non resta appesa a un sito lento.

function lookupIsbn_(isbn) {
  if (!isbn) return null;
  const cache = CacheService.getScriptCache();
  const hit = cache.get('isbn4:' + isbn);
  if (hit) return JSON.parse(hit) || null;
  const key = PropertiesService.getScriptProperties().getProperty('GOOGLE_BOOKS_API_KEY');
  const urls = [
    'https://opac.sbn.it/opacmobilegw/search.json?isbn=' + isbn,
    'https://openlibrary.org/api/books?bibkeys=ISBN:' + isbn + '&format=json&jscmd=data',
    'https://www.googleapis.com/books/v1/volumes?q=isbn:' + isbn + (key ? '&key=' + encodeURIComponent(key) : ''),
  ];
  const t0 = Date.now();
  let data;
  try {
    data = UrlFetchApp.fetchAll(urls.map(function (u) { return {url: u, muteHttpExceptions: true, headers: {Accept: 'application/json'}}; }))
      .map(function (r) { try { return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : null; } catch (e) { return null; } });
  } catch (e) {
    console.warn('Richieste in parallelo fallite (' + e + '), riprovo una alla volta');
    data = urls.map(fetchJson_);
  }
  console.log('Ricerca ' + isbn + ': ' + (Date.now() - t0) + ' ms');
  let meta = sbn_(data[0]);
  const ol = openLibrary_(data[1], isbn), g = googleBooks_(data[2], isbn);
  [ol, g].forEach(function (src) {
    if (!src) return;
    if (!meta) { meta = src; return; }
    Object.keys(src).forEach(function (k) { if (!meta[k] && src[k]) meta[k] = src[k]; });
  });
  if (!meta || !meta.title) { cache.put('isbn4:' + isbn, 'null', 3600); return null; }
  if (!meta.lang) meta.lang = langFromIsbn_(isbn);
  meta.cover = (ol && ol.cover) || (g && g.cover) || '';
  meta.isbn = isbn;
  cache.put('isbn4:' + isbn, JSON.stringify(meta), 21600);
  return meta;
}

function fetchJson_(url) {
  try {
    const r = UrlFetchApp.fetch(url, {muteHttpExceptions: true, headers: {Accept: 'application/json'}});
    if (r.getResponseCode() !== 200) return null;
    return JSON.parse(r.getContentText());
  } catch (e) { return null; }
}

function sbn_(d) {
  const recs = d && d.briefRecords;
  if (!recs || !recs.length) return null;
  const best = recs.filter(function (r) { return r.autorePrincipale && r.titolo; })[0] || recs[0];
  // SBN scrive gli articoli elisi con uno spazio ("L' ombra"): lo togliamo
  const full = String(best.titolo || '').replace(/^['"]+/, '').replace(/\s+/g, ' ').replace(/(^|[\s(])([A-Za-zÀ-ÿ]{1,5})['’] (?=[A-Za-zÀ-ÿ])/g, "$1$2'").trim();
  if (!full) return null;
  const parts = full.split(' / ');
  let title = parts[0].trim(), subtitle = '';
  const colon = title.indexOf(' : ');
  if (colon > 0) { subtitle = title.slice(colon + 3).trim(); title = title.slice(0, colon).trim(); }
  const resp = (parts[1] || '').split(';')[0].trim();
  const years = recs.map(function (r) { const m = String(r.pubblicazione || '').match(/\b(1[5-9]\d\d|20\d\d)\b/); return m ? +m[1] : 0; }).filter(Boolean);
  const pub = String(best.pubblicazione || '');
  const k = pub.indexOf(':');
  const publisher = k >= 0 ? pub.slice(k + 1).split(',')[0].replace(/[\[\]]/g, '').trim() : '';
  let lang = '', subjects = [];
  (d.facetRecords || []).forEach(function (f) {
    if (f.facetName === 'lingua' && f.facetValues && f.facetValues[0]) lang = langName_(f.facetValues[0][0]);
    if (f.facetName === 'soggettof' && f.facetValues) subjects = f.facetValues.map(function (v) { return str_(v[0]); }).filter(String).slice(0, 6);
  });
  return {
    title: cap_(title), subtitle: subtitle, author: best.autorePrincipale ? flipNames_(best.autorePrincipale) : resp,
    publisher: publisher, year: years.length ? String(Math.min.apply(null, years)) : '', lang: lang,
    subjects: subjects.map(cap_).join(', '),
  };
}

function openLibrary_(d, isbn) {
  const o = d && d['ISBN:' + isbn];
  if (!o || !o.title) return null;
  return {
    title: str_(o.title), subtitle: str_(o.subtitle), author: (o.authors || []).map(function (a) { return str_(a.name); }).filter(String).join(', '),
    publisher: o.publishers && o.publishers[0] ? str_(o.publishers[0].name) : '', year: (String(o.publish_date || '').match(/\d{4}/) || [''])[0],
    pages: o.number_of_pages || '', subjects: (o.subjects || []).slice(0, 5).map(function (s) { return str_(s.name); }).join(', '),
    cover: o.cover && o.cover.large ? String(o.cover.large).replace('http://', 'https://') : '',
  };
}

function googleBooks_(d, isbn) {
  const v = d && d.items && d.items[0] && d.items[0].volumeInfo;
  if (!v || !v.title) return null;
  const ids = (v.industryIdentifiers || []).map(function (x) { return isbn13_(x.identifier); });
  if (ids.length && ids.indexOf(isbn) < 0) return null;
  const th = v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail);
  return {
    title: str_(v.title), subtitle: str_(v.subtitle), author: (v.authors || []).join(', '), publisher: str_(v.publisher),
    year: (String(v.publishedDate || '').match(/\d{4}/) || [''])[0], pages: v.pageCount || '', lang: langName_(v.language),
    cover: th ? String(th).replace('http://', 'https://').replace('&edge=curl', '') : '',
  };
}

/* ---------------- utilità ---------------- */

function str_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v).trim();
}
function num_(v) { const n = parseInt(v, 10); return isFinite(n) && n > 0 ? n : 0; }
function norm_(s) { return String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim(); }
function newId_(prefix) { return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 9); }
function today_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function day_(v) {
  if (!v) return '';
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}
function cap_(s) { s = str_(s); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function flipNames_(raw) {
  return String(raw).split(';').map(function (p) {
    p = p.trim(); const i = p.indexOf(',');
    return i > 0 ? (p.slice(i + 1).trim() + ' ' + p.slice(0, i).trim()).trim() : p;
  }).filter(String).join(', ');
}
function langName_(v) {
  const k = String(v || '').toLowerCase().trim();
  const m = {ita: 'Italiano', it: 'Italiano', italiano: 'Italiano', eng: 'Inglese', en: 'Inglese', inglese: 'Inglese', fre: 'Francese', fra: 'Francese', fr: 'Francese', francese: 'Francese',
    ger: 'Tedesco', deu: 'Tedesco', de: 'Tedesco', tedesco: 'Tedesco', spa: 'Spagnolo', es: 'Spagnolo', spagnolo: 'Spagnolo', lat: 'Latino', la: 'Latino', latino: 'Latino'};
  return m[k] || cap_(k);
}
function langFromIsbn_(isbn) {
  if (/^97888|^97912/.test(isbn)) return 'Italiano';
  if (/^978[01]/.test(isbn)) return 'Inglese';
  if (/^9782/.test(isbn)) return 'Francese';
  if (/^9783/.test(isbn)) return 'Tedesco';
  if (/^97884/.test(isbn)) return 'Spagnolo';
  return '';
}
function isbn13_(raw) {
  const d = String(raw || '').toUpperCase().replace(/[^0-9X]/g, '');
  if (d.length === 13 && /^97[89]\d{10}$/.test(d)) {
    let s = 0; for (let i = 0; i < 12; i++) s += +d[i] * (i % 2 ? 3 : 1);
    return (10 - s % 10) % 10 === +d[12] ? d : '';
  }
  if (d.length === 10 && /^\d{9}[\dX]$/.test(d)) {
    let s = 0; for (let i = 0; i < 10; i++) s += (d[i] === 'X' ? 10 : +d[i]) * (10 - i);
    if (s % 11) return '';
    const c = '978' + d.slice(0, 9); let u = 0; for (let i = 0; i < 12; i++) u += +c[i] * (i % 2 ? 3 : 1);
    return c + (10 - u % 10) % 10;
  }
  return '';
}
