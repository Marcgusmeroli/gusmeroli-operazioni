/* Collega la pagina dell'operazione all'archivio online (Supabase).
   Offre alla pagina la stessa interfaccia che aveva dentro Claude (window.claude.use),
   così index.html resta identico: qui cambiano solo accesso, dati in diretta e allegati. */
(function(){
'use strict';

var cfg = window.GUSMEROLI_CONFIG || {};
var SECCHIO = 'allegati';
var risolvi, pronto = new Promise(function(r){ risolvi = r; });
window.claude = { use: function(nome){ return pronto.then(function(api){ return api[nome] || null; }); } };

var sb = null, utente = null, accessi = [], op = null, ruolo = null;
var cache = {}, urls = {}, caricato = false, primaIscrizione = true;
var ascColl = {}, ascDoc = [];

/* ---------- schermata di accesso ---------- */
function el(tag, attrs){
  var e = document.createElement(tag), k;
  for (k in (attrs || {})) {
    if (attrs[k] == null || attrs[k] === false) continue;
    if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
  }
  Array.prototype.slice.call(arguments, 2).forEach(function(c){
    if (c == null || c === false) return;
    e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  });
  return e;
}
var stile = el('style', {},
  '#accesso{position:fixed;inset:0;z-index:50;background:var(--band);color:var(--on-band);display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto}' +
  '#accesso .box{width:min(400px,100%);display:flex;flex-direction:column;gap:18px}' +
  '#accesso img{height:20px;width:auto;align-self:flex-start}' +
  '#accesso h1{font-family:var(--serif);font-weight:400;font-size:34px;line-height:1.1;margin:8px 0 0}' +
  '#accesso p{margin:0;color:var(--on-band-2);font-size:14px;line-height:1.5}' +
  '#accesso img{filter:var(--logo)}' +
  '#accesso form{display:flex;flex-direction:column;gap:12px}' +
  '#accesso label{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--on-band-2);display:flex;flex-direction:column;gap:6px}' +
  '#accesso input{font:inherit;font-size:16px;letter-spacing:0;text-transform:none;padding:11px 12px;border:1px solid var(--band-line);background:transparent;color:var(--on-band);border-radius:2px}' +
  '#accesso button{font:inherit;padding:12px 16px;border:1px solid var(--gold-fill);background:var(--gold-fill);color:#141210;cursor:pointer;border-radius:2px}' +
  '#accesso button.piano{background:transparent;color:var(--on-band);border-color:var(--band-line)}' +
  '#accesso button[disabled]{opacity:.6;cursor:default}' +
  '#accesso .msg{min-height:1.4em;color:var(--crit)}' +
  '.chi{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--on-band-2);flex-wrap:wrap}' +
  '.chi select,.chi button{font:inherit;font-size:12px;background:transparent;color:var(--on-band);border:1px solid var(--band-line);padding:4px 8px;border-radius:2px;cursor:pointer}' +
  '.chi select option{color:#1F1C19}' +
  '#accesso.largo{align-items:flex-start}#accesso.largo .box{width:min(760px,100%);padding-block:24px}' +
  '#accesso .ops{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}' +
  '#accesso .op-carta{display:flex;flex-direction:column;background:#F4EFE6;border-radius:12px;overflow:hidden}' +
  '#accesso .op-carta.soc{background:#1C1915;border:1px solid var(--gold-fill)}' +
  '#accesso .op-carta .op-apri{display:flex;flex-direction:column;gap:6px;text-align:left;background:none;border:0;color:#141414;padding:18px;border-radius:0;flex:1}' +
  '#accesso .op-carta.soc .op-apri{color:var(--on-band)}' +
  '#accesso .op-luogo{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#7D6337}' +
  '#accesso .op-carta.soc .op-luogo{color:var(--gold-fill)}' +
  '#accesso .op-nome{font-family:var(--serif);font-size:26px;line-height:1.1}' +
  '#accesso .op-riga{font-size:13px;opacity:.75}' +
  '#accesso button.op-link{background:none;border:0;border-top:1px solid rgba(20,20,20,.12);color:#7D6337;font-size:13px;text-align:left;padding:10px 18px;border-radius:0;text-decoration:underline}' +
  '#accesso .acc-lista{display:flex;flex-direction:column}' +
  '#accesso .acc-riga{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--band-line);font-size:14px}' +
  '#accesso .acc-riga small{color:var(--on-band-2)}' +
  '#accesso .acc-riga button.op-link{border:0;padding:0;color:var(--gold-fill);width:auto}' +
  'footer .esci{font:inherit;background:none;border:0;padding:0;color:var(--ink2);text-decoration:underline;cursor:pointer}');
document.head.appendChild(stile);

function schermo(){
  var vecchio = document.getElementById('accesso');
  if (vecchio) vecchio.remove();
  var box = el('div', { class:'box' }, el('img', { src:'logo-bianco.png', alt:'Gusmeroli' }));
  Array.prototype.slice.call(arguments).forEach(function(c){ if (c) box.appendChild(c); });
  document.body.appendChild(el('div', { id:'accesso' }, box));
}
function togliSchermo(){ var s = document.getElementById('accesso'); if (s) s.remove(); }

function schermoAccesso(messaggio){
  var email = el('input', { id:'acc-email', type:'email', required:true, autocomplete:'username' });
  var pass = el('input', { id:'acc-pass', type:'password', required:true, autocomplete:'current-password' });
  var msg = el('p', { class:'msg', role:'alert' }, messaggio || '');
  var b = el('button', { type:'submit' }, 'Entra');
  var form = el('form', {}, el('label', { for:'acc-email' }, 'Email', email), el('label', { for:'acc-pass' }, 'Password', pass), b, msg);
  form.addEventListener('submit', function(ev){
    ev.preventDefault();
    b.disabled = true; msg.textContent = '';
    sb.auth.signInWithPassword({ email: email.value.trim(), password: pass.value }).then(function(r){
      if (r.error || !r.data || !r.data.session) { b.disabled = false; msg.textContent = 'Email o password non corrette.'; return; }
      dopoAccesso(r.data.session);
    }, function(){ b.disabled = false; msg.textContent = 'Connessione non riuscita. Riprova tra poco.'; });
  });
  schermo(el('h1', {}, 'Area riservata'), el('p', {}, 'L’andamento delle operazioni, in tempo reale, per le società proprietarie.'), form);
}
function esci(){ sb.auth.signOut().then(function(){ location.reload(); }, function(){ location.reload(); }); }

/* ---------- dati ---------- */
function errore(e){
  var negato = e && (e.code === '42501' || /row-level security|permission/i.test(e.message || ''));
  return { code: negato ? 'invalid_argument' : 'unavailable', message: (e && e.message) || 'Errore' };
}
function uuid(){
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
function idAllegati(){
  var out = [];
  Object.keys(cache).forEach(function(r){
    Object.keys(cache[r]).forEach(function(id){
      var d = cache[r][id] || {};
      if (Array.isArray(d.foto)) d.foto.forEach(function(f){ if (typeof f === 'string') out.push(f); });
      ['allegato', 'file'].forEach(function(k){ if (d[k] && typeof d[k].id === 'string') out.push(d[k].id); });
    });
  });
  return out;
}
function firma(tutti){
  var ids = idAllegati().filter(function(id, i, a){ return a.indexOf(id) === i && (tutti || !urls[id]); });
  if (!ids.length) return Promise.resolve();
  return sb.storage.from(SECCHIO).createSignedUrls(ids.map(function(id){ return op + '/' + id; }), 21600).then(function(r){
    (r.data || []).forEach(function(x, i){ if (x && x.signedUrl) urls[ids[i]] = x.signedUrl; });
  }, function(){});
}
window.__blob = function(id){ return urls[id] || ''; };

function snapDoc(racc, id){
  var d = (cache[racc] || {})[id];
  return { id:id, exists: d !== undefined, data:function(){ return d; }, metadata:{ fromCache:false, hasPendingWrites:false } };
}
function snapColl(racc){
  var c = cache[racc] || {};
  var docs = Object.keys(c).sort().map(function(id){ return snapDoc(racc, id); });
  return { docs:docs, size:docs.length, empty:!docs.length, metadata:{ fromCache:false, hasPendingWrites:false } };
}
function avvisa(racc, id){
  (ascColl[racc] || []).forEach(function(f){ try { f(snapColl(racc)); } catch (e) { console.error(e); } });
  ascDoc.forEach(function(a){ if (a.racc === racc && (id == null || a.id === id)) { try { a.fn(snapDoc(racc, a.id)); } catch (e) { console.error(e); } } });
}
function avvisaTutti(){
  var racc = {};
  Object.keys(ascColl).forEach(function(r){ racc[r] = 1; });
  ascDoc.forEach(function(a){ racc[a.racc] = 1; });
  Object.keys(racc).forEach(function(r){ avvisa(r); });
}
function carica(){
  var nuova = {}, da = 0, PASSO = 1000;
  function pagina(){
    return sb.from('voci').select('raccolta,id,dati').eq('operazione', op).range(da, da + PASSO - 1).then(function(r){
      if (r.error) throw errore(r.error);
      (r.data || []).forEach(function(x){ (nuova[x.raccolta] || (nuova[x.raccolta] = {}))[x.id] = x.dati; });
      if ((r.data || []).length === PASSO) { da += PASSO; return pagina(); }
    });
  }
  return pagina().then(function(){ cache = nuova; return firma(); }).then(function(){ caricato = true; avvisaTutti(); });
}
function applica(racc, id, dati){
  if (!cache[racc]) cache[racc] = {};
  if (dati === undefined) delete cache[racc][id]; else cache[racc][id] = dati;
  return firma().then(function(){ avvisa(racc, id); });
}
function scrivi(racc, id, dati){
  return sb.from('voci').upsert({ operazione:op, raccolta:racc, id:id, dati:dati, aggiornato:new Date().toISOString() }).then(function(r){
    if (r.error) throw errore(r.error);
    return applica(racc, id, dati);
  });
}
function cancella(racc, id){
  return sb.from('voci').delete().match({ operazione:op, raccolta:racc, id:id }).then(function(r){
    if (r.error) throw errore(r.error);
    return applica(racc, id, undefined);
  });
}
function rifDoc(racc, id){
  return {
    id:id, path:racc + '/' + id,
    get:function(){ return Promise.resolve(snapDoc(racc, id)); },
    set:function(d){ return scrivi(racc, id, JSON.parse(JSON.stringify(d))); },
    update:function(d){
      var cur = (cache[racc] || {})[id];
      if (cur === undefined) return Promise.reject({ code:'invalid_argument', message:'Documento inesistente' });
      return scrivi(racc, id, Object.assign({}, cur, JSON.parse(JSON.stringify(d))));
    },
    delete:function(){ return cancella(racc, id); },
    onSnapshot:function(fn){
      var a = { racc:racc, id:id, fn:fn };
      ascDoc.push(a);
      if (caricato) setTimeout(function(){ fn(snapDoc(racc, id)); }, 0);
      return function(){ ascDoc = ascDoc.filter(function(x){ return x !== a; }); };
    }
  };
}
var db = {
  doc:function(path){ var p = String(path).split('/'); return rifDoc(p[0], p[0] === 'op' ? op : p[1]); },
  collection:function(racc){
    return {
      path:racc,
      doc:function(id){ return rifDoc(racc, id || uuid()); },
      add:function(d){ var r = rifDoc(racc, uuid()); return r.set(d).then(function(){ return r; }); },
      get:function(){ return Promise.resolve(snapColl(racc)); },
      onSnapshot:function(fn){
        (ascColl[racc] || (ascColl[racc] = [])).push(fn);
        if (caricato) setTimeout(function(){ fn(snapColl(racc)); }, 0);
        return function(){ ascColl[racc] = (ascColl[racc] || []).filter(function(x){ return x !== fn; }); };
      }
    };
  }
};
var EST = { 'image/jpeg':'.jpg', 'image/png':'.png', 'image/webp':'.webp', 'application/pdf':'.pdf' };
var assets = {
  upload:function(blob, opts){
    var tipo = (opts && opts.type) || blob.type;
    if (!EST[tipo]) return Promise.reject({ code:'unsupported_type', message:'Tipo non accettato' });
    if (blob.size > 20 * 1024 * 1024) return Promise.reject({ code:'too_large', message:'File troppo grande' });
    var id = uuid() + EST[tipo];
    return sb.storage.from(SECCHIO).upload(op + '/' + id, blob, { contentType:tipo, upsert:false }).then(function(r){
      if (r.error) throw errore(r.error);
      return sb.storage.from(SECCHIO).createSignedUrl(op + '/' + id, 21600);
    }).then(function(r){
      if (r.data && r.data.signedUrl) urls[id] = r.data.signedUrl;
      return { id:id, url:urls[id] || '', sizeBytes:blob.size, contentType:tipo };
    });
  },
  delete:function(id){
    return sb.storage.from(SECCHIO).remove([op + '/' + id]).then(function(r){
      if (r.error) throw errore(r.error);
      delete urls[id];
      return { deleted:true };
    });
  }
};

/* ---------- diretta ---------- */
function ascoltaDiretta(){
  sb.channel('voci-' + op)
    .on('postgres_changes', { event:'*', schema:'public', table:'voci', filter:'operazione=eq.' + op }, function(p){
      var riga = p.eventType === 'DELETE' ? p.old : p.new;
      if (!riga || !riga.raccolta || !riga.id) return;
      applica(riga.raccolta, riga.id, p.eventType === 'DELETE' ? undefined : riga.dati);
    })
    .subscribe(function(stato){
      if (stato !== 'SUBSCRIBED') return;
      if (primaIscrizione) { primaIscrizione = false; return; }
      carica().catch(function(){});   /* dopo una caduta di linea si rilegge tutto */
    });
  setInterval(function(){ firma(true).then(avvisaTutti); }, 5 * 3600 * 1000);
  document.addEventListener('visibilitychange', function(){ if (!document.hidden && caricato) carica().catch(function(){}); });
}

/* ---------- avvio ---------- */
var admin = false, elenco = [];
var SOC = 'societa';
var CARTELLE_SOC = ['Società/Atto costitutivo','Società/Statuto','Società/Visura','Società/Documenti amministratore',
  'Amministrazione/1 Fatture ricevute','Amministrazione/2 Fatture emesse','Amministrazione/3 Banca','Amministrazione/4 Commercialista e tasse','Amministrazione/5 Contratti e assicurazioni',
  'Investitori','Modelli e manuali'];
function aperta(v){
  try {
    if (v === null) sessionStorage.removeItem('gusmeroli-op'); else if (v) sessionStorage.setItem('gusmeroli-op', v);
    return sessionStorage.getItem('gusmeroli-op');
  } catch (e) { return null; }
}
function minuscolo(x){ return String(x || '').trim().toLowerCase(); }
function intestazione(){
  var top = document.querySelector('.band-top');
  if (!top || !(admin || elenco.length > 1)) return;
  top.appendChild(el('div', { class:'chi' }, el('button', { type:'button', onclick:function(){ aperta(null); location.reload(); } }, '‹ Tutte le operazioni')));
  /* niente mail né «Esci» dentro l'operazione: tolti su richiesta di Marco (24/11/2026) */
}
function apri(o){
  op = o.id; ruolo = o.ruolo; aperta(op);
  schermo(el('p', {}, 'Carico i dati…'));
  return carica().then(function(){
    ascoltaDiretta();
    intestazione();
    togliSchermo();
    risolvi({ db:db, user:{ canEdit:function(){ return Promise.resolve(ruolo === 'gestore'); }, isOwner:function(){ return Promise.resolve(ruolo === 'gestore'); } },
              assets: ruolo === 'gestore' ? assets : null });
  }).catch(guasto);
}
function guasto(){
  schermo(el('h1', {}, 'Dati non raggiungibili'), el('p', {}, 'Non è stato possibile leggere l’archivio. Controlla la connessione e ricarica la pagina.'),
    el('button', { class:'piano', type:'button', onclick:function(){ location.reload(); } }, 'Ricarica'));
}

/* elenco delle operazioni: tutte per gli amministratori, solo le proprie per gli altri */
function schermoOperazioni(){
  var ops = elenco.filter(function(o){ return o.id !== SOC; });
  var griglia = el('div', { class:'ops' });
  ops.forEach(function(o){
    var carta = el('div', { class:'op-carta' },
      el('button', { type:'button', class:'op-apri', onclick:function(){ apri(o); } },
        el('span', { class:'op-luogo' }, [o.citta, o.zona].filter(Boolean).join(' · ') || 'Operazione'),
        el('span', { class:'op-nome' }, o.nome),
        el('span', { class:'op-riga' }, [o.stato, o.fase].filter(Boolean).join(' · ') || 'Da impostare')),
      admin ? el('button', { type:'button', class:'op-link', onclick:function(){ schermoAccessi(o); } }, 'Chi può vederla') : null);
    griglia.appendChild(carta);
  });
  if (!ops.length) griglia.appendChild(el('p', {}, 'Ancora nessuna operazione.'));
  var soc = admin ? el('div', { class:'op-carta soc' },
    el('button', { type:'button', class:'op-apri', onclick:apriSocieta },
      el('span', { class:'op-luogo' }, 'Solo amministratori'),
      el('span', { class:'op-nome' }, 'Società'),
      el('span', { class:'op-riga' }, 'Movimenti, fatture e documenti di Gusmeroli S.R.L.'))) : null;
  schermo(el('h1', {}, 'Operazioni'),
    el('p', {}, admin ? 'Tutte le operazioni e l’amministrazione della società. Gli investitori vedono solo l’operazione a cui li abbini.' : 'Le operazioni a cui hai accesso.'),
    griglia, soc,
    admin ? el('button', { type:'button', onclick:schermoNuova }, 'Nuova operazione') : null,
    el('button', { class:'piano', type:'button', onclick:esci }, 'Esci'));
  document.getElementById('accesso').classList.add('largo');
}
function apriSocieta(){
  var o = elenco.filter(function(x){ return x.id === SOC; })[0];
  if (o) return apri(o);
  schermo(el('p', {}, 'Preparo l’area della società…'));
  sb.from('voci').upsert({ operazione:SOC, raccolta:'op', id:SOC, dati:{ tipo:'societa', nome:'Gusmeroli S.R.L.', cartelle:CARTELLE_SOC }, aggiornato:new Date().toISOString() }).then(function(r){
    if (r.error) throw r.error;
    apri({ id:SOC, ruolo:'gestore' });
  }).catch(function(){ schermoAvviso('Area non ancora attiva', 'L’area della società si attiva dopo l’aggiornamento delle regole dell’archivio.'); });
}
function schermoAvviso(titolo, testo){
  schermo(el('h1', {}, titolo), el('p', {}, testo), el('button', { class:'piano', type:'button', onclick:schermoOperazioni }, '‹ Indietro'));
}
function slug(t){
  return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}
function schermoNuova(){
  var nome = el('input', { id:'n-nome', required:true, placeholder:'es. Via Anna Neera 25' });
  var citta = el('input', { id:'n-citta', placeholder:'es. Milano' });
  var zona = el('input', { id:'n-zona', placeholder:'es. Navigli' });
  var msg = el('p', { class:'msg', role:'alert' }, '');
  var b = el('button', { type:'submit' }, 'Crea');
  var form = el('form', {}, el('label', { for:'n-nome' }, 'Nome', nome), el('label', { for:'n-citta' }, 'Città', citta), el('label', { for:'n-zona' }, 'Zona', zona), b, msg);
  form.addEventListener('submit', function(ev){
    ev.preventDefault();
    var id = slug(nome.value);
    if (!id || id === SOC) { msg.textContent = 'Scrivi un nome.'; return; }
    if (elenco.some(function(o){ return o.id === id; })) { msg.textContent = 'Esiste già un’operazione con questo nome.'; return; }
    b.disabled = true; msg.textContent = '';
    var modello = elenco.filter(function(o){ return o.id !== SOC && o.nFasi; })[0];
    (modello ? sb.from('voci').select('id,dati').eq('operazione', modello.id).eq('raccolta', 'fasi') : Promise.resolve({ data:[] })).then(function(r){
      var ora = new Date().toISOString();
      var righe = [{ operazione:id, raccolta:'op', id:id, dati:{ nome:nome.value.trim(), citta:citta.value.trim(), zona:zona.value.trim(), stato:'In acquisizione', budget:[], rivendita:0, aggiornato:ora.slice(0, 10) }, aggiornato:ora }];
      (r.data || []).forEach(function(f){ righe.push({ operazione:id, raccolta:'fasi', id:f.id, dati:{ ordine:f.dati.ordine, titolo:f.dati.titolo, stato:'da-fare' }, aggiornato:ora }); });
      return sb.from('voci').upsert(righe);
    }).then(function(r){
      if (r.error) throw r.error;
      aperta(id); location.reload();
    }).catch(function(){ b.disabled = false; msg.textContent = 'Non è stato possibile crearla. Le regole dell’archivio vanno aggiornate.'; });
  });
  schermo(el('h1', {}, 'Nuova operazione'), el('p', {}, 'Nasce con le stesse fasi delle altre, tutte da fare. Numeri, documenti e accessi li aggiungi dopo.'), form,
    el('button', { class:'piano', type:'button', onclick:schermoOperazioni }, '‹ Indietro'));
}
function schermoAccessi(o){
  schermo(el('p', {}, 'Carico gli accessi…'));
  sb.from('accessi').select('email,ruolo').eq('operazione', o.id).then(function(r){
    if (r.error) throw r.error;
    var lista = el('div', { class:'acc-lista' });
    (r.data || []).sort(function(a, b){ return a.email.localeCompare(b.email); }).forEach(function(a){
      lista.appendChild(el('div', { class:'acc-riga' },
        el('span', {}, a.email, el('small', {}, a.ruolo === 'gestore' ? ' · gestisce' : ' · solo lettura')),
        el('button', { type:'button', class:'op-link', onclick:function(){
          if (!window.confirm('Togliere a ' + a.email + ' l’accesso a ' + o.nome + '?')) return;
          sb.from('accessi').delete().match({ email:a.email, operazione:o.id }).then(function(){ schermoAccessi(o); });
        } }, 'Togli')));
    });
    if (!lista.firstChild) lista.appendChild(el('p', {}, 'Nessun investitore abbinato. La vedete solo voi amministratori.'));
    var email = el('input', { id:'a-email', type:'email', required:true, placeholder:'email dell’investitore' });
    var msg = el('p', { class:'msg', role:'alert' }, '');
    var b = el('button', { type:'submit' }, 'Dai accesso in sola lettura');
    var form = el('form', {}, el('label', { for:'a-email' }, 'Nuovo accesso', email), b, msg);
    form.addEventListener('submit', function(ev){
      ev.preventDefault(); b.disabled = true;
      sb.from('accessi').upsert({ email:minuscolo(email.value), operazione:o.id, ruolo:'lettore', nome:o.nome }).then(function(x){
        if (x.error) { b.disabled = false; msg.textContent = 'Non è stato possibile salvarlo.'; return; }
        schermoAccessi(o);
      });
    });
    schermo(el('h1', {}, o.nome), el('p', {}, 'Chi può vedere questa operazione, oltre agli amministratori. L’investitore entra con questa email e vede solo questa operazione.'),
      lista, form, el('button', { class:'piano', type:'button', onclick:schermoOperazioni }, '‹ Indietro'));
  }).catch(function(){ schermoAvviso('Accessi non disponibili', 'La gestione degli accessi si attiva dopo l’aggiornamento delle regole dell’archivio.'); });
}

function dopoAccesso(sessione){
  utente = sessione.user;
  schermo(el('p', {}, 'Carico i dati…'));
  Promise.all([
    sb.from('accessi').select('email,operazione,ruolo,nome'),
    sb.from('amministratori').select('email').then(function(r){ return r; }, function(){ return { data:[] }; }),
    sb.from('voci').select('operazione,raccolta,id,dati').in('raccolta', ['op', 'fasi'])
  ]).then(function(r){
    if (r[0].error) throw errore(r[0].error);
    var io = minuscolo(utente.email);
    admin = !r[1].error && (r[1].data || []).some(function(x){ return minuscolo(x.email) === io; });
    accessi = (r[0].data || []).filter(function(x){ return !x.email || minuscolo(x.email) === io; });
    var schede = {}, fasi = {};
    ((r[2] && r[2].data) || []).forEach(function(x){
      if (x.raccolta === 'op') schede[x.operazione] = x.dati || {};
      else (fasi[x.operazione] || (fasi[x.operazione] = [])).push(x.dati || {});
    });
    var ids = admin ? Object.keys(schede) : [];
    accessi.forEach(function(a){ if (ids.indexOf(a.operazione) < 0) ids.push(a.operazione); });
    elenco = ids.map(function(id){
      var d = schede[id] || {}, a = accessi.filter(function(x){ return x.operazione === id; })[0];
      var ff = (fasi[id] || []).sort(function(x, y){ return (x.ordine || 0) - (y.ordine || 0); });
      var cur = ff.filter(function(f){ return f.stato !== 'fatto'; })[0];
      return { id:id, nome:d.nome || (a && a.nome) || id, citta:d.citta, zona:d.zona, stato:d.stato, nFasi:ff.length,
               fase: ff.length ? (cur ? 'fase ' + (ff.indexOf(cur) + 1) + ' di ' + ff.length : 'conclusa') : '',
               ruolo: admin ? 'gestore' : (a ? a.ruolo : 'lettore') };
    }).sort(function(a, b){ return a.nome.localeCompare(b.nome); });
    if (!elenco.length && !admin) {
      schermo(el('h1', {}, 'Accesso non abilitato'),
        el('p', {}, 'L’indirizzo ' + utente.email + ' non è ancora abbinato a un’operazione. Scrivi a Marco Gusmeroli per farti abilitare.'),
        el('button', { class:'piano', type:'button', onclick:esci }, 'Esci'));
      return;
    }
    var scelta = aperta();
    var o = elenco.filter(function(x){ return x.id === scelta; })[0];
    if (!o && !admin && elenco.length === 1) o = elenco[0];
    if (o && (o.id !== SOC || admin)) return apri(o);
    schermoOperazioni();
  }).catch(guasto);
}
function avvia(){
  if (!cfg.url || !cfg.chiave || !window.supabase) {
    schermo(el('h1', {}, 'Archivio non collegato'), el('p', {}, 'La web app non è ancora collegata all’archivio online: mancano indirizzo e chiave in config.js.'));
    return;
  }
  sb = window.supabase.createClient(cfg.url, cfg.chiave);
  schermo(el('p', {}, 'Un momento…'));
  sb.auth.getSession().then(function(r){
    var s = r.data && r.data.session;
    if (s) dopoAccesso(s); else schermoAccesso();
  }, function(){ schermoAccesso(); });
}
avvia();
})();
