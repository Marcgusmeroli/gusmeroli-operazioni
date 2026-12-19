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
  '#accesso{position:fixed;inset:0;z-index:50;background:linear-gradient(180deg,rgba(11,11,11,.78),rgba(11,11,11,.66)),url(sfondo.jpg) center/cover no-repeat,#0B0B0B;color:#F4EFE6;--on-band:#F4EFE6;--on-band-2:#D5CDBD;--band-line:rgba(255,255,255,.22);--crit:#F2A69E;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto}' +
  '#accesso .box{width:min(440px,100%);display:flex;flex-direction:column;gap:18px;padding:28px;border-radius:22px;background:rgba(21,19,16,.5);border:1px solid rgba(255,255,255,.16);-webkit-backdrop-filter:blur(22px) saturate(1.2);backdrop-filter:blur(22px) saturate(1.2)}#accesso input{border-radius:12px!important}#accesso .box > button,#accesso form button{border-radius:999px!important}' +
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
  "#accesso.pagina{display:block;padding:0;background:linear-gradient(180deg,rgba(11,11,11,.74) 0,rgba(11,11,11,.5) 340px,rgba(11,11,11,.58) 100%),url(sfondo.jpg) center/cover no-repeat,#0B0B0B;font-family:var(--sans)}.hp{max-width:1180px;margin:0 auto;padding:0 max(20px,env(safe-area-inset-right,0px)) 64px max(20px,env(safe-area-inset-left,0px));display:flex;flex-direction:column;gap:28px}.hp-top{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:calc(18px + env(safe-area-inset-top,0px)) 0 14px;background:transparent}#accesso .hp-top img{height:19px;align-self:center}#accesso button.hp-esci{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:var(--on-band);border-radius:999px;padding:8px 16px;font-size:13px;transition:background .2s}#accesso button.hp-esci:hover{background:rgba(255,255,255,.14)}.hp-testa{display:flex;flex-direction:column;gap:10px;padding-top:18px;animation:hp-su .5s both}.hp-occhiello{font-size:11px!important;letter-spacing:.16em;text-transform:uppercase;color:#C9A96A!important}#accesso .hp-testa h1{font-size:clamp(40px,7vw,68px);line-height:1;margin:0;letter-spacing:-.01em}#accesso .hp-sotto{font-size:16px;max-width:52ch;color:#E8E1D3}.hp-testa{text-shadow:0 1px 14px rgba(0,0,0,.5)}.hp-kpi,.hp-kpi *{text-shadow:none}.hp-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;margin-top:14px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.16);border-radius:18px;overflow:hidden;-webkit-backdrop-filter:blur(22px) saturate(1.2);backdrop-filter:blur(22px) saturate(1.2)}.hp-kpi div{background:rgba(18,17,15,.5);padding:16px 18px;display:flex;flex-direction:column;gap:6px;font-family:var(--serif);font-size:clamp(20px,2.6vw,28px);color:var(--on-band);font-variant-numeric:tabular-nums;min-width:0}.hp small{font-family:var(--sans);font-size:10.5px;letter-spacing:.13em;text-transform:uppercase;color:#D5CDBD;font-weight:400}.hp-griglia{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px}.hp-carta{position:relative;border-radius:22px;background:rgba(21,19,16,.5);-webkit-backdrop-filter:blur(22px) saturate(1.2);backdrop-filter:blur(22px) saturate(1.2);border:1px solid rgba(255,255,255,.16);overflow:hidden;animation:hp-su .55s both;animation-delay:calc(var(--i,0) * 70ms + 80ms);transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s,border-color .35s}.hp-carta:hover,.hp-carta:focus-within{transform:translateY(-6px);border-color:rgba(201,169,106,.55);box-shadow:0 24px 48px -18px rgba(0,0,0,.9),0 0 0 1px rgba(201,169,106,.18)}.hp-carta:active{transform:translateY(-2px) scale(.99)}#accesso button.hp-apri{display:flex;flex-direction:column;width:100%;height:100%;padding:0;border:0;border-radius:0;background:none;color:var(--on-band);text-align:left;cursor:pointer}.hp-cov{position:relative;display:block;aspect-ratio:16/9;overflow:hidden;background:linear-gradient(135deg,rgba(201,169,106,.22),rgba(21,18,14,.1) 70%)}#accesso .hp-cov img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .8s cubic-bezier(.2,.7,.2,1)}.hp-carta:hover .hp-cov img{transform:scale(1.07)}.hp-mono{position:absolute;right:18px;bottom:-34px;font-family:var(--serif);font-size:190px;line-height:1;color:rgba(201,169,106,.16);transition:transform .8s cubic-bezier(.2,.7,.2,1)}.hp-carta:hover .hp-mono{transform:translateY(-10px)}.hp-velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,11,11,.12),rgba(21,19,16,0) 45%,rgba(21,19,16,.55))}.hp-stato{position:absolute;left:16px;top:16px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:6px 11px;border-radius:999px;background:rgba(11,11,11,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.18);color:#F4EFE6}.hp-corpo{display:flex;flex-direction:column;gap:10px;padding:4px 20px 20px;flex:1}.hp-luogo{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#C9A96A}.hp-nome{font-family:var(--serif);font-size:30px;line-height:1.08}.hp-fasi{display:flex;gap:4px;margin-top:6px}.hp-fasi i{flex:1;height:5px;border-radius:99px;background:rgba(255,255,255,.12)}.hp-fasi i.f{background:#F4EFE6}.hp-fasi i.c{background:#C9A96A;box-shadow:0 0 10px rgba(201,169,106,.7)}.hp-fase{font-size:13px;color:#D5CDBD}.hp-num{display:flex;align-items:flex-end;gap:22px;margin-top:auto;padding-top:14px;border-top:1px solid rgba(255,255,255,.08);font-family:var(--serif);font-size:19px;font-variant-numeric:tabular-nums}.hp-num > span{display:flex;flex-direction:column;gap:4px}.hp-vai{margin-left:auto;width:38px;height:38px;border-radius:50%;display:flex!important;align-items:center;justify-content:center;background:rgba(255,255,255,.07);transition:background .3s,transform .3s;flex:none}.hp svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.hp-carta:hover .hp-vai,.hp-soc:hover .hp-vai{background:#C9A96A;color:#141414;transform:translateX(4px)}#accesso button.hp-acc{position:absolute;right:14px;top:14px;width:36px;height:36px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(11,11,11,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.18);color:#F4EFE6;transition:background .2s,color .2s}#accesso button.hp-acc:hover{background:#C9A96A;color:#141414}#accesso button.hp-nuova{min-height:220px;border-radius:22px;border:1.5px dashed rgba(255,255,255,.35);background:rgba(21,19,16,.3);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#E8E1D3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-size:15px;animation:hp-su .55s both;animation-delay:calc(var(--i,0) * 70ms + 80ms);transition:border-color .3s,color .3s,background .3s}#accesso button.hp-nuova:hover{border-color:#C9A96A;color:#F4EFE6;background:rgba(201,169,106,.06)}#accesso button.hp-nuova svg{width:28px;height:28px}#accesso button.hp-soc{display:flex;align-items:center;gap:18px;text-align:left;padding:22px;border-radius:22px;border:1px solid rgba(201,169,106,.35);background:linear-gradient(120deg,rgba(201,169,106,.22),rgba(201,169,106,.04) 55%),rgba(18,17,15,.5);-webkit-backdrop-filter:blur(22px) saturate(1.2);backdrop-filter:blur(22px) saturate(1.2);color:var(--on-band);animation:hp-su .55s .35s both;transition:transform .35s cubic-bezier(.2,.7,.2,1),border-color .3s}#accesso button.hp-soc:hover{transform:translateY(-4px);border-color:#C9A96A}.hp-ico{width:52px;height:52px;border-radius:16px;background:rgba(201,169,106,.16);color:#C9A96A;display:flex;align-items:center;justify-content:center;flex:none}.hp-ico svg{width:24px;height:24px}.hp-ico.hp-logo{width:auto;height:auto;padding:0 6px 0 4px;border-radius:0;background:none;border:0}#accesso .hp-logo img{height:14px;width:auto;display:block;align-self:center}@media (max-width:520px){.hp-ico.hp-logo{padding:0 12px}#accesso .hp-logo img{height:11px}}.hp-soc-t{display:flex;flex-direction:column;gap:4px;min-width:0}.hp-soc-t strong{font-family:var(--serif);font-weight:400;font-size:28px;line-height:1.1}.hp-soc-t > span{font-size:14px;color:var(--on-band-2)}#accesso.pagina button:focus-visible{outline:2px solid #C9A96A;outline-offset:3px}@keyframes hp-su{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}@media (max-width:720px){.hp-kpi{grid-template-columns:repeat(2,minmax(0,1fr))}.hp-griglia{grid-template-columns:minmax(0,1fr)}}@media (prefers-reduced-motion:reduce){.hp *,.hp-carta,.hp-testa{animation:none!important;transition:none!important}}" +
  ".chi button.torna,#accesso button.piano{display:inline-flex;align-items:center;justify-content:center;gap:10px;font-size:13px;padding:6px 16px 6px 6px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);color:#F4EFE6;cursor:pointer;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);transition:background .25s,border-color .25s,transform .25s}.chi button.torna:hover,#accesso button.piano:hover{background:rgba(201,169,106,.22);border-color:#C9A96A}.chi button.torna:active,#accesso button.piano:active{transform:scale(.96)}.torna-ico{width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;transition:background .25s,color .25s,transform .25s}.torna-ico svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}button:hover > .torna-ico{background:#C9A96A;color:#141414;transform:translateX(-3px)}#accesso button.piano{padding:11px 18px;align-self:flex-start}" +
  'footer .esci{font:inherit;background:none;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:6px 16px;margin-left:14px;color:inherit;cursor:pointer}footer .esci:hover{background:#C9A96A;color:#141414;border-color:transparent}');
document.head.appendChild(stile);

function schermo(){
  var vecchio = document.getElementById('accesso');
  if (vecchio) vecchio.remove();
  var box = el('div', { class:'box' }, el('img', { src:'logo-bianco.png', alt:'Gusmeroli' }));
  Array.prototype.slice.call(arguments).forEach(function(c){ if (c) box.appendChild(c); });
  document.body.appendChild(el('div', { id:'accesso' }, box));
  avvisaAssistente();
}
function togliSchermo(){ var s = document.getElementById('accesso'); if (s) s.remove(); avvisaAssistente(); }
/* l'assistente vocale compare o sparisce quando cambia la schermata */
function avvisaAssistente(){ setTimeout(function(){ try { if (window.GUSMEROLI_ASSISTENTE) window.GUSMEROLI_ASSISTENTE(); } catch (e) {} }, 0); }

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
  /* chi ha una sola operazione non passa dall'elenco, dove sta «Esci»: gli serve un'uscita in fondo alla pagina */
  if (!(admin || elenco.length > 1)) {
    var piede = document.querySelector('footer');
    if (piede && !piede.querySelector('.esci')) piede.appendChild(el('button', { type:'button', class:'esci', onclick:esci }, 'Esci'));
    return;
  }
  if (!top) return;
  top.appendChild(el('div', { class:'chi' }, el('button', { type:'button', class:'torna', onclick:function(){ aperta(null); location.reload(); } }, el('span', { class:'torna-ico' }, svg('M19 12H5M11 6l-6 6 6 6')), 'Operazioni')));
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
var fEuro = new Intl.NumberFormat('it-IT', { style:'currency', currency:'EUR', maximumFractionDigits:0 });
function svg(d){
  var x = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  x.setAttribute('viewBox', '0 0 24 24'); x.setAttribute('aria-hidden', 'true');
  var pth = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pth.setAttribute('d', d); x.appendChild(pth);
  return x;
}
var FRECCIA = 'M5 12h14M13 6l6 6-6 6', PERSONE = 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M21 19v-1a4 4 0 0 0-3-3.9M15.5 4.1a3 3 0 0 1 0 5.8',
    PIU = 'M12 5v14M5 12h14', PALAZZO = 'M4 20V6l8-3v17M12 9l8 2v9M2 20h20M7 9v0M7 13v0M7 17v0M16 14v0M16 17v0';
/* il nome con cui salutare chi è entrato: di norma la prima parte dell'email */
function nomeUtente(){
  var NOMI = { 'vendite@lamodernadue.it':'Michel' };   /* caselle che non portano il nome della persona */
  var posta = String((utente && utente.email) || '').toLowerCase();
  var nome = posta.split('@')[0].split(/[._-]/)[0];
  return NOMI[posta] || (nome ? nome.charAt(0).toUpperCase() + nome.slice(1) : '');
}
/* le foto delle card: le stesse delle card «Operazioni» sul sito gusmeroligroup.it */
var FOTO_CARD = [[/friuli/i, 'card-friuli.jpg'], [/neera/i, 'card-neera.jpg'], [/oggiono|lecco/i, 'card-lecco.jpg']];
function fotoCard(o){
  var f = FOTO_CARD.filter(function(x){ return x[0].test(o.nome + ' ' + o.id); })[0];
  return f ? f[1] : o.sfondo;
}
function schermoOperazioni(){
  var vecchio = document.getElementById('accesso'); if (vecchio) vecchio.remove();
  var ops = elenco.filter(function(o){ return o.id !== SOC; });
  var capitale = 0, ricavi = 0;
  ops.forEach(function(o){ capitale += o.capitale; ricavi += o.ricavi; });
  var nome = nomeUtente();
  var griglia = el('div', { class:'hp-griglia' });
  ops.forEach(function(o, i){
    var barre = el('span', { class:'hp-fasi', role:'img', 'aria-label':o.fase || 'Fasi da impostare' });
    for (var k = 0; k < (o.nFasi || 0); k++) barre.appendChild(el('i', { class: k < o.fatte ? 'f' : (k === o.fatte ? 'c' : '') }));
    var cov = el('span', { class:'hp-cov' }, fotoCard(o) ? el('img', { src:fotoCard(o), alt:'' }) : el('span', { class:'hp-mono' }, (o.nome.replace(/^via\s+/i, '').charAt(0) || 'G').toUpperCase()),
      el('span', { class:'hp-velo' }), o.stato ? el('span', { class:'hp-stato' }, o.stato) : null);
    var carta = el('article', { class:'hp-carta', style:'--i:' + i },
      el('button', { type:'button', class:'hp-apri', onclick:function(){ apri(o); } }, cov,
        el('span', { class:'hp-corpo' },
          el('span', { class:'hp-luogo' }, [o.citta, o.zona].filter(Boolean).join(' · ') || 'Operazione'),
          el('span', { class:'hp-nome' }, o.nome),
          barre,
          el('span', { class:'hp-fase' }, o.fase ? o.fase + (o.faseTitolo ? ' · ' + o.faseTitolo : '') : 'Fasi da impostare'),
          el('span', { class:'hp-num' },
            el('span', {}, el('small', {}, 'Capitale'), o.capitale ? fEuro.format(o.capitale) : '–'),
            el('span', {}, el('small', {}, 'Ricavi previsti'), o.ricavi ? fEuro.format(o.ricavi) : '–'),
            el('span', { class:'hp-vai' }, svg(FRECCIA))))),
      admin ? el('button', { type:'button', class:'hp-acc', title:'Chi può vederla', 'aria-label':'Chi può vedere ' + o.nome, onclick:function(){ schermoAccessi(o); } }, svg(PERSONE)) : null);
    griglia.appendChild(carta);
  });
  if (admin) griglia.appendChild(el('button', { type:'button', class:'hp-nuova', style:'--i:' + ops.length, onclick:schermoNuova }, svg(PIU), el('span', {}, 'Nuova operazione')));
  var pagina = el('div', { class:'hp' },
    el('header', { class:'hp-top' }, el('img', { src:'logo-bianco.png', alt:'Gusmeroli' }), el('button', { type:'button', class:'hp-esci', onclick:esci }, 'Esci')),
    el('section', { class:'hp-testa' },
      el('p', { class:'hp-occhiello' }, admin ? 'Area interna · Gusmeroli S.R.L.' : 'Area riservata'),
      el('h1', {}, nome ? 'Ciao ' + nome : 'Operazioni'),
      el('p', { class:'hp-sotto' }, admin ? 'Tutte le operazioni in corso e l’amministrazione della società, in un posto solo.' : 'Le operazioni a cui hai accesso.'),
      ops.length ? el('div', { class:'hp-kpi' },
        el('div', {}, el('small', {}, ops.length === 1 ? 'Operazione' : 'Operazioni'), String(ops.length)),
        el('div', {}, el('small', {}, 'Capitale a piano'), capitale ? fEuro.format(capitale) : '–'),
        el('div', {}, el('small', {}, 'Ricavi previsti'), ricavi ? fEuro.format(ricavi) : '–'),
        el('div', {}, el('small', {}, 'Margine a piano'), ricavi && capitale ? fEuro.format(ricavi - capitale) : '–')) : null),
    admin ? el('button', { type:'button', class:'hp-soc', onclick:apriSocieta },
      el('span', { class:'hp-ico hp-logo' }, el('img', { src:'logo-bianco.png', alt:'Gusmeroli' })),
      el('span', { class:'hp-soc-t' }, el('small', {}, 'Solo amministratori'), el('strong', {}, 'Società'), el('span', {}, 'Movimenti, fatture e documenti di Gusmeroli S.R.L.')),
      el('span', { class:'hp-vai' }, svg(FRECCIA))) : null,
    griglia);
  document.body.appendChild(el('div', { id:'accesso', class:'pagina' }, pagina));
  avvisaAssistente();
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
  window.GUSMEROLI_NOME = nomeUtente();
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
      var cap = 0; (Array.isArray(d.budget) ? d.budget : []).forEach(function(b){ cap += Number(b.previsto) || 0; });
      return { id:id, nome:d.nome || (a && a.nome) || id, citta:d.citta, zona:d.zona, stato:d.stato, nFasi:ff.length,
               fatte: ff.filter(function(f){ return f.stato === 'fatto'; }).length, faseTitolo: cur ? cur.titolo : '',
               capitale:cap, ricavi:Number(d.rivendita) || 0, sfondo: /^[\w.-]+\.(jpg|png|webp)$/.test(d.sfondo || '') ? d.sfondo : '',
               fase: ff.length ? (cur ? 'fase ' + (ff.indexOf(cur) + 1) + ' di ' + ff.length : 'conclusa') : '',
               quota: d.quotaGestione != null ? Number(d.quotaGestione) : 30, vendita: d.dataVenditaPrevista || '',
               acquisto: (ff.filter(function(f){ return /rogito d.acquisto/i.test(f.titolo || ''); })[0] || {}).inizio || '',
               investitori: (Array.isArray(d.parti) ? d.parti : []).map(function(p){ return p.nome; }).filter(Boolean).join(', '),
               ruolo: admin ? 'gestore' : (a ? a.ruolo : 'lettore') };
    }).sort(function(a, b){ return a.nome.localeCompare(b.nome); });
    if (!elenco.length && !admin) {
      schermo(el('h1', {}, 'Accesso non abilitato'),
        el('p', {}, 'L’indirizzo ' + utente.email + ' non è ancora abbinato a un’operazione. Scrivi a Marco Gusmeroli per farti abilitare.'),
        el('button', { class:'piano', type:'button', onclick:esci }, 'Esci'));
      return;
    }
    /* per il prospetto della società: i numeri di piano di ogni operazione (solo agli amministratori) */
    window.GUSMEROLI_OPERAZIONI = admin ? elenco.filter(function(o){ return o.id !== SOC; }) : [];
    /* per l'assistente vocale, che è solo degli amministratori: sa chi è entrato e può leggere il dettaglio di tutte le operazioni.
       Chi non è amministratore riceve un elenco vuoto, e comunque l'archivio non gli darebbe le righe degli altri. */
    window.GUSMEROLI_ADMIN = admin;
    window.GUSMEROLI_TUTTO = function(){
      if (!admin) return Promise.resolve({});
      var tutto = {}, da = 0, PASSO = 1000;
      function pagina(){
        return sb.from('voci').select('operazione,raccolta,id,dati').neq('raccolta', 'prospetto').order('operazione').order('raccolta').order('id').range(da, da + PASSO - 1).then(function(r){
          if (r.error) throw errore(r.error);
          (r.data || []).forEach(function(x){ var o = tutto[x.operazione] || (tutto[x.operazione] = {}); (o[x.raccolta] || (o[x.raccolta] = {}))[x.id] = x.dati; });
          if ((r.data || []).length === PASSO) { da += PASSO; return pagina(); }
          return tutto;
        });
      }
      return pagina();
    };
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
  /* per il ponte dell'assistente (Drive e posta): il gettone di chi è entrato, così il ponte riconosce l'amministratore */
  window.GUSMEROLI_GETTONE = function(){ return sb.auth.getSession().then(function(r){ var s = r.data && r.data.session; return (s && s.access_token) || ''; }, function(){ return ''; }); };
  schermo(el('p', {}, 'Un momento…'));
  sb.auth.getSession().then(function(r){
    var s = r.data && r.data.session;
    if (s) dopoAccesso(s); else schermoAccesso();
  }, function(){ schermoAccesso(); });
}
avvia();
})();
