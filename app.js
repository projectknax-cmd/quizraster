'use strict';
{
/* ================= helpers ================= */
const CFG=Object.assign({appName:'Quizraster',peerPrefix:'quizraster-v2-',peer:null,iceServers:[{urls:'stun:stun.l.google.com:19302'}]},window.QR_CONFIG||{});
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AL='abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const uid=(n=10)=>{let s='';for(const x of crypto.getRandomValues(new Uint8Array(n)))s+=AL[x%AL.length];return s};
const CODECH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const mkCode=()=>{let s='';for(const x of crypto.getRandomValues(new Uint8Array(4)))s+=CODECH[x%CODECH.length];return s};
const clone=o=>JSON.parse(JSON.stringify(o));
const fmt=n=>(Number(n)||0).toLocaleString('de-DE');
const clean=(v,n=24)=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n);
const validId=p=>typeof p==='string'&&/^[A-Za-z0-9_-]{4,40}$/.test(p);
const COLORS=['#8fb8ff','#7fd1c7','#e7c469','#b8a6ff','#ff9fbf','#9fe08a','#ffb36b','#6fd3ff','#d6a6ff','#f0e08a'];
const col=e=>COLORS[(e&&e.c||0)%COLORS.length];
const EMOJIS=['🦊','🐼','🐸','🦁','🐙','🦄','🐧','🐻','🐯','🐨','🐵','🦉','🐳','🦖','🍕','👾'];
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const ago=t=>{const m=Math.round((Date.now()-t)/60000);if(m<1)return'gerade eben';if(m<60)return'vor '+m+' Min.';const h=Math.round(m/60);if(h<24)return'vor '+h+' Std.';return'vor '+Math.round(h/24)+' Tg.'};
const hash=s=>{let h=5381;for(let i=0;i<s.length;i+=7)h=(h*33+s.charCodeAt(i))|0;return(h>>>0).toString(36)+s.length};
const IC={ok:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',no:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'};
let toastT;function toast(m,ms=3200){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,ms)}
$$('[data-appname]').forEach(e=>e.textContent=CFG.appName);

const ME={pid:LS.get('qr.pid',null),prof:Object.assign({n:'',emo:'',img:''},LS.get('qr.profile',{}))};
if(!validId(ME.pid)){ME.pid='p'+uid(11);LS.set('qr.pid',ME.pid)}
if(!ME.prof.emo)ME.prof.emo=EMOJIS[Math.floor(Math.random()*EMOJIS.length)];
const saveProf=()=>LS.set('qr.profile',ME.prof);
function avHTML(emo,img){return img&&safeSrc(img)?`<img src="${img}" alt="">`:esc(emo||'🙂')}

let ICEP=null;
function iceReady(){if(ICEP)return ICEP;ICEP=(async()=>{const base=(CFG.iceServers||[]).slice();if(CFG.turnUrl){try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),6000);const r=await fetch(CFG.turnUrl,{signal:ctl.signal});clearTimeout(t);const j=await r.json();if(Array.isArray(j))base.push(...j.filter(x=>x&&x.urls))}catch(e){console.warn('TURN',e)}}CFG.iceServers=base;return base})();return ICEP}
function peerOpts(){const o={config:{iceServers:CFG.iceServers},debug:0};const sp=new URLSearchParams(location.search);if(sp.get('relay'))o.config.iceTransportPolicy='relay';const q=sp.get('peer');
  if(q&&/^[\w.-]+:\d+$/.test(q)){const[h,p]=q.split(':');Object.assign(o,{host:h,port:+p,path:'/',secure:location.protocol==='https:'&&h!=='localhost'&&h!=='127.0.0.1'})}else if(CFG.peer)Object.assign(o,CFG.peer);return o}
const hasPeer=typeof window.Peer==='function';
const NETERR=['network','server-error','socket-error','socket-closed'];
function baseUrl(){const u=new URL(location.href);u.hash='';return u.toString().replace(/#$/,'')}

/* ================= answer check ================= */
const ART=/^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|the|a|an|le|la|les|el|il)\s+/,QW=/^(was|wer|wo|wann|wie|what|who|where|when)\s+(ist|sind|war|waren|is|are|was|were)\s+/;
function normA(s){s=String(s||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' und ').replace(/[^a-z0-9]+/g,' ').trim();let p;do{p=s;s=s.replace(QW,'').replace(ART,'')}while(s!==p);return s}
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let prev=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const cur=[i];for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur}return prev[n]}
const tolA=n=>n<=4?0:n<=7?1:n<=12?2:Math.floor(n*.2);
function nearA(a,c){if(a===c)return true;if(/\d/.test(c)){if(a.replace(/\D/g,'')!==c.replace(/\D/g,''))return false;if(/^[\d ]+$/.test(a)&&c.replace(/[\d ]/g,'').length<=6)return true}
  if(lev(a,c)<=tolA(c.length))return true;
  const ct=c.split(' ').filter(w=>w.length>1),at=a.split(' ');
  if(ct.length&&ct.every(w=>at.some(x=>lev(x,w)<=tolA(w.length)))&&at.length<=ct.length+3)return true;
  if(ct.length>=2&&at.length===1){const last=ct[ct.length-1];if(last.length>=5&&lev(at[0],last)<=tolA(last.length))return true}
  return false}
function candA(sol){const raw=String(sol||''),out=new Set(),add=x=>{const n=normA(x);if(n)out.add(n)};const both=x=>{add(x.replace(/\([^)]*\)/g,' '));add(x.replace(/[()]/g,' '))};both(raw);(raw.match(/\(([^)]*)\)/g)||[]).forEach(x=>both(x.slice(1,-1)));raw.split(/\/|;|,|\boder\b|\bor\b/i).forEach(both);return[...out]}
function matchAnswer(ans,sol){const a=normA(ans);if(!a)return false;return candA(sol).some(c=>nearA(a,c))}

/* ================= sound ================= */
let AC=null;
function ac(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch{AC=null}return AC}
function tone(f,d,type='sine',vol=.12,when=0){const a=ac();if(!a||a.state!=='running')return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+when;o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.05)}
let BSND='';
const okSnd=d=>typeof d==='string'&&d.length<900000&&/^data:audio\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/.test(d);
function playBuzz(kind,data){kind=kind||'klassik';const d=data||BSND;if(kind==='eigen'&&okSnd(d)){try{const a=new Audio(d);a.volume=.9;a.play().catch(()=>{})}catch{}return}
  if(kind==='glocke'){tone(1047,.9,'sine',.16);tone(1568,.7,'sine',.07,.01);tone(2093,.5,'sine',.04,.02)}
  else if(kind==='hupe'){tone(233,.45,'sawtooth',.08);tone(294,.45,'sawtooth',.06)}
  else if(kind==='pling'){tone(1319,.12,'triangle',.14);tone(1976,.25,'triangle',.12,.09)}
  else if(kind==='arcade'){[523,659,784,1047].forEach((f,i)=>tone(f,.08,'square',.06,i*.06))}
  else SFX.buzz()}
const SFX={buzz(){tone(330,.18,'square',.07);tone(247,.25,'square',.06,.09)},right(){[659,880,1319].forEach((f,i)=>tone(f,.22,'sine',.14,i*.07))},wrong(){tone(196,.35,'triangle',.16);tone(147,.45,'triangle',.14,.12)},time(){tone(988,.12,'sine',.1);tone(740,.3,'sine',.1,.14)},dd(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.14,'triangle',.12,i*.06))},open(){tone(1047,.09,'sine',.07);tone(1568,.14,'sine',.05,.07)},end(){[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,.2,'triangle',.12,i*.11))}};

/* ================= storage (IndexedDB) ================= */
const IDB={p:null,
  open(){if(this.p)return this.p;this.p=new Promise((res,rej)=>{const r=indexedDB.open('quizraster',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('boards',{keyPath:'id'});d.createObjectStore('sessions',{keyPath:'code'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});return this.p},
  async tx(store,mode,fn){const d=await this.open();return new Promise((res,rej)=>{const t=d.transaction(store,mode);const r=fn(t.objectStore(store));t.oncomplete=()=>res(r?r.result:undefined);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('abort'))})},
  all(s){return this.tx(s,'readonly',x=>x.getAll())},get(s,k){return this.tx(s,'readonly',x=>x.get(k))},put(s,v){return this.tx(s,'readwrite',x=>x.put(v))},del(s,k){return this.tx(s,'readwrite',x=>x.delete(k))}};
function storeErr(e){console.warn(e);toast(e&&e.name==='QuotaExceededError'?'Speicher des Browsers ist voll. Bilder verkleinern oder alte Boards löschen.':'Speichern fehlgeschlagen.')}

/* ================= images ================= */
function safeSrc(u){return typeof u==='string'&&/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(u)}
function setImg(el,src){el._src=src;if(src&&safeSrc(src)){el.src=src;el.hidden=false}else{el.removeAttribute('src');el.hidden=true}}
function scaleTo(src,max,fill){const w=src.width,h=src.height,k=Math.min(1,max/Math.max(w,h));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const x=c.getContext('2d');if(fill){x.fillStyle=fill;x.fillRect(0,0,c.width,c.height)}x.drawImage(src,0,0,c.width,c.height);return c}
function canvasToData(cv,alpha){let max=1600,q=.85,out='';for(let i=0;i<8;i++){const c=scaleTo(cv,max,alpha?null:'#fff');out=c.toDataURL(alpha?'image/png':'image/jpeg',q);if(out.length<700000)break;if(alpha&&i>=1)alpha=false;max=Math.round(max*.82);q=Math.max(.55,q-.06)}return out}
async function fileToData(file){if(!file||!/^image\//.test(file.type))throw new Error('Kein Bild');const url=URL.createObjectURL(file);try{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});return canvasToData(scaleTo(im,2000),/png|gif|webp/.test(file.type))}finally{URL.revokeObjectURL(url)}}

/* ================= board model ================= */
const rowsOf=b=>b&&b.cats&&b.cats[0]?b.cats[0].clues.length:0;
const blankClue=v=>({v,q:'',qi:'',a:'',ai:'',dd:false,au:'',vu:'',vs:0,ve:0});
function newBoard(C=5,R=5,step=100){const t=Date.now();return{id:uid(10),title:'Neues Board',cats:Array.from({length:C},(_,i)=>({name:'Kategorie '+(i+1),clues:Array.from({length:R},(_,r)=>blankClue((r+1)*step))})),fin:{cat:'',q:'',qi:'',a:'',ai:''},createdAt:t,updatedAt:t}}
/* Punkteregeln pro Quiz. r: richtig = Punkte der Frage (v) oder Teilnehmerzahl (n).
   m: falsch, man verliert nichts (0) / Punkte der Frage (v) / feste Punkte mv (x). o: falsch, jeder andere bekommt 0 / v / feste ov (x). */
const RDEF={list:{r:'n',m:'0',mv:1,o:'x',ov:1},board:{r:'v',m:'v',mv:100,o:'0',ov:100}};
function normRules(o,kind){const d=RDEF[kind==='list'?'list':'board'];o=o&&typeof o==='object'?o:{};const pick=(v,a,df)=>a.includes(v)?v:df;const num=(v,df)=>{v=Math.round(Number(v));return Number.isFinite(v)&&v>0?Math.min(100000,v):df};
  return{r:pick(o.r,['v','n'],d.r),m:pick(o.m,['0','v','x'],d.m),mv:num(o.mv,d.mv),o:pick(o.o,['0','v','x'],d.o),ov:num(o.ov,d.ov)}}
function rulesSum(R,kind,bv){const n=5,fv=kind==='list'?String(bv||1):'Feldwert',w=[];
  if(R.m!=='0')w.push('−'+(R.m==='v'?fv:R.mv)+' für den, der falsch antwortet');if(R.o!=='0')w.push('+'+(R.o==='v'?fv:R.ov)+' für jeden anderen');
  return'Beispiel mit '+n+' Teilnehmern: richtig +'+(R.r==='n'?n:fv)+'. Falsch: '+(w.length?w.join(', '):'keine Punkte')+'.'}
function rulesHTML(R,kind,bv){const fv=kind==='list'?'Punkte der Frage':'Feldwert';const sel=(a,b)=>a===b?' selected':'';
  const o3=v=>`<option value="0"${sel(v,'0')}>nichts</option><option value="v"${sel(v,'v')}>${fv}</option><option value="x"${sel(v,'x')}>feste Punkte</option>`;
  return`<div class="rgrid"><div><label>Richtige Antwort bringt</label><select data-r="r"><option value="v"${sel(R.r,'v')}>${fv}</option><option value="n"${sel(R.r,'n')}>so viele Punkte wie Teilnehmer</option></select></div>
  <div><label>Falsche Antwort: man verliert</label><div class="prow"><select data-r="m">${o3(R.m)}</select><input type="number" data-r="mv" min="1" max="100000" value="${R.mv}" aria-label="Punkte"${R.m==='x'?'':' hidden'}></div></div>
  <div><label>Falsche Antwort: jeder andere bekommt</label><div class="prow"><select data-r="o">${o3(R.o)}</select><input type="number" data-r="ov" min="1" max="100000" value="${R.ov}" aria-label="Punkte"${R.o==='x'?'':' hidden'}></div></div></div>
  <p class="mut small rsum" style="margin:8px 0 0">${esc(rulesSum(R,kind,bv))}</p>`}
function mountRules(box,kind,get,set,bv){box.innerHTML=rulesHTML(get(),kind,bv?bv():1);if(box._rb)return;box._rb=1;
  const upd=e=>{const el=e.target.closest('[data-r]');if(!el)return;const R=Object.assign({},get());R[el.dataset.r]=el.value;const N=normRules(R,box._kind||kind);set(N);
    box.querySelector('[data-r="mv"]').hidden=N.m!=='x';box.querySelector('[data-r="ov"]').hidden=N.o!=='x';box.querySelector('.rsum').textContent=rulesSum(N,box._kind||kind,box._bv?box._bv():1)};
  box.addEventListener('input',upd);box.addEventListener('change',upd)}
function setRulesBox(box,kind,get,set,bv){box._kind=kind;box._bv=bv;mountRules(box,kind,get,set,bv);box.innerHTML=rulesHTML(get(),kind,bv?bv():1)}
const TPL={list:[{id:'l50',n:'50 Fragen',goal:50},{id:'l20',n:'Kurz: 20 Fragen',goal:20},{id:'l100',n:'Lang: 100 Fragen',goal:100}],
  board:[{id:'b5',n:'Klassisch: 5 × 5 Felder (100–500) mit Finale'},{id:'b4',n:'Kompakt: 4 × 4 Felder (100–400), ohne Finale'},{id:'b2',n:'Doppelt: 2 Boards à 6 × 5, Board 2 mit doppelten Punkten, mit Finale'}]};
const CTYPES={classic:'Klassisch',image:'Bild',draw:'Zeichnen',audio:'Audio',video:'Video',smoothie:'Smoothie'};
const okAud=d=>typeof d==='string'&&d.length<4600000&&/^data:audio\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/.test(d);
const filled=q=>!!(q&&(q.q||q.qi||q.au||q.vu||q.a));
function normCats(arr,defStep){const s=(v,n=2000)=>typeof v==='string'?v.slice(0,n):(v==null?'':String(v).slice(0,n));const im=v=>safeSrc(v)?v:'';
  let cats=Array.isArray(arr)?arr.slice(0,12):[];if(!cats.length)cats=[{name:'Kategorie 1',clues:[]}];
  const R=Math.min(12,Math.max(1,...cats.map(c=>c&&Array.isArray(c.clues)?c.clues.length:0)));
  return cats.map((c,i)=>({name:s(c&&c.name,80)||('Kategorie '+(i+1)),t:CTYPES[c&&c.t]?c.t:'classic',clues:Array.from({length:R},(_,r)=>{const q=(c&&Array.isArray(c.clues)&&c.clues[r])||{};const v=Number(q.v),vs=Number(q.vs),ve=Number(q.ve);
    return{v:Number.isFinite(v)?Math.round(v):(r+1)*(defStep||100),q:s(q.q),qi:im(q.qi),a:s(q.a),ai:im(q.ai),dd:!!q.dd,au:okAud(q.au)?q.au:'',vu:s(q.vu,500),vs:Number.isFinite(vs)&&vs>0?Math.round(vs):0,ve:Number.isFinite(ve)&&ve>0?Math.round(ve):0,bid:validId(q.bid)?q.bid:''}})}))}
function normBoard(b){b=b&&typeof b==='object'?b:{};const s=(v,n=2000)=>typeof v==='string'?v.slice(0,n):(v==null?'':String(v).slice(0,n));const im=v=>safeSrc(v)?v:'';
  const cats=normCats(b.cats,100);const rounds=b.rounds===2&&Array.isArray(b.cats2)?2:1;const dd=v=>Math.max(0,Math.min(5,Math.round(Number(v))||0));
  const f=b.fin||{};return{id:validId(b.id)?b.id:uid(10),title:s(b.title,100)||'Unbenanntes Board',cats,rounds,cats2:Array.isArray(b.cats2)?normCats(b.cats2,200):null,ddr1:dd(b.ddr1),ddr2:dd(b.ddr2),rules:normRules(b.rules,'board'),nofin:!!b.nofin,fin:{cat:s(f.cat,80),q:s(f.q),qi:im(f.qi),a:s(f.a),ai:im(f.ai)},createdAt:Number(b.createdAt)||Date.now(),updatedAt:Number(b.updatedAt)||Date.now()}}
/* Video-Links: YouTube, Twitch-Clips, Streamable, Vimeo, direkte mp4/webm */
function parseVideo(u){u=String(u||'').trim();let m;
  if((m=/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u)))return{k:'yt',id:m[1]};
  if((m=/(?:clips\.twitch\.tv\/|twitch\.tv\/[\w]+\/clip\/)([\w-]{6,100})/.exec(u)))return{k:'tw',id:m[1]};
  if((m=/streamable\.com\/(?:e\/)?([\w]{4,20})/.exec(u)))return{k:'st',id:m[1]};
  if((m=/vimeo\.com\/(?:video\/)?(\d{5,12})/.exec(u)))return{k:'vm',id:m[1]};
  if(/^https:\/\/[^\s"'<>]+\.(mp4|webm)(\?[^\s"'<>]*)?$/i.test(u))return{k:'mp4',src:u};
  return null}
function videoEmbed(v,start,end,mute){const p=parseVideo(v);if(!p)return'';const host=location.hostname||'localhost';
  if(p.k==='yt')return'https://www.youtube-nocookie.com/embed/'+p.id+'?autoplay=1&controls=0&rel=0&modestbranding=1&playsinline=1'+(start?'&start='+start:'')+(end?'&end='+end:'')+(mute?'&mute=1':'');
  if(p.k==='tw')return'https://clips.twitch.tv/embed?clip='+encodeURIComponent(p.id)+'&parent='+encodeURIComponent(host)+'&autoplay=true'+(mute?'&muted=true':'&muted=false');
  if(p.k==='st')return'https://streamable.com/e/'+p.id+'?autoplay=1&nocontrols=1'+(mute?'&muted=1':'');
  if(p.k==='vm')return'https://player.vimeo.com/video/'+p.id+'?autoplay=1&controls=0'+(mute?'&muted=1':'')+(start?'#t='+start+'s':'');
  return''}
/* zufällige Daily Doubles für eine Spielkopie */
function applyRandomDD(cats,n){if(!n)return;const cells=[];cats.forEach((c,ci)=>c.clues.forEach((q,r)=>{if(filled(q)&&c.t!=='draw')cells.push([ci,r])}));cats.forEach(c=>c.clues.forEach(q=>q.dd=false));shuffle(cells).slice(0,n).forEach(([c,r])=>cats[c].clues[r].dd=true)}
function sampleBoard(){const D=[
  ['Geografie',[['Hauptstadt von Australien','Canberra'],['Längster Fluss Europas','Wolga'],['Seit 2023 das bevölkerungsreichste Land der Welt','Indien'],['Höchster Berg Afrikas','Kilimandscharo'],['Kleinster Staat der Welt','Vatikanstadt']]],
  ['Wissenschaft',[['Chemisches Symbol für Gold','Au'],['Der Planet, der der Sonne am nächsten ist','Merkur'],['So viele Knochen hat ein erwachsener Mensch','206'],['Ungefähre Lichtgeschwindigkeit in km pro Sekunde','ca. 300.000 km/s'],['Ungeladenes Teilchen im Atomkern','Neutron']]],
  ['Sport',[['So viele Spieler hat ein Handballteam gleichzeitig auf dem Feld','7 (6 Feldspieler + Torwart)'],['So oft wurde die deutsche Männer-Nationalmannschaft Fußball-Weltmeister','4-mal'],['In dieser Stadt fanden 2024 die Olympischen Sommerspiele statt','Paris'],['So viele Punkte bringt ein Touchdown im American Football','6'],['Die Länge eines Marathons','42,195 km']]],
  ['Deutschland',[['So viele Bundesländer hat Deutschland','16'],['Höchster Berg Deutschlands','Zugspitze'],['In diesem Jahr fiel die Berliner Mauer','1989'],['Landeshauptstadt von Niedersachsen','Hannover'],['Bundeskanzler zur Zeit der Wiedervereinigung','Helmut Kohl']]],
  ['Sprache',[['So viele Buchstaben hat das Alphabet ohne Umlaute und ß','26'],['Plural von „Kaktus“','Kakteen (auch: Kaktusse)'],['Sprache mit den meisten Muttersprachlern weltweit','Mandarin-Chinesisch'],['Ein Wort, das vorwärts und rückwärts gleich gelesen wird','Palindrom'],['Kleinste bedeutungsunterscheidende Lauteinheit einer Sprache','Phonem']]]];
  const b=newBoard(5,5);b.title='Beispiel: Allgemeinwissen';D.forEach(([n,qs],c)=>{b.cats[c].name=n;qs.forEach(([q,a],r)=>{b.cats[c].clues[r].q=q;b.cats[c].clues[r].a=a})});
  b.cats[1].clues[3].dd=true;b.fin={cat:'Erfindungen',q:'Er druckte um 1450 in Mainz mit beweglichen Metalllettern',qi:'',a:'Johannes Gutenberg',ai:''};return b}
function normList(b){b=b&&typeof b==='object'?b:{};const s=(v,n=2000)=>typeof v==='string'?v.slice(0,n):(v==null?'':String(v).slice(0,n));const im=v=>safeSrc(v)?v:'';
  const qs=(Array.isArray(b.qs)?b.qs:[]).slice(0,2000).map(q=>({q:s(q&&q.q,1000),a:s(q&&q.a,400),h:s(q&&q.h,200),qi:im(q&&q.qi),ai:im(q&&q.ai),bid:q&&validId(q.bid)?q.bid:''}));
  const pts=Math.round(Number(b.pts));return{id:validId(b.id)?b.id:uid(10),kind:'list',title:s(b.title,100)||'Unbenanntes Quiz',note:s(b.note,600),yt:/^https:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]{6,20}$/.test(b.yt||'')?b.yt:'',pts:Number.isFinite(pts)&&pts>0?Math.min(1000,pts):1,goal:[20,50,100].includes(+b.goal)?+b.goal:50,rules:normRules(b.rules,'list'),qs,createdAt:Number(b.createdAt)||Date.now(),updatedAt:Number(b.updatedAt)||Date.now()}}
const normAny=b=>b&&b.kind==='list'?normList(b):b&&b.kind==='poker'?normPoker(b):b&&b.kind==='bank'?normBank(b):normBoard(b);
async function listBoards(){try{return(await IDB.all('boards')).filter(b=>b&&b.kind!=='bank').map(normAny).sort((a,b)=>b.updatedAt-a.updatedAt)}catch(e){console.warn(e);return[]}}
/* fertige Pakete (packs.js beschreibt sie, die Fragen werden erst bei Bedarf geladen) */
const PACKS=Array.isArray(window.QR_PACKS)?window.QR_PACKS:[];const PACKD=new Map();
async function loadPack(id){const p=PACKS.find(x=>x.id===id);if(!p)return null;if(PACKD.has(id))return PACKD.get(id);const pr=fetch(p.file).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).catch(e=>{PACKD.delete(id);throw e});PACKD.set(id,pr);return pr}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
async function poolQs(){const out=[];if(!BANK)await loadBank();const HS=hiddenSet();for(const P of PACKS.filter(p=>(p.game||'list')==='list'&&p.pool!==false)){const D=await loadPack(P.id).catch(()=>null);if(!D)continue;for(const e of D.eps)for(const q of e.qs)if(q[0]&&q[1]&&!HS.has(hideKey(P.id,q[0])))out.push({q:q[0],a:q[1],h:q[2]||'',src:P})}return out}
const qKey=v=>String(v||'').toLowerCase().replace(/\s+/g,' ').trim();
async function fillList(L,n){const have=new Set(L.qs.map(x=>qKey(x.q)));const pool=shuffle((await poolQs()).filter(x=>!have.has(qKey(x.q))));const add=pool.slice(0,Math.max(0,n));
  L.qs=L.qs.filter(q=>q.q||q.a||q.qi).concat(add.map(x=>({q:x.q,a:x.a,h:x.h,qi:'',ai:''})));if(add.length&&!L.note){const src=[...new Set(add.map(x=>x.src))];L.note=src.map(P=>P.note||P.title).join(' ')}return add.length}
async function fillBoard(Bd){const sets=[Bd.cats].concat(Bd.rounds===2&&Bd.cats2?[Bd.cats2]:[]);const have=new Set();sets.forEach(cs=>cs.forEach(c=>c.clues.forEach(q=>have.add(qKey(q.q)))));
  const pool=shuffle((await poolQs()).filter(x=>!have.has(qKey(x.q))));let n=0,k=0;const next=()=>pool[k++];
  sets.forEach(cs=>cs.forEach((c,i)=>{if((c.t||'classic')!=='classic')return;let got=0;c.clues.forEach(q=>{if(filled(q))return;const x=next();if(!x)return;q.q=x.q;q.a=x.a;got++;n++});if(got&&/^(Kategorie \d+)?$/.test(c.name.trim()))c.name='Trivia '+(i+1)}));
  if(!Bd.nofin&&!Bd.fin.q){const x=next();if(x){Bd.fin.cat=Bd.fin.cat||'Allgemeinwissen';Bd.fin.q=x.q;Bd.fin.a=x.a;n++}}return n}
function makeQuiz(g,tid){if(g==='list'){const t=TPL.list.find(x=>x.id===tid)||TPL.list[1];return normList({title:'Neues Quiz – '+t.goal+' Fragen',goal:t.goal,qs:[{q:'',a:''}]})}
  let b;if(tid==='b4'){b=newBoard(4,4,100);b.nofin=true}else if(tid==='b2'){b=newBoard(6,5,100);b.rounds=2;b.cats2=Array.from({length:6},(_,i)=>({name:'Kategorie '+(i+1),t:'classic',clues:Array.from({length:5},(_,r)=>blankClue((r+1)*200))}))}else b=newBoard(5,5,100);
  b.title='Neues Jeopardy';return normBoard(b)}
async function packList(ref){/* ref: pk:<pack>:<ep|mix> */const m=/^pk:([\w-]+):(\d+|mix)$/.exec(ref||'');if(!m)return null;const P=PACKS.find(x=>x.id===m[1]);const D=await loadPack(m[1]);if(!P||!D)return null;if(!BANK)await loadBank();const HS=hiddenSet();
  if(m[2]==='mix'){const all=D.eps.flatMap(e=>e.qs.filter(q=>!HS.has(hideKey(P.id,q[0]))).map(q=>({q:q[0],a:q[1],h:[q[2],e.t].filter(Boolean).join(' · ')})));return normList({id:'pk'+uid(8),title:P.title,note:P.note,qs:shuffle(all).slice(0,50)})}
  const e=D.eps[+m[2]];if(!e)return null;return normList({id:'pk'+uid(8),title:e.t,note:P.note,yt:e.yt,qs:e.qs.map(q=>({q:q[0],a:q[1],h:q[2]||''}))})}
async function ensureSample(){if(LS.get('qr.seeded',false))return;try{const all=await IDB.all('boards');if(!all.length){const sb=sampleBoard();LS.set('qr.sampleId',sb.id);await IDB.put('boards',sb)}LS.set('qr.seeded',true)}catch{}}

/* ================= modals ================= */
function openModal(id){const m=$('#'+id);m.hidden=false;const f=m.querySelector('input:not([type=file]):not([type=checkbox]),textarea,select');setTimeout(()=>f&&f.focus(),30)}
function closeModal(id){const m=$('#'+id);if(!m.hidden){m.hidden=true;m.dispatchEvent(new Event('closed'))}}
document.addEventListener('click',e=>{const c=e.target.closest('[data-close]');if(c)closeModal(c.closest('.modal').id);else if(e.target.classList.contains('modal')&&!['mAsk','mDraw'].includes(e.target.id))closeModal(e.target.id)});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const open=$$('.modal').filter(m=>!m.hidden).pop();if(open){e.preventDefault();e.stopImmediatePropagation();open.id==='mAsk'?$('#askNo').click():closeModal(open.id)}},true);
let askRes=null;
function ask({title,text='',value=null,type='text',ok='OK',danger=false}){$('#askT').textContent=title;$('#askP').textContent=text;$('#askP').hidden=!text;const i=$('#askIn');i.hidden=value===null;i.type=type;i.value=value??'';const b=$('#askOk');b.textContent=ok;b.className='btn '+(danger?'danger':'pri');$('#mAsk').hidden=false;setTimeout(()=>value!==null?(i.focus(),i.select()):b.focus(),40);return new Promise(r=>askRes=r)}
$('#askForm').addEventListener('submit',e=>{e.preventDefault();const i=$('#askIn');$('#mAsk').hidden=true;const r=askRes;askRes=null;r&&r(i.hidden?true:i.value)});
$('#askNo').addEventListener('click',()=>{$('#mAsk').hidden=true;const r=askRes;askRes=null;r&&r(null)});
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:/\.csv$/.test(name)?'text/csv;charset=utf-8':'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}

/* ================= boards list ================= */
async function enterBoards(){showView('boards');const tok=viewTok;await ensureSample();BOARDS=await listBoards();await loadRuns();if(tok!==viewTok)return;renderBoards();renderAcct();if(Cloud.user&&!Cloud.busy&&Date.now()-Cloud.last>60000)cloudSync()}
function renderBoards(){if(!BOARDS.length){$('#boardList').innerHTML='<div class="empty" style="grid-column:1/-1">Noch keine Quizze. Mit „Neues Quiz erstellen“ legst du dein erstes an.</div>';return}
  $('#boardList').innerHTML=BOARDS.map(b=>{const k=kindOf(b),ses=RUNS.get(b.id);let info,prev;
    if(k==='list'){info=`${b.qs.filter(q=>q.q||q.qi).length} von ${b.goal} Fragen`;prev='<div class="lprev"><i></i><i></i><i></i></div>'}
    else if(k==='poker'){info=`${b.qs.filter(pkOk).length} Schätzfragen · ${fmt(b.pk.chips)} Chips`;prev='<div class="lprev pkp"><i></i><i></i><i></i></div>'}
    else{const C=b.cats.length,R=rowsOf(b);let f=0;b.cats.forEach(c=>c.clues.forEach(q=>{if(filled(q))f++}));info=`${C} × ${R}${b.rounds===2?' · 2 Boards':''} · ${f} von ${C*R} Feldern`;prev=`<div class="bprev" style="grid-template-columns:repeat(${C},1fr)">${'<span class="h"></span>'.repeat(C)}${'<span></span>'.repeat(C*Math.min(R,3))}</div>`}
    return`<div class="item">${prev}<span class="qtype">${QT[k]}</span><b>${esc(b.title)}</b><span class="mut" style="font-size:14px">${info} · ${esc(ago(b.updatedAt))}</span>${ses?`<a class="resume" href="#host-${esc(ses.code)}"><b>Weiterspielen</b><span>Raum ${esc(ses.code)} · ${esc(ago(ses.S.updatedAt||0))}</span></a>`:''}<div class="acts"><a class="btn sm pri" href="#${k==='board'?'edit':'ledit'}-${esc(b.id)}">Bearbeiten</a><button class="btn sm" data-play="${esc(b.id)}">Spielen</button></div><div class="more"><button data-exp="${esc(b.id)}">Exportieren</button><button data-dup="${esc(b.id)}">Kopieren</button><button class="danger" data-del="${esc(b.id)}">Löschen</button></div></div>`}).join('')}
let RUNS=new Map();
async function loadRuns(){const m=new Map();try{for(const r of await IDB.all('sessions')){if(!r||!r.S||r.code.startsWith('B:')||r.S.status==='end'||!r.S.boardId)continue;const o=m.get(r.S.boardId);if(!o||(r.S.updatedAt||0)>(o.S.updatedAt||0))m.set(r.S.boardId,r)}}catch{}RUNS=m}
const fileName=t=>(t.replace(/[^\wäöüÄÖÜß -]/g,'').trim().replace(/\s+/g,'-')||'board')+'.quizraster.json';
$('#boardList').addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;const id=t.dataset.play||t.dataset.dup||t.dataset.del||t.dataset.exp;const b=BOARDS.find(x=>x.id===id);if(!b)return;
  if(t.dataset.play){openPlay(b)}
  else if(t.dataset.exp)download(fileName(b.title),JSON.stringify(b.kind==='list'?{app:'quizraster',v:1,list:b}:b.kind==='poker'?{app:'quizraster',v:1,poker:b}:{app:'quizraster',v:1,board:b}));
  else if(t.dataset.dup){const n=clone(b);n.id=uid(10);n.title=b.title+' (Kopie)';n.createdAt=n.updatedAt=Date.now();try{await IDB.put('boards',n);enterBoards()}catch(err){storeErr(err)}}
  else if(t.dataset.del&&await ask({title:'„'+b.title+'“ löschen?',text:'Das Quiz wird gelöscht'+(Cloud.user?', auch aus deinem Konto':'')+'. Deine Fragen bleiben im Reiter „Fragen“.',ok:'Löschen',danger:true})){await IDB.del('boards',b.id).catch(()=>{});enterBoards()}});
async function newQuiz(g,tid,how){const d=makeQuiz(g,tid);if(how==='fill'){try{const n=g==='list'?await fillList(d,d.goal-d.qs.filter(q=>q.q).length):await fillBoard(d);toast(n?n+' Fragen von Quizraster eingefügt':'Keine passenden Fragen mehr gefunden')}catch(e){console.warn(e);toast('Fragen konnten nicht geladen werden.')}}
  try{await IDB.put('boards',d);location.hash=(g==='board'?'edit-':'ledit-')+d.id}catch(e){storeErr(e)}}
async function newDeck(g,sample){const d=g==='board'?(sample?sampleBoard():newBoard()):(sample?sampleList():normList({title:'Neue Fragenliste',qs:[{q:'',a:''}]}));try{await IDB.put('boards',d);location.hash=(g==='board'?'edit-':'ledit-')+d.id}catch(e){storeErr(e)}}
function sampleList(){return normList({title:'Beispiel: 10 Fragen Allgemeinwissen',qs:[['Wie viele Kontinente gibt es?','Sieben'],['Welches Tier ist das größte der Welt?','Blauwal'],['In welcher Stadt steht der Eiffelturm?','Paris'],['Wie heißt der längste Fluss Deutschlands?','Rhein'],['Wie viele Minuten hat eine Stunde?','60'],['Welches chemische Element hat das Symbol O?','Sauerstoff'],['Wer malte die Mona Lisa?','Leonardo da Vinci'],['Wie heißt die Hauptstadt von Spanien?','Madrid'],['Wie viele Spieler hat eine Fußballmannschaft auf dem Feld?','Elf'],['Welcher Planet ist als „Roter Planet“ bekannt?','Mars']].map(([q,a])=>({q,a}))})}
let NG='list';
/* Fragen aus Text, CSV/TSV oder JSON lesen */
function parseQA(txt,o){const out=[];const add=(q,a,h)=>{q=String(q||'').trim();a=String(a||'').trim();if(q)out.push({q,a,h:String(h||'').trim()})};
  const arr=Array.isArray(o)?o:o&&Array.isArray(o.fragen)?o.fragen:o&&Array.isArray(o.questions)?o.questions:null;
  if(arr){arr.forEach(x=>Array.isArray(x)?add(x[0],x[1],x[2]):x&&add(x.q||x.frage||x.question,x.a||x.antwort||x.answer,x.h||x.hinweis));return out}
  if(o&&Array.isArray(o.folgen)){o.folgen.forEach(f=>(f.fragen||[]).forEach(x=>add(x.frage,x.antwort,x.hinweis)));return out}
  const lines=String(txt||'').replace(/\r/g,'').split('\n');let q='';
  for(const l0 of lines){const l=l0.trim();if(!l||l.startsWith('#'))continue;
    const ma=/^(?:antwort|a)\s*[:)]\s*(.*)$/i.exec(l),mq=/^(?:\d+[.)]\s*)?(?:frage|f|q)\s*[:)]\s*(.*)$/i.exec(l);
    if(ma){if(q){add(q,ma[1]);q=''}continue}
    if(mq){q=mq[1];continue}
    const parts=l0.includes('\t')?l0.split('\t'):l.includes(' | ')?l.split(' | '):l.includes(';')?l.split(';'):null;
    if(parts&&parts.length>=2&&parts[0].trim()&&parts[1].trim()){add(parts[0].replace(/^\s*\d+[.)]\s*/,''),parts[1],parts[2]);q='';continue}
    q=q?q+' '+l:l.replace(/^\d+[.)]\s*/,'')}
  if(out.length&&/^frage$/i.test(out[0].q))out.shift();return out}

function renderPacks(){return;$('#packList').innerHTML=PACKS.length?PACKS.map(p=>`<div class="item"><div class="lprev pk"><i></i><i></i><i></i></div><b>${esc(p.title)}</b><span class="mut" style="font-size:14px">${esc(p.sub||'')}</span>${p.note?`<p class="mut small note" style="margin:0">${esc(p.note)}</p>`:''}<div class="acts"><button class="btn sm pri" data-pk="${esc(p.id)}">Auswählen</button></div></div>`).join(''):'<div class="empty" style="grid-column:1/-1">Keine Pakete.</div>'}

/* ================= CSV / KI ================= */
function csvRows(txt,d){const rows=[];let row=[],cell='',q=false;for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
    else if(c==='"'&&cell.trim()==='')q=true,cell='';else if(c===d){row.push(cell);cell=''}else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell=''}else if(c!=='\r')cell+=c}
  row.push(cell);rows.push(row);return rows.map(r=>r.map(x=>x.trim())).filter(r=>r.some(Boolean))}
function deckFromText(txt,title){txt=String(txt||'');const cb=/```[^\n]*\n([\s\S]*?)```/.exec(txt);if(cb)txt=cb[1];
  const lines=txt.replace(/\r/g,'').split('\n');const hi=lines.findIndex(l=>/frage/i.test(l)&&/antwort/i.test(l));
  if(hi<0){const items=parseQA(txt,null);return items.length?normList({title:title||'Neues Quiz',qs:items}):null}
  const head=lines[hi],cnt=(s,ch)=>s.split(ch).length-1;const d=[';','\t',',','|'].sort((a,b)=>cnt(head,b)-cnt(head,a))[0];
  const rows=csvRows(lines.slice(hi).join('\n'),d);const H=rows.shift().map(h=>h.toLowerCase().replace(/[^a-zäöü]/g,''));const ix=n=>H.findIndex(h=>h.startsWith(n));
  const iq=ix('frage'),ia=ix('antwort'),ih=ix('hinweis'),ik=ix('kategorie'),ip=ix('punkte'),iu=ix('einheit'),it=H.map((h,i)=>h.startsWith('tipp')?i:-1).filter(i=>i>=0);
  if(iq<0||ia<0)return null;
  if(it.length||iu>=0){const qs=rows.map(r=>({q:r[iq]||'',a:r[ia]||'',u:iu>=0?r[iu]||'':'',h:[it[0]>=0?r[it[0]]||'':'',it[1]>=0?r[it[1]]||'':'']})).filter(x=>x.q&&parseNum(x.a)!=null);qs.forEach(x=>{if(!x.h[0]&&!x.h[1])x.h=genTips(x.a,undefined,x)});return qs.length?normPoker({title:title||'Neues Quizpoker',qs}):null}
  if(ik>=0){const cats=new Map();let fin=null;for(const r of rows){const k=(r[ik]||'').trim(),q=r[iq]||'',a=r[ia]||'';if(!q)continue;
      if(/^finale?\b/i.test(k)){fin={cat:k.replace(/^finale?\s*[:\-–]?\s*/i,'')||'Finale',q,a};continue}
      if(!cats.has(k))cats.set(k,[]);cats.get(k).push({v:Math.round(Number(String(r[ip]||'').replace(/[^\d]/g,'')))||0,q,a})}
    const C=[...cats.entries()].slice(0,12);if(!C.length)return null;const R=Math.min(12,Math.max(...C.map(([,l])=>l.length)));
    const cl=C.map(([name,l])=>{l.sort((x,y)=>x.v-y.v);return{name:name||'Kategorie',clues:Array.from({length:R},(_,r)=>{const x=l[r];return x?{v:x.v||(r+1)*100,q:x.q,a:x.a}:{v:(r+1)*100,q:'',a:''}})}});
    return normBoard({title:title||'Neues Board',cats:cl,fin:fin||{}})}
  const qs=rows.map(r=>({q:r[iq]||'',a:r[ia]||'',h:ih>=0?r[ih]||'':''})).filter(x=>x.q);return qs.length?normList({title:title||'Neue Fragenliste',qs}):null}
async function saveDeck(d){d.id=uid(10);d.createdAt=d.updatedAt=Date.now();try{await bankSync(d);await IDB.put('boards',d);toast(d.kind==='board'||!d.kind?'Jeopardy übernommen':d.qs.length+' Fragen übernommen');location.hash=(d.kind==='list'||d.kind==='poker'?'ledit-':'edit-')+d.id}catch(e){storeErr(e)}}
const kiGame=()=>($('input[name=kiGame]:checked')||{}).value||'list';
let KIT=null;
function kiPrompt(){const g=kiGame(),t=clean($('#kiTopic').value,120)||'Allgemeinwissen',d=$('#kiD').value,dd=d==='gemischt'?'gemischt, von leicht bis schwer':d;
  const rules=`Regeln:
- Jede Antwort ist kurz (1 bis 5 Wörter), eindeutig und nachweislich richtig.
- Keine Fragen, deren Antwort sich bald ändern kann, und keine Meinungsfragen.
- Keine Frage doppelt, keine Nummerierung.
- Verwende in den Texten keine Semikolons.`;
  if(g==='poker')return`Erstelle ${$('#kiN').value} Schätzfragen auf Deutsch zum Thema „${t}“ für ein Quizpoker-Spiel. Schwierigkeit: ${dd}.

Regeln:
- Jede Antwort ist eine einzelne Zahl (ohne Einheit, ohne Tausenderpunkte), eindeutig und nachweislich richtig. Jahreszahlen sind erlaubt.
- Die Antwort soll man nicht genau wissen, aber gut schätzen können.
- Keine Fragen, deren Antwort sich bald ändern kann.
- Einheit: z. B. Meter, km, Jahre; bei Jahreszahlen leer lassen.
- Tipp 1 grenzt die Lösung grob ein, Tipp 2 deutlich enger. Beide Tipps müssen stimmen und dürfen die Lösung nicht verraten.
- Keine Frage doppelt, keine Nummerierung, keine Semikolons in den Texten.

Gib das Ergebnis ausschließlich als CSV in einem einzigen Codeblock aus, mit Semikolon als Trennzeichen und genau dieser Kopfzeile:
Frage;Antwort;Einheit;Tipp 1;Tipp 2`
  if(g==='board'){const c=$('#kiC').value;return`Erstelle ein Jeopardy-Quiz auf Deutsch zum Thema „${t}“ mit ${c} Kategorien und je 5 Fragen. Die Punkte sind 100, 200, 300, 400 und 500, die Fragen werden mit den Punkten schwerer. Schwierigkeit insgesamt: ${dd}. Dazu kommt eine Finalfrage.

${rules}

Gib das Ergebnis ausschließlich als CSV in einem einzigen Codeblock aus, mit Semikolon als Trennzeichen und genau dieser Kopfzeile:
Kategorie;Punkte;Frage;Antwort

Die Finalfrage bekommt als Kategorie „FINALE: <Name der Kategorie>“ und als Punkte 0.`}
  return`Erstelle ${$('#kiN').value} Quizfragen auf Deutsch zum Thema „${t}“. Schwierigkeit: ${dd}.

${rules}
- Hinweis ist optional: eine kurze Zusatzinfo für den Moderator, sonst leer lassen.

Gib das Ergebnis ausschließlich als CSV in einem einzigen Codeblock aus, mit Semikolon als Trennzeichen und genau dieser Kopfzeile:
Frage;Antwort;Hinweis`}
function kiSync(){const g=kiGame();$('#kiNWrap').hidden=g==='board';$('#kiTplL').hidden=g==='poker';$('#kiCWrap').hidden=g!=='board';$('#kiPrompt').textContent=kiPrompt()}
function enterKi(){showView('ki');KIT=LS.get('qr.kiTarget',null);const g=KIT?KIT.g:LS.get('qr.kiGame','list');const r=$(`input[name=kiGame][value="${['board','poker'].includes(g)?g:'list'}"]`);if(r)r.checked=true;$$('input[name=kiGame]').forEach(x=>x.disabled=!!KIT);$('#kiMsg').textContent=KIT?'Die Fragen kommen in dein Quiz „'+KIT.t+'“.':'';$('#kiGo').textContent=KIT?'Zum Quiz hinzufügen':'Quiz erstellen';kiSync()}
$('#v-ki .kiform').addEventListener('input',kiSync);$('#v-ki .kiform').addEventListener('change',()=>{LS.set('qr.kiGame',kiGame());kiSync()});
$('#kiCopy').addEventListener('click',()=>copy(kiPrompt(),'Prompt kopiert – jetzt in die KI einfügen'));
function kiTitle(){const t=clean($('#kiTopic').value,80);return t?(kiGame()==='board'?'Board: ':kiGame()==='poker'?'Quizpoker: ':'Buzzer-Quiz: ')+t:''}
$('#kiGo').addEventListener('click',()=>{const d=deckFromText($('#kiIn').value,kiTitle());if(!d){$('#kiMsg').textContent='Keine Fragen erkannt. Kopier die komplette Antwort der KI mit der Kopfzeile „Frage;Antwort“ hier hinein.';return}kiUse(d)});
$('#kiFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const d=deckFromText(await f.text(),kiTitle()||f.name.replace(/\.[^.]+$/,''));if(!d){$('#kiMsg').textContent='In der Datei wurden keine Fragen gefunden.';return}kiUse(d)});
async function kiUse(d){if(!KIT){saveDeck(d);return}const t=await IDB.get('boards',KIT.id).catch(()=>null);if(!t){LS.set('qr.kiTarget',null);saveDeck(d);return}const q=normAny(t);const n=mergeInto(q,d);await bankSync(q);q.updatedAt=Date.now();await IDB.put('boards',q).catch(storeErr);LS.set('qr.kiTarget',null);toast(n+' Fragen hinzugefügt');location.hash=(kindOf(q)==='board'?'edit-':'ledit-')+q.id}
$('#kiTplL').addEventListener('click',()=>download('vorlage-50-fragen.csv','\ufeffFrage;Antwort;Hinweis\nWie heißt die Hauptstadt von Kanada?;Ottawa;\nWie viele Beine hat eine Spinne?;8;\nWer schrieb „Faust“?;Johann Wolfgang von Goethe;Nachname reicht\n'));
$('#kiTplB').addEventListener('click',()=>download('vorlage-quiz-board.csv','\ufeffKategorie;Punkte;Frage;Antwort\nGeografie;100;Hauptstadt von Frankreich;Paris\nGeografie;200;Längster Fluss Europas;Wolga\nSport;100;So viele Spieler hat ein Fußballteam auf dem Feld;11\nSport;200;In dieser Stadt waren die Olympischen Spiele 2024;Paris\nFINALE: Erfindungen;0;Er druckte um 1450 mit beweglichen Lettern;Johannes Gutenberg\n'));

/* ================= list editor ================= */
let EL=null,lDirty=false,lTimer=null;
function setLSave(t){$('#lSave').textContent=t}
function lMark(){lDirty=true;setLSave('Ungespeichert…');clearTimeout(lTimer);lTimer=setTimeout(saveList,600)}
async function saveList(){clearTimeout(lTimer);if(!EL||!lDirty)return;lDirty=false;EL.updatedAt=Date.now();try{await IDB.put('boards',EL);setLSave('Gespeichert')}catch(e){lDirty=true;setLSave('Fehler beim Speichern');storeErr(e)}}
async function enterLEdit(id){showView('ledit');LS.set('qr.kiTarget',null);const tok=viewTok;EL=null;lDirty=false;setLSave('');$('#lRows').innerHTML='';let b=null;try{b=await IDB.get('boards',id)}catch{}if(tok!==viewTok)return;
  if(!b||(b.kind!=='list'&&b.kind!=='poker')){$('#lRows').innerHTML='<div class="empty">Quiz nicht gefunden. <a href="#boards">Zurück</a></div>';return}
  EL=b.kind==='poker'?normPoker(b):normList(b);EL.id=id;lMode();$('#lTitle').value=EL.title;$('#lNote').value=EL.note;$('#lPts').value=EL.pts;$('#lGoal').value=String(EL.goal);if(EL.kind==='list')setRulesBox($('#lRules'),'list',()=>EL.rules,R=>{EL.rules=R;lMark()},()=>EL.pts);else bindPkSet($('#lPkSet'),()=>EL.pk,P=>{EL.pk=P;lMark()});setLSave('Gespeichert');renderLRows();const me=EL;cleanup.push(async()=>{if(lDirty)await saveList();if(await bankSync(me)){me.updatedAt=Date.now();IDB.put('boards',me).catch(()=>{})}})}
function lMode(){const P=EL.kind==='poker';$('#lPkW').hidden=!P;$('#lPtsW').hidden=P;$('#lTips').hidden=!P;$('#lFill').hidden=P;$('#lFill').textContent=P?'Zufällige Schätzfragen von Quizraster':'50 zufällige Fragen von Quizraster';$('#lGoal').innerHTML=(P?[10,20,30,50]:[20,50,100]).map(n=>`<option value="${n}">${n} Fragen</option>`).join('');$('#lGoal').value=String(EL.goal);$('#lBulkIn').placeholder=P?'Wie hoch ist die Zugspitze?; 2962; Meter; Tipp 1; Tipp 2':'Wie heißt die Hauptstadt von Kanada?; Ottawa'}
function renderLRows(){const P=EL.kind==='poker',n=EL.qs.filter(P?pkOk:(q=>q.q||q.qi)).length;$('#lCount').textContent=n+' von '+EL.goal+(P?' Schätzfragen':' Fragen')+(n>=EL.goal?' – komplett':'');
  const btns=`<span class="lact"><button class="btn sm" data-mv="-1" aria-label="Nach oben">↑</button><button class="btn sm" data-mv="1" aria-label="Nach unten">↓</button><button class="btn sm danger" data-rm aria-label="Löschen">×</button></span>`;
  $('#lRows').innerHTML=EL.qs.length?EL.qs.map((q,i)=>P?`<div class="lrow pkrow" data-i="${i}"><span class="ln">${i+1}</span><textarea data-f="q" rows="2" placeholder="Schätzfrage">${esc(q.q)}</textarea><input data-f="a" placeholder="Antwort (Zahl)" inputmode="decimal" value="${esc(q.a)}"${q.a&&parseNum(q.a)==null?' class="bad"':''}><input data-f="u" placeholder="Einheit" value="${esc(q.u)}"><input data-f="h0" placeholder="Tipp 1" value="${esc(q.h[0])}"><input data-f="h1" placeholder="Tipp 2" value="${esc(q.h[1])}">${btns}</div>`
    :`<div class="lrow" data-i="${i}"><span class="ln">${i+1}</span><textarea data-f="q" rows="2" placeholder="Frage">${esc(q.q)}</textarea><input data-f="a" placeholder="Antwort" value="${esc(q.a)}"><input data-f="h" placeholder="Hinweis (optional)" value="${esc(q.h)}">${btns}</div>`).join(''):'<div class="empty">Noch keine Fragen. Füge oben welche hinzu.</div>'}
$('#lRows').addEventListener('input',e=>{const r=e.target.closest('.lrow');if(!r||!EL)return;const q=EL.qs[+r.dataset.i];if(!q)return;const f=e.target.dataset.f;if(f==='h0'||f==='h1')q.h[+f[1]]=e.target.value;else q[f]=e.target.value;if(f==='a'&&EL.kind==='poker')e.target.classList.toggle('bad',!!e.target.value&&parseNum(e.target.value)==null);lMark()});
$('#lRows').addEventListener('click',e=>{const b=e.target.closest('button');const r=e.target.closest('.lrow');if(!b||!r||!EL)return;const i=+r.dataset.i;if(b.dataset.rm!==undefined){EL.qs.splice(i,1);renderLRows();lMark()}else if(b.dataset.mv){const j=i+(+b.dataset.mv);if(j<0||j>=EL.qs.length)return;[EL.qs[i],EL.qs[j]]=[EL.qs[j],EL.qs[i]];renderLRows();lMark()}});
$('#lTitle').addEventListener('input',e=>{if(EL){EL.title=e.target.value.slice(0,100);lMark()}});
$('#lNote').addEventListener('input',e=>{if(EL){EL.note=e.target.value.slice(0,600);lMark()}});
$('#lPts').addEventListener('input',e=>{if(EL){const v=Math.round(Number(e.target.value));if(v>0){EL.pts=Math.min(1000,v);lMark();const r=$('#lRules .rsum');if(r)r.textContent=rulesSum(EL.rules,'list',EL.pts)}}});
$('#lGoal').addEventListener('change',e=>{if(EL){EL.goal=+e.target.value;renderLRows();lMark()}});
async function lAfterAdd(n,src){if(!EL)return;await bankSync(EL,'own');renderLRows();lMark();await saveList();if(src==='sys'){}toast(n?n+' Fragen hinzugefügt':'Keine neuen Fragen gefunden')}
$('#lFill').addEventListener('click',async e=>{if(!EL)return;const b=e.currentTarget;b.disabled=true;try{await bankSync(EL,'own');const n=EL.kind==='poker'?await fillPoker(EL,Math.max(10,EL.goal-EL.qs.filter(pkOk).length)):await fillList(EL,50);await bankSync(EL,'sys');$('#lNote').value=EL.note;renderLRows();lMark();await saveList();toast(n?n+' Fragen von Quizraster hinzugefügt':'Keine neuen Fragen mehr übrig')}catch(err){console.warn(err);toast('Fragen konnten nicht geladen werden.')}finally{b.disabled=false}});
$('#lPick').addEventListener('click',()=>{if(EL)openQPick(EL,n=>lAfterAdd(n))});
$('#lFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!EL)return;const d=await readImport(f);if(!d){toast('In der Datei wurden keine Fragen gefunden.');return}lAfterAdd(mergeInto(EL,d))});
$('#lKi').addEventListener('click',async()=>{if(!EL)return;await saveList();LS.set('qr.kiTarget',{id:EL.id,g:EL.kind,t:EL.title});location.hash='ki'});
$('#lTips').addEventListener('click',()=>{if(!EL)return;let n=0;for(const q of EL.qs)if(pkOk(q)&&!q.h[0]&&!q.h[1]){q.h=genTips(q.a,undefined,q);n++}renderLRows();lMark();toast(n?n+' Fragen mit Tipps ergänzt':'Alle Fragen haben schon Tipps')});
$('#lAdd').addEventListener('click',()=>{if(!EL)return;EL.qs.push(EL.kind==='poker'?{q:'',a:'',u:'',h:['',''],bid:''}:{q:'',a:'',h:'',qi:'',ai:'',bid:''});renderLRows();lMark();const t=$$('#lRows textarea');t[t.length-1].focus()});
$('#lBulkBtn').addEventListener('click',()=>{$('#lBulk').hidden=false;$('#lBulkIn').focus()});$('#lBulkNo').addEventListener('click',()=>{$('#lBulk').hidden=true});
$('#lBulkGo').addEventListener('click',()=>{if(!EL)return;if(EL.kind==='poker'){const qs=$('#lBulkIn').value.split('\n').map(l=>l.split(/\t|;|\|/).map(x=>x.trim())).filter(r=>r[0]&&parseNum(r[1])!=null).map(r=>({q:r[0],a:r[1],u:r[2]||'',h:r[3]||r[4]?[r[3]||'',r[4]||'']:genTips(r[1],undefined,{q:r[0],u:r[2]}),bid:''}));if(!qs.length){toast('Keine Fragen erkannt. Pro Zeile: Frage; Antwort (Zahl); Einheit; Tipp 1; Tipp 2');return}EL.qs=EL.qs.filter(q=>q.q||q.a).concat(qs);$('#lBulkIn').value='';$('#lBulk').hidden=true;lAfterAdd(qs.length);return}const items=parseQA($('#lBulkIn').value,null);if(!items.length){toast('Keine Fragen erkannt. Frage und Antwort mit Tab, ; oder | trennen.');return}EL.qs=EL.qs.filter(q=>q.q||q.a).concat(items.map(x=>({q:x.q,a:x.a,h:x.h||'',qi:'',ai:''})));$('#lBulkIn').value='';$('#lBulk').hidden=true;renderLRows();lMark();toast(items.length+' Fragen hinzugefügt')});
$('#lExport').addEventListener('click',async()=>{if(!EL)return;await saveList();download(fileName(EL.title),JSON.stringify(EL.kind==='poker'?{app:'quizraster',v:1,poker:EL}:{app:'quizraster',v:1,list:EL}))});
$('#lPlay').addEventListener('click',async()=>{if(!EL)return;await saveList();await bankSync(EL);await IDB.put('boards',EL).catch(()=>{});openPlay(EL)});

/* ================= editor ================= */
let EB=null,eDirty=false,eTimer=null,ET=1;
const EBC=()=>ET===2&&EB.cats2?EB.cats2:EB.cats,ERows=()=>rowsOf({cats:EBC()});
function setSave(t,err){const s=$('#eSave');s.textContent=t;s.classList.toggle('err',!!err)}
function markDirty(){eDirty=true;setSave('Ungespeichert…');clearTimeout(eTimer);eTimer=setTimeout(saveEdit,600)}
async function saveEdit(){clearTimeout(eTimer);if(!EB||!eDirty)return;eDirty=false;EB.updatedAt=Date.now();try{await IDB.put('boards',clone(EB));if(!eDirty)setSave('Gespeichert')}catch(e){eDirty=true;setSave('Nicht gespeichert',true);storeErr(e)}}
async function eAfterAdd(n){if(!EB)return;$('#fCat').value=EB.fin.cat;$('#fQ').value=EB.fin.q;$('#fA').value=EB.fin.a;renderTabs();renderGrid();markDirty();await saveEdit();await bankSync(EB);toast(n?n+' Felder gefüllt':'Keine leeren klassischen Felder mehr')}
$('#eFill').addEventListener('click',async e=>{if(!EB)return;const b=e.currentTarget;b.disabled=true;try{await bankSync(EB,'own');const n=await fillBoard(EB);await bankSync(EB,'sys');eAfterAdd(n)}catch(err){console.warn(err);toast('Fragen konnten nicht geladen werden.')}finally{b.disabled=false}});
$('#ePick').addEventListener('click',()=>{if(EB)openQPick(EB,n=>eAfterAdd(n))});
$('#eFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!EB)return;const d=await readImport(f);if(!d){toast('In der Datei wurden keine Fragen gefunden.');return}eAfterAdd(mergeInto(EB,d))});
$('#eKi').addEventListener('click',async()=>{if(!EB)return;await saveEdit();LS.set('qr.kiTarget',{id:EB.id,g:'board',t:EB.title});location.hash='ki'});
async function enterEdit(id){showView('edit');LS.set('qr.kiTarget',null);const tok=viewTok;EB=null;ET=1;eDirty=false;setSave('');$('#eGrid').innerHTML='';
  let b=null;try{b=await IDB.get('boards',id)}catch{}if(tok!==viewTok)return;
  if(!b){$('#eGrid').innerHTML='<div class="empty">Board nicht gefunden. <a href="#boards">Zurück</a></div>';return}
  EB=normBoard(b);EB.id=id;setSave('Gespeichert');$('#eTitle').value=EB.title;$('#fCat').value=EB.fin.cat;$('#fQ').value=EB.fin.q;$('#fA').value=EB.fin.a;$('#eRounds').value=String(EB.rounds);
  setRulesBox($('#eRules'),'board',()=>EB.rules,R=>{EB.rules=R;markDirty()});renderTabs();renderGrid();{const me=EB;cleanup.push(async()=>{if(eDirty)await saveEdit();if(await bankSync(me)){me.updatedAt=Date.now();IDB.put('boards',clone(me)).catch(()=>{})}})}bindSlot($('#v-edit [data-slot="fin.qi"]'),()=>EB.fin.qi,v=>{EB.fin.qi=v;markDirty()});bindSlot($('#v-edit [data-slot="fin.ai"]'),()=>EB.fin.ai,v=>{EB.fin.ai=v;markDirty()})}
addEventListener('beforeunload',()=>{if(eDirty)saveEdit()});
function renderTabs(){$('#eTabs').hidden=EB.rounds<2;$$('#eTabs button').forEach(x=>x.classList.toggle('on',+x.dataset.tab===ET));$('#eDDr').value=String(ET===2?EB.ddr2:EB.ddr1);
  const cs=EBC();const st=cs[0].clues[1]?cs[0].clues[1].v-cs[0].clues[0].v:100;const base=ET===2?st/2:st;if([100,200,10,1].includes(base))$('#eStep').value=String(base)}
$('#eTabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b||!EB)return;ET=+b.dataset.tab;renderTabs();renderGrid()});
$('#eRounds').addEventListener('change',e=>{if(!EB)return;EB.rounds=+e.target.value===2?2:1;if(EB.rounds===2&&!EB.cats2){const R=rowsOf(EB);EB.cats2=Array.from({length:EB.cats.length},(_,i)=>({name:'Kategorie '+(i+1),t:'classic',clues:Array.from({length:R},(_,r)=>blankClue(EB.cats[0].clues[r].v*2))}))}if(EB.rounds<2)ET=1;renderTabs();renderGrid();markDirty();if(EB.rounds===2)toast('Board 2 angelegt – oben auf „Board 2“ wechseln')});
$('#eDDr').addEventListener('change',e=>{if(!EB)return;const v=+e.target.value;if(ET===2)EB.ddr2=v;else EB.ddr1=v;markDirty()});
const typeOpts=t=>Object.entries(CTYPES).map(([k,n])=>`<option value="${k}"${k===t?' selected':''}>${n}</option>`).join('');
function renderGrid(){const cs=EBC(),C=cs.length,R=ERows();$('#eGrid').style.setProperty('--cols',C);
  let h=cs.map((c,i)=>`<div class="eh"><input data-cat="${i}" value="${esc(c.name)}" maxlength="80" aria-label="Name Kategorie ${i+1}"><select data-ctype="${i}" aria-label="Typ Kategorie ${i+1}">${typeOpts(c.t)}</select><div class="mv"><button data-mv="${i}" data-d="-1" aria-label="Nach links" ${i?'':'disabled'}>◀</button><button data-delcat="${i}" aria-label="Kategorie löschen">✕</button><button data-mv="${i}" data-d="1" aria-label="Nach rechts" ${i<C-1?'':'disabled'}>▶</button></div></div>`).join('');
  for(let r=0;r<R;r++)for(let c=0;c<C;c++)h+=cellHTML(c,r);$('#eGrid').innerHTML=h}
const TTAG={image:'Bild',draw:'Malen',audio:'Audio',video:'Video',smoothie:'Smoothie'};
function cellHTML(c,r){const cat=EBC()[c],q=cat.clues[r];const empty=!filled(q);const txt=cat.t==='draw'?(q.a?'Begriff: '+q.a:''):q.q||(q.qi?'(Bild)':q.au?'(Audio)':q.vu?'(Video)':'');
  return`<button class="ec${empty?' empty':''}" data-c="${c}" data-r="${r}"><span class="tags">${TTAG[cat.t]?`<span class="tag">${TTAG[cat.t]}</span>`:''}${q.dd?'<span class="tag dd">DD</span>':''}${cat.t==='classic'&&(q.qi||q.ai)?'<span class="tag">Bild</span>':''}</span><span class="v">${esc(fmt(q.v))}</span><span class="q">${empty?'leer':esc(txt)}</span></button>`}
function refreshCell(c,r){const el=$(`#eGrid .ec[data-c="${c}"][data-r="${r}"]`);if(el)el.outerHTML=cellHTML(c,r)}
$('#eTitle').addEventListener('input',e=>{if(EB){EB.title=e.target.value.slice(0,100)||'Unbenanntes Board';markDirty()}});
$('#fCat').addEventListener('input',e=>{if(EB){EB.fin.cat=e.target.value.slice(0,80);markDirty()}});
$('#fQ').addEventListener('input',e=>{if(EB){EB.fin.q=e.target.value.slice(0,2000);markDirty()}});
$('#fA').addEventListener('input',e=>{if(EB){EB.fin.a=e.target.value.slice(0,2000);markDirty()}});
$('#eGrid').addEventListener('input',e=>{const i=e.target.dataset.cat;if(i!=null&&EB){EBC()[+i].name=e.target.value.slice(0,80);markDirty()}});
$('#eGrid').addEventListener('change',e=>{const i=e.target.dataset.ctype;if(i==null||!EB)return;EBC()[+i].t=CTYPES[e.target.value]?e.target.value:'classic';renderGrid();markDirty();
  if(e.target.value==='draw')toast('Zeichnen: Bei jedem Feld den Begriff eintragen. Im Spiel wählt der Moderator, wer malt.',6000)});
const hasContent=c=>c.clues.some(filled);
$('#eGrid').addEventListener('click',async e=>{if(!EB)return;const t=e.target.closest('button');if(!t)return;const cs=EBC();
  if(t.dataset.mv!=null){const i=+t.dataset.mv,j=i+(+t.dataset.d);[cs[i],cs[j]]=[cs[j],cs[i]];renderGrid();markDirty()}
  else if(t.dataset.delcat!=null){const i=+t.dataset.delcat;if(cs.length<2){toast('Mindestens eine Kategorie.');return}if(hasContent(cs[i])&&!(await ask({title:'Kategorie „'+cs[i].name+'“ löschen?',text:'Alle Fragen dieser Spalte gehen verloren.',ok:'Löschen',danger:true})))return;cs.splice(i,1);renderGrid();markDirty()}
  else if(t.dataset.c!=null)openEClue(+t.dataset.c,+t.dataset.r)});
$('#eAddCat').addEventListener('click',()=>{if(!EB)return;const cs=EBC();if(cs.length>=12){toast('Maximal 12 Kategorien.');return}const R=ERows();cs.push({name:'Kategorie '+(cs.length+1),t:'classic',clues:Array.from({length:R},(_,r)=>blankClue(cs[0].clues[r].v))});renderGrid();markDirty()});
$('#eAddRow').addEventListener('click',()=>{if(!EB)return;const cs=EBC(),R=ERows();if(R>=12){toast('Maximal 12 Reihen.');return}const s=+$('#eStep').value*(ET===2?2:1);cs.forEach(c=>c.clues.push(blankClue((R+1)*s)));renderGrid();markDirty()});
$('#eDelRow').addEventListener('click',async()=>{if(!EB)return;const cs=EBC(),R=ERows();if(R<2){toast('Mindestens eine Reihe.');return}if(cs.some(c=>filled(c.clues[R-1]))&&!(await ask({title:'Letzte Reihe löschen?',text:'Die Fragen der untersten Reihe gehen verloren.',ok:'Löschen',danger:true})))return;cs.forEach(c=>c.clues.pop());renderGrid();markDirty()});
$('#eVals').addEventListener('click',()=>{if(!EB)return;const s=+$('#eStep').value*(ET===2?2:1);EBC().forEach(c=>c.clues.forEach((q,r)=>q.v=(r+1)*s));renderGrid();markDirty()});
$('#ePlay').addEventListener('click',async()=>{if(!EB)return;await saveEdit();BOARDS=await listBoards();openPlay(clone(EB))});
$('#eExport').addEventListener('click',()=>{if(EB)download(fileName(EB.title),JSON.stringify({app:'quizraster',v:1,board:EB}))});
let MC=null;const curQ=()=>EBC()[MC.c].clues[MC.r],curT=()=>EBC()[MC.c].t;
function openEClue(c,r){MC={c,r};fillClue();openModal('mClue');setTimeout(()=>(curT()==='draw'?$('#mcA'):$('#mcQ')).focus(),40)}
const TLAB={classic:['Frage','Antwort',''],image:['Frage zum Bild (optional, z. B. „Wer ist das?“)','Antwort','Das Bild ist die Frage. Es erscheint groß im Stream.'],draw:['Hinweis für alle (optional, z. B. „Ein Tier“)','Begriff, der gemalt wird','Den Begriff sehen nur der Maler und der Moderator. Im Spiel wählt der Moderator, wer malt und wer rät.'],audio:['Frage (optional, z. B. „Welcher Song ist das?“)','Antwort','Das Audio spielt der Moderator ab, es läuft über die Stream-Ausgabe.'],video:['Frage (optional)','Antwort','Der Clip läuft in der Stream-Ausgabe, der Moderator startet ihn.'],smoothie:['Frage (optional, z. B. „Was ist das?“)','Antwort','Das Bild erscheint wie in einem Strudel verzerrt. Der Moderator entzerrt es mit einem Regler.']};
const fmtT=sec=>sec?Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):'';
const parseT=v=>{v=String(v||'').trim();if(!v)return 0;const m=/^(\d+):(\d{1,2})$/.exec(v);if(m)return +m[1]*60+(+m[2]);const n=Math.round(Number(v));return Number.isFinite(n)&&n>0?n:0};
function fillClue(){const q=curQ(),t=curT(),L=TLAB[t]||TLAB.classic;$('#mcT').textContent=EBC()[MC.c].name+' · '+fmt(q.v)+(t!=='classic'?' · '+CTYPES[t]:'');$('#mcV').value=q.v;$('#mcDD').checked=q.dd;$('#mcDD').closest('label').hidden=t==='draw';$('#mcQ').value=q.q;$('#mcA').value=q.a;
  $('#mcQL').textContent=L[0];$('#mcAL').textContent=L[1];$('#mcNote').textContent=L[2];$('#mcNote').hidden=!L[2];
  $('#mcQiW').hidden=!['classic','image','smoothie'].includes(t);$('#mcQiL').hidden=t==='classic';$('#mcQiL').textContent=t==='smoothie'?'Bild, das verzerrt wird':'Bild';$('#mcAiW').hidden=t==='draw';
  $('#mcAudW').hidden=t!=='audio';$('#mcVidW').hidden=t!=='video';paintAud();$('#mcVU').value=q.vu;$('#mcVS').value=fmtT(q.vs);$('#mcVE').value=fmtT(q.ve);vidInfo();
  bindSlot($('#mClue [data-slot="qi"]'),()=>curQ().qi,v=>{curQ().qi=v;markDirty();refreshCell(MC.c,MC.r)});bindSlot($('#mClue [data-slot="ai"]'),()=>curQ().ai,v=>{curQ().ai=v;markDirty();refreshCell(MC.c,MC.r)});
  const C=EBC().length,R=ERows(),i=MC.c*R+MC.r;$('#mcPrev').disabled=i===0;$('#mcNext').disabled=i>=C*R-1}
function paintAud(){const q=curQ(),p=$('#mcAudP');p.hidden=!q.au;if(q.au){if(p.src!==q.au)p.src=q.au}else p.removeAttribute('src');$('#mcAudX').hidden=!q.au}
function vidInfo(){const v=$('#mcVU').value.trim(),p=parseVideo(v),i=$('#mcVInfo');i.textContent=!v?'':p?({yt:'YouTube',tw:'Twitch-Clip',st:'Streamable',vm:'Vimeo',mp4:'Videodatei'}[p.k]+' erkannt'+(p.k==='tw'||p.k==='st'?' (Start/Ende werden hier nicht unterstützt)':'')):'Diesen Link kann ich nicht abspielen. Unterstützt: YouTube, Twitch-Clips, Streamable, Vimeo, direkte .mp4/.webm-Links.'}
$('#mcAudF').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!MC)return;if(!/^audio\//.test(f.type)){toast('Bitte eine Audiodatei wählen.');return}if(f.size>3300000){toast('Die Datei ist zu groß (max. 3 MB). WAVs am besten als mp3 speichern oder kürzen.',6000);return}
  const d=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)}).catch(()=>'');if(!okAud(d)){toast('Datei konnte nicht gelesen werden.');return}curQ().au=d;paintAud();markDirty();refreshCell(MC.c,MC.r)});
$('#mcAudX').addEventListener('click',()=>{if(!MC)return;curQ().au='';paintAud();markDirty();refreshCell(MC.c,MC.r)});
$('#mcVU').addEventListener('input',e=>{curQ().vu=e.target.value.trim().slice(0,500);vidInfo();markDirty();refreshCell(MC.c,MC.r)});
$('#mcVS').addEventListener('change',e=>{curQ().vs=parseT(e.target.value);e.target.value=fmtT(curQ().vs);markDirty()});
$('#mcVE').addEventListener('change',e=>{curQ().ve=parseT(e.target.value);e.target.value=fmtT(curQ().ve);markDirty()});
$('#mcV').addEventListener('input',e=>{const v=Math.round(Number(e.target.value));if(Number.isFinite(v)){curQ().v=v;$('#mcT').textContent=EBC()[MC.c].name+' · '+fmt(v);markDirty();refreshCell(MC.c,MC.r)}});
$('#mcDD').addEventListener('change',e=>{curQ().dd=e.target.checked;markDirty();refreshCell(MC.c,MC.r)});
$('#mcQ').addEventListener('input',e=>{curQ().q=e.target.value.slice(0,2000);markDirty();refreshCell(MC.c,MC.r)});
$('#mcA').addEventListener('input',e=>{curQ().a=e.target.value.slice(0,2000);markDirty();refreshCell(MC.c,MC.r)});
function stepClue(d){const R=ERows(),C=EBC().length;let i=Math.max(0,Math.min(C*R-1,MC.c*R+MC.r+d));MC={c:Math.floor(i/R),r:i%R};fillClue();(curT()==='draw'?$('#mcA'):$('#mcQ')).focus()}
$('#mcPrev').addEventListener('click',()=>stepClue(-1));$('#mcNext').addEventListener('click',()=>stepClue(1));
$('#mcClear').addEventListener('click',async()=>{if(await ask({title:'Feld leeren?',text:'Alle Inhalte dieses Feldes werden entfernt.',ok:'Leeren',danger:true})){Object.assign(curQ(),{q:'',qi:'',a:'',ai:'',dd:false,au:'',vu:'',vs:0,ve:0});fillClue();markDirty();refreshCell(MC.c,MC.r)}});

/* image slots */
let activeSlot=null;
function bindSlot(el,get,set){el._get=get;el._set=set;
  if(!el._built){el._built=1;el.innerHTML='<img alt="Vorschau" hidden><div class="sb"><button type="button" class="btn sm" data-a="up">Bild hochladen</button><button type="button" class="btn sm" data-a="draw">Zeichnen</button><button type="button" class="btn sm danger" data-a="rm">Entfernen</button></div><span class="busy" hidden>Bild wird verarbeitet…</span>';
    el.addEventListener('click',e=>{const a=e.target.closest('[data-a]');activeSlot=el;if(!a)return;if(a.dataset.a==='up')$('#fileIn').click();else if(a.dataset.a==='draw')openDraw(el._get(),d=>{el._set(d);paintSlot(el)});else{el._set('');paintSlot(el)}});
    el.addEventListener('focusin',()=>activeSlot=el);
    el.addEventListener('dragover',e=>{e.preventDefault();el.classList.add('drop')});el.addEventListener('dragleave',()=>el.classList.remove('drop'));
    el.addEventListener('drop',e=>{e.preventDefault();el.classList.remove('drop');const f=e.dataTransfer.files[0];if(f)slotFile(el,f)})}
  paintSlot(el)}
function paintSlot(el){const v=el._get();setImg(el.querySelector('img'),v);el.querySelector('[data-a="rm"]').hidden=!v;el.querySelector('[data-a="draw"]').textContent=v?'Bemalen':'Zeichnen'}
async function slotFile(el,f){const busy=el.querySelector('.busy');busy.hidden=false;try{el._set(await fileToData(f));paintSlot(el)}catch{toast('Bild konnte nicht geladen werden.')}finally{busy.hidden=true}}
$('#fileIn').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f&&activeSlot)slotFile(activeSlot,f)});
document.addEventListener('paste',e=>{if(curView!=='edit'||!$('#mDraw').hidden)return;const it=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));if(!it)return;e.preventDefault();let el=activeSlot;if(!$('#mClue').hidden&&(!el||!el.closest('#mClue')))el=$('#mClue [data-slot="qi"]');if(!el){toast('Erst ein Feld öffnen, dann einfügen.');return}slotFile(el,it.getAsFile())});

/* ================= drawing ================= */
const DW={W:1280,H:800,tool:'pen',color:'#111111',size:8,undo:[],redo:[],cb:null,act:null,pts:[]};
const dBase=$('#dBase'),dInk=$('#dInk');dBase.width=dInk.width=DW.W;dBase.height=dInk.height=DW.H;
const bx=dBase.getContext('2d'),ix=dInk.getContext('2d');
const SW=['#111111','#ffffff','#e5484d','#ff5b2e','#ffd23f','#22c06e','#3fa7ff','#1f2dd0','#8e6bff','#8b5a2b'];
$('#dColors').innerHTML=SW.map(c=>`<button class="sw" data-col="${c}" style="background:${c}" aria-label="Farbe ${c}"></button>`).join('')+'<input type="color" id="dCol" value="#111111" aria-label="Eigene Farbe">';
function setCol(c){DW.color=c;$$('#dColors .sw').forEach(b=>b.classList.toggle('on',b.dataset.col===c));$('#dCol').value=c}
$('#dColors').addEventListener('click',e=>{const b=e.target.closest('[data-col]');if(b)setCol(b.dataset.col)});
$('#dCol').addEventListener('input',e=>setCol(e.target.value));
$('#dTools').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(!b)return;DW.tool=b.dataset.tool;$$('#dTools [data-tool]').forEach(x=>x.classList.toggle('on',x===b))});
$('#dSize').addEventListener('input',e=>DW.size=+e.target.value);
const applyBg=()=>{const v=$('#dBg').value;$('#dStage').style.background=v==='transparent'?'':v};$('#dBg').addEventListener('change',applyBg);
function openDraw(src,cb){DW.cb=cb;DW.undo=[];DW.redo=[];ix.clearRect(0,0,DW.W,DW.H);bx.clearRect(0,0,DW.W,DW.H);$('#dBg').value='#ffffff';applyBg();setCol(DW.color);$('#dNote').hidden=!src;
  if(src&&safeSrc(src)){const im=new Image();im.onload=()=>{const k=Math.min(DW.W/im.width,DW.H/im.height),w=im.width*k,h=im.height*k;bx.drawImage(im,(DW.W-w)/2,(DW.H-h)/2,w,h)};im.src=src}openModal('mDraw')}
function dpt(e){const r=dInk.getBoundingClientRect();return{x:(e.clientX-r.left)*DW.W/r.width,y:(e.clientY-r.top)*DW.H/r.height}}
function snapPush(){DW.undo.push(ix.getImageData(0,0,DW.W,DW.H));if(DW.undo.length>30)DW.undo.shift();DW.redo=[]}
function styleCtx(){ix.globalCompositeOperation=DW.tool==='eraser'?'destination-out':'source-over';ix.globalAlpha=DW.tool==='marker'?.35:1;ix.strokeStyle=ix.fillStyle=DW.color;ix.lineWidth=DW.tool==='eraser'?DW.size*2.5:DW.tool==='marker'?DW.size*3:DW.size;ix.lineCap=ix.lineJoin='round'}
function drawShape(a,b){styleCtx();ix.beginPath();const fill=$('#dFill').checked;
  if(DW.tool==='line'){ix.moveTo(a.x,a.y);ix.lineTo(b.x,b.y);ix.stroke()}
  else if(DW.tool==='rect'){ix.rect(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.abs(b.x-a.x),Math.abs(b.y-a.y));fill?ix.fill():ix.stroke()}
  else if(DW.tool==='ellipse'){ix.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.abs(b.x-a.x)/2,Math.abs(b.y-a.y)/2,0,0,Math.PI*2);fill?ix.fill():ix.stroke()}
  else if(DW.tool==='marker'){ix.moveTo(DW.pts[0].x,DW.pts[0].y);for(const p of DW.pts)ix.lineTo(p.x,p.y);ix.stroke()}}
dInk.addEventListener('pointerdown',async e=>{e.preventDefault();const p=dpt(e);
  if(DW.tool==='text'){const t=await ask({title:'Text einfügen',value:'',ok:'Einfügen'});if(t){snapPush();styleCtx();ix.globalAlpha=1;ix.font=`700 ${Math.max(16,DW.size*5)}px Archivo, sans-serif`;ix.textBaseline='middle';ix.fillText(t,p.x,p.y)}return}
  dInk.setPointerCapture(e.pointerId);snapPush();DW.act={start:p,last:p};DW.pts=[p];
  if(DW.tool==='pen'||DW.tool==='eraser'){styleCtx();ix.beginPath();ix.arc(p.x,p.y,ix.lineWidth/2,0,Math.PI*2);ix.fill()}else DW.act.snap=ix.getImageData(0,0,DW.W,DW.H)});
dInk.addEventListener('pointermove',e=>{if(!DW.act)return;let evs=e.getCoalescedEvents?e.getCoalescedEvents():[];if(!evs.length)evs=[e];
  if(DW.tool==='pen'||DW.tool==='eraser'){styleCtx();for(const ev of evs){const p=dpt(ev);ix.beginPath();ix.moveTo(DW.act.last.x,DW.act.last.y);ix.lineTo(p.x,p.y);ix.stroke();DW.act.last=p}}
  else{for(const ev of evs)DW.pts.push(dpt(ev));ix.globalAlpha=1;ix.globalCompositeOperation='source-over';ix.putImageData(DW.act.snap,0,0);drawShape(DW.act.start,dpt(e))}});
const endStroke=()=>{DW.act=null;ix.globalAlpha=1;ix.globalCompositeOperation='source-over'};dInk.addEventListener('pointerup',endStroke);dInk.addEventListener('pointercancel',endStroke);
$('#dUndo').addEventListener('click',()=>{if(!DW.undo.length)return;DW.redo.push(ix.getImageData(0,0,DW.W,DW.H));ix.putImageData(DW.undo.pop(),0,0)});
$('#dRedo').addEventListener('click',()=>{if(!DW.redo.length)return;DW.undo.push(ix.getImageData(0,0,DW.W,DW.H));ix.putImageData(DW.redo.pop(),0,0)});
$('#dClear').addEventListener('click',()=>{snapPush();ix.clearRect(0,0,DW.W,DW.H);bx.clearRect(0,0,DW.W,DW.H);$('#dNote').hidden=true});
document.addEventListener('keydown',e=>{if($('#mDraw').hidden||!$('#mAsk').hidden)return;const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();$(e.shiftKey?'#dRedo':'#dUndo').click()}else if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();$('#dRedo').click()}});
$('#dSave').addEventListener('click',()=>{const out=document.createElement('canvas');out.width=DW.W;out.height=DW.H;const o=out.getContext('2d'),bg=$('#dBg').value;if(bg!=='transparent'){o.fillStyle=bg;o.fillRect(0,0,DW.W,DW.H)}o.drawImage(dBase,0,0);o.drawImage(dInk,0,0);const d=canvasToData(out,bg==='transparent');const cb=DW.cb;closeModal('mDraw');cb&&cb(d)});



/* ================= routing ================= */
let cleanup=[],viewTok=0,curView='';
function leave(){const c=cleanup;cleanup=[];c.forEach(f=>{try{f()}catch{}});document.body.classList.remove('full','freemode');$('#hClue').hidden=true;$('#hFin').hidden=true;stopTimer()}
function showView(v){curView=v;$$('.view').forEach(s=>s.hidden=s.id!=='v-'+v);$$('[data-nav]').forEach(a=>a.classList.toggle('on',a.dataset.nav===v||((v==='edit'||v==='ledit'||v==='ki')&&a.dataset.nav==='boards')))}
function route(){if(eDirty)saveEdit();if(lDirty)saveList();leave();viewTok++;$$('.modal').forEach(m=>m.hidden=true);
  const h=decodeURIComponent(location.hash.slice(1));let m;
  if((m=h.match(/^edit-([A-Za-z0-9_-]{4,40})$/)))enterEdit(m[1]);
  else if((m=h.match(/^ledit-([A-Za-z0-9_-]{4,40})$/)))enterLEdit(m[1]);
  else if((m=h.match(/^host-([A-Z0-9]{4})$/)))enterHost(m[1]);
  else if((m=h.match(/^stage-([A-Za-z0-9]{4})$/)))enterStage(m[1].toUpperCase());
  else if((m=h.match(/^join-([A-Za-z0-9]{4})$/)))enterPlayer(m[1].toUpperCase());
  else if(h==='boards')enterBoards();
  else if(h==='fragen')enterFragen();
  else if(h==='ki')enterKi();
  else if(['impressum','datenschutz','kamera'].includes(h))showView(h);
  else if(h==='start')enterStart();
  else if(h==='beitreten')enterJoin();
  else enterHome();
  window.scrollTo(0,0)}
addEventListener('hashchange',route);

/* ================= hub ================= */
let BOARDS=[],GAME=LS.get('qr.game','board'),CTL=LS.get('qr.ctl','auto');if(!['alone','auto','mod'].includes(CTL))CTL='auto';
if(!['board','list','poker'].includes(GAME))GAME='board';
const CTLN={alone:'Allein üben',auto:'Mit Freunden',mod:'Mit Moderator'};
function syncHub(){$$('#games .mode').forEach(x=>x.classList.toggle('on',x.dataset.game===GAME));$$('#ctls .mode').forEach(x=>x.classList.toggle('on',x.dataset.ctl===CTL));
  const ctl=GAME==='free'?'mod':GAME==='poker'&&CTL==='alone'?'auto':CTL;$$('#ctls .mode').forEach(x=>x.classList.toggle('on',x.dataset.ctl===ctl));$('#ctlWrap').hidden=GAME==='free';$('#crBoardWrap').hidden=GAME==='free';$('#crBoardL').textContent='Quiz';$('#ctls [data-ctl=alone]').hidden=GAME==='poker';fillCrBoard();$('#crModeWrap').hidden=ctl==='alone';$('#crRuleWrap').hidden=ctl==='alone';
  $('#crTitle').textContent=ctl==='alone'?'Training starten':'Raum öffnen';$('#crGo').textContent=ctl==='alone'?'Los geht’s':'Raum öffnen';$('#crName').placeholder=ctl==='alone'?'Training':'Spieleabend'}
$('#games').addEventListener('click',e=>{const b=e.target.closest('button.mode');if(!b)return;GAME=b.dataset.game;LS.set('qr.game',GAME);syncHub()});
$('#ctls').addEventListener('click',e=>{const b=e.target.closest('button.mode');if(!b)return;CTL=b.dataset.ctl;LS.set('qr.ctl',CTL);syncHub()});
async function enterHome(){showView('home');const tok=viewTok;await ensureSample();BOARDS=await listBoards();if(tok!==viewTok)return}
function enterJoin(){showView('join');renderRooms();renderJoined();setTimeout(()=>{const i=$('#jCode');if(i&&!i.value)i.focus()},50)}
function rememberJoin(code,n){if(!/^[A-Z0-9]{4}$/.test(code||''))return;const L=LS.get('qr.joined',[]).filter(x=>x&&x.code!==code);L.unshift({code,n:clean(n,40),t:Date.now()});LS.set('qr.joined',L.slice(0,12))}
function renderJoined(){const L=LS.get('qr.joined',[]).filter(x=>x&&/^[A-Z0-9]{4}$/.test(x.code));
  $('#joinedList').innerHTML=L.length?L.map(x=>`<div class="item"><div class="it"><div><b>${esc(x.n||'Raum '+x.code)}</b><div class="mut small">zuletzt ${esc(ago(x.t))}</div></div><button class="x" data-forget="${esc(x.code)}" aria-label="Aus der Liste entfernen">×</button></div><div class="code">${esc(x.code)}</div><div class="acts"><a class="btn sm pri" href="#join-${esc(x.code)}">Wieder beitreten</a></div></div>`).join(''):'<div class="empty" style="grid-column:1/-1">Noch keine. Sobald du einem Raum beitrittst, steht er hier.</div>'}
$('#joinedList').addEventListener('click',e=>{const b=e.target.closest('[data-forget]');if(!b)return;LS.set('qr.joined',LS.get('qr.joined',[]).filter(x=>x&&x.code!==b.dataset.forget));renderJoined()});
async function enterStart(){showView('start');syncHub();const tok=viewTok;await ensureSample();BOARDS=await listBoards();if(tok!==viewTok)return;syncHub();if(LS.get('qr.focusSel',false)){LS.set('qr.focusSel',false);setTimeout(()=>{const s=$('#crBoard');s.scrollIntoView({block:'center'});s.focus()},60)}}
$('#v-home').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  const f=b.dataset.fmt;if(!f)return;
  if(f==='ps-play'||f==='sm-play'){ac();const ps=f==='ps-play';if(!(await ask({title:'Kurzer Hinweis',text:'Die Fragen wurden aus den automatisch erstellten YouTube-Transkripten der '+(ps?'PietSmiet':'Schmobin')+'-Videos entnommen und können Fehler enthalten.',ok:'OK'})))return;
    createRoom(ps?{name:'50 Fragen zu …',game:'list',listRef:'pk:pietsmiet:mix',ctl:'auto'}:{name:'Schmobin Trivia',game:'list',listRef:'pk:schmobin:mix',ctl:'alone'})}});
function fillCrBoard(){const sel=$('#crBoard');if(GAME==='poker'){const own=BOARDS.filter(b=>b.kind==='poker');let h=own.length?`<optgroup label="Deine Quizze">${own.map(b=>`<option value="own:${esc(b.id)}">${esc(b.title)} (${b.qs.filter(pkOk).length})</option>`).join('')}</optgroup>`:'';for(const p of PACKS.filter(p=>p.game==='poker'))h+=`<optgroup label="Von Quizraster"><option value="pk:${esc(p.id)}">${esc(p.title)} (zufällige Reihenfolge)</option></optgroup>`;if(!h)h='<option value="">Erst unter „Quizze“ ein Quizpoker anlegen</option>';if(sel._g!=='poker'||sel._h!==h){sel.innerHTML=h;sel._h=h;sel._g='poker'}const want=LS.get('qr.pkRef','');if(want&&sel.querySelector(`option[value="${CSS.escape(want)}"]`))sel.value=want}
  else if(GAME==='list'){const own=BOARDS.filter(b=>b.kind==='list');let h=own.length?`<optgroup label="Deine Quizze">${own.map(b=>`<option value="own:${esc(b.id)}">${esc(b.title)} (${b.qs.length})</option>`).join('')}</optgroup>`:'';
    for(const p of PACKS.filter(p=>(p.game||'list')==='list'))h+=`<optgroup label="Von Quizraster"><option value="pk:${esc(p.id)}:mix">${esc(p.title)}: 50 zufällige Fragen</option></optgroup>`;
    if(!h)h='<option value="">Erst unter „Quizze“ ein Quiz anlegen</option>';if(sel._g!=='list'||sel._h!==h){sel.innerHTML=h;sel._h=h;sel._g='list'}const want=LS.get('qr.listRef','');if(want&&sel.querySelector(`option[value="${CSS.escape(want)}"]`))sel.value=want}
  else{const bs=BOARDS.filter(b=>b.kind!=='list'&&b.kind!=='poker');const h=bs.length?bs.map(b=>`<option value="${esc(b.id)}">${esc(b.title)} (${b.cats.length}×${rowsOf(b)})</option>`).join(''):'<option value="">Beispiel-Board</option>';if(sel._g!=='board'||sel._h!==h){sel.innerHTML=h;sel._h=h;sel._g='board'}}
  crNote()}
function crNote(){const v=$('#crBoard').value||'',n=$('#crNote');let t='';if(GAME==='list'){const m=/^pk:([\w-]+):/.exec(v);if(m){const p=PACKS.find(x=>x.id===m[1]);t=p&&p.note||''}else if(v.startsWith('own:')){const b=BOARDS.find(x=>x.id===v.slice(4));t=b&&b.note||''}}n.textContent=t;n.hidden=!t}
$('#crBoard').addEventListener('change',()=>{if(GAME==='list')LS.set('qr.listRef',$('#crBoard').value);if(GAME==='poker')LS.set('qr.pkRef',$('#crBoard').value);crNote()});
async function renderRooms(){let L=[];try{L=(await IDB.all('sessions')).filter(x=>!x.code.startsWith('B:')).sort((a,b)=>(b.S.updatedAt||0)-(a.S.updatedAt||0))}catch{}
  $('#roomList').innerHTML=L.length?L.map(({code,S})=>{const n=Object.keys(S.ents||{}).length;const st=S.status==='end'?'beendet':S.status==='final'?'im Finale':'läuft';return`<div class="item"><div class="it"><div><b>${esc(S.name)}</b><div class="mut small">${S.game==='free'?'Buzzer-Runde':esc(S.boardTitle)} · ${esc(CTLN[S.ctl||'mod'])}</div></div><button class="x" data-delroom="${esc(code)}" aria-label="Raum löschen">×</button></div><div class="code">${esc(code)}</div><div class="mut small">${n} ${S.mode==='team'?'Teams':'Spieler'} · ${st} · ${esc(ago(S.updatedAt||0))}</div><div class="acts"><a class="btn sm pri" href="#host-${esc(code)}">${(S.ctl||'mod')==='mod'?'Weiter leiten':'Weiterspielen'}</a></div></div>`}).join(''):'<div class="empty" style="grid-column:1/-1">Noch keine Räume.</div>'}
$('#roomList').addEventListener('click',async e=>{const b=e.target.closest('[data-delroom]');if(!b)return;const c=b.dataset.delroom;if(await ask({title:'Raum '+c+' löschen?',text:'Punktestände gehen verloren. Das Board bleibt.',ok:'Löschen',danger:true})){await IDB.del('sessions',c).catch(()=>{});await IDB.del('sessions','B:'+c).catch(()=>{});renderRooms()}});
async function createRoom({name,boardId,game='board',mode='solo',rule=true,ctl=CTL,listRef=''}){if(game==='free')ctl='mod';if(ctl==='alone')mode='solo';
  let b=null;if(game==='list'){try{if(listRef.startsWith('own:')){const r=await IDB.get('boards',listRef.slice(4));b=r&&r.kind==='list'?normList(r):null}else b=await packList(listRef)}catch(e){console.warn(e)}
    if(b&&listRef.startsWith('own:')){if(!BANK)await loadBank();const off=new Set(BANK.qs.filter(x=>x.off).map(x=>x.id));b.qs=b.qs.filter(q=>!q.bid||!off.has(q.bid))}
    if(!b||!b.qs.filter(q=>q.q||q.qi).length){toast(b?'Das Quiz hat keine (aktiven) Fragen.':'Quiz konnte nicht geladen werden.');return}b.qs=b.qs.filter(q=>q.q||q.qi)}
  if(game==='poker'){if(ctl==='alone')ctl='auto';mode='solo';try{b=listRef.startsWith('own:')?normPoker(await IDB.get('boards',listRef.slice(4))||{}):await pkPack(listRef)}catch(e){console.warn(e)}
    if(b&&listRef.startsWith('own:')){if(!BANK)await loadBank();const off=new Set(BANK.qs.filter(x=>x.off).map(x=>x.id));b.qs=b.qs.filter(q=>!q.bid||!off.has(q.bid))}
    if(b)b.qs=b.qs.filter(pkOk);if(!b||!b.qs.length){toast(b?'Das Quiz hat noch keine Fragen mit Zahl als Antwort.':'Quiz konnte nicht geladen werden.');return}}
  if(game==='board'){b=BOARDS.find(x=>x.id===boardId)||(await listBoards()).find(x=>x.id===boardId);if(!b){b=sampleBoard();await IDB.put('boards',b).catch(()=>{})}}
  try{let code='';for(let i=0;i<20;i++){const c=mkCode();if(!(await IDB.get('sessions',c))){code=c;break}}
    const t=Date.now();const S={code,ctl,li:0,lused:{},name:name||(b?b.title:ctl==='alone'?'Training':'Buzzer-Runde'),game,boardId:b?b.id:'',boardTitle:b?b.title:'',mode:mode==='team'?'team':'solo',ents:{},devs:{},avs:{},kick:{},turn:null,used:{},cur:null,buzz:{open:false,q:[],x:[],ex:null},fin:null,status:'play',hist:[],
      hostP:{n:ME.prof.n||'Spielleiter',emo:ME.prof.emo},set:{timer:ctl==='mod'?0:15,atime:BZD().atime,bsnd:BZD().bsnd,hideB:BZD().hideB,hideA:BZD().hideA,hideAll:BZD().hideAll,ftime:45,auto:true,neg:true,phone:true,rule:!!rule,sound:true},hostCrop:{z:1,x:0,y:0},rules:normRules(b&&b.rules,game==='list'?'list':'board'),createdAt:t,updatedAt:t};
    if(game==='poker')S.pk=pkInit(b);S.src=listRef.startsWith('pk:')?listRef.split(':')[1]:'own';
    if(ME.prof.img)S.avs.host=ME.prof.img;const bd=LS.get('qr.bsndData','');if(okSnd(bd))S.bsndD=bd;
    if(ctl!=='mod'&&S.mode==='solo'){S.ents[ME.pid]={n:ME.prof.n||'Ich',s:S.pk?S.pk.set.chips:0,c:0,j:t,ph:1};S.devs[ME.pid]={n:ME.prof.n||'Ich',e:ME.pid,j:t,emo:ME.prof.emo,cam:false,crop:{z:1,x:0,y:0}};S.turn=ME.pid;if(ME.prof.img)S.avs[ME.pid]=ME.prof.img}
    if(S.mode==='team'){['Team A','Team B'].forEach((n,i)=>S.ents['T'+uid(8)]={n,s:0,c:i,j:t+i,ph:0});S.turn=Object.keys(S.ents)[0]}
    if(b&&game==='board'){b=clone(b);applyRandomDD(b.cats,b.ddr1);if(b.rounds===2&&b.cats2)applyRandomDD(b.cats2,b.ddr2);S.round=1}
    await IDB.put('sessions',{code,S});if(b)await IDB.put('sessions',{code:'B:'+code,B:b});location.hash='host-'+code}catch(e){storeErr(e)}}
$('#fCreate').addEventListener('submit',e=>{e.preventDefault();ac();createRoom({name:clean($('#crName').value,40),boardId:$('#crBoard').value,listRef:$('#crBoard').value,game:GAME,mode:$('input[name=crMode]:checked').value,rule:$('#crRule').checked})});
$('#jCode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')});
$('#fJoin').addEventListener('submit',e=>{e.preventDefault();const c=$('#jCode').value.trim().toUpperCase();if(!/^[A-Z0-9]{4}$/.test(c)){toast('Der Code hat 4 Zeichen.');return}ac();location.hash='join-'+c});

/* ================= camera (shared) ================= */
const CAMQ=dev=>({video:Object.assign({width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30}},dev?{deviceId:{exact:dev}}:{}),audio:false});
function applyCrop(v,c){if(!v)return;c=c||{};const z=Math.min(2.5,Math.max(1,+c.z||1)),x=Math.max(-50,Math.min(50,+c.x||0)),y=Math.max(-50,Math.min(50,+c.y||0));const ox=50+x,oy=50+y;v.style.objectPosition=ox+'% '+oy+'%';v.style.transformOrigin=ox+'% '+oy+'%';v.style.transform='scale('+z+')'}
async function listCams(sel,cur){try{const d=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='videoinput');sel.innerHTML=d.map((x,i)=>`<option value="${esc(x.deviceId)}">${esc(x.label||('Kamera '+(i+1)))}</option>`).join('');if(cur)sel.value=cur;return d}catch{return[]}}
function camErr(e){const n=e&&e.name;return n==='NotAllowedError'?'Kamera-Zugriff wurde blockiert. In der Adressleiste erlauben.':n==='NotReadableError'?'Die Kamera wird gerade von einem anderen Programm benutzt. In OBS lieber die OBS Virtual Camera nehmen.':n==='NotFoundError'?'Keine Kamera gefunden.':n==='Insecure'?'Kamera geht nur, wenn die Seite über https:// (oder auf demselben Rechner über localhost) geöffnet ist.':'Kamera konnte nicht gestartet werden.'}
/* Sends one camera stream to every stage view (mesh). */
class CamSender{
  constructor(pid){this.pid=pid;this.stream=null;this.calls=new Map();this.peer=null}
  async start(dev){if(!navigator.mediaDevices)throw{name:'Insecure'};const s=await navigator.mediaDevices.getUserMedia(CAMQ(dev));const old=this.stream;this.stream=s;
    if(old){const t=s.getVideoTracks()[0];for(const c of this.calls.values()){try{const snd=c.peerConnection&&c.peerConnection.getSenders().find(x=>x.track&&x.track.kind==='video');if(snd)await snd.replaceTrack(t)}catch{}}old.getTracks().forEach(t=>t.stop())}
    return s}
  stop(){for(const c of this.calls.values())try{c.close()}catch{}this.calls.clear();if(this.stream)this.stream.getTracks().forEach(t=>t.stop());this.stream=null}
  sync(peer,ids){this.peer=peer;if(!this.stream||!peer||peer.destroyed||!peer.open)return;const want=new Set(ids||[]);
    for(const[id,c]of this.calls)if(!want.has(id)){try{c.close()}catch{}this.calls.delete(id)}
    for(const id of want){if(this.calls.has(id))continue;let c;try{c=peer.call(id,this.stream,{metadata:{pid:this.pid}})}catch{continue}if(!c)continue;this.calls.set(id,c);
      c.on('close',()=>{if(this.calls.get(id)===c)this.calls.delete(id)});c.on('error',()=>{if(this.calls.get(id)===c)this.calls.delete(id)});tuneSender(c)}}}
function tuneSender(c){const pc=c.peerConnection;if(!pc)return;const go=async()=>{for(const s of pc.getSenders()){if(!s.track||s.track.kind!=='video')continue;try{const p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];p.encodings[0].maxBitrate=2500000;p.encodings[0].maxFramerate=30;p.degradationPreference='balanced';await s.setParameters(p)}catch{}}};
  if(pc.connectionState==='connected')go();else pc.addEventListener('connectionstatechange',()=>{if(pc.connectionState==='connected')go()})}

/* ================= host (control) ================= */
let S=null,CODE=null,B=null,PEER=null,CONNS=new Map(),ONLINE=new Set(),TM=null,TMI=null,saveT=null;
const HCAM=new CamSender('host');
const ents=()=>Object.entries(S.ents).sort((a,b)=>a[1].j-b[1].j);
const entryOf=pid=>S.mode==='team'?(S.devs[pid]&&S.devs[pid].e):pid;
const stageIds=()=>[...CONNS.values()].filter(x=>x.role==='stage'&&x.c.open).map(x=>x.c.peer);
function setNet(cls,txt){for(const n of [$('#hNet'),$('#pNet')]){n.className='net '+cls;n.querySelector('span').textContent=txt}}
function commit(){if(!S)return;S.updatedAt=Date.now();clearTimeout(saveT);saveT=setTimeout(saveSession,300);pushState();renderHost()}
function saveSession(){if(S&&CODE)IDB.put('sessions',{code:CODE,S:clone(S)}).catch(storeErr)}
const hostSounds=()=>!!S&&(S.ctl||'mod')==='mod'&&!stageIds().length;
const PLAY=()=>!!S&&!!S.ctl&&S.ctl!=='mod';
async function enterHost(code){showView('host');document.body.classList.add('full');const tok=viewTok;CODE=code;S=null;B=null;ONLINE=new Set();CONNS=new Map();
  $('#hCode').textContent=code;$('#hName').textContent='';$('#hPlayers').innerHTML='';$('#hBoard').innerHTML='<div class="empty" style="grid-column:1/-1">Lade…</div>';
  let rec=null,bs=null;try{rec=await IDB.get('sessions',code);bs=await IDB.get('sessions','B:'+code)}catch{}
  if(tok!==viewTok)return;
  if(!rec){$('#hBoard').innerHTML=`<div class="empty" style="grid-column:1/-1">Raum ${esc(code)} ist auf diesem Gerät nicht gespeichert. <a href="#">Zur Startseite</a></div>`;return}
  S=rec.S;S.ctl=S.ctl||'mod';S.game=S.game||'board';S.buzz=Object.assign({open:false,q:[],x:[],ex:null},S.buzz||{});S.devs=S.devs||{};S.avs=S.avs||{};S.kick=S.kick||{};S.hostP=S.hostP||{n:'Spielleiter',emo:'🎙️'};S.hostCrop=S.hostCrop||{z:1,x:0,y:0};
  if(S.set&&S.set.phone===false&&S.set.hideAll===undefined)S.set.hideAll=true;
  if(!S.rules)S.rules=normRules(null,S.game==='list'?'list':'board');
  S.set=Object.assign({timer:0,atime:0,bsnd:'klassik',hideB:false,hideA:false,hideAll:false,ftime:45,auto:true,neg:true,phone:true,rule:true,sound:true},S.set||{});for(const d of Object.values(S.devs))d.cam=false;
  B=bs&&bs.B?normAny(bs.B):null;S.round=S.round||1;if(S.game==='board'&&B&&S.round===2&&B.cats2){B.cats1=B.cats;B.cats=B.cats2}
  if(S.game==='poker'){if(bs&&bs.B)B=normPoker(bs.B);if(!S.pk)S.pk=pkInit(B)}
  if(PLAY()){if(S.cur&&S.cur.phase!=='a'){S.cur.aw=null;S.buzz={open:false,q:[],x:S.buzz.x||[],ex:null};S.cur.phase=S.cur.phase==='dd'?'dd':'a'}enterPlayHost(code);return}S.lused=S.lused||{};S.li=S.li|0;if(S.game==='list'&&B&&!Array.isArray(B.qs))B=null;if(S.game==='poker'&&bs&&bs.B)B=normPoker(bs.B);if(S.game==='list'&&bs&&bs.B)B=normList(bs.B);
  document.body.classList.toggle('freemode',S.game!=='board');$('#hFree').hidden=S.game!=='free';$('#hFinal').hidden=S.game!=='board';$('#hPk').hidden=S.game!=='poker';$('#hBoardWrap').hidden=S.game==='poker';$('#hBuzzSet').hidden=S.game==='poker';$('#hUndo').hidden=$('#hEndBtn').hidden=S.game==='poker';
  renderHost();hostConnect(code);
  const kh=e=>hostKeys(e);document.addEventListener('keydown',kh);cleanup.push(()=>document.removeEventListener('keydown',kh));
  cleanup.push(()=>{clearTimeout(saveT);saveSession();HCAM.stop();$('#hCam').classList.remove('on');$('#hCam').textContent='Meine Kamera senden'})}
function joinUrl(){return baseUrl()+'#join-'+CODE}
function stageUrl(){return baseUrl()+'#stage-'+CODE}
async function copy(t,msg){try{await navigator.clipboard.writeText(t);toast(msg)}catch{prompt?toast(t,8000):0}}
$('#hCopyJoin').addEventListener('click',()=>copy(joinUrl(),'Spieler-Link kopiert – in Discord posten'));
$('#hCopyStage').addEventListener('click',()=>copy(stageUrl(),'Stream-Link kopiert – in OBS als Browserquelle (1920×1080) einfügen'));

function hostConnect(code){
  if(!hasPeer){setNet('bad','Offline');return}
  const tok=viewTok;let tries=0,p=null,retry=null;
  const start=async()=>{if(tok!==viewTok)return;setNet('','Verbinde…');await iceReady();if(tok!==viewTok)return;
    p=new Peer(CFG.peerPrefix+code,peerOpts());PEER=p;
    p.on('open',()=>{tries=0;setNet('on','Online');HCAM.sync(p,stageIds())});
    p.on('connection',c=>attachConn(c));
    p.on('disconnected',()=>{if(p.destroyed||tok!==viewTok)return;setNet('bad','Verbindung unterbrochen…');clearTimeout(retry);retry=setTimeout(()=>{if(!p.destroyed)try{p.reconnect()}catch{}},2500)});
    p.on('error',e=>{if(tok!==viewTok)return;
      if(e.type==='unavailable-id'){p.destroy();if(++tries<10){setNet('bad','Code wird freigegeben…');retry=setTimeout(start,3000)}else{setNet('bad','Code belegt');newCodeOffer()}}
      else if(NETERR.includes(e.type)){setNet('bad','Keine Verbindung');if(!p.open){p.destroy();retry=setTimeout(start,5000)}}
      else if(e.type!=='peer-unavailable')console.warn('peer',e.type)})};
  start();cleanup.push(()=>{clearTimeout(retry);try{p&&p.destroy()}catch{}PEER=null;CONNS.clear()})}
async function newCodeOffer(){if(!(await ask({title:'Code ist belegt',text:'Dieser Raum-Code wird gerade woanders benutzt. Neuen Code erzeugen?',ok:'Neuer Code'})))return;
  const old=CODE,c=mkCode();S.code=c;try{await IDB.put('sessions',{code:c,S:clone(S)});const bs=await IDB.get('sessions','B:'+old);if(bs)await IDB.put('sessions',{code:'B:'+c,B:bs.B});await IDB.del('sessions',old);await IDB.del('sessions','B:'+old)}catch(e){storeErr(e)}location.hash='host-'+c}
function attachConn(c){
  c.on('open',()=>{if(!CONNS.has(c.connectionId))CONNS.set(c.connectionId,{c,pid:null,role:null,sent:new Set()})});
  c.on('data',d=>{try{onMsg(c,d)}catch(err){console.warn(err)}});
  c.on('close',()=>{const x=CONNS.get(c.connectionId);CONNS.delete(c.connectionId);if(!x)return;if(x.role==='stage'){pushState();renderHint()}if(x.pid){if(S.devs[x.pid]&&![...CONNS.values()].some(y=>y.pid===x.pid))S.devs[x.pid].cam=false;refreshOnline();pushState();renderHPlayers()}});
  c.on('error',()=>{})}
function refreshOnline(){ONLINE=new Set([...CONNS.values()].map(x=>x.pid).filter(Boolean))}
function nextColor(){const used=new Set(Object.values(S.ents).map(x=>x.c));let c=0;while(used.has(c)&&c<COLORS.length)c++;return c%COLORS.length}
function onMsg(c,m){if(!S||!m||typeof m!=='object')return;let x=CONNS.get(c.connectionId);if(!x){x={c,pid:null,role:null,sent:new Set()};CONNS.set(c.connectionId,x)}
  if(m.t==='stage'){x.role='stage';x.sent=new Set();sendTo(x,pubState(true));sendInkAll(x);pushState();renderHint();return}
  if(m.t==='hello'){if(!validId(m.pid))return;x.pid=m.pid;x.role='player';x.sent=new Set();refreshOnline();
    if(S.kick[m.pid]){c.send({t:'kicked'});return}
    if(S.ctl==='alone'&&m.pid!==ME.pid){c.send({t:'full'});return}
    const n=clean(m.n)||'Spieler',emo=clean(m.emo,8)||'🙂';const d=S.devs[m.pid]||(S.devs[m.pid]={n,e:null,j:Date.now(),cam:false,crop:{z:1,x:0,y:0}});d.n=n;d.emo=emo;
    if(S.mode==='solo'){if(!S.ents[m.pid]){S.ents[m.pid]={n,s:S.game==='poker'&&S.pk?S.pk.set.chips:0,c:nextColor(),j:Date.now(),ph:1};if(!S.turn)S.turn=m.pid;toast(n+' ist beigetreten',2000)}else S.ents[m.pid].n=n;d.e=m.pid}
    else{if(!d.e&&validId(m.team)&&S.ents[m.team])d.e=m.team;if(!d.e)toast(n+' ist beigetreten und wählt ein Team',2500)}
    commit();sendInkAll(x);return}
  if(!x.pid||S.kick[x.pid])return;const pid=x.pid,d=S.devs[pid];if(!d)return;
  if(S.game==='poker'&&pkMsg(entryOf(pid),m))return;
  if(PLAY()&&autoMsg(entryOf(pid),m))return;
  if(m.t==='ink'||m.t==='inkclr'){onInk(c,entryOf(pid),m);return}
  if(m.t==='avatar'){if(m.d===''){delete S.avs[pid];commit()}else if(safeSrc(m.d)&&m.d.length<120000){S.avs[pid]=m.d;commit()}}
  else if(m.t==='cam'){d.cam=!!m.on;if(m.crop)d.crop={z:+m.crop.z||1,x:+m.crop.x||0,y:+m.crop.y||0};commit()}
  else if(m.t==='team'&&S.mode==='team'&&validId(m.team)&&S.ents[m.team]){d.e=m.team;commit()}
  else if(m.t==='buzz')onBuzz(entryOf(pid),String(m.k||''));
  else if(m.t==='wager'||m.t==='answer'){const F=S.fin,e=entryOf(pid);if(!F||m.k!==F.k||!e||!S.ents[e])return;
    if(m.t==='wager'&&F.phase==='wager'&&!F.ho[e]){F.w[e]=Math.max(0,Math.min(Math.max(0,S.ents[e].s),Math.round(Number(m.w)||0)));commit()}
    if(m.t==='answer'&&F.phase==='q'){F.a[e]=clean(m.a,200);commit()}
    if(PLAY())autoFinCheck()}}
let pushQ=false;
function pushState(){if(pushQ)return;pushQ=true;queueMicrotask(()=>{pushQ=false;if(!S)return;HCAM.sync(PEER,stageIds());if(!CONNS.size)return;const P=pubState(false),SP=pubState(true);for(const x of CONNS.values()){if(x.role==='stage')sendTo(x,SP);else if(x.pid)sendTo(x,P)}})}
function hideFor(x){const C=S.cur;if(!C||C.phase!=='q')return false;const bz=S.buzz.q[0];if(!bz)return false;if(S.set.hideA)return true;return !!S.set.hideB&&entryOf(x.pid)===bz}
function sendTo(x,P){try{if(!x.c.open)return;const stage=x.role==='stage';if(!stage&&S.game==='poker')P=Object.assign({},P,{pk:pkPub(entryOf(x.pid))});if(!stage&&P.cur&&hideFor(x))P=Object.assign({},P,{cur:Object.assign({},P.cur,{txt:'',img:'',hid:P.cur.hid||1})});
  if(!stage&&P.cur&&P.cur.t==='draw'&&S.cur&&S.cur.drawer&&entryOf(x.pid)===S.cur.drawer){const q=curClue();P=Object.assign({},P,{cur:Object.assign({},P.cur,{term:q?q.a:''})})}
  if(S.cur&&S.cur.t==='audio'&&(stage||PLAY())){const q=curClue();if(q&&okAud(q.au)){const k='au'+S.cur.k;if(!x.sent.has(k)){x.sent.add(k);x.c.send({t:'aud',k:S.cur.k,d:q.au})}}}
  if(S.set.bsnd==='eigen'&&okSnd(S.bsndD)){const k='bs:'+hash(S.bsndD);if(!x.sent.has(k)){x.sent.add(k);x.c.send({t:'bsnd',d:S.bsndD})}}
  x.c.send({t:stage?'sstate':'state',s:P});
  for(const[k,d]of pubImgs(stage))if(!x.sent.has(k)){x.sent.add(k);x.c.send({t:'img',k,d})}
  for(const[pid,d]of Object.entries(S.avs)){const k='av:'+pid+':'+hash(d);if(!x.sent.has(k)){x.sent.add(k);x.c.send({t:'av',pid,d})}}}catch(e){console.warn(e)}}
function curClue(){if(!S||!S.cur||!B)return null;if(S.cur.list)return B.qs&&B.qs[S.cur.li]||null;if(S.cur.free||!B.cats)return null;return B.cats[S.cur.c]?B.cats[S.cur.c].clues[S.cur.r]:null}
/* Fragenlisten (50 Fragen) */
const isList=()=>!!S&&S.game==='list'&&!!B&&Array.isArray(B.qs);
function nextLi(from){const N=B.qs.length;for(let i=0;i<N;i++){const j=(from+i)%N;if(!S.lused[j])return j}return -1}
function listCur(li){const q=B.qs[li],bv=Math.max(1,Math.round(Number(S.lpts||B.pts)||1));return{k:uid(6),list:true,li,bv,v:RU().r==='n'?nPl():bv,cat:'Frage '+(li+1)+' / '+B.qs.length,dd:false,phase:'q',ddp:null,w:0,att:[],aw:null,h:q.h||''}}
function openListQ(){if(!isList()||S.cur||S.status!=='play')return;S.li=Math.max(0,Math.min(B.qs.length-1,S.li|0));S.cur=listCur(S.li);S.buzz={open:false,q:[],x:[],ex:null};
  if(S.set.auto){S.buzz.open=true;startTimer()}if(hostSounds())SFX.open();commit()}
function autoListOpen(){if(!isList()||S.cur||S.status!=='play')return;const li=nextLi(S.li|0);if(li<0){S.status='end';commit();return}S.li=li;S.cur=listCur(li);S.buzz={open:false,q:[],x:[],ex:null};
  if(S.ctl==='alone'){S.cur.aw=onlineEnts()[0]||ents().map(x=>x[0])[0]||null;startAns();commit()}else autoOpenBuzz()}
const devShow=()=>!S.set.hideAll&&(S.set.phone!==false||PLAY());
function pubImgs(stage){const r=[];if(!B||(!stage&&!devShow()))return r;const q=curClue(),C=S.cur;
  if(C&&q){if(C.phase!=='dd'&&q.qi)r.push(['q'+C.k,q.qi]);if(C.phase==='a'&&q.ai)r.push(['a'+C.k,q.ai])}
  const F=S.fin;if(F&&S.status==='final'){if((F.phase==='q'||F.phase==='a')&&B.fin.qi)r.push(['f'+F.k,B.fin.qi]);if(F.ans&&B.fin.ai)r.push(['g'+F.k,B.fin.ai])}return r}
function pubState(stage){const show=stage||devShow(),C=S.cur,q=curClue(),F=S.fin;
  const E={};for(const[id,e]of Object.entries(S.ents))E[id]={n:e.n,s:e.s,c:e.c};
  const D={};for(const[pid,d]of Object.entries(S.devs))if(!S.kick[pid])D[pid]={n:d.n,e:d.e||null,emo:d.emo||'🙂',cam:!!d.cam,crop:d.crop||null};
  let cur=null;if(C){const txt=C.free?(C.q||''):(q?q.q:'');cur={k:C.k,free:!!C.free,cat:C.cat,v:C.v,ph:C.phase,dd:C.dd,ddp:C.ddp,w:C.w,txt:show&&C.phase!=='dd'?txt:'',img:show&&C.phase!=='dd'&&q&&q.qi?'q'+C.k:'',ans:show&&C.phase==='a'&&q?q.a:'',aimg:show&&C.phase==='a'&&q&&q.ai?'a'+C.k:'',t:C.t||'classic',sw:C.sw||0,ap:C.ap||null,vp:C.vp||null,drawer:C.drawer||null,gs:C.gs||[],drp:!!C.drp,vu:(stage||PLAY())&&q&&C.t==='video'?q.vu:'',vs:q&&C.t==='video'?q.vs:0,ve:q&&C.t==='video'?q.ve:0,hid:!stage&&S.set.hideAll?2:0,list:!!C.list,hint:show&&C.phase==='a'&&q&&q.h?q.h:'',aw:C.aw||null,ddmax:C.phase==='dd'&&B?ddMax():0,att:(C.att||[]).map(a=>({e:a.e,a:a.a,ok:!!a.ok,fl:!!a.fl,pass:!!a.pass,vs:Object.keys(a.v||{})}))}}
  const P={n:S.name,round:S.round||1,bs:S.set.bsnd||'klassik',list:isList()?{n:B.qs.length,i:S.li|0,done:Object.keys(S.lused).length,t:B.title}:null,ctl:S.ctl||'mod',on:PLAY()?onlineEnts():[],st:S.status,game:S.game,mode:S.mode,rule:!!S.set.rule,ents:E,order:ents().map(x=>x[0]),devs:D,turn:S.turn,kick:Object.keys(S.kick),
    host:{n:S.hostP.n,emo:S.hostP.emo,cam:!!HCAM.stream,crop:S.hostCrop},stages:stageIds(),cur,buzz:{open:S.buzz.open,q:S.buzz.q,x:S.buzz.x,ex:S.buzz.ex},
    tm:TMI?{d:TMI.dur,r:TMI.end-Date.now(),k:TMI.kind}:null,
    fin:F&&S.status==='final'?{k:F.k,ph:F.phase,cat:F.cat,txt:show&&(F.phase==='q'||F.phase==='a')?B.fin.q:'',img:show&&(F.phase==='q'||F.phase==='a')&&B.fin.qi?'f'+F.k:'',ans:F.ans&&show?B.fin.a:'',aimg:F.ans&&show&&B.fin.ai?'g'+F.k:'',wd:Object.keys(F.w),ad:Object.keys(F.a),w:F.phase==='a'?F.w:{},a:F.phase==='a'?F.a:{},res:F.res,fv:Object.fromEntries(Object.entries(F.v||{}).map(([e,v])=>[e,Object.keys(v)]))}:null};
  if(S.game==='poker')P.pk=pkPub(stage?'stage':null);P.src=S.src||'own';
  if(stage)P.snd=!!S.set.sound;if((stage||PLAY())&&B&&S.game==='board'&&B.cats){P.board={cats:B.cats.map(c=>c.name),vals:B.cats[0]?B.cats[0].clues.map((_,r)=>B.cats.map(c=>c.clues[r].v)):[],blank:B.cats.map(c=>c.clues.map(q=>!filled(q)||(PLAY()&&c.t==='draw'))),used:S.used}}
  return P}

/* host rendering */
function renderHList(){const on=isList();$('#hList').hidden=!on;if(!on)return;$('#hlRep').hidden=!['pietsmiet','schmobin','quizraster'].includes(S.src);{const R=RU(),need=R.r==='v'||R.m==='v'||R.o==='v';$('#hlPts').hidden=$('label[for=hlPts]').hidden=!need}const N=B.qs.length,li=Math.max(0,Math.min(N-1,S.li|0)),q=B.qs[li],done=Object.keys(S.lused).length;
  $('#hlNum').textContent='Frage '+(li+1)+' / '+N;$('#hlLeft').textContent=done+' gespielt'+(S.lused[li]?' · diese Frage war schon dran':'');$('#hlQ').textContent=q.q;$('#hlA').textContent=q.a+(q.h?'  ('+q.h+')':'');
  $('#hlNote').textContent=[B.note,B.yt?'Folge: '+B.yt:''].filter(Boolean).join(' · ');$('#hlNote').hidden=!B.note&&!B.yt;if(document.activeElement!==$('#hlPts'))$('#hlPts').value=S.lpts||B.pts||1;$('#hlGo').disabled=!!S.cur||S.status!=='play'}
$('#hlPrev').addEventListener('click',()=>{if(!isList()||S.cur)return;S.li=Math.max(0,(S.li|0)-1);commit()});
$('#hlNext').addEventListener('click',()=>{if(!isList()||S.cur)return;S.li=Math.min(B.qs.length-1,(S.li|0)+1);commit()});
$('#hlPts').addEventListener('change',e=>{if(!S)return;const v=Math.round(Number(e.target.value));if(v>0){S.lpts=Math.min(100000,v);commit()}});
$('#hlGo').addEventListener('click',()=>{ac();openListQ()});
function renderHost(){if(!S)return;if(PLAY()){$('#hClue').hidden=true;$('#hFin').hidden=true;renderHostBar();return}if(S.game==='poker'){$('#hName').textContent=S.name;$('#hClue').hidden=true;$('#hFin').hidden=true;renderHPk();renderHPlayers();renderHint();$('#hUndo').disabled=true;return}renderHList();$('#hRound2').hidden=!canRound2();$('#hName').textContent=S.name;renderHBoard();renderHPlayers();renderClue();renderFin();renderHint();$('#hFinal').disabled=!(B&&B.fin&&B.fin.q);$('#hUndo').disabled=!S.hist.length;$('#hAddName').placeholder=S.mode==='team'?'Team hinzufügen':'Spieler ohne Gerät'}
function renderHint(){if(!S)return;const n=stageIds().length;$('#hHint').textContent=n?`Stream-Ausgabe verbunden (${n})`:'Keine Stream-Ausgabe offen – Stream-Link in OBS einfügen'}
function renderHBoard(){const el=$('#hBoard');if(S.game!=='board')return;if(!B){el.innerHTML='<div class="empty" style="grid-column:1/-1">Board fehlt.</div>';return}
  const C=B.cats.length,R=rowsOf(B);el.style.setProperty('--cols',C);el.style.setProperty('--rows',R);
  let h=B.cats.map(c=>`<div class="bh">${esc(c.name)}</div>`).join('');
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){const q=B.cats[c].clues[r],used=S.used[c+'_'+r],blank=!filled(q);h+=`<button class="bc" data-c="${c}" data-r="${r}" ${used||blank?'disabled':''} aria-label="${esc(B.cats[c].name+' '+q.v)}">${used||blank?'':esc(fmt(q.v))}</button>`}
  el.innerHTML=h}
function membersOf(id){return Object.entries(S.devs).filter(([pid,d])=>d.e===id&&!S.kick[pid])}
function entAv(id){if(S.mode==='team')return{emo:'👥',img:''};const d=S.devs[id];return{emo:d?d.emo:'🙂',img:S.avs[id]||''}}
function renderHPlayers(){if(!S)return;const L=ents();
  let h=L.map(([id,e])=>{const mem=S.mode==='team'?membersOf(id):(S.devs[id]?[[id,S.devs[id]]]:[]);const on=mem.some(([p])=>ONLINE.has(p)),cam=mem.some(([p,d])=>d.cam&&ONLINE.has(p));const a=entAv(id);
    const meta=S.mode==='team'?(mem.length?esc(mem.map(([,d])=>d.n).join(', ')):'noch niemand'):(e.ph?`<i class="${on?'on':''}"></i>${on?'verbunden':'offline'}${cam?' · Kamera':''}`:'ohne Gerät');
    const isT=S.turn===id&&S.game==='board';return`<div class="pc${isT?' turn':''}"><span class="av">${avHTML(a.emo,a.img)}</span><button class="nm" data-turn="${id}" title="Ist am Zug">${esc(e.n)}</button><span class="meta">${meta}${isT?' · <b class="acc">am Zug</b>':''}</span><button class="pts${e.s<0?' neg':''}" data-edit="${id}" title="Punkte bearbeiten">${esc(fmt(e.s))}</button><span class="ad"><button data-adj="${id}" data-d="-1">−</button><button data-adj="${id}" data-d="1">+</button><button data-kick="${id}" aria-label="Entfernen">Entfernen</button></span></div>`}).join('');
  if(!L.length)h=`<p class="mut small">${S.mode==='team'?'Leg unten Teams an.':'Noch niemand da. Spieler-Link in Discord posten.'}</p>`;
  if(S.mode==='team'){const un=Object.entries(S.devs).filter(([p,d])=>!d.e&&!S.kick[p]&&ONLINE.has(p));if(un.length)h+=`<p class="mut small">Ohne Team: ${esc(un.map(([,d])=>d.n).join(', '))}</p>`}
  $('#hPlayers').innerHTML=h}
$('#hBoard').addEventListener('click',e=>{const b=e.target.closest('.bc');if(b&&!b.disabled){ac();openClue(+b.dataset.c,+b.dataset.r)}});
$('#hAdd').addEventListener('submit',e=>{e.preventDefault();const n=clean($('#hAddName').value);if(!n||!S)return;const id=(S.mode==='team'?'T':'L')+uid(9);S.ents[id]={n,s:0,c:nextColor(),j:Date.now(),ph:0};if(S.mode==='solo')S.devs[id]={n,e:id,emo:EMOJIS[Math.floor(Math.random()*EMOJIS.length)],cam:false,local:1};if(!S.turn)S.turn=id;$('#hAddName').value='';commit()});
$('#hPlayers').addEventListener('click',async e=>{const t=e.target.closest('button');if(!t||!S)return;
  if(t.dataset.turn){S.turn=S.turn===t.dataset.turn?null:t.dataset.turn;commit()}
  else if(t.dataset.adj){const p=S.ents[t.dataset.adj];if(!p)return;const step=(S.game==='poker'&&S.pk&&S.pk.lv?S.pk.lv.bb:S.cur?(S.cur.dd?S.cur.w:S.cur.v):(B&&B.cats?B.cats[0].clues[0].v:100))||100;const d=step*(+t.dataset.d);p.s+=d;S.hist.push({p:t.dataset.adj,d});S.hist=S.hist.slice(-30);commit()}
  else if(t.dataset.edit){const id=t.dataset.edit,p=S.ents[id];if(!p)return;const v=await ask({title:'Punkte von '+p.n,value:String(p.s),type:'number',ok:'Speichern'});if(v===null||!S.ents[id])return;const n=Math.round(Number(v));if(Number.isFinite(n)&&n!==p.s){S.hist.push({p:id,d:n-p.s});S.hist=S.hist.slice(-30);p.s=n;commit()}}
  else if(t.dataset.kick)removeEntry(t.dataset.kick)});
async function removeEntry(id){const p=S.ents[id];if(!p)return;if(!(await ask({title:p.n+' entfernen?',text:S.mode==='team'?'Die Mitglieder können danach ein anderes Team wählen.':'Der Spieler verschwindet aus dem Spiel.',ok:'Entfernen',danger:true})))return;
  delete S.ents[id];if(S.turn===id)S.turn=null;S.buzz.q=S.buzz.q.filter(x=>x!==id);if(S.buzz.ex===id)S.buzz.ex=null;
  if(S.mode==='team'){for(const d of Object.values(S.devs))if(d.e===id)d.e=null}else{if(p.ph){S.kick[id]=1;for(const x of CONNS.values())if(x.pid===id)try{x.c.send({t:'kicked'})}catch{}}delete S.devs[id];delete S.avs[id]}
  commit()}

/* clue flow */
function openClue(c,r){const q=B.cats[c].clues[r],t=B.cats[c].t||'classic';if(document.activeElement)document.activeElement.blur();
  S.cur={k:uid(6),c,r,bv:q.v,v:RU().r==='n'?nPl():q.v,cat:B.cats[c].name,dd:!!q.dd&&t!=='draw',phase:q.dd&&t!=='draw'?'dd':'q',ddp:q.dd&&S.turn&&S.ents[S.turn]?S.turn:null,w:0,t,sw:t==='smoothie'?1:0,ap:{n:0,on:false},vp:{n:0,on:false}};S.buzz={open:false,q:[],x:[],ex:null};
  if(t==='draw'){Object.assign(S.cur,{phase:'pick',drawer:null,gs:[],ink:[]});INK.clear();if(hostSounds())SFX.open();commit();return}
  if(!q.dd){if(S.set.rule&&S.turn&&S.ents[S.turn]){S.buzz.ex=S.turn;S.buzz.open=true;startTimer()}else if(S.set.auto){S.buzz.open=true;startTimer()}if(hostSounds())SFX.open()}else if(hostSounds())SFX.dd();
  commit()}
function openFree(){const v=Math.round(Number($('#hFreeVal').value))||100;S.cur={k:uid(6),free:true,v,q:clean($('#hFreeQ').value,200),cat:'Buzzer-Runde',dd:false,phase:'q',w:0};S.buzz={open:true,q:[],x:[],ex:null};startTimer();if(hostSounds())SFX.open();commit()}
$('#hFreeGo').addEventListener('click',()=>{ac();openFree()});
function openBuzz(){if(!S.cur||S.cur.dd||S.cur.phase!=='q')return;S.buzz.open=true;if(!S.buzz.q.length)startTimer();commit()}
function closeBuzz(){S.buzz.open=false;stopTimer();commit()}
function passAll(noCommit){const b=S.buzz;if(!b.ex)return;if(!b.x.includes(b.ex))b.x.push(b.ex);b.q=b.q.filter(x=>x!==b.ex);b.ex=null;b.open=true;startTimer();if(!noCommit)commit()}
function reveal(noCommit){if(!S.cur)return;S.cur.phase='a';S.cur.sw=0;S.buzz.open=false;stopTimer();if(!noCommit)commit()}
function onBuzz(e,k){if(!S||!S.cur||S.cur.k!==k||!S.buzz.open||S.cur.phase!=='q'||S.cur.dd||!e||!S.ents[e])return;const b=S.buzz;if(b.ex&&b.ex!==e)return;if(b.q.includes(e)||b.x.includes(e))return;b.q.push(e);if(b.q.length===1){stopTimer();if(hostSounds())playBuzz(S.set.bsnd,S.bsndD);if(S.set.atime>0)startTimer(S.set.atime,'mans')}commit()}
function judge(id,ok){if(!S.cur)return;const p=S.ents[id];if(!p)return;const val=clueVal(),b=S.buzz;
  if(ok){p.s+=val;S.hist.push({p:id,d:val});S.turn=id;if(hostSounds())SFX.right();reveal(true)}
  else{if(S.cur.dd){p.s-=val;S.hist.push({p:id,d:-val})}else applyWrong(id,curBV());if(hostSounds())SFX.wrong();b.q=b.q.filter(x=>x!==id);if(!b.x.includes(id))b.x.push(id);
    if(S.cur.dd)reveal(true);else if(b.ex===id){b.ex=null;b.open=true;startTimer()}else if(b.open&&!b.q.length)startTimer();else if(b.q.length&&S.set.atime>0)startTimer(S.set.atime,'mans')}
  S.hist=S.hist.slice(-30);commit()}
function closeClue(used){if(!S.cur)return;const wasList=!!S.cur.list,li=S.cur.li;if(used&&wasList)S.lused[li]=1;else if(used&&!S.cur.free)S.used[S.cur.c+'_'+S.cur.r]=1;S.cur=null;S.buzz={open:false,q:[],x:[],ex:null};stopTimer();
  if(wasList&&used){const n=nextLi(li+1);if(n>=0)S.li=n;else if(PLAY())S.status='end';else toast('Alle Fragen der Liste gespielt.',5000)}
  if(PLAY()){if(used&&!wasList)autoAfterClose();commit();if(wasList&&used&&S.status==='play'&&S.ctl==='alone')setTimeout(()=>{if(S&&!S.cur)autoListOpen()},400);else if(wasList&&used&&S.status==='play')setTimeout(()=>{if(S&&!S.cur)autoListOpen()},1200);return}
  if(used&&B&&S.game==='board'){const total=B.cats.reduce((n,c)=>n+c.clues.filter(filled).length,0);if(Object.keys(S.used).length>=total)toast(canRound2()?'Board 1 ist durch. Unten auf „Board 2 starten“ klicken.':B.fin.q?'Alle Felder gespielt. Zeit fürs Finale.':'Alle Felder gespielt.',5000)}commit()}
/* Board 2 */
function canRound2(){return!!S&&S.game==='board'&&!!B&&B.rounds===2&&!!B.cats2&&(S.round||1)===1}
function startRound2(noCommit){if(!canRound2())return;S.round=2;B.cats1=B.cats;B.cats=B.cats2;S.used={};S.cur=null;S.buzz={open:false,q:[],x:[],ex:null};stopTimer();if(hostSounds())SFX.dd();if(!noCommit)commit()}
$('#hRound2').addEventListener('click',async()=>{if(!canRound2())return;if(!(await ask({title:'Board 2 starten?',text:'Board 2 mit doppelten Punkten. Offene Felder von Board 1 verfallen.',ok:'Board 2 starten'})))return;startRound2()});
/* Zeichnen: Live-Striche */
const INK=new Map();const INKCOL=['#111111','#ffffff','#e5484d','#ff9f1c','#ffd23f','#22c06e','#3fa7ff','#8e6bff','#8b5a2b'];
function inkAdd(st,m){if(typeof m.id!=='string'||m.id.length>16||!Array.isArray(m.p))return null;let s=st.get(m.id);if(!s){if(st.size>800)return null;s={c:INKCOL.includes(m.c)?m.c:'#111111',w:Math.max(2,Math.min(60,+m.w||6)),p:[]};st.set(m.id,s)}const from=s.p.length;const p=m.p.slice(0,600).map(v=>Math.max(0,Math.min(1000,Math.round(+v)||0)));if(p.length%2)p.pop();s.p.push(...p);return{s,from}}
function inkStroke(ctx,s,from){const W=ctx.canvas.width,H=ctx.canvas.height,P=s.p;if(P.length<2)return;ctx.strokeStyle=s.c;ctx.fillStyle=s.c;ctx.lineWidth=s.w*W/1280;ctx.lineCap='round';ctx.lineJoin='round';const i0=Math.max(0,(from||0)-2);
  if(P.length===2||(i0===0&&P.length===2)){ctx.beginPath();ctx.arc(P[0]*W/1000,P[1]*H/1000,ctx.lineWidth/2,0,7);ctx.fill();return}ctx.beginPath();ctx.moveTo(P[i0]*W/1000,P[i0+1]*H/1000);for(let i=i0+2;i<P.length;i+=2)ctx.lineTo(P[i]*W/1000,P[i+1]*H/1000);ctx.stroke()}
function inkRedraw(cv,st){if(!cv)return;const x=cv.getContext('2d');x.fillStyle='#ffffff';x.fillRect(0,0,cv.width,cv.height);for(const s of st.values())inkStroke(x,s,0)}
function sendInkAll(x){if(!S||!S.cur||S.cur.t!=='draw'||!INK.size)return;try{x.c.send({t:'inkall',k:S.cur.k,ink:[...INK.entries()].map(([id,s])=>({id,c:s.c,w:s.w,p:s.p}))})}catch{}}
function onInk(c,e,m){const C=S.cur;if(!C||C.t!=='draw'||C.k!==m.k||C.phase==='pick'||!e||e!==C.drawer)return;
  if(m.t==='inkclr'){INK.clear();inkRedraw($('#cInk'),INK)}else{const r=inkAdd(INK,m);if(!r)return;inkStroke($('#cInk').getContext('2d'),r.s,r.from)}
  for(const x of CONNS.values()){if(x.c===c||!x.c.open)continue;if(x.role==='stage'||x.pid)try{x.c.send(m.t==='inkclr'?{t:'inkclr',k:C.k}:{t:'ink',k:C.k,id:m.id,c:m.c,w:m.w,p:m.p})}catch{}}}
function renderPick(){const C=S.cur,L=ents();$('#cPickD').innerHTML=L.map(([id,p])=>`<button class="chip${C.drawer===id?' on':''}" data-pd="${id}">${esc(p.n)}</button>`).join('')||'<span class="mut">Noch keine Spieler.</span>';
  $('#cPickG').innerHTML=L.map(([id,p])=>`<button class="chip${C.gs.includes(id)?' on':''}" data-pg="${id}" ${id===C.drawer?'disabled':''}>${esc(p.n)}</button>`).join('');
  $('#cPickGo').disabled=!C.drawer||!C.gs.length;$('#cPickInfo').textContent=C.drawer?C.gs.length+' raten mit':'Erst den Maler wählen'}
$('#cPick').addEventListener('click',e=>{const C=S&&S.cur;if(!C||C.phase!=='pick')return;const d=e.target.closest('[data-pd]'),g=e.target.closest('[data-pg]');
  if(d){C.drawer=d.dataset.pd;C.gs=ents().map(x=>x[0]).filter(id=>id!==C.drawer);commit()}else if(g&&!g.disabled){const id=g.dataset.pg;C.gs=C.gs.includes(id)?C.gs.filter(x=>x!==id):C.gs.concat(id);commit()}
  else if(e.target.id==='cPickGo'&&C.drawer&&C.gs.length){C.phase='q';S.buzz={open:false,q:[],x:ents().map(x=>x[0]).filter(id=>!C.gs.includes(id)),ex:null};if(S.set.auto){S.buzz.open=true;startTimer()}commit()}});
function judgeDrawer(){const C=S.cur;if(!C||!C.drawer||C.drp)return;const p=S.ents[C.drawer];if(!p)return;const val=clueVal();p.s+=val;C.drp=1;S.hist.push({p:C.drawer,d:val});S.hist=S.hist.slice(-30);if(hostSounds())SFX.right();commit()}
/* Audio/Video starten */
let HAUD=null;
function mediaCmd(on){const C=S&&S.cur;if(!C||(C.t!=='audio'&&C.t!=='video'))return;const k=C.t==='audio'?'ap':'vp';C[k]={n:(C[k]?C[k].n:0)+1,on};
  if(C.t==='audio'&&!stageIds().length){const q=curClue();if(on&&q&&q.au){if(!HAUD)HAUD=new Audio();HAUD.src=q.au;HAUD.currentTime=0;HAUD.play().catch(()=>{})}else if(HAUD)HAUD.pause()}commit()}
$('#cPlay').addEventListener('click',()=>{ac();mediaCmd(true)});$('#cStop').addEventListener('click',()=>mediaCmd(false));
let swT=null;$('#cSw').addEventListener('input',e=>{const C=S&&S.cur;if(!C||C.t!=='smoothie')return;C.sw=1-(+e.target.value/100);$('#cSwV').textContent=e.target.value+' %';drawSwirlImg($('#cSwC'),curClue()&&curClue().qi,C.sw);clearTimeout(swT);swT=setTimeout(pushState,60)});
/* Smoothie: Strudel-Verzerrung */
const SWIMG=new Map();
function swImg(src,cb){if(!src)return null;let im=SWIMG.get(src);if(!im){im=new Image();im.onload=()=>cb&&cb();im.src=src;SWIMG.set(src,im);if(SWIMG.size>12)SWIMG.delete(SWIMG.keys().next().value)}return im.complete&&im.naturalWidth?im:null}
function drawSwirlImg(cv,src,sw){if(!cv)return;const im=swImg(src,()=>drawSwirlImg(cv,src,sw));if(!im)return;const max=640,k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*k)),h=Math.max(1,Math.round(im.naturalHeight*k));
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}const x=cv.getContext('2d',{willReadFrequently:true});
  let base=cv._base;if(!base||cv._src!==src){const t=document.createElement('canvas');t.width=w;t.height=h;t.getContext('2d').drawImage(im,0,0,w,h);base=cv._base=t.getContext('2d').getImageData(0,0,w,h);cv._src=src}
  if(sw<=0.001){x.putImageData(base,0,0);return}
  const out=x.createImageData(w,h),S0=base.data,D=out.data,cx=w/2,cy=h/2,R=Math.hypot(cx,cy),A=sw*Math.PI*7;
  for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){const dx=xx-cx,dy=y-cy,r=Math.hypot(dx,dy);let sx=xx,sy=y;if(r<R){const f=1-r/R,a=A*f*f,cs=Math.cos(a),sn=Math.sin(a);sx=Math.round(cx+dx*cs-dy*sn);sy=Math.round(cy+dx*sn+dy*cs)}
    if(sx<0)sx=0;else if(sx>=w)sx=w-1;if(sy<0)sy=0;else if(sy>=h)sy=h-1;const si=(sy*w+sx)*4,di=(y*w+xx)*4;D[di]=S0[si];D[di+1]=S0[si+1];D[di+2]=S0[si+2];D[di+3]=255}
  x.putImageData(out,0,0)}
function renderClue(){const ov=$('#hClue');if(!S||!S.cur||S.status!=='play'){ov.hidden=true;return}const C=S.cur,q=curClue();if(!C.free&&!q){ov.hidden=true;return}const FR=C.free&&!C.list;ov.hidden=false;const b=S.buzz,isDD=C.phase==='dd';
  $('#cCat').textContent=C.cat;$('#cVal').textContent=C.dd&&!isDD?'Einsatz '+fmt(C.w):fmt(C.v);
  $('#cDD').hidden=!isDD;const txt=C.free?(C.q||'Freie Frage – stell sie im Stream'):(q.q||'');$('#cTxt').hidden=isDD;$('#cTxt').textContent=txt;
  if(isDD){renderDD();setImg($('#cImg'),'')}else if(!C.free){if($('#cImg')._src!==q.qi)setImg($('#cImg'),q.qi)}else setImg($('#cImg'),'');
  $('#cSecret').hidden=FR||isDD||!q||!q.a;if(q)$('#cSecretTxt').textContent=(q.a||'')+(q.h?'  ('+q.h+')':'');
  $('#cAns').hidden=C.phase!=='a'||FR;
  let h='';const showA=C.phase==='a';
  if(!isDD){const L=ents().map(x=>x[0]);const order=[...(b.ex?[b.ex]:[]),...b.q.filter(x=>x!==b.ex),...L.filter(id=>id!==b.ex&&!b.q.includes(id))];
    h=order.map(id=>{const p=S.ents[id];if(!p||(C.dd&&id!==C.ddp))return'';const qi=b.q.indexOf(id),lock=b.x.includes(id),isEx=b.ex===id,first=!b.ex&&qi===0;const tag=isEx?'am Zug':qi>=0?'#'+(qi+1):'';
      return`<div class="jp${isEx?' turn':''}${first?' first':''}${lock?' lock':''}">${tag?`<span class="n">${tag}</span>`:''}<b>${esc(p.n)}</b><button class="ok" data-j="${id}" data-ok="1" aria-label="${esc(p.n)} richtig" ${showA?'disabled':''}>${IC.ok}</button><button class="no" data-j="${id}" data-ok="0" aria-label="${esc(p.n)} falsch" ${showA||lock?'disabled':''}>${IC.no}</button></div>`}).join('');
    if(!L.length)h='<span class="mut">Noch keine Spieler.</span>'}
  $('#cJudge').innerHTML=h;$('#cJudge').hidden=isDD;
  const qp=C.phase==='q'&&!C.dd,bs=$('#cBState');bs.hidden=!qp;bs.className='bstate'+(b.open?' on':'');
  bs.textContent=!b.open?'Buzzer gesperrt':b.q.length?(S.ents[b.q[0]]?.n||'')+' antwortet':b.ex?'Nur '+(S.ents[b.ex]?.n||'')+' darf':'Buzzer offen für alle';
  $('#cBuzzBtn').hidden=!qp;$('#cBuzzBtn').textContent=b.open?'Buzzer sperren':'Buzzer freigeben';$('#cPass').hidden=!(qp&&b.ex);$('#cReveal').hidden=C.phase!=='q'||FR;
  $('#cClose').textContent=C.list?'Nächste Frage':C.free?'Runde beenden':'Zurück zum Board';$('#cCancel').hidden=FR;renderClueType(C,q,isDD)}
function renderClueType(C,q,isDD){const T=C.t||'classic',pick=C.phase==='pick';
  $('#cPick').hidden=!pick;if(pick){renderPick();$('#cJudge').hidden=true;$('#cBState').hidden=true;$('#cBuzzBtn').hidden=true;$('#cPass').hidden=true;$('#cReveal').hidden=true}
  const iw=$('#cInkW');iw.hidden=T!=='draw'||pick;if(!iw.hidden&&iw._k!==C.k){iw._k=C.k;inkRedraw($('#cInk'),INK)}
  if(T==='draw'&&q){$('#cSecret').hidden=!q.a;$('#cSecretTxt').textContent=q.a?'Begriff: '+q.a:'';if(!pick&&C.drawer){const dn=S.ents[C.drawer]?S.ents[C.drawer].n:'';const row=`<div class="jp drawer"><span class="n">malt</span><b>${esc(dn)}</b><button class="ok" data-jd="1" aria-label="${esc(dn)} bekommt die Punkte" title="Maler bekommt die Punkte" ${C.drp?'disabled':''}>${IC.ok}</button></div>`;
    const J=$('#cJudge');J.querySelectorAll('.jp').forEach(el=>{const b=el.querySelector('[data-j]');if(b&&!C.gs.includes(b.dataset.j))el.remove()});if(!J.querySelector('.drawer'))J.insertAdjacentHTML('afterbegin',row)}}
  const media=(T==='audio'||T==='video')&&!isDD;$('#cMedia').hidden=!media;
  if(media){const on=(T==='audio'?C.ap:C.vp)||{};const nst=stageIds().length;$('#cMediaInfo').textContent=(on.on?'läuft · ':'')+(T==='audio'?(q&&q.au?(nst?'Ton kommt über die Stream-Ausgabe':'Keine Stream-Ausgabe offen – Ton läuft hier'):'Kein Audio hinterlegt'):(q&&parseVideo(q.vu)?(nst?'Video läuft in der Stream-Ausgabe':'Video läuft nur in der Stream-Ausgabe – Stream-Link öffnen'):'Kein gültiger Video-Link'))}
  const sm=T==='smoothie'&&!isDD;$('#cSwW').hidden=!sm||C.phase!=='q';$('#cSwC').hidden=!sm||!q||!q.qi;
  if(sm){$('#cImg').hidden=true;const v=Math.round((1-(C.sw||0))*100);if(document.activeElement!==$('#cSw'))$('#cSw').value=v;$('#cSwV').textContent=v+' %';if(q&&q.qi)drawSwirlImg($('#cSwC'),q.qi,C.sw||0)}}
function ddMax(){const maxV=B?Math.max(...B.cats.flatMap(c=>c.clues.map(q=>q.v))):1000;const sel=S.cur.ddp&&S.ents[S.cur.ddp];return Math.max(sel?sel.s:0,maxV)}
function renderDD(){const C=S.cur,L=ents(),box=$('#cDD');const sel=C.ddp&&S.ents[C.ddp],mx=ddMax();const key=(C.ddp||'')+'|'+L.length;if(box._key===key&&box.querySelector('#ddW'))return;const prev=box.querySelector('#ddW')?box.querySelector('#ddW').value:'';box._key=key;
  box.innerHTML=`<div class="dd">Daily Double</div><div class="chips">${L.map(([id,p])=>`<button class="chip${C.ddp===id?' on':''}" data-ddp="${id}">${esc(p.n)}</button>`).join('')||'<span>Erst Spieler hinzufügen.</span>'}</div><div class="wrow"><input id="ddW" type="number" min="5" max="${mx}" step="1" placeholder="Einsatz" aria-label="Einsatz"><button class="btn pri" id="ddGo" ${sel?'':'disabled'}>Frage zeigen</button></div><p class="mut small" style="margin:0">Erlaubt: 5 bis ${fmt(mx)}${sel?' · '+esc(sel.n)+' hat '+fmt(sel.s):''}</p>`;if(prev)box.querySelector('#ddW').value=prev}
$('#cDD').addEventListener('click',e=>{const c=e.target.closest('[data-ddp]');if(c&&S.cur){S.cur.ddp=c.dataset.ddp;commit();return}if(e.target.id==='ddGo'&&S.cur&&S.cur.ddp){const mx=ddMax(),w=Math.round(Number($('#ddW').value));if(!Number.isFinite(w)||w<5||w>mx){toast('Einsatz zwischen 5 und '+fmt(mx)+'.');return}S.cur.w=w;S.cur.phase='q';$('#cDD')._key=null;commit()}});
$('#cDD').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='ddW'){e.preventDefault();$('#ddGo').click()}});
$('#cJudge').addEventListener('click',e=>{if(e.target.closest('[data-jd]')){judgeDrawer();return}const b=e.target.closest('[data-j]');if(b&&!b.disabled)judge(b.dataset.j,b.dataset.ok==='1')});
$('#cBuzzBtn').addEventListener('click',()=>{if(S&&S.cur)S.buzz.open?closeBuzz():openBuzz()});
$('#cPass').addEventListener('click',()=>passAll());$('#cReveal').addEventListener('click',()=>reveal());
$('#cClose').addEventListener('click',()=>closeClue(true));$('#cCancel').addEventListener('click',()=>closeClue(false));
function hostKeys(e){if(!S||$$('.modal').some(m=>!m.hidden))return;const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;if(!S.cur||$('#hClue').hidden)return;const k=e.key.toLowerCase(),b=S.buzz;
  if(k===' '){e.preventDefault();if(document.activeElement)document.activeElement.blur();if(S.cur.phase==='q'&&(!S.cur.free||S.cur.list))reveal()}
  else if(k==='escape'){e.preventDefault();closeClue(true)}
  else if(k==='b'&&!S.cur.dd&&S.cur.phase==='q')b.open?closeBuzz():openBuzz();
  else if(k==='a'&&b.ex)passAll();
  else if((k==='r'||k==='f')&&S.cur.phase==='q'){const id=S.cur.dd?S.cur.ddp:(b.q[0]||b.ex);if(id)judge(id,k==='r')}}

/* timer */
function startTimer(sec,kind='mod'){stopTimer();const s=sec||(S&&S.set.timer);if(!s)return;const dur=s*1000,end=Date.now()+dur;TMI={dur,end,kind};
  TM=setTimeout(()=>{TM=null;const k=TMI&&TMI.kind;TMI=null;onTimer(k)},dur);animBar()}
function animBar(){const bar=S&&S.status==='final'?$('#fTimer'):$('#cTimer');cancelAnimationFrame(animBar.r);if(!PLAY()){const tick=()=>{if(!TMI){bar.style.width='0';return}const l=TMI.end-Date.now();bar.style.width=Math.max(0,l/TMI.dur*100)+'%';if(l>0)animBar.r=requestAnimationFrame(tick)};tick()}}
function stopTimer(){if(TM)clearTimeout(TM);TM=null;TMI=null;cancelAnimationFrame(animBar.r);$('#cTimer').style.width='0';$('#fTimer').style.width='0'}
function onTimer(kind){if(!S)return;if(S.game==='poker'){pkTimer(kind);return}if(hostSounds())SFX.time();
  if(PLAY()){autoTimer(kind);return}
  if(kind==='mans'){const id=S.buzz.q[0];if(S.cur&&id&&S.cur.phase==='q')judge(id,false);else pushState();return}
  if(S.cur&&S.buzz.open&&!S.buzz.q.length){if(S.buzz.ex)passAll();else{S.buzz.open=false;commit()}}else pushState()}

/* ================= auto engine (ohne Moderator / allein üben) ================= */
function entOnline(e){if(!S.ents[e])return false;if(S.mode==='team')return Object.entries(S.devs).some(([p,d])=>d.e===e&&ONLINE.has(p)&&!S.kick[p]);return ONLINE.has(e)}
function onlineEnts(){return ents().map(x=>x[0]).filter(entOnline)}
const nPl=()=>Math.max(1,ents().length);
function RU(){return S.rules||(S.rules=normRules(null,S.game==='list'?'list':'board'))}
const curBV=()=>S.cur.bv!=null?S.cur.bv:S.cur.v;
const gainFor=bv=>RU().r==='n'?nPl():bv;
const clueVal=()=>S.cur.dd?S.cur.w:gainFor(curBV());
// falsche Antwort nach den Regeln des Quiz; gibt die Änderungen zurück (für Rückgängig/Einspruch)
function applyWrong(id,bv){const R=RU(),g=[],p=S.ents[id];const pen=R.m==='v'?bv:R.m==='x'?R.mv:0;if(pen&&p){p.s-=pen;g.push({p:id,d:-pen})}
  const ov=R.o==='v'?bv:R.o==='x'?R.ov:0;if(ov)for(const[e,x]of ents())if(e!==id){x.s+=ov;g.push({p:e,d:ov})}if(g.length)S.hist.push({g});return g}
function autoPick(e,c,r){if(S.status!=='play'||S.cur||!B||!S.ents[e])return;const q=B.cats[c]&&B.cats[c].clues[r];if(!q||!filled(q)||B.cats[c].t==='draw'||S.used[c+'_'+r])return;
  if(S.ctl==='auto'&&S.turn&&S.turn!==e&&S.ents[S.turn]&&entOnline(S.turn))return;
  const t=B.cats[c].t||'classic';S.turn=e;S.cur={k:uid(6),c,r,bv:q.v,v:RU().r==='n'?nPl():q.v,cat:B.cats[c].name,dd:!!q.dd,phase:q.dd?'dd':'q',ddp:q.dd?e:null,w:0,att:[],aw:null,t,sw:t==='smoothie'?1:0,ap:{n:1,on:t==='audio'},vp:{n:1,on:t==='video'}};S.buzz={open:false,q:[],x:[],ex:null};
  if(q.dd)startTimer(40,'ddw');
  else if(S.ctl==='alone'){S.cur.aw=e;startAns()}
  else if(S.set.rule){S.buzz.ex=e;S.cur.aw=e;startAns()}
  else{autoOpenBuzz();return}
  commit()}
function startAns(){if(S.set.atime>0)startTimer(S.set.atime,'ans');else stopTimer()}
function autoOpenBuzz(){const C=S.cur;C.aw=null;S.buzz.q=[];const el=onlineEnts().filter(id=>!S.buzz.x.includes(id));if(!el.length){autoReveal();return}
  // nur eine Person im Raum: kein Buzzer, direkt antworten
  if(el.length===1&&onlineEnts().length===1){C.aw=el[0];S.buzz.q=[el[0]];S.buzz.ex=el[0];startAns();commit();return}S.buzz.open=true;startTimer(S.set.timer||15,'buzz');commit()}
function autoBuzz(e,k){const C=S.cur;if(!C||C.k!==k||C.phase!=='q'||!S.buzz.open||C.aw||!S.ents[e]||S.buzz.x.includes(e))return;S.buzz.open=false;S.buzz.q=[e];C.aw=e;startAns();commit()}
function autoDD(e,k,w){const C=S.cur;if(!C||C.k!==k||C.phase!=='dd'||C.ddp!==e)return;const mx=ddMax();w=Math.round(Number(w));if(!Number.isFinite(w))return;C.w=Math.max(5,Math.min(mx,w));C.phase='q';C.aw=e;startAns();commit()}
function autoAnswer(e,k,a){const C=S.cur;if(!C||C.k!==k||C.phase!=='q'||C.aw!==e)return;const q=curClue();a=clean(a,120);autoResult(e,a,matchAnswer(a,q?q.a:''),false)}
function autoResult(e,a,ok,pass){const C=S.cur,p=S.ents[e];if(!C||!p)return;const val=clueVal(),at={e,a,ok:!!ok,v:{},pen:0};if(pass)at.pass=1;stopTimer();C.att.push(at);
  if(ok){p.s+=val;S.hist.push({p:e,d:val});S.turn=e;autoReveal();return}
  if(!pass){if(C.dd){p.s-=val;at.pen=val;at.g=[{p:e,d:-val}];S.hist.push({p:e,d:-val})}else{at.g=applyWrong(e,curBV());at.pen=-at.g.filter(x=>x.p===e).reduce((n,x)=>n+x.d,0)}}
  S.hist=S.hist.slice(-30);if(!S.buzz.x.includes(e))S.buzz.x.push(e);S.buzz.q=[];S.buzz.ex=null;C.aw=null;
  if(C.dd||S.ctl==='alone'){autoReveal();return}
  autoOpenBuzz()}
function autoReveal(){const C=S.cur;if(!C)return;C.phase='a';C.sw=0;C.aw=null;S.buzz.open=false;S.buzz.q=[];stopTimer();if(S.ctl==='auto')startTimer(15,'next');commit()}
function autoAfterClose(){if(!B||S.game!=='board')return;const total=B.cats.reduce((n,c)=>n+c.clues.filter(q=>filled(q)&&c.t!=='draw').length,0);if(Object.keys(S.used).length<total)return;if(canRound2()){startRound2(true);return}if(B.fin&&B.fin.q)autoFinalStart(true);else S.status='end'}
const needVotes=e=>Math.floor(onlineEnts().filter(x=>x!==e).length/2)+1;
function autoVote(v,k,i){const C=S.cur;if(!C||C.k!==k||C.phase!=='a')return;const at=C.att[i];if(!at||at.ok||at.pass||!S.ents[at.e])return;
  if(S.ctl==='alone'){if(v!==at.e)return}else{if(v===at.e||!S.ents[v])return;if(at.v[v])delete at.v[v];else at.v[v]=1;if(Object.keys(at.v).length<needVotes(at.e)){commit();return}}
  const p=S.ents[at.e],val=clueVal();at.ok=true;at.fl=1;const g=[];for(const x of at.g||[]){if(S.ents[x.p]){S.ents[x.p].s-=x.d;g.push({p:x.p,d:-x.d})}}p.s+=val;g.push({p:at.e,d:val});S.hist.push({g});S.turn=at.e;if(S.ctl==='auto')startTimer(15,'next');commit()}
function autoFinalStart(noCommit){S.cur=null;S.buzz={open:false,q:[],x:[],ex:null};S.status='final';S.fin={k:uid(6),phase:'wager',cat:B.fin.cat||'Finale',ans:false,w:{},a:{},res:{},ho:{},v:{}};startTimer(45,'fwager');if(!noCommit)commit()}
function autoFinCheck(){const F=S.fin;if(!F||S.status!=='final')return;const L=onlineEnts();if(F.phase==='wager'&&L.every(e=>F.w[e]!=null))autoFinQ();else if(F.phase==='q'&&L.every(e=>F.a[e]))autoFinA()}
function autoFinQ(){const F=S.fin;for(const[e]of ents())if(F.w[e]==null)F.w[e]=0;F.phase='q';startTimer(S.set.ftime||45,'fq');commit()}
function autoFinA(){const F=S.fin;stopTimer();for(const[e,p]of ents()){const ok=!!F.a[e]&&matchAnswer(F.a[e],B.fin.a);F.res[e]=ok?'r':'w';const w=F.w[e]||0;p.s+=ok?w:-w}F.phase='a';F.ans=true;if(S.ctl==='auto')startTimer(40,'fend');commit()}
function autoFVote(v,k,e){const F=S.fin;if(!F||F.k!==k||F.phase!=='a'||F.res[e]!=='w'||!S.ents[e])return;
  if(S.ctl==='alone'){if(v!==e)return}else{if(v===e||!S.ents[v])return;const vs=F.v[e]||(F.v[e]={});if(vs[v])delete vs[v];else vs[v]=1;if(Object.keys(vs).length<needVotes(e)){commit();return}}
  F.res[e]='r';S.ents[e].s+=2*(F.w[e]||0);if(S.ctl==='auto')startTimer(40,'fend');commit()}
function autoTimer(kind){const C=S.cur;
  if(kind==='ddw'&&C&&C.phase==='dd'){C.w=C.v;C.phase='q';C.aw=C.ddp;startAns();commit()}
  else if(kind==='ans'&&C&&C.phase==='q'&&C.aw){const e=C.aw;autoResult(e,'',false,S.buzz.ex===e&&!C.dd)}
  else if(kind==='buzz'&&C&&C.phase==='q')autoReveal();
  else if(kind==='next'&&C&&C.phase==='a')closeClue(true);
  else if(kind==='fwager'&&S.fin&&S.fin.phase==='wager')autoFinQ();
  else if(kind==='fq'&&S.fin&&S.fin.phase==='q')autoFinA();
  else if(kind==='fend'&&S.status==='final'){S.status='end';commit()}
  else pushState()}
function autoMsg(e,m){const k=String(m.k||'');
  if(m.t==='pick'){autoPick(e,+m.c,+m.r);return true}
  if(m.t==='buzz'){autoBuzz(e,k);return true}
  if(m.t==='ddw'){autoDD(e,k,m.w);return true}
  if(m.t==='ans'){autoAnswer(e,k,String(m.a||''));return true}
  if(m.t==='pass'){const C=S.cur;if(C&&C.k===k&&C.phase==='q'&&C.aw===e&&S.buzz.ex===e)autoResult(e,'',false,true);return true}
  if(m.t==='vote'){autoVote(e,k,+m.i);return true}
  if(m.t==='fvote'){if(validId(m.e))autoFVote(e,k,m.e);return true}
  if(m.t==='next'&&!S.cur&&isList()&&S.status==='play'){autoListOpen();return true}
  if(m.t==='next'){if(S.status==='final'&&S.fin&&S.fin.phase==='a'&&S.fin.k===k){S.status='end';stopTimer();commit()}else if(S.cur&&S.cur.k===k&&S.cur.phase==='a')closeClue(true);return true}
  return false}

/* host plays along (local loopback instead of a network connection) */
let LOCAL=false;
function enterPlayHost(code){showView('player');document.body.classList.add('full');const tok=viewTok;
  $('.player').classList.add('play');$('#pHost').hidden=false;$('#pCode').textContent=code;$('#pCopyJoin').hidden=S.ctl==='alone';$('#pCodeWrap').hidden=S.ctl==='alone';
  PCODE=code;PS=null;PIMG=new Map();myBuzzK=null;pFinKey='';pKicked=false;LOCAL=true;
  const LC={connectionId:'local',open:true,peer:'local',send:m=>setTimeout(()=>{if(LOCAL&&tok===viewTok)try{onPMsg(m)}catch(e){console.warn(e)}},0)};
  CONNS.set('local',{c:LC,pid:null,role:null,sent:new Set()});
  PCONN={open:true,send:m=>setTimeout(()=>{if(S&&tok===viewTok)try{onMsg(LC,m)}catch(e){console.warn(e)}},0)};
  renderHost();hostConnect(code);
  paintProfile();if(!ME.prof.n)openJoinForm();else{$('#pJoin').hidden=true;$('#pMain').hidden=false;sendHello()}
  const kh=e=>{if(e.code==='Space'&&(e.target===document.body||e.target.id==='pBuzz')){e.preventDefault();doBuzz()}};document.addEventListener('keydown',kh);
  cleanup.push(()=>{document.removeEventListener('keydown',kh);LOCAL=false;PCAM.stop();setCamUi();PCONN=null;$('.player').classList.remove('play');$('#pHost').hidden=true;clearTimeout(saveT);saveSession();stopTimer()})}
function renderHostBar(){if(!PLAY())return;$('#pBuzzSet').hidden=S.game==='poker';$('#pFinBtn').hidden=!(B&&B.fin&&B.fin.q&&S.status==='play');$('#pEndBtn').textContent=S.status==='end'?'Neues Spiel':'Beenden'}
$('#pCopyJoin').addEventListener('click',()=>copy(joinUrl(),'Spieler-Link kopiert – in Discord posten'));
$('#pCopyStage').addEventListener('click',()=>copy(stageUrl(),'Stream-Link kopiert – in OBS als Browserquelle (1920×1080) einfügen'));
$('#pSet').addEventListener('click',()=>openSettings());
$('#pFinBtn').addEventListener('click',async()=>{if(!PLAY()||!B||!B.fin||!B.fin.q||S.status!=='play')return;if(!(await ask({title:'Finalrunde starten?',text:'Offene Felder werden übersprungen.',ok:'Finale starten'})))return;autoFinalStart()});
$('#pEndBtn').addEventListener('click',async()=>{if(!PLAY())return;if(S.status==='end'){resetGame();return}if(!(await ask({title:'Spiel beenden?',text:'Der Endstand wird angezeigt.',ok:'Beenden'})))return;if(S.game==='poker'){pkEnd();return}stopTimer();S.cur=null;S.status='end';commit()});

/* final + end */
$('#hFinal').addEventListener('click',async()=>{if(!S||!B||!B.fin||!B.fin.q||S.status==='final')return;if(!(await ask({title:'Finalrunde starten?',text:'Alle setzen Punkte auf die letzte Frage.',ok:'Finale starten'})))return;
  S.cur=null;S.buzz={open:false,q:[],x:[],ex:null};S.status='final';S.fin={k:uid(6),phase:'cat',cat:B.fin.cat||'Finale',ans:false,w:{},a:{},res:{},ho:{}};commit()});
$('#hEndBtn').addEventListener('click',()=>{if(!S)return;S.cur=null;S.status='end';commit()});
function renderFin(){const ov=$('#hFin');if(!S||(S.status!=='final'&&S.status!=='end')){ov.hidden=true;return}ov.hidden=false;const main=$('#fMain'),ctl=$('#fCtl');
  if(S.status==='end'){$('#fLbl').textContent=S.name;$('#fPhase').textContent='Endstand';const L=ents().sort((a,b)=>b[1].s-a[1].s);
    main.innerHTML=`<div class="frows">${L.map(([,e],i)=>`<div class="fr"><b>${i+1}. ${esc(e.n)}</b><span></span><b style="font-size:20px">${esc(fmt(e.s))}</b></div>`).join('')}</div><p class="mut small" style="margin:0">Der Endstand läuft gerade in der Stream-Ausgabe.</p>`;
    ctl.innerHTML='<button class="btn" data-f="back">Zurück zum Spiel</button><span class="sp"></span><button class="btn danger" data-f="reset">Neues Spiel</button>';return}
  $('#fLbl').textContent='Finalrunde';const F=S.fin;if(!F){ov.hidden=true;return}const L=ents();const q=B?B.fin:{q:'',a:''};
  $('#fPhase').textContent={cat:'Kategorie',wager:'Einsätze',q:'Frage',a:'Auflösung'}[F.phase];
  const key=F.k+F.phase+L.map(x=>x[0]).join()+(F.phase==='a'?JSON.stringify(F.res)+F.ans+L.map(x=>x[1].s).join():'');
  if(main._key!==key){main._key=key;
    if(F.phase==='cat')main.innerHTML=`<p class="ctxt">${esc(F.cat)}</p><div class="secret"><span class="mut small">Frage</span><b>${esc(q.q)}</b></div>`;
    else if(F.phase==='wager')main.innerHTML=`<p class="mut" style="margin:0">Einsätze kommen von den Geräten oder hier eintragen.</p><div class="frows">${L.map(([id,e])=>`<div class="fr"><div><b>${esc(e.n)}</b><small>hat ${esc(fmt(e.s))}</small></div><small data-fws="${id}"></small><input type="number" min="0" max="${Math.max(0,e.s)}" data-fw="${id}" aria-label="Einsatz ${esc(e.n)}"></div>`).join('')}</div>`;
    else if(F.phase==='q')main.innerHTML=`<p class="ctxt">${esc(q.q)}</p><div class="secret"><span class="mut small">Lösung</span><b>${esc(q.a)}</b></div><p class="mut" id="fCount" style="margin:0"></p>`;
    else main.innerHTML=`<div class="secret"><span class="mut small">Lösung</span><b>${esc(q.a)}</b></div><div class="frows">${L.map(([id,e])=>`<div class="fr ${F.res[id]||''}"><div><b>${esc(e.n)}</b><small>Einsatz ${esc(fmt(F.w[id]||0))} · jetzt ${esc(fmt(e.s))}</small></div><div class="fa">${esc(F.a[id]||'—')}</div><div class="acts"><button data-fr="${id}" data-v="r" aria-label="richtig">${IC.ok}</button><button data-fr="${id}" data-v="w" aria-label="falsch">${IC.no}</button></div></div>`).join('')}</div>`}
  if(F.phase==='wager')for(const[id]of L){const i=main.querySelector(`[data-fw="${id}"]`),s=main.querySelector(`[data-fws="${id}"]`);if(!i)continue;if(document.activeElement!==i)i.value=F.w[id]!=null?F.w[id]:'';s.textContent=F.ho[id]?'eingetragen':F.w[id]!=null?'gesetzt':'wartet…'}
  if(F.phase==='q'){const c=$('#fCount');if(c)c.textContent=L.filter(([id])=>F.a[id]).length+' von '+L.length+' Antworten eingegangen'}
  const btn={cat:'<button class="btn pri" data-f="wager">Einsätze sammeln</button>',wager:'<button class="btn pri" data-f="q">Frage zeigen</button>',q:'<button class="btn pri" data-f="a">Antworten aufdecken</button>',a:(F.ans?'':'<button class="btn" data-f="sol">Lösung zeigen</button>')+'<button class="btn pri" data-f="end">Endstand</button>'}[F.phase];
  ctl.innerHTML='<button class="btn" data-f="back">Abbrechen</button><span class="sp"></span>'+btn}
$('#fMain').addEventListener('change',e=>{const id=e.target.dataset.fw;if(!id||!S.fin)return;const p=S.ents[id];if(!p)return;const w=Math.max(0,Math.min(Math.max(0,p.s),Math.round(Number(e.target.value)||0)));S.fin.w[id]=w;S.fin.ho[id]=1;e.target.value=w;commit()});
$('#fMain').addEventListener('click',e=>{const b=e.target.closest('[data-fr]');if(!b||!S.fin)return;const id=b.dataset.fr,v=b.dataset.v,F=S.fin,p=S.ents[id];if(!p)return;const w=F.w[id]||0;
  if(F.res[id]==='r')p.s-=w;else if(F.res[id]==='w')p.s+=w;if(F.res[id]===v)delete F.res[id];else{F.res[id]=v;p.s+=v==='r'?w:-w}commit()});
$('#fCtl').addEventListener('click',async e=>{const b=e.target.closest('[data-f]');if(!b||!S)return;const f=b.dataset.f,F=S.fin;
  if(f==='back'){if(S.status==='final'&&!(await ask({title:'Finale abbrechen?',text:'Einsätze und Antworten werden verworfen.',ok:'Abbrechen',danger:true})))return;S.status='play';S.fin=null;stopTimer();commit()}
  else if(f==='reset')resetGame();
  else if(f==='wager'){F.phase='wager';commit()}
  else if(f==='q'){F.phase='q';startTimer(S.set.timer||30);commit()}
  else if(f==='a'){F.phase='a';stopTimer();commit()}
  else if(f==='sol'){F.ans=true;commit()}
  else if(f==='end'){S.status='end';commit()}});
async function resetGame(){if(!(await ask({title:'Neues Spiel starten?',text:S.game==='poker'?'Alle bekommen wieder ihre Startchips. Spieler bleiben.':'Alle Punkte auf 0, alle Felder wieder offen. Spieler bleiben.',ok:'Neues Spiel',danger:true})))return;
  if(S.game==='poker'){stopTimer();const set=S.pk.set;S.pk=pkInit(null);S.pk.set=set;for(const p of Object.values(S.ents))p.s=set.chips;if(B&&B.qs)shuffle(B.qs);await IDB.put('sessions',{code:CODE,B}).catch(()=>{});S.status='play';closeModal('mSet');commit();return}for(const p of Object.values(S.ents))p.s=0;if(B&&B.cats1){B.cats=B.cats1;delete B.cats1}S.round=1;S.used={};S.cur=null;S.fin=null;S.status='play';S.hist=[];S.buzz={open:false,q:[],x:[],ex:null};closeModal('mSet');commit()}
$('#hUndo').addEventListener('click',()=>{if(!S||!S.hist.length)return;const h=S.hist.pop();const L=h.g||[h];for(const x of L)if(S.ents[x.p])S.ents[x.p].s-=x.d;const n=L.map(x=>S.ents[x.p]&&S.ents[x.p].n).filter(Boolean);if(n.length)toast('Zurückgenommen: '+(n.length>2?n.length+' Punktänderungen':n.join(', ')));commit()});
/* Buzzer-Menü */
function BZD(){return Object.assign({bsnd:'klassik',atime:0,hideB:false,hideA:false,hideAll:false},LS.get('qr.buzz',{}))}
function bzTimeLabel(){const v=+$('#bzTime').value;$('#bzTimeL').textContent=v?v+(v===1?' Sekunde':' Sekunden'):'unbegrenzt'}
function openBuzzMenu(){if(!S)return;$('#bzSnd').value=S.set.bsnd||'klassik';$('#bzTime').value=String(S.set.atime||0);$('#bzHideB').checked=!!S.set.hideB;$('#bzHideAll').checked=!!S.set.hideAll;$('#bzHideB').disabled=$('#bzHideA').disabled=!!S.set.hideAll;$('#bzHideA').checked=!!S.set.hideA;bzTimeLabel();
  $('#bzFileInfo').textContent=okSnd(S.bsndD)?'Eigener Sound ist geladen':'';$('#bzSnd option[value="eigen"]').disabled=!okSnd(S.bsndD);openModal('mBuzz')}
function saveBuzz(){S.set.bsnd=$('#bzSnd').value;S.set.atime=Math.max(0,Math.min(60,Math.round(+$('#bzTime').value)||0));S.set.hideB=$('#bzHideB').checked;S.set.hideA=$('#bzHideA').checked;S.set.hideAll=$('#bzHideAll').checked;$('#bzHideB').disabled=$('#bzHideA').disabled=S.set.hideAll;
  LS.set('qr.buzz',{bsnd:S.set.bsnd,atime:S.set.atime,hideB:S.set.hideB,hideA:S.set.hideA,hideAll:S.set.hideAll});commit()}
$('#mBuzz').addEventListener('change',e=>{if(!S||e.target.id==='bzFile')return;saveBuzz()});
$('#bzTime').addEventListener('input',bzTimeLabel);
$('#bzPlay').addEventListener('click',()=>{ac();playBuzz($('#bzSnd').value,S&&S.bsndD)});
$('#bzFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!S)return;if(!/^audio\//.test(f.type)){toast('Bitte eine Audiodatei wählen (mp3, wav, ogg …).');return}if(f.size>600000){toast('Der Sound ist zu groß. Maximal 600 KB, am besten ein kurzer Clip.');return}
  const d=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)}).catch(()=>'');if(!okSnd(d)){toast('Datei konnte nicht gelesen werden.');return}
  S.bsndD=d;LS.set('qr.bsndData',d);$('#bzSnd option[value="eigen"]').disabled=false;$('#bzSnd').value='eigen';$('#bzFileInfo').textContent=f.name;saveBuzz();ac();playBuzz('eigen',d)});
$('#hBuzzSet').addEventListener('click',openBuzzMenu);$('#pBuzzSet').addEventListener('click',openBuzzMenu);
function openSettings(){if(!S)return;const play=PLAY();$('#sTimer option[value="0"]').hidden=play;$('#sTimer').value=String(play?(S.set.timer||15):(S.set.timer||0));$('#sRule').checked=!!S.set.rule;$('#sAuto').checked=!!S.set.auto;setRulesBox($('#sRules'),S.game==='board'?'board':'list',()=>RU(),R=>{S.rules=R;commit()},()=>S.game==='list'?Math.max(1,Math.round(Number(S.lpts||(B&&B.pts))||1)):1);$('#sPhone').checked=!!S.set.phone;$('#sSound').checked=!!S.set.sound;$('#sHostName').value=S.hostP.n;
  $('#wAuto').hidden=play;$('#wPhone').hidden=true;$('#wHostName').hidden=play;$('#sKeys').hidden=play;$('#sRule').closest('label').hidden=S.ctl==='alone';$('#sTimer').closest('div').hidden=S.ctl==='alone';$('#sTimerL').textContent='Zeit zum Buzzern';{const P=S.game==='poker';$('#wRules').hidden=P;$('#wPkS').hidden=!P;if(P){$('#wRule').hidden=true;$('#wAuto').hidden=true;$('#sTimer').closest('div').hidden=true;$('#sKeys').hidden=true;bindPkSet($('#sPkSet'),()=>S.pk.set,X=>{S.pk.set=X;commit()})}}openModal('mSet')}
$('#hSet').addEventListener('click',()=>openSettings());
$('#mSet').addEventListener('change',e=>{if(!S)return;S.set.timer=+$('#sTimer').value;S.set.rule=$('#sRule').checked;S.set.auto=$('#sAuto').checked;S.set.phone=$('#sPhone').checked;S.set.sound=$('#sSound').checked;S.hostP.n=clean($('#sHostName').value)||'Spielleiter';commit()});
$('#sReload').addEventListener('click',async()=>{if(!S||!S.boardId)return;const b=await IDB.get('boards',S.boardId).catch(()=>null);if(!b){toast('Original nicht gefunden.');return}B=normAny(b);if(S.game==='list'?B.kind!=='list':B.kind==='list'){toast('Passt nicht zu diesem Spiel.');return}if(S.game==='board'&&S.round===2&&B.cats2){B.cats1=B.cats;B.cats=B.cats2}S.boardTitle=B.title;S.rules=normRules(B.rules,S.game==='list'?'list':'board');await IDB.put('sessions',{code:'B:'+CODE,B}).catch(storeErr);for(const x of CONNS.values())x.sent=new Set();closeModal('mSet');commit();toast('Board neu geladen')});
$('#sResetUsed').addEventListener('click',()=>{if(!S)return;S.used={};closeModal('mSet');commit()});
$('#sReset').addEventListener('click',()=>resetGame());

/* host camera */
$('#hCam').addEventListener('click',async()=>{if(!S)return;if(!HCAM.stream){try{await HCAM.start(LS.get('qr.camdev.host',''))}catch(e){try{await HCAM.start('')}catch(e2){toast(camErr(e2),6000);return}}$('#hCam').classList.add('on');$('#hCam').textContent='Kamera läuft';HCAM.sync(PEER,stageIds())}
  $('#hPrev').srcObject=HCAM.stream;applyCrop($('#hPrev'),S.hostCrop);const t=HCAM.stream.getVideoTracks()[0];await listCams($('#hCamSel'),t&&t.getSettings().deviceId);['hcZ','hcX','hcY'].forEach((k,i)=>$('#'+k).value=[S.hostCrop.z,S.hostCrop.x,S.hostCrop.y][i]);openModal('mHostCam');commit()});
$('#hCamSel').addEventListener('change',async e=>{try{await HCAM.start(e.target.value);LS.set('qr.camdev.host',e.target.value);$('#hPrev').srcObject=HCAM.stream}catch(err){toast(camErr(err))}});
['hcZ','hcX','hcY'].forEach(k=>$('#'+k).addEventListener('input',()=>{if(!S)return;S.hostCrop={z:+$('#hcZ').value,x:+$('#hcX').value,y:+$('#hcY').value};applyCrop($('#hPrev'),S.hostCrop);clearTimeout(window._hc);window._hc=setTimeout(commit,150)}));
$('#hCamOff').addEventListener('click',()=>{HCAM.stop();$('#hCam').classList.remove('on');$('#hCam').textContent='Meine Kamera senden';closeModal('mHostCam');commit()});

/* ================= stage (stream output) ================= */
let SS=null,SIMG=new Map(),SAV=new Map(),STREAMS=new Map(),SVID=new Map(),sPrev=null,sKey='',SPEER=null;
function fitStage(){const k=Math.min(innerWidth/1920,innerHeight/1080);const f=$('.stagefit');f.style.transform=`translate(${(innerWidth-1920*k)/2}px,${(innerHeight-1080*k)/2}px) scale(${k})`}
async function enterStage(code){showView('stage');document.body.classList.add('full');const tok=viewTok;SS=null;sPrev=null;sKey='';SIMG=new Map();SAV=new Map();STREAMS=new Map();SVID=new Map();
  fitStage();addEventListener('resize',fitStage);cleanup.push(()=>removeEventListener('resize',fitStage));
  $('#sMain').innerHTML='<div class="s-idle"><b>Quizraster</b><span>Verbinde mit Raum '+esc(code)+'…</span></div>';$('#sRow').innerHTML='';$('#sHost').innerHTML='';
  const inObs=!!window.obsstudio;const st=$('#sSound');st.hidden=inObs;st.onclick=()=>{ac();st.hidden=true};
  if(!hasPeer){$('#sMsg').textContent='Verbindung nicht möglich.';return}
  await iceReady();if(tok!==viewTok)return;
  let retry=null,conn=null;const p=new Peer(peerOpts());SPEER=p;
  const connect=()=>{if(tok!==viewTok||p.destroyed||!p.open)return;if(conn&&conn.open)return;conn=p.connect(CFG.peerPrefix+code,{reliable:true});
    conn.on('open',()=>{conn.send({t:'stage'});$('#sMsg').textContent=''});
    conn.on('data',d=>{try{onSMsg(d)}catch(e){console.warn(e)}});
    conn.on('close',()=>{if(tok!==viewTok)return;$('#sMsg').textContent='Verbindung zum Spielleiter verloren – verbinde neu…';clearTimeout(retry);retry=setTimeout(connect,2000)})};
  p.on('open',connect);
  p.on('call',call=>{const pid=call.metadata&&call.metadata.pid;if(typeof pid!=='string')return;call.answer();call.on('stream',s=>{STREAMS.set(pid,s);const v=sVideo(pid);v.srcObject=s;v.play().catch(()=>{});renderStage(true)});call.on('close',()=>{if(STREAMS.get(pid)&&STREAMS.get(pid)===call.remoteStream){STREAMS.delete(pid);renderStage(true)}})});
  p.on('error',e=>{if(tok!==viewTok)return;if(e.type==='peer-unavailable'){$('#sMsg').textContent='Raum '+code+' nicht erreichbar. Ist die Steuerung offen?';clearTimeout(retry);retry=setTimeout(connect,3000)}else if(NETERR.includes(e.type)){clearTimeout(retry);retry=setTimeout(()=>{if(!p.destroyed)try{p.reconnect()}catch{}},3000)}});
  p.on('disconnected',()=>{clearTimeout(retry);retry=setTimeout(()=>{if(!p.destroyed&&tok===viewTok)try{p.reconnect()}catch{}},2000)});
  cleanup.push(()=>{clearTimeout(retry);try{p.destroy()}catch{}SPEER=null;for(const v of SVID.values())v.srcObject=null})}
let SPOTV=null;const SINK=new Map();let SINKK='',SAUD=null,SAUDN=-1,SVIDN='';const SAUDD=new Map();
function stageMedia(st){const C=st.cur;if(!C){if(SAUD)SAUD.pause();SAUDN=-1;SVIDN='';return}if(SINKK!==C.k){SINKK=C.k;SINK.clear()}
  const sw=$('#sSw');if(sw)drawSwirlImg(sw,SIMG.get(C.img),C.sw||0);
  const ik=$('#sInk');if(ik&&ik._k!==C.k+SINK.size){ik._k=C.k+SINK.size;inkRedraw(ik,SINK)}
  const vb=$('#sVid');if(vb){const key=C.k+'|'+(C.vp?C.vp.n:0)+(C.vp&&C.vp.on?1:0);if(SVIDN!==key||!vb.firstChild){SVIDN=key;vb.innerHTML=C.vp&&C.vp.on?videoHTML(C.vu,C.vs,C.ve):'<div class="vph">▶</div>'}}
  if(C.t==='audio'&&C.ap){const n=C.k+'|'+C.ap.n;if(SAUDN!==n){SAUDN=n;const d=SAUDD.get(C.k);if(!SAUD)SAUD=new Audio();if(C.ap.on&&d){SAUD.src=d;SAUD.currentTime=0;SAUD.play().catch(()=>{})}else SAUD.pause()}}else if(SAUD&&!SAUD.paused)SAUD.pause()}
function videoHTML(u,vs,ve){const p=parseVideo(u);if(!p)return'<div class="vph">Video-Link ungültig</div>';if(p.k==='mp4')return`<video src="${esc(p.src)}#t=${vs||0}${ve?','+ve:''}" autoplay playsinline></video>`;const src=videoEmbed(u,vs,ve,false);return src?`<iframe src="${esc(src)}" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`:''}
function spotEnt(st){const C=st.cur;if(st.st!=='play')return null;if(st.game==='poker'){const h=st.pk&&st.pk.h;return h?(h.act||(h.res&&h.res.pots[0]?h.res.pots[0].w[0]:null)):null}if(C){if(C.ph==='dd')return C.ddp;if(C.aw)return C.aw;if(C.ph==='a'){const ok=(C.att||[]).find(a=>a.ok);return ok?ok.e:null}return null}return st.ctl==='alone'?(st.order||[])[0]:st.turn}
function renderSpot(st){const el=$('#sHost'),id=spotEnt(st),e=id&&st.ents[id],cp=id?camPidFor(st,id):null,d=cp&&st.devs[cp],vid=!!(cp&&d&&d.cam&&STREAMS.has(cp)),C=st.cur;
  const lbl=!e?'':C?(C.ph==='dd'?'setzt':C.aw?'antwortet':C.ph==='a'?'richtig':''):(st.ctl==='alone'?'':'ist am Zug');
  const k=[id,vid,lbl,e&&e.n,st.ctl,SAV.has(cp)].join('|');if(el._k===k){if(vid&&d)applyCrop(SPOTV,d.crop);return}el._k=k;
  el.innerHTML=`<div class="cam spot">${vid?'':e?sAvEl(cp||id,st.mode==='team'?'👥':d?d.emo:'🙂'):'<div class="ph"><span class="mark big" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></div>'}<span class="s-logo"><span class="mark"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>${esc(CFG.appName)}</span><span class="s-mode">${st.ctl==='alone'?'Training':'Ohne Moderator'}</span>${e?`<span class="tagline"><b>${esc(e.n)}</b>${lbl?' · '+lbl:''}</span>`:''}</div>`;
  if(vid){if(!SPOTV){SPOTV=document.createElement('video');SPOTV.muted=true;SPOTV.autoplay=true;SPOTV.playsInline=true}const s2=STREAMS.get(cp);if(SPOTV.srcObject!==s2)SPOTV.srcObject=s2;el.querySelector('.cam').prepend(SPOTV);applyCrop(SPOTV,d.crop);SPOTV.play().catch(()=>{})}}
function sVideo(pid){let v=SVID.get(pid);if(!v){v=document.createElement('video');v.muted=true;v.autoplay=true;v.playsInline=true;SVID.set(pid,v)}return v}
function onSMsg(m){if(!m||typeof m!=='object')return;
  if(m.t==='sstate'&&m.s){const prev=SS;SS=m.s;stageFx(prev,SS);renderStage(false)}
  else if(m.t==='img'&&typeof m.k==='string'&&safeSrc(m.d)){SIMG.set(m.k,m.d);if(SIMG.size>16)SIMG.delete(SIMG.keys().next().value);renderStage(true)}
  else if(m.t==='av'&&typeof m.pid==='string'&&safeSrc(m.d)){SAV.set(m.pid,m.d);renderStage(true)}
  else if(m.t==='bsnd'&&okSnd(m.d))BSND=m.d
  else if(m.t==='aud'&&typeof m.k==='string'&&okAud(m.d)){SAUDD.set(m.k,m.d);if(SAUDD.size>4)SAUDD.delete(SAUDD.keys().next().value);SAUDN=-1;if(SS)stageMedia(SS)}
  else if((m.t==='ink'||m.t==='inkclr'||m.t==='inkall')&&SS&&SS.cur&&m.k===SS.cur.k){if(SINKK!==m.k){SINKK=m.k;SINK.clear()}const ik=$('#sInk');
    if(m.t==='inkclr'){SINK.clear();inkRedraw(ik,SINK)}else if(m.t==='inkall'){SINK.clear();(m.ink||[]).forEach(x=>inkAdd(SINK,x));inkRedraw(ik,SINK)}else{const r=inkAdd(SINK,m);if(r&&ik)inkStroke(ik.getContext('2d'),r.s,r.from)}if(ik)ik._k=SS.cur.k+SINK.size}}
function sAvEl(pid,emo){const img=SAV.get(pid);return`<div class="ph"><div class="bigav">${img?`<img src="${img}" alt="">`:esc(emo||'🙂')}</div></div>`}
function camPidFor(st,id){if(st.mode!=='team')return id;const m=Object.entries(st.devs).filter(([p,d])=>d.e===id);const w=m.find(([p,d])=>d.cam&&STREAMS.has(p));return w?w[0]:(m[0]?m[0][0]:null)}
function renderStage(force){const st=SS;if(!st)return;
  const order=(st.order||[]).filter(id=>st.ents[id]);const n=Math.max(1,order.length);
  const key=order.join(',')+'|'+order.map(id=>st.ents[id].n+'/'+(camPidFor(st,id)||'')+'/'+((st.devs[camPidFor(st,id)]||{}).cam?1:0)).join()+'|'+st.host.n+st.host.cam;
  const row=$('#sRow');
  if(key!==sKey||force){sKey=key;row.style.setProperty('--n',n);
    row.innerHTML=order.map(id=>{const e=st.ents[id],cp=camPidFor(st,id),d=st.devs[cp]||{},members=st.mode==='team'?Object.values(st.devs).filter(x=>x.e===id).map(x=>x.n).join(', '):'';
      return`<div class="slot2" data-id="${id}"><div class="cam" data-cam="${cp||''}">${sAvEl(cp||id,st.mode==='team'?'👥':d.emo)}</div><div class="np"><span class="sw" style="background:${col(e)}"></span><span class="nm">${esc(e.n)}${members?`<small>${esc(members)}</small>`:''}</span><span class="sc"></span></div></div>`}).join('');
    for(const el of row.querySelectorAll('.cam')){const cp=el.dataset.cam;const d=st.devs[cp];if(cp&&STREAMS.has(cp)&&d&&d.cam){const v=sVideo(cp);el.appendChild(v);applyCrop(v,d.crop);v.play().catch(()=>{})}}
    if(!st.ctl||st.ctl==='mod'){const hv=STREAMS.has('host')&&st.host.cam;$('#sHost').innerHTML=`<div class="cam">${hv?'':sAvEl('host',st.host.emo)}<span class="s-logo"><span class="mark"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>${esc(CFG.appName)}</span><span class="tagline"><b>${esc(st.host.n)}</b>${st.host.n==="Spielleiter"?"":" · Spielleiter"}</span></div>`;
    if(hv){const v=sVideo('host');$('#sHost .cam').prepend(v);v.play().catch(()=>{})}$('#sHost')._k=''}}
  if(st.ctl&&st.ctl!=='mod')renderSpot(st);
  if(STREAMS.has('host'))applyCrop(sVideo('host'),st.host.crop);
  for(const id of order){const cp=camPidFor(st,id),d=st.devs[cp];if(cp&&d&&SVID.has(cp))applyCrop(SVID.get(cp),d.crop)}
  /* per-frame patch: scores + states */
  const b=st.buzz||{q:[],x:[]},C=st.cur;
  for(const el of row.querySelectorAll('.slot2')){const id=el.dataset.id,e=st.ents[id];if(!e)continue;const sc=el.querySelector('.sc');sc.textContent=fmt(e.s);sc.classList.toggle('neg',e.s<0);
    if(st.game==='poker'){patchSPkSlot(el,st,id);continue}
    const aw=!!C&&C.ph==='q'&&C.aw===id;const qi=aw?0:(b.q||[]).indexOf(id),turn=(C&&!C.free&&b.ex===id)||(!C&&st.st==='play'&&st.turn===id&&st.game==='board')||(C&&C.dd&&C.ddp===id);
    el.classList.toggle('turn',!!turn&&qi<0);el.classList.toggle('first',qi===0);el.classList.toggle('lock',!!C&&(b.x||[]).includes(id)&&C.ph==='q');
    let chip=el.querySelector('.s-chip');const want=aw?['w','Antwortet']:qi===0?['w','Gebuzzert']:qi>0?['w','#'+(qi+1)]:turn?['','Am Zug']:(st.st==='final'&&st.fin&&st.fin.ph==='a'&&st.fin.a&&st.fin.a[id]!=null)?['w',st.fin.a[id]||'—']:null;
    if(!want){if(chip)chip.remove()}else{if(!chip){chip=document.createElement('span');el.querySelector('.cam').appendChild(chip)}chip.className='s-chip'+(want[0]?' w':'');chip.textContent=want[1]}}
  renderSMain(st)}
function renderSMain(st){const M=$('#sMain'),C=st.cur;let html='',k='';
  if(st.game==='poker'&&st.st!=='end'){[k,html]=renderSPk(st)}
  else if(st.st==='end'){const L=(st.order||[]).filter(id=>st.ents[id]).sort((a,b)=>st.ents[b].s-st.ents[a].s);const mx=Math.max(1,...L.map(id=>st.ents[id].s));k='end'+L.map(id=>id+st.ents[id].s).join();
    html=`<div class="s-end"><div class="lbl">Sieger</div><div class="w">${L[0]?esc(st.ents[L[0]].n):'—'}</div><ol>${L.map((id,i)=>`<li style="animation-delay:${i*.08}s"><span class="rk">${i+1}</span><span>${esc(st.ents[id].n)}</span><span class="bar"><i style="width:${Math.max(0,Math.round(st.ents[id].s/mx*100))}%"></i></span><span class="pt">${esc(fmt(st.ents[id].s))}</span></li>`).join('')}</ol></div>`}
  else if(st.st==='final'&&st.fin){const F=st.fin;k='fin'+F.k+F.ph+(F.ans?1:0)+(SIMG.has(F.img)?1:0);
    if(F.ph==='cat')html=`<div class="s-dd"><span>Finalrunde</span><b>${esc(F.cat)}</b></div>`;
    else if(F.ph==='wager')html=`<div class="s-idle"><b>${esc(F.cat)}</b><span>Alle setzen ihre Punkte…</span></div>`;
    else{const im=F.img&&SIMG.get(F.img);html=`<div class="s-card"><div class="tm"><i id="sTm"></i></div><div class="s-top"><span class="cat">Finalrunde · ${esc(F.cat)}</span></div><div class="mid${im?' img':''}"><p class="q${F.txt.length>110?' s':F.txt.length>60?' m':''}">${esc(F.txt)}</p>${im?`<img class="qimg" src="${im}" alt="">`:''}</div><div class="a">${F.ans?`<span>Antwort</span><b>${esc(F.ans)}</b>`:F.ph==='q'?'<span>Alle schreiben ihre Antwort…</span>':''}</div></div>`}}
  else if(C&&C.ph==='dd'){const p=st.ents[C.ddp];k='dd'+C.k+(C.ddp||'');html=`<div class="s-dd"><b>Daily<br>Double</b><span>${p?esc(p.n)+' setzt…':''}</span></div>`}
  else if(C&&C.free){const fq=(st.buzz.q||[])[0],fp=fq&&st.ents[fq];k='free'+C.k+C.ph+(fq||'')+st.buzz.open;
    html=`<div class="s-free">${C.txt?`<div class="q">${esc(C.txt)}</div>`:''}<div class="big">${fp?`<em>${esc(fp.n)}</em> ist dran`:st.buzz.open?'Buzzer offen':C.ph==='a'?'Richtig!':'Gleich…'}</div><div class="st">Buzzer-Runde · ${esc(fmt(C.v))} Punkte</div></div>`}
  else if(C){const im=C.img&&SIMG.get(C.img),A=C.att||[],T=C.t||'classic';k='clue'+C.k+C.ph+(im?1:0)+(C.aw||'')+JSON.stringify(A)+T+(T==='audio'&&C.ap&&C.ap.on?1:0);
    const med=T==='smoothie'&&im?'<canvas class="qimg swirl" id="sSw"></canvas>':T==='draw'&&C.ph!=='pick'?'<canvas class="qimg inkc" id="sInk" width="1280" height="720"></canvas>':T==='video'?'<div class="qimg vbox" id="sVid"></div>':T==='audio'?`<div class="qimg aud${C.ap&&C.ap.on?' on':''}"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>`:im?`<img class="qimg" src="${im}" alt="">`:'';
    const sTxt=T==='draw'&&C.ph==='pick'?'Gleich wird gemalt …':T==='draw'&&C.drawer&&st.ents[C.drawer]?(C.txt?C.txt+' – ':'')+st.ents[C.drawer].n+' malt':C.txt;
    const attH=A.length?`<div class="s-att">${A.map(a=>`<span class="${a.ok?'ok':'no'}"><b>${esc(st.ents[a.e]?st.ents[a.e].n:'')}</b>${a.pass?'passt':esc(a.a||'—')}</span>`).join('')}</div>`:'';
    html=`<div class="s-card"><div class="tm"><i id="sTm"></i></div><div class="s-top"><span class="cat">${esc(C.cat)}</span><span class="val">${esc(fmt(C.dd?C.w:C.v))}</span></div><div class="mid${med?' img':''}"><p class="q${sTxt.length>110?' s':sTxt.length>60?' m':''}">${esc(sTxt)}</p>${med}</div><div class="a">${C.ph==='a'&&C.ans?`<span>Antwort</span><b>${esc(C.ans)}</b>`:C.ph==='q'&&C.aw?`<span>${esc(st.ents[C.aw]?st.ents[C.aw].n:'')} antwortet…</span>`:''}${attH}</div></div>`}
  else if(st.list){k='listidle'+st.list.done+st.list.t;html=`<div class="s-idle"><b>${esc(st.list.t)}</b><span>${st.list.done?st.list.done+' von '+st.list.n+' Fragen gespielt':st.list.n+' Fragen · gleich geht es los'}</span></div>`}
  else if(st.game==='free'){k='freeidle';html=`<div class="s-free"><div class="big">Buzzer-Runde</div><div class="st">Gleich geht es los</div></div>`}
  else if(st.board){const B2=st.board;k='board'+JSON.stringify(B2.used)+B2.cats.join();const R=B2.vals.length,Cn=B2.cats.length;
    let g=B2.cats.map(c=>`<div class="h">${esc(c)}</div>`).join('');for(let r=0;r<R;r++)for(let c=0;c<Cn;c++){const u=B2.used[c+'_'+r]||(B2.blank[c]&&B2.blank[c][r]);g+=`<div class="c${u?' u':''}">${esc(fmt(B2.vals[r][c]))}</div>`}
    html=`<div class="s-board" style="--cols:${Cn};--rows:${R}">${g}</div>${st.round===2?'<div class="s-rtag">Board 2 · doppelte Punkte</div>':''}`;k+=st.round}
  else{k='idle';html=`<div class="s-idle"><b>${esc(st.n)}</b><span>Gleich geht es los</span></div>`}
  if(M._k!==k){M._k=k;M.innerHTML=html}
  stageMedia(st)
  const tm=$('#sTm');if(tm){if(st.tm&&st.tm.r>0){const end=Date.now()+st.tm.r,dur=st.tm.d;cancelAnimationFrame(tm._r);const tick=()=>{const l=end-Date.now();tm.style.width=Math.max(0,l/dur*100)+'%';if(l>0)tm._r=requestAnimationFrame(tick)};tick()}else{cancelAnimationFrame(tm._r);tm.style.width='0'}}}
function stageFx(a,b){if(!a||!b)return;const snd=b.snd;
  for(const[id,e]of Object.entries(b.ents)){const o=a.ents[id];if(o&&o.s!==e.s){const d=e.s-o.s;const el=$(`#sRow .slot2[data-id="${CSS.escape(id)}"] .cam`);if(el){const f=document.createElement('div');f.className='delta '+(d>0?'p':'m');f.textContent=(d>0?'+':'−')+fmt(Math.abs(d));el.appendChild(f);setTimeout(()=>f.remove(),1700)}if(snd)(d>0?SFX.right:SFX.wrong)()}}
  if(!snd)return;
  if(!a.cur&&b.cur)(b.cur.ph==='dd'?SFX.dd:SFX.open)();
  else if(a.cur&&b.cur&&a.cur.ph==='dd'&&b.cur.ph==='q')SFX.open();
  if(b.cur&&a.cur&&a.cur.k===b.cur.k&&(b.buzz.q||[]).length>(a.buzz.q||[]).length)playBuzz(b.bs);
  if(a.st!=='end'&&b.st==='end')SFX.end();
  if(a.st!=='final'&&b.st==='final')SFX.dd();
  if(a.tm&&!b.tm&&b.cur&&b.cur.ph==='q')SFX.time()}

/* ================= player ================= */
let PS=null,PCODE=null,PCONN=null,PPEER=null,PIMG=new Map(),myBuzzK=null,pFinKey='',pKicked=false;
const PCAM=new CamSender(ME.pid);let pCrop=Object.assign({z:1,x:0,y:0},LS.get('qr.crop',{}));
const myEntry=()=>PS&&PS.devs&&PS.devs[ME.pid]?PS.devs[ME.pid].e:null;
function enterPlayer(code){showView('player');document.body.classList.add('full');PCODE=code;PS=null;PIMG=new Map();myBuzzK=null;pFinKey='';pKicked=false;$('#pJoinCode').textContent=code;
  paintProfile();if(!ME.prof.n){openJoinForm();return}startPlayer()}
function paintProfile(){$('#pAv').innerHTML=avHTML(ME.prof.emo,ME.prof.img);$('#pName').textContent=ME.prof.n||''}
function openJoinForm(){$('#pJoin').hidden=false;$('#pMain').hidden=true;$('#pJoinName').value=ME.prof.n||'';renderAvPick();setTimeout(()=>$('#pJoinName').focus(),50)}
function renderAvPick(){$('#avPick').innerHTML=(ME.prof.img?`<button type="button" class="on" data-img="1"><img src="${ME.prof.img}" alt="Eigenes Bild"></button>`:'')+EMOJIS.map(e=>`<button type="button" data-emo="${e}" class="${!ME.prof.img&&ME.prof.emo===e?'on':''}">${e}</button>`).join('');$('#avClear').hidden=!ME.prof.img}
$('#avPick').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.emo){ME.prof.emo=b.dataset.emo;ME.prof.img=''}renderAvPick()});
$('#avFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{ME.prof.img=await avatarData(f);renderAvPick()}catch{toast('Bild konnte nicht geladen werden.')}});
$('#avClear').addEventListener('click',()=>{ME.prof.img='';renderAvPick()});
async function avatarData(file){const url=URL.createObjectURL(file);try{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});const s=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,256,256);return c.toDataURL('image/jpeg',.85)}finally{URL.revokeObjectURL(url)}}
$('#pJoin').addEventListener('submit',e=>{e.preventDefault();const n=clean($('#pJoinName').value);if(!n)return;ME.prof.n=n;saveProf();paintProfile();ac();if(PCONN&&PCONN.open){sendHello();$('#pJoin').hidden=true;$('#pMain').hidden=false}else startPlayer()});
$('#pProfile').addEventListener('click',openJoinForm);
function setPStat(t){$('#pStat').textContent=t}
function psend(m){if(PCONN&&PCONN.open){try{PCONN.send(m);return true}catch{}}toast('Nicht verbunden – einen Moment.');return false}
function sendHello(){if(!PCONN||!PCONN.open)return;PCONN.send({t:'hello',pid:ME.pid,n:ME.prof.n,emo:ME.prof.emo,team:LS.get('qr.team.'+PCODE,null)});PCONN.send({t:'avatar',d:ME.prof.img||''});if(PCAM.stream)PCONN.send({t:'cam',on:true,crop:pCrop})}
async function startPlayer(){$('#pJoin').hidden=true;$('#pMain').hidden=false;paintProfile();$('#pBuzz').disabled=true;$('#pTeams').hidden=true;
  if(!hasPeer){setPStat('Verbindung nicht möglich.');return}
  const tok=viewTok;let retry=null;setPStat('Verbinde mit Raum '+PCODE+'…');
  await iceReady();if(tok!==viewTok)return;
  const p=new Peer(peerOpts());PPEER=p;
  const connect=()=>{if(tok!==viewTok||p.destroyed||!p.open)return;if(PCONN&&PCONN.open)return;const c=p.connect(CFG.peerPrefix+PCODE,{reliable:true});PCONN=c;
    c.on('open',sendHello);c.on('data',d=>{try{onPMsg(d)}catch(err){console.warn(err)}});
    c.on('close',()=>{if(PCONN===c)PCONN=null;if(tok!==viewTok||pKicked)return;setPStat('Verbindung verloren – verbinde neu…');$('#pBuzz').disabled=true;clearTimeout(retry);retry=setTimeout(connect,2000)});c.on('error',()=>{})};
  p.on('open',connect);
  p.on('error',e=>{if(tok!==viewTok)return;if(e.type==='peer-unavailable'){PCONN=null;setPStat('Raum '+PCODE+' nicht gefunden. Ist der Spielleiter online?');clearTimeout(retry);retry=setTimeout(connect,3000)}else if(NETERR.includes(e.type)){setPStat('Keine Verbindung…');clearTimeout(retry);retry=setTimeout(()=>{if(!p.destroyed)try{p.reconnect()}catch{}},3000)}});
  p.on('disconnected',()=>{clearTimeout(retry);retry=setTimeout(()=>{if(!p.destroyed&&tok===viewTok)try{p.reconnect()}catch{}},2000)});
  const kh=e=>{if(e.code==='Space'&&(e.target===document.body||e.target.id==='pBuzz')){e.preventDefault();doBuzz()}};document.addEventListener('keydown',kh);
  cleanup.push(()=>{clearTimeout(retry);document.removeEventListener('keydown',kh);PCAM.stop();setCamUi();try{p.destroy()}catch{}PCONN=null;PPEER=null})}
function onPMsg(m){if(!m||typeof m!=='object')return;
  if(m.t==='state'&&m.s&&typeof m.s==='object'){const prev=PS;PS=m.s;PS.ents=PS.ents||{};PS.devs=PS.devs||{};PS.buzz=PS.buzz||{open:false,q:[],x:[]};PS.buzz.q=PS.buzz.q||[];PS.buzz.x=PS.buzz.x||[];PCAM.sync(LOCAL?PEER:PPEER,PS.stages||[]);pFx(prev,PS);if(!LOCAL&&(!prev||prev.n!==PS.n))rememberJoin(PCODE,PS.n);renderPlayer()}
  else if(m.t==='bsnd'&&okSnd(m.d))BSND=m.d;
  else if(m.t==='aud'&&typeof m.k==='string'&&okAud(m.d)){PAUDD.set(m.k,m.d);if(PAUDD.size>4)PAUDD.delete(PAUDD.keys().next().value);PAUDN='';if(PS)renderPlayer()}
  else if((m.t==='ink'||m.t==='inkclr'||m.t==='inkall')&&PS&&PS.cur&&m.k===PS.cur.k){const cv=$('#pInk');if(PINKK!==m.k){PINKK=m.k;PINK.clear()}
    if(m.t==='inkclr'){PINK.clear();inkRedraw(cv,PINK)}else if(m.t==='inkall'){PINK.clear();(m.ink||[]).forEach(x=>inkAdd(PINK,x));inkRedraw(cv,PINK)}else{const r=inkAdd(PINK,m);if(r)inkStroke(cv.getContext('2d'),r.s,r.from)}}
  else if(m.t==='full'){pKicked=true;setPStat('Das ist ein Einzeltraining. Beitreten geht hier nicht.');$('#pBuzz').disabled=true}
  else if(m.t==='img'&&typeof m.k==='string'&&safeSrc(m.d)){PIMG.set(m.k,m.d);if(PIMG.size>12)PIMG.delete(PIMG.keys().next().value);renderPlayer()}
  else if(m.t==='kicked'){pKicked=true;PCAM.stop();setPStat('Du wurdest aus dem Raum entfernt.');$('#pBuzz').disabled=true}}
function renderPlayer(){renderPlayer0();if(PS){const C=PS.cur;$('#pRep').hidden=!(C&&C.ph==='a'&&C.ans&&['pietsmiet','schmobin','quizraster'].includes(PS.src))}}
function renderPlayer0(){if(curView!=='player'||!PS||pKicked)return;const play=!!PS.ctl&&PS.ctl!=='mod';$('.player').classList.toggle('play',play);if(PS.game==='poker'){renderPPk(PS);return}$('#pPk').hidden=true;if(play){renderPlay(PS);return}
  ['#pBoard','#pAnsF','#pDDF','#pNext'].forEach(x=>$(x).hidden=true);$('#pAtt').innerHTML='';$('#pRank').hidden=false;
  const st=PS,stat=$('#pStat'),bz=$('#pBuzz'),eid=myEntry(),me=eid&&st.ents[eid];
  $('#pScore').textContent=me?fmt(me.s):'–';$('#pTeam').textContent=st.mode==='team'&&me?'Team: '+me.n:'';$('#pTeam').hidden=!(st.mode==='team'&&me);
  const L=(st.order||[]).filter(id=>st.ents[id]).sort((a,b)=>st.ents[b].s-st.ents[a].s);
  $('#pRank').innerHTML=L.map((id,i)=>`<li class="${id===eid?'me':''}"><span class="l">${i+1}. ${esc(st.ents[id].n)}${st.turn===id&&st.game==='board'?' <span class="acc small">am Zug</span>':''}</span><span class="r">${esc(fmt(st.ents[id].s))}</span></li>`).join('');
  const tb=$('#pTeams');
  if(st.mode==='team'&&!me){bz.hidden=true;$('#pClue').hidden=true;$('#pFin').hidden=true;stat.textContent='Wähle dein Team';tb.hidden=false;const ids=(st.order||[]).filter(id=>st.ents[id]);const k=ids.map(id=>id+st.ents[id].n).join();if(tb._k!==k){tb._k=k;tb.innerHTML=ids.length?ids.map(id=>`<button data-team="${id}">${esc(st.ents[id].n)}</button>`).join(''):'<p class="mut" style="margin:0">Der Spielleiter legt gleich Teams an.</p>'}return}
  tb.hidden=true;
  if(!me){stat.textContent='Warte, bis der Spielleiter dich aufnimmt…';bz.disabled=true;bz.hidden=false;$('#pClue').hidden=true;$('#pFin').hidden=true;return}
  const pf=$('#pFin');
  if(st.st==='end'){bz.hidden=true;$('#pClue').hidden=true;pf.hidden=true;const pos=L.indexOf(eid)+1;stat.textContent=pos===1?'Gewonnen!':'Spiel beendet – Platz '+pos;return}
  if(st.st==='final'&&st.fin){bz.hidden=true;$('#pClue').hidden=true;renderPFin(st,me,eid);return}
  bz.hidden=false;pf.hidden=true;pFinKey='';
  const C=st.cur,b=st.buzz,pc=$('#pClue');
  $('#pHid').hidden=!(C&&C.hid);$('#pHid').textContent=C&&C.hid===2?'Die Frage siehst du im Stream':'Frage ausgeblendet';
  if(C&&(C.txt||C.img||C.ph==='dd'||C.ans||C.hid||(C.t&&C.t!=='classic'))){pc.hidden=false;$('#pCat').textContent=C.cat+' · '+fmt(C.dd&&C.w?C.w:C.v);$('#pTxt').textContent=C.ph==='dd'?'Daily Double':C.txt||'';const im=$('#pImg'),src=C.img?PIMG.get(C.img)||'':'';if(im._src!==src)setImg(im,src);const pa=$('#pAns');pa.hidden=!(C.ph==='a'&&C.ans);pa.textContent=C.ans?'Antwort: '+C.ans:'';renderPMedia(st,C,eid)}else pc.hidden=true;
  const qi=b.q.indexOf(eid),locked=b.x.includes(eid),T=st.mode==='team',exN=b.ex&&st.ents[b.ex]?st.ents[b.ex].n:'';
  bz.className='buzzer';bz.textContent='Buzz';
  if(!C){stat.textContent=st.game==='board'&&st.turn===eid?(T?'Ihr seid am Zug – Feld ansagen':'Du bist am Zug – Feld ansagen'):'Warte auf die nächste Frage';bz.disabled=true}
  else if(C.t==='draw'&&C.ph==='pick'){stat.textContent='Gleich wird gemalt …';bz.disabled=true}
  else if(C.t==='draw'&&C.drawer===eid){stat.textContent=C.ph==='a'?'Auflösung':'Du malst – die anderen raten';bz.hidden=true}
  else if(C.t==='draw'&&C.ph==='q'&&!(C.gs||[]).includes(eid)){stat.textContent='Du rätst diesmal nicht mit';bz.disabled=true}
  else if(C.ph==='dd'){stat.textContent=C.ddp===eid?'Daily Double! Nenne deinen Einsatz.':'Daily Double';bz.disabled=true}
  else if(C.dd){stat.textContent=C.ddp===eid?'Deine Daily-Double-Frage – antworte laut':'Daily Double für '+(st.ents[C.ddp]?.n||'…');bz.disabled=true}
  else if(C.ph==='a'){stat.textContent='Auflösung';bz.disabled=true}
  else if(qi===0){stat.textContent=T?'Ihr antwortet!':'Du antwortest!';bz.disabled=true;bz.classList.add('mine');bz.textContent='Dran'}
  else if(qi>0){stat.textContent='Platz '+(qi+1)+' in der Reihe';bz.disabled=true;bz.classList.add('mine');bz.textContent='#'+(qi+1)}
  else if(locked){stat.textContent='Für diese Frage gesperrt';bz.disabled=true}
  else if(myBuzzK===C.k){stat.textContent='Gebuzzert…';bz.disabled=true}
  else if(b.open&&b.ex&&b.ex!==eid){stat.textContent='Erst ist '+exN+' am Zug';bz.disabled=true}
  else if(b.open){stat.textContent=b.ex===eid?(T?'Ihr seid am Zug':'Du bist am Zug'):'Buzzer offen!';bz.disabled=false}
  else{stat.textContent='Gleich geht es los…';bz.disabled=true}}
$('#pTeams').addEventListener('click',e=>{const b=e.target.closest('[data-team]');if(!b)return;LS.set('qr.team.'+PCODE,b.dataset.team);psend({t:'team',team:b.dataset.team})});
function doBuzz(){const st=PS,eid=myEntry();if(!st||!st.cur||!st.buzz.open||st.cur.ph!=='q'||st.cur.dd||!eid)return;const b=st.buzz;if(b.ex&&b.ex!==eid)return;if(b.q.includes(eid)||b.x.includes(eid)||myBuzzK===st.cur.k)return;
  if(!psend({t:'buzz',k:st.cur.k}))return;myBuzzK=st.cur.k;playBuzz(st.bs);try{navigator.vibrate&&navigator.vibrate(50)}catch{}renderPlayer()}
$('#pBuzz').addEventListener('pointerdown',e=>{e.preventDefault();ac();doBuzz()});
function renderPFin(st,me,eid){const F=st.fin,pf=$('#pFin'),stat=$('#pStat');pf.hidden=false;const mx=Math.max(0,me.s);
  stat.textContent=F.ph==='wager'?((F.wd||[]).includes(eid)?'Einsatz abgegeben':'Setz deinen Einsatz'):F.ph==='q'?((F.ad||[]).includes(eid)?'Antwort abgegeben':'Schreib deine Antwort'):'Finalrunde';
  const key=F.k+F.ph+(F.ph==='a'?JSON.stringify(F.res||{})+JSON.stringify(F.fv||{})+F.ans+me.s:'')+(F.img&&PIMG.has(F.img)?'i':'');if(pFinKey===key)return;pFinKey=key;
  if(F.ph==='cat')pf.innerHTML=`<h3>Finalrunde</h3><p style="margin:0">Kategorie: <b>${esc(F.cat)}</b></p>`;
  else if(F.ph==='wager')pf.innerHTML=`<h3>Einsatz</h3><p style="margin:0">Kategorie: <b>${esc(F.cat)}</b></p><label for="pfW">0 bis ${esc(fmt(mx))} Punkte</label><input id="pfW" type="number" inputmode="numeric" min="0" max="${mx}"><button class="btn pri" id="pfWGo">Einsatz abgeben</button>`;
  else if(F.ph==='q'){pf.innerHTML=`<h3>${esc(F.cat)}</h3>${F.txt?`<p style="margin:0;font-weight:600;font-size:19px">${esc(F.txt)}</p>`:''}<img id="pfImg" alt="" hidden style="max-width:100%;border-radius:8px;background:#fff"><label for="pfA">Antwort</label><input id="pfA" maxlength="200" autocomplete="off"><button class="btn pri" id="pfAGo">Antwort abgeben</button>`;if(F.img)setImg($('#pfImg'),PIMG.get(F.img)||'')}
  else if(st.ctl&&st.ctl!=='mod'){const L=(st.order||[]).filter(id=>st.ents[id]),on=st.on||[];pf.innerHTML=`<h3>Auflösung</h3><p class="psol"><span>Lösung</span>${esc(F.ans||'')}</p><div class="patt">${L.map(id=>{const r=(F.res||{})[id],vs=(F.fv||{})[id]||[],need=Math.floor(on.filter(x=>x!==id).length/2)+1;
      const btn=r==='w'&&(F.a||{})[id]?(st.ctl==='alone'?(id===eid?`<button class="btn sm" data-fvote="${id}">Doch richtig</button>`:''):(id!==eid?`<button class="btn sm${vs.includes(eid)?' on':''}" data-fvote="${id}">Zählt doch · ${vs.length}/${need}</button>`:'')):'';
      return`<div class="at ${r==='r'?'ok':'no'}"><b>${esc(st.ents[id].n)}</b><span>${esc((F.a||{})[id]||'keine Antwort')}</span><i>${r==='r'?'+':'−'}${esc(fmt((F.w||{})[id]||0))}</i>${btn}</div>`}).join('')}</div><button class="btn pri" data-fnext>Endstand zeigen</button>`}
  else{const r=F.res&&F.res[eid];pf.innerHTML=`<h3>Auflösung</h3>${F.ans?`<p style="margin:0">Lösung: <b>${esc(F.ans)}</b></p>`:''}<p style="margin:0">Antwort: <b>${esc((F.a||{})[eid]||'—')}</b> · Einsatz ${esc(fmt((F.w||{})[eid]||0))}</p>${r?`<p style="margin:0;font-weight:800;color:var(--acc)">${r==='r'?'Richtig':'Leider falsch'}</p>`:''}`}}
$('#pFin').addEventListener('click',e=>{if(!PS||!PS.fin)return;const F=PS.fin,eid=myEntry(),me=eid&&PS.ents[eid];
  const fv=e.target.closest('[data-fvote]');if(fv){psend({t:'fvote',k:F.k,e:fv.dataset.fvote});return}if(e.target.closest('[data-fnext]')){psend({t:'next',k:F.k});return}
  if(e.target.id==='pfWGo'){const w=Math.max(0,Math.min(Math.max(0,me?me.s:0),Math.round(Number($('#pfW').value)||0)));$('#pfW').value=w;if(psend({t:'wager',k:F.k,w}))toast('Einsatz abgegeben: '+fmt(w))}
  if(e.target.id==='pfAGo'){const a=clean($('#pfA').value,200);if(!a){toast('Bitte eine Antwort eingeben.');return}if(psend({t:'answer',k:F.k,a}))toast('Antwort abgegeben')}});
/* player: ohne Moderator / allein üben */
let pAnsK='',pDDK='';
const enN=(st,id)=>st.ents[id]?st.ents[id].n:'…';
function pTeamsPick(st){const tb=$('#pTeams');tb.hidden=false;$('#pStat').textContent='Wähle dein Team';const ids=(st.order||[]).filter(id=>st.ents[id]);const k=ids.map(id=>id+st.ents[id].n).join();if(tb._k!==k){tb._k=k;tb.innerHTML=ids.length?ids.map(id=>`<button data-team="${id}">${esc(st.ents[id].n)}</button>`).join(''):'<p class="mut" style="margin:0">Gleich gibt es Teams.</p>'}}
function renderPlay(st){const stat=$('#pStat'),bz=$('#pBuzz'),eid=myEntry(),me=eid&&st.ents[eid],T=st.mode==='team',C=st.cur,b=st.buzz,pc=$('#pClue'),bd=$('#pBoard'),af=$('#pAnsF'),df=$('#pDDF'),pf=$('#pFin'),nx=$('#pNext');
  $('#pScore').textContent=me?fmt(me.s):'–';$('#pTeam').textContent=T&&me?'Team: '+me.n:'';$('#pTeam').hidden=!(T&&me);
  const L=(st.order||[]).filter(id=>st.ents[id]).sort((a,c)=>st.ents[c].s-st.ents[a].s),on=st.on||[];
  $('#pRank').hidden=st.ctl==='alone';$('#pRank').innerHTML=L.map((id,i)=>`<li class="${id===eid?'me':''}${on.includes(id)?'':' off'}"><span class="l">${i+1}. ${esc(st.ents[id].n)}${st.turn===id&&!C&&st.st==='play'&&st.ctl!=='alone'?' <span class="acc small">am Zug</span>':''}</span><span class="r">${esc(fmt(st.ents[id].s))}</span></li>`).join('');
  [bz,pc,bd,af,df,pf,nx].forEach(x=>x.hidden=true);$('#pTeams').hidden=true;
  if(T&&!me){pTeamsPick(st);return}
  if(!me){stat.textContent='Einen Moment…';return}
  if(st.st==='end'){const pos=L.indexOf(eid)+1;stat.textContent=st.ctl==='alone'?'Geschafft – '+fmt(me.s)+' Punkte':pos===1?(T?'Ihr habt gewonnen!':'Gewonnen!'):'Spiel beendet – Platz '+pos;$('#pRank').hidden=false;return}
  if(st.st==='final'&&st.fin){renderPFin(st,me,eid);return}
  pFinKey='';
  const mine=st.ctl==='alone'||!st.turn||st.turn===eid||!on.includes(st.turn);
  $('#pHid').hidden=!(C&&C.hid&&C.ph!=='dd');$('#pHid').textContent=C&&C.hid===2?'Die Frage siehst du im Stream':'Frage ausgeblendet';
  if(!C&&st.list){const L2=st.list;stat.textContent=L2.done?'Gleich kommt die nächste Frage…':L2.t+' · '+L2.n+' Fragen';if(!L2.done||st.ctl==='alone'){nx.hidden=false;nx.textContent=L2.done?'Weiter':'Los geht’s'}return}
  if(!C){bd.hidden=false;renderPBoard(st,mine);stat.textContent=mine?(st.ctl==='alone'?'Wähl ein Feld':st.turn===eid?(T?'Ihr seid dran – wählt ein Feld':'Du bist dran – wähl ein Feld'):'Wähl ein Feld'):enN(st,st.turn)+' wählt ein Feld…';return}
  pc.hidden=false;$('#pCat').textContent=C.cat+' · '+fmt(C.dd&&C.w?C.w:C.v);
  $('#pTxt').textContent=C.ph==='dd'?'Daily Double':C.txt||'';const im=$('#pImg'),src=C.ph!=='dd'&&C.img?PIMG.get(C.img)||'':'';if(im._src!==src)setImg(im,src);
  const pa=$('#pAns');pa.hidden=!(C.ph==='a'&&C.ans);pa.innerHTML=C.ans?'<span>Lösung</span>'+esc(C.ans):'';
  pTimer(st);renderAtts(st,eid);renderPMedia(st,C,eid);
  if(C.ph==='dd'){if(C.ddp===eid){df.hidden=false;stat.textContent='Daily Double! Wie viel setzt du?';if(pDDK!==C.k){pDDK=C.k;const i=$('#pDDIn');i.value='';i.max=C.ddmax;$('#pDDMax').textContent='5 bis '+fmt(C.ddmax);setTimeout(()=>i.focus(),30)}}else stat.textContent='Daily Double – '+enN(st,C.ddp)+' setzt…';return}
  if(C.ph==='q'){
    if(C.aw===eid){af.hidden=false;$('#pPass').hidden=!(b.ex===eid&&!C.dd);stat.textContent=C.dd?'Deine Daily-Double-Antwort':st.ctl==='alone'?'Deine Antwort?':b.ex===eid?(T?'Ihr dürft zuerst antworten':'Du darfst zuerst antworten'):(T?'Ihr antwortet!':'Du antwortest!');const ak=C.k+'|'+(C.att||[]).length;if(pAnsK!==ak){pAnsK=ak;const i=$('#pAnsIn');i.value='';setTimeout(()=>i.focus(),30)}}
    else if(C.aw)stat.textContent=enN(st,C.aw)+' antwortet…';
    else if(st.ctl==='auto'){bz.hidden=false;bz.className='buzzer';bz.textContent='Buzz';const lock=(b.x||[]).includes(eid);bz.disabled=!b.open||lock||myBuzzK===C.k;stat.textContent=lock?'Für diese Frage gesperrt':myBuzzK===C.k?'Gebuzzert…':b.open?'Buzzer offen!':'Einen Moment…'}
    return}
  const okA=(C.att||[]).find(a=>a.ok);stat.textContent=okA?(okA.e===eid?(st.ctl==='alone'?'Richtig!':T?'Richtig! Ihr seid am Zug':'Richtig! Du bist am Zug'):'Richtig: '+enN(st,okA.e)):st.ctl==='alone'?'Leider nicht':'Niemand hatte es';
  nx.hidden=false;nx.textContent='Weiter'}
function renderPBoard(st,can){const B2=st.board,el=$('#pBoard');if(!B2){el.innerHTML='';return}const k=JSON.stringify(B2.used)+can+B2.cats.join();if(el._k===k)return;el._k=k;const R=B2.vals.length,Cn=B2.cats.length;el.style.setProperty('--cols',Cn);el.style.setProperty('--rows',R);
  let h=B2.cats.map(c=>`<div class="bh">${esc(c)}</div>`).join('');for(let r=0;r<R;r++)for(let c=0;c<Cn;c++){const u=B2.used[c+'_'+r]||(B2.blank[c]&&B2.blank[c][r]);h+=`<button class="bc${u?' u':''}" data-c="${c}" data-r="${r}" ${u||!can?'disabled':''}>${u?'':esc(fmt(B2.vals[r][c]))}</button>`}el.innerHTML=h;el.classList.toggle('wait',!can)}
function renderAtts(st,eid){const C=st.cur,el=$('#pAtt'),A=C.att||[],on=st.on||[];const k=JSON.stringify(A)+C.ph+eid+on.length;if(el._k===k)return;el._k=k;
  el.innerHTML=A.map((a,i)=>{let btn='';if(C.ph==='a'&&!a.ok&&!a.pass){if(st.ctl==='alone'){if(a.e===eid)btn=`<button class="btn sm" data-vote="${i}">Doch richtig</button>`}else if(a.e!==eid){const need=Math.floor(on.filter(x=>x!==a.e).length/2)+1;btn=`<button class="btn sm${a.vs.includes(eid)?' on':''}" data-vote="${i}">Zählt doch · ${a.vs.length}/${need}</button>`}}
    return`<div class="at ${a.ok?'ok':a.pass?'ps':'no'}"><b>${esc(enN(st,a.e))}</b><span>${a.pass?'passt':a.a?esc(a.a):'keine Antwort'}</span><i>${a.ok?(a.fl?'zählt':'richtig'):a.pass?'':'falsch'}</i>${btn}</div>`}).join('')}
function pTimer(st){const tm=$('#pTm');cancelAnimationFrame(tm._r);if(st.tm&&st.tm.r>0&&st.tm.k!=='next'){const end=Date.now()+st.tm.r,dur=st.tm.d;const tick=()=>{const l=end-Date.now();tm.style.width=Math.max(0,l/dur*100)+'%';if(l>0)tm._r=requestAnimationFrame(tick)};tick()}else tm.style.width='0'}
function pFx(a,b){if(!a||!b||!b.ctl||b.ctl==='mod'||(b.stages||[]).length)return;
  const ac0=a.cur,bc=b.cur;if(bc&&(!ac0||ac0.k!==bc.k))(bc.ph==='dd'?SFX.dd:SFX.open)();
  else if(ac0&&bc&&ac0.k===bc.k){const n0=(ac0.att||[]).length,n1=(bc.att||[]).length;if(n1>n0){const l=bc.att[n1-1];if(!l.pass)(l.ok?SFX.right:SFX.wrong)()}else if(!ac0.aw&&bc.aw&&b.buzz.q&&b.buzz.q.length&&bc.aw!==myEntry())playBuzz(b.bs);
    if((bc.att||[]).some((x,i)=>x.fl&&!(ac0.att[i]||{}).fl))SFX.right()}
  if(a.st!=='end'&&b.st==='end')SFX.end();if(a.st!=='final'&&b.st==='final')SFX.dd()}
$('#pBoard').addEventListener('click',e=>{const b=e.target.closest('.bc');if(!b||b.disabled)return;ac();psend({t:'pick',c:+b.dataset.c,r:+b.dataset.r})});
$('#pAnsF').addEventListener('submit',e=>{e.preventDefault();if(!PS||!PS.cur)return;const a=clean($('#pAnsIn').value,120);if(!a){toast('Antwort eingeben oder passen.');return}psend({t:'ans',k:PS.cur.k,a})});
$('#pPass').addEventListener('click',()=>{if(PS&&PS.cur)psend({t:'pass',k:PS.cur.k})});
$('#pDDF').addEventListener('submit',e=>{e.preventDefault();if(!PS||!PS.cur)return;const w=Math.round(Number($('#pDDIn').value));const mx=PS.cur.ddmax||1000;if(!Number.isFinite(w)||w<5||w>mx){toast('Einsatz zwischen 5 und '+fmt(mx)+'.');return}psend({t:'ddw',k:PS.cur.k,w})});
$('#pAtt').addEventListener('click',e=>{const b=e.target.closest('[data-vote]');if(b&&PS&&PS.cur)psend({t:'vote',k:PS.cur.k,i:+b.dataset.vote})});
$('#pNext').addEventListener('click',()=>{if(PS)psend({t:'next',k:PS.cur?PS.cur.k:''})});

/* Spieler: Kategorie-Typen (Zeichnen, Smoothie, Audio, Video) */
const PINK=new Map(),PAUDD=new Map();let PINKK='',PAUD=null,PAUDN='',PVIDN='',PSWT=new Map(),PSWI=null,PCOL='#111111',PW=5,PERASE=false;
function autoSw(C){if(C.ph!=='q')return 0;let t0=PSWT.get(C.k);if(!t0){t0=Date.now();PSWT.set(C.k,t0)}return Math.max(0,1-(Date.now()-t0)/25000)}
function renderPMedia(st,C,eid){const T=C&&C.t||'classic',play=!!st.ctl&&st.ctl!=='mod';
  const sc=$('#pSwC'),sm=T==='smoothie'&&C.img&&C.ph!=='dd'&&!C.hid;sc.hidden=!sm;clearInterval(PSWI);
  if(sm){$('#pImg').hidden=true;const src=PIMG.get(C.img);const draw=()=>drawSwirlImg(sc,src,play?autoSw(C):(C.sw||0));draw();if(play&&C.ph==='q')PSWI=setInterval(()=>{if(!PS||!PS.cur||PS.cur.k!==C.k){clearInterval(PSWI);return}draw()},400)}
  const dw=$('#pDrawW'),me=T==='draw'&&C.drawer===eid&&C.ph==='q',view=T==='draw'&&C.ph!=='pick'&&!me;dw.hidden=!(me||view);dw.classList.toggle('me',me);
  $('#pDrawTerm').textContent=me?(C.term?'Male: '+C.term:'Male den Begriff'):(T==='draw'&&C.drawer&&st.ents[C.drawer]?st.ents[C.drawer].n+' malt':'');$('#pDrawTools').hidden=!me;
  if(T==='draw'&&PINKK!==C.k){PINKK=C.k;PINK.clear();inkRedraw($('#pInk'),PINK)}
  if(me&&!$('#pCols').firstChild)paintPCols();
  const note=$('#pMediaNote'),vid=$('#pVid');let nt='';
  if(T==='video'){if(play){const key=C.k+'|'+(C.vp?C.vp.n:0);vid.hidden=C.ph==='dd';if(PVIDN!==key){PVIDN=key;vid.innerHTML=C.vp&&C.vp.on?videoHTML(C.vu,C.vs,C.ve):''}}else{vid.hidden=true;nt='Das Video läuft im Stream.'}}else{if(PVIDN){PVIDN='';vid.innerHTML=''}vid.hidden=true}
  if(T==='audio'){if(play){const n=C.k+'|'+(C.ap?C.ap.n:0),d=PAUDD.get(C.k);if(PAUDN!==n&&d){PAUDN=n;if(!PAUD)PAUD=new Audio();PAUD.src=d;PAUD.currentTime=0;if(C.ap&&C.ap.on)PAUD.play().catch(()=>{})}nt=d?'':'Audio wird geladen …'}else nt='Hör gut hin – das Audio läuft im Stream.'}else if(PAUD&&!PAUD.paused)PAUD.pause();
  if(T==='draw'&&C.ph==='pick')nt='Gleich wird gemalt …';note.textContent=nt;note.hidden=!nt}
function paintPCols(){$('#pCols').innerHTML=INKCOL.map(c=>`<button type="button" data-c="${c}" style="--c:${c}" class="${c===PCOL&&!PERASE?'on':''}" aria-label="Farbe ${c}"></button>`).join('')}
$('#pDrawTools').addEventListener('click',e=>{const c=e.target.closest('[data-c]'),w=e.target.closest('[data-w]');
  if(c){PCOL=c.dataset.c;PERASE=false;$('#pErase').classList.remove('pri');paintPCols()}
  else if(w){PW=+w.dataset.w;$$('#pDrawTools [data-w]').forEach(x=>x.classList.toggle('on',x===w))}
  else if(e.target.id==='pErase'){PERASE=!PERASE;$('#pErase').classList.toggle('pri',PERASE);paintPCols()}
  else if(e.target.id==='pInkClr'&&PS&&PS.cur){PINK.clear();inkRedraw($('#pInk'),PINK);psend({t:'inkclr',k:PS.cur.k})}});
{let cur=null,buf=[],timer=null;const cv=$('#pInk');
  const pt=e=>{const r=cv.getBoundingClientRect();return[Math.round((e.clientX-r.left)/r.width*1000),Math.round((e.clientY-r.top)/r.height*1000)]};
  const flush=()=>{timer=null;if(!cur||!buf.length||!PS||!PS.cur)return;psend({t:'ink',k:PS.cur.k,id:cur.id,c:cur.c,w:cur.w,p:buf});buf=[]};
  cv.addEventListener('pointerdown',e=>{if(!$('#pDrawW').classList.contains('me'))return;e.preventDefault();cv.setPointerCapture(e.pointerId);cur={id:uid(6),c:PERASE?'#ffffff':PCOL,w:PERASE?Math.max(24,PW*2):PW};const p=pt(e);buf=[...p];const r=inkAdd(PINK,{id:cur.id,c:cur.c,w:cur.w,p});if(r)inkStroke(cv.getContext('2d'),r.s,r.from);flush()});
  cv.addEventListener('pointermove',e=>{if(!cur)return;const p=pt(e);buf.push(...p);const r=inkAdd(PINK,{id:cur.id,c:cur.c,w:cur.w,p});if(r)inkStroke(cv.getContext('2d'),r.s,r.from);if(!timer)timer=setTimeout(flush,45)});
  const end=()=>{if(!cur)return;clearTimeout(timer);flush();cur=null};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end)}

/* player camera */
function setCamUi(){const on=!!PCAM.stream;$('#pCamToggle').textContent=on?'Kamera aus':'Kamera an';$('#pCamToggle').classList.toggle('pri',!on);$('#pCamState').textContent=on?'wird gesendet':'aus';$('#pCamBody').hidden=!on;if(on){$('#pPrev').srcObject=PCAM.stream;applyCrop($('#pPrev'),pCrop)}else $('#pPrev').srcObject=null}
$('#pCamToggle').addEventListener('click',async()=>{if(PCAM.stream){PCAM.stop();setCamUi();psend({t:'cam',on:false});return}
  try{await PCAM.start(LS.get('qr.camdev',''))}catch(e){try{await PCAM.start('')}catch(e2){toast(camErr(e2),6000);return}}
  setCamUi();const t=PCAM.stream.getVideoTracks()[0];await listCams($('#pCamSel'),t&&t.getSettings().deviceId);['crZ','crX','crY'].forEach((k,i)=>$('#'+k).value=[pCrop.z,pCrop.x,pCrop.y][i]);
  psend({t:'cam',on:true,crop:pCrop});if(PS)PCAM.sync(LOCAL?PEER:PPEER,PS.stages||[])});
$('#pCamSel').addEventListener('change',async e=>{try{await PCAM.start(e.target.value);LS.set('qr.camdev',e.target.value);setCamUi()}catch(err){toast(camErr(err))}});
['crZ','crX','crY'].forEach(k=>$('#'+k).addEventListener('input',()=>{pCrop={z:+$('#crZ').value,x:+$('#crX').value,y:+$('#crY').value};LS.set('qr.crop',pCrop);applyCrop($('#pPrev'),pCrop);clearTimeout(window._pc);window._pc=setTimeout(()=>{if(PCONN&&PCONN.open)PCONN.send({t:'cam',on:!!PCAM.stream,crop:pCrop})},120)}));

/* ================= Konto & Cloud (Firebase) ================= */
// Decks liegen weiter in IndexedDB. Mit Google-Anmeldung wird zusätzlich nach users/{uid}/decks/{id} gespiegelt.
// Kleine Decks stehen direkt im Dokument (Feld d), große werden in Teile zu je max. ~900 KB zerlegt (Firestore-Limit 1 MiB).
const FBC=CFG.firebase&&CFG.firebase.apiKey?CFG.firebase:null;
const VEND=(($('script[src*="peerjs"]')||{}).getAttribute?.('src')||'vendor/peerjs.min.js').replace(/peerjs\.min\.js.*$/,'');
const Cloud={user:null,st:'',err:'',busy:false,again:false,R:new Map(),last:0,dirty:new Set(),dels:new Set(LS.get('qr.pendDel',[])),api:null,p:null,fsP:null,t:null};
const saveDels=()=>LS.set('qr.pendDel',[...Cloud.dels]);
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.async=false;s.onload=res;s.onerror=()=>rej(new Error('Laden fehlgeschlagen: '+src));document.head.appendChild(s)})}
function fbInit(){if(!FBC)return Promise.reject(new Error('nocfg'));if(Cloud.p)return Cloud.p;
  Cloud.p=(async()=>{if(!window.firebase)await loadScript(VEND+'firebase-app-compat.js');if(!firebase.auth)await loadScript(VEND+'firebase-auth-compat.js');
    if(!firebase.apps.length)firebase.initializeApp(FBC);const auth=firebase.auth();auth.languageCode='de';
    await new Promise(res=>{let first=true;auth.onAuthStateChanged(u=>{onUser(u);if(first){first=false;res()}})});return auth})();
  Cloud.p.catch(e=>{console.warn(e);Cloud.p=null;LS.set('qr.login',false);renderAcct()});return Cloud.p}
function fsInit(){if(Cloud.fsP)return Cloud.fsP;Cloud.fsP=(async()=>{if(!firebase.firestore)await loadScript(VEND+'firebase-firestore-compat.js');return firebase.firestore()})();Cloud.fsP.catch(()=>Cloud.fsP=null);return Cloud.fsP}
// Speicher-Adapter (im Test austauschbar)
const FSAPI={
  async list(uid){const db=await fsInit(),snap=await db.collection('users').doc(uid).collection('decks').get(),m=new Map();snap.forEach(d=>m.set(d.id,d.data()));return m},
  async setMeta(uid,id,m){const db=await fsInit();await db.collection('users').doc(uid).collection('decks').doc(id).set(m)},
  async setPart(uid,id,pid,d){const db=await fsInit();await db.collection('users').doc(uid).collection('decks').doc(id).collection('parts').doc(pid).set({d})},
  async getPart(uid,id,pid){const db=await fsInit(),x=await db.collection('users').doc(uid).collection('decks').doc(id).collection('parts').doc(pid).get();return x.exists?x.data().d:null},
  async getProfile(u){await fbInit();const db=await fsInit(),x=await db.collection('users').doc(u).collection('meta').doc('profile').get();return x.exists?x.data():null},
  async setProfile(u,p){await fbInit();const db=await fsInit();await db.collection('users').doc(u).collection('meta').doc('profile').set(p)},
  async report(d){await fbInit();const db=await fsInit();await db.collection('reports').add(d)},
  async reports(){await fbInit();const db=await fsInit(),snap=await db.collection('reports').orderBy('at','desc').limit(300).get(),out=[];snap.forEach(x=>out.push(Object.assign({id:x.id},x.data())));return out},
  async delReport(id){await fbInit();const db=await fsInit();await db.collection('reports').doc(id).delete()},
  async delPart(uid,id,pid){const db=await fsInit();await db.collection('users').doc(uid).collection('decks').doc(id).collection('parts').doc(pid).delete()}};
Cloud.api=FSAPI;
const PART=900000;
function chunkStr(s){const enc=new TextEncoder(),out=[];let i=0;while(i<s.length){let len=Math.min(PART,s.length-i);for(;;){let e=i+len;if(e<s.length){const c=s.charCodeAt(e-1);if(c>=0xD800&&c<=0xDBFF)e--}const part=s.slice(i,e);if(enc.encode(part).length<=PART||len<1000){out.push(part);i=e;break}len=Math.floor(len*.6)}}return out}
const deckMeta=d=>({title:String(d.title||'').slice(0,100),kind:['list','poker','bank'].includes(d.kind)?d.kind:'board',updatedAt:Number(d.updatedAt)||Date.now()});
async function cloudUpload(u,d,prev){const api=Cloud.api,json=JSON.stringify(d),parts=chunkStr(json);let m=deckMeta(d);
  if(parts.length<=1)m.d=json;else{const v=uid(8);for(let i=0;i<parts.length;i++)await api.setPart(u,d.id,v+'_'+i,parts[i]);m.v=v;m.n=parts.length}
  await api.setMeta(u,d.id,m);await dropParts(u,d.id,prev);Cloud.R.set(d.id,m)}
async function dropParts(u,id,prev){if(prev&&prev.v&&prev.n)for(let i=0;i<prev.n;i++)await Cloud.api.delPart(u,id,prev.v+'_'+i).catch(()=>{})}
async function cloudDownload(u,id,m){let json=m.d;if(json==null&&m.v&&m.n){const ps=[];for(let i=0;i<m.n;i++){const p=await Cloud.api.getPart(u,id,m.v+'_'+i);if(p==null)return null;ps.push(p)}json=ps.join('')}
  if(typeof json!=='string')return null;try{const o=JSON.parse(json);const d=normAny(o);d.id=id;d.updatedAt=Number(m.updatedAt)||d.updatedAt;return d}catch(e){console.warn('Deck kaputt',id,e);return null}}
async function cloudTomb(u,id,prev){const m={title:prev&&prev.title||'',kind:prev&&prev.kind||'board',updatedAt:Date.now(),del:true};await Cloud.api.setMeta(u,id,m);await dropParts(u,id,prev);Cloud.R.set(id,m)}
const isFreshSample=d=>d.id===LS.get('qr.sampleId','')&&(d.updatedAt||0)-(d.createdAt||0)<1500;
// IndexedDB-Schreibzugriffe auf Decks mitbekommen
const idbPut=IDB.put.bind(IDB),idbDel=IDB.del.bind(IDB);
IDB.put=(s,v)=>idbPut(s,v).then(r=>{if(s==='boards'&&v&&v.id)cloudDirty(v.id);return r});
IDB.del=(s,k)=>idbDel(s,k).then(r=>{if(s==='boards'){Cloud.dels.add(k);saveDels();Cloud.dirty.delete(k);cloudKick(1500)}return r});
function cloudDirty(id){if(!Cloud.user)return;Cloud.dirty.add(id);cloudKick(6000)}
function cloudKick(ms){if(!Cloud.user)return;clearTimeout(Cloud.t);Cloud.t=setTimeout(cloudPush,ms)}
async function cloudPush(){if(!Cloud.user)return;if(Cloud.busy){Cloud.again=true;return}Cloud.busy=true;const u=Cloud.user.uid;let ok=true;
  try{if(!Cloud.last)await cloudPull(u);
    for(const id of[...Cloud.dels]){const r=Cloud.R.get(id);if(r&&!r.del)await cloudTomb(u,id,r);Cloud.dels.delete(id);saveDels()}
    const own=LS.get('qr.own',{});
    for(const id of[...Cloud.dirty]){Cloud.dirty.delete(id);const d=await IDB.get('boards',id).catch(()=>null);if(!d||(own[id]&&own[id]!==u)||isFreshSample(d))continue;
      const r=Cloud.R.get(id);if(r&&!r.del&&(r.updatedAt||0)>=(d.updatedAt||0))continue;setAcctSt('sync');await cloudUpload(u,d,r);own[id]=u;LS.set('qr.own',own)}}
  catch(e){ok=false;cloudErr(e)}finally{Cloud.busy=false;if(ok)setAcctSt('ok');if(Cloud.again){Cloud.again=false;setTimeout(cloudPush,300)}}}
async function cloudPull(u){Cloud.R=await Cloud.api.list(u);Cloud.last=Date.now()}
// Voller Abgleich: neuere Seite gewinnt, Löschungen als Grabstein (del:true)
async function cloudSync(){if(!Cloud.user)return;if(Cloud.busy){Cloud.again=true;return}Cloud.busy=true;setAcctSt('sync');const u=Cloud.user.uid;let changed=false,ok=true;
  try{await cloudPull(u);const R=Cloud.R,own=LS.get('qr.own',{}),locals=await IDB.all('boards'),L=new Map(locals.map(d=>[d.id,d]));
    for(const id of[...Cloud.dels]){const r=R.get(id);if(r&&!r.del)await cloudTomb(u,id,r);Cloud.dels.delete(id);saveDels()}
    for(const[id,r]of R){const l=L.get(id);
      if(r.del){if(l&&own[id]===u&&(l.updatedAt||0)<=(r.updatedAt||0)){await idbDel('boards',id);L.delete(id);delete own[id];changed=true}continue}
      if(l&&own[id]&&own[id]!==u)continue;
      if(!l||(r.updatedAt||0)>(l.updatedAt||0)){const d=await cloudDownload(u,id,r);if(d){await idbPut('boards',d);L.set(id,d);own[id]=u;changed=true}}}
    for(const l of L.values()){if(own[l.id]&&own[l.id]!==u)continue;if(isFreshSample(l))continue;const r=R.get(l.id);
      if(r&&r.del){if(own[l.id]===u)continue}
      else if(r&&(r.updatedAt||0)>=(l.updatedAt||0)){own[l.id]=u;continue}
      await cloudUpload(u,l,r);own[l.id]=u}
    LS.set('qr.own',own);Cloud.dirty.clear()}
  catch(e){ok=false;cloudErr(e)}finally{Cloud.busy=false;if(ok)setAcctSt('ok');if(changed&&curView==='boards')enterBoards();if(Cloud.again){Cloud.again=false;setTimeout(cloudPush,300)}}}
function cloudErr(e){console.warn('Cloud',e);const c=e&&e.code||'';Cloud.err=c==='permission-denied'?'Kein Zugriff (Regeln)':c==='resource-exhausted'?'Tageslimit erreicht, morgen geht es weiter':c==='unavailable'||!navigator.onLine?'Offline – wird später abgeglichen':'Abgleich fehlgeschlagen';setAcctSt('err')}
function onUser(u){const was=Cloud.user&&Cloud.user.uid;Cloud.user=u||null;LS.set('qr.login',!!u);if(u&&u.uid!==was)loadProfile(u);if(!u)Cloud.prof=null;if(curView==='fragen'){qbTabs();if(QBTAB==='own')renderQB()}if(!u){Cloud.R=new Map();Cloud.last=0;Cloud.dirty.clear();Cloud.st=''}renderAcct();if(u&&u.uid!==was)cloudSync()}
async function signIn(){try{const auth=await fbInit();const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});await auth.signInWithPopup(p)}
  catch(e){const c=e&&e.code||'';console.warn(e);if(/popup-closed|cancelled-popup/.test(c))return;
    toast(c==='auth/popup-blocked'?'Das Anmeldefenster wurde blockiert. Bitte Pop-ups für diese Seite erlauben.':c==='auth/unauthorized-domain'?'Anmelden geht nur auf der offiziellen Quizraster-Seite.':c==='auth/network-request-failed'?'Keine Verbindung zu Google.':'Anmelden hat nicht geklappt.',5000)}}
async function signOut(){const ok=await ask({title:'Abmelden?',text:'Deine Quizze bleiben in deinem Konto gespeichert. In diesem Browser bleiben sie auch, bis du sie löschst.',ok:'Abmelden'});if(!ok)return;
  if(Cloud.dirty.size||Cloud.dels.size)await cloudPush().catch(()=>{});try{await firebase.auth().signOut()}catch(e){console.warn(e)}acctPop(false);toast('Abgemeldet')}
function setAcctSt(s){Cloud.st=s;if(s!=='err')Cloud.err='';renderAcct()}
function renderAcct(){const box=$('#acct');if(!box)return;box.hidden=!FBC;const u=Cloud.user;$('#acctIn').hidden=!!u;$('#acctMe').hidden=!u;
  if(u){const n=Cloud.prof&&Cloud.prof.n||u.displayName||u.email||'Konto';const av=$('#acctAv');if(u.photoURL&&/^https:\/\//.test(u.photoURL)){if(!av.querySelector('img')||av.dataset.src!==u.photoURL){av.dataset.src=u.photoURL;av.innerHTML='';const im=new Image();im.referrerPolicy='no-referrer';im.alt='';im.onerror=()=>{av.textContent=n.trim()[0].toUpperCase()};im.src=u.photoURL;av.appendChild(im)}}else av.textContent=n.trim()[0].toUpperCase();
    $('#acctName').textContent=Cloud.prof&&Cloud.prof.n||u.displayName||'Angemeldet';$('#acctMail').textContent=u.email||'';$('#acctMe').title=n;
    $('#acctDot').className='acct-dot '+(Cloud.st||'');$('#acctSt').textContent=Cloud.st==='sync'?'Quizze werden abgeglichen …':Cloud.st==='err'?Cloud.err:Cloud.last?'Quizze sind auf allen Geräten aktuell.':'Noch nicht abgeglichen.'}
  const dn=$('#deckNote');if(dn){if(!FBC)dn.textContent='Im Browser gespeichert. Zum Sichern oder Teilen als Datei exportieren.';
    else if(u)dn.textContent='In deinem Google-Konto gespeichert ('+(u.email||u.displayName||'angemeldet')+') und auf jedem Gerät da, auf dem du angemeldet bist.';
    else dn.innerHTML='Nur in diesem Browser gespeichert. <button class="linkbtn" type="button" data-signin>Mit Google anmelden</button>, damit deine Quizze auf allen Geräten da sind.'}}
function acctPop(show){const p=$('#acctPop');p.hidden=!show;$('#acctMe').setAttribute('aria-expanded',show?'true':'false')}
$('#acctIn').addEventListener('click',signIn);
document.addEventListener('click',e=>{if(e.target.closest('[data-signin]')){e.preventDefault();signIn();return}
  if(e.target.closest('#acctMe')){acctPop($('#acctPop').hidden);return}if(!e.target.closest('#acctPop'))acctPop(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#acctPop').hidden)acctPop(false)});
$('#acctSync').addEventListener('click',()=>cloudSync());
$('#acctOut').addEventListener('click',signOut);
document.addEventListener('visibilitychange',()=>{if(!Cloud.user)return;if(document.visibilityState==='hidden'){if(Cloud.dirty.size||Cloud.dels.size){clearTimeout(Cloud.t);cloudPush()}}else if(Date.now()-Cloud.last>60000)cloudSync()});
window.addEventListener('online',()=>{if(Cloud.user)cloudSync()});
renderAcct();
if(FBC&&LS.get('qr.login',false))fbInit().catch(()=>{});

/* ================= Quizpoker ================= */
// Schätzfrage, alle antworten verdeckt, dann No-Limit-Setzrunden:
// Setzrunde · Tipp 1 · Setzrunde · Tipp 2 · Setzrunde · Auflösung · letzte Setzrunde · Showdown.
// Wer am nächsten an der Lösung liegt, gewinnt den Pot (Side-Pots bei All-in, Gleichstand wird geteilt).
const PKSTREET=['Vor dem ersten Tipp','Nach Tipp 1','Nach Tipp 2','Nach der Auflösung'];const PKTIPS=2;
function normPkSet(o){o=o&&typeof o==='object'?o:{};const n=(v,d,mn,mx)=>{v=Math.round(Number(v));return Number.isFinite(v)?Math.max(mn,Math.min(mx,v)):d};
  const bb=n(o.bb,20,2,1000000);return{chips:n(o.chips,10000,100,10000000),sb:n(o.sb,Math.max(1,Math.round(bb/2)),1,bb),bb,inc:n(o.inc,50,0,300),ta:n(o.ta,60,0,600),tz:n(o.tz,0,0,600)}}
function parseNum(v){if(typeof v==='number')return Number.isFinite(v)?v:null;let s=String(v??'').trim().replace(/[\s\u00a0'’]/g,'');if(!s)return null;
  s=s.replace(/^[^\d-]+/,'').replace(/[^\d.,]+$/,'').replace(/[.,]+$/,'');const neg=/^-/.test(s);s=s.replace(/^[+-]/,'');if(!/^[\d.,]+$/.test(s))return null;
  const hasD=s.includes('.'),hasC=s.includes(',');
  if(hasD&&hasC){if(s.lastIndexOf(',')>s.lastIndexOf('.'))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'')}
  else if(hasC){s=/^\d{1,3}(,\d{3})+$/.test(s)&&!/^0,/.test(s)?s.replace(/,/g,''):s.replace(',','.')}
  else if(hasD&&/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
  const x=Number(s);return Number.isFinite(x)?(neg?-x:x):null}
const fmtN=v=>Number(v).toLocaleString('de-DE',{maximumFractionDigits:3,useGrouping:Math.abs(Number(v))>=10000});
function genTips(a,rnd=Math.random,cx={}){const v=parseNum(a);if(v==null)return['',''];const I=Number.isInteger(v),av=Math.abs(v),yr=I&&v>=1000&&v<=2100&&!(cx.u||'').trim()&&(!cx.q||/jahr/i.test(cx.q));const rng=(lo,hi)=>lo+(hi-lo)*rnd();
  const step=x=>{if(!(x>0))return 1;const p=Math.pow(10,Math.floor(Math.log10(x)));const m=x/p;return(m<2?1:m<5?2:5)*p};
  const range=w=>{let s=step(w/3);if(I)s=Math.max(1,Math.round(s));let lo=Math.floor((v-w*rng(.3,.9))/s)*s,hi=Math.ceil((v+w*rng(.3,.9))/s)*s;if(v>=0)lo=Math.max(0,lo);if(lo===hi)hi+=s;return[+lo.toFixed(6),+hi.toFixed(6)]};
  let w1,w2;if(yr){w1=rng(25,60);w2=rng(4,9)}else{w1=Math.max(I?4:av*.5,av*rng(.5,.9));w2=Math.max(I?1:av*.05,av*rng(.06,.18))}
  const[a1,b1]=range(w1);let[a2,b2]=range(w2);a2=Math.max(a1,a2);b2=Math.min(b1,b2);if(a2>=b2){a2=a1;b2=b1}
  const R=(x,y)=>yr?`Das Jahr liegt zwischen ${x} und ${y}.`:`Die Lösung liegt zwischen ${fmtN(x)} und ${fmtN(y)}.`;
  return[R(a1,b1),R(a2,b2)]}
function normPoker(b){b=b&&typeof b==='object'?b:{};const s=(v,n=600)=>typeof v==='string'?v.slice(0,n):(v==null?'':String(v).slice(0,n));
  const qs=(Array.isArray(b.qs)?b.qs:[]).slice(0,500).map(q=>{q=q&&typeof q==='object'?q:{};const h=Array.isArray(q.h)?q.h:[];return{q:s(q.q),a:s(q.a,40),u:s(q.u,30),h:[0,1].map(i=>s(h[i],300)),bid:validId(q.bid)?q.bid:''}});
  return{id:validId(b.id)?b.id:uid(10),kind:'poker',title:s(b.title,100)||'Unbenanntes Quizpoker',note:s(b.note),goal:[10,20,30,50].includes(+b.goal)?+b.goal:20,pk:normPkSet(b.pk),qs,createdAt:Number(b.createdAt)||Date.now(),updatedAt:Number(b.updatedAt)||Date.now()}}
const pkOk=q=>!!(q&&q.q&&parseNum(q.a)!=null);
async function pkPool(){const out=[];for(const P of PACKS.filter(p=>p.game==='poker')){const D=await loadPack(P.id).catch(()=>null);if(D&&Array.isArray(D.qs))for(const q of D.qs)out.push(q)}return out}
async function fillPoker(L,n){const have=new Set(L.qs.map(x=>qKey(x.q)));const pool=shuffle((await pkPool()).filter(x=>!have.has(qKey(x.q))));const add=pool.slice(0,Math.max(0,n)).map(x=>normPoker({qs:[x]}).qs[0]);
  L.qs=L.qs.filter(q=>q.q||q.a).concat(add);return add.length}
async function pkPack(ref){const m=/^pk:([\w-]+)/.exec(ref||'');const P=m&&PACKS.find(x=>x.id===m[1]&&x.game==='poker');if(!P)return null;const D=await loadPack(P.id);return normPoker({id:'pk'+uid(8),title:P.title,note:P.note||'',qs:shuffle([...(D.qs||[])])})}

/* --- Spiel-Logik (Host) --- */
const PK=()=>S.pk;
function pkInit(b){return{set:normPkSet(b&&b.pk),hand:0,dealer:null,qi:-1,out:{},lv:null,H:null}}
function pkNice(x){if(x<10)return Math.max(1,Math.round(x));if(x<100)return Math.round(x/5)*5;if(x<1000)return Math.round(x/10)*10;if(x<10000)return Math.round(x/100)*100;return Math.round(x/1000)*1000}
function pkLevel(h){const P=PK().set,f=Math.pow(1+P.inc/100,Math.max(0,h-1));const bb=pkNice(P.bb*f);let sb=pkNice(P.sb*f);if(sb>=bb)sb=Math.max(1,Math.floor(bb/2));return{sb,bb}}
function pkActive(){return ents().map(x=>x[0]).filter(id=>!PK().out[id]&&S.ents[id].s>0)}
function pkPut(e,x){const H=PK().H,p=S.ents[e];x=Math.max(0,Math.min(x,p.s));p.s-=x;H.bet[e]=(H.bet[e]||0)+x;H.tot[e]=(H.tot[e]||0)+x;if(p.s<=0)H.allin[e]=1;return x}
const pkCan=e=>{const H=PK().H;return!H.fold[e]&&!H.allin[e]};
const pkNeeds=e=>{const H=PK().H;return pkCan(e)&&(!H.acted[e]||(H.bet[e]||0)<H.cb)};
function pkFindFrom(start,incl){const H=PK().H,L=H.seats,i0=L.indexOf(start);for(let i=incl?0:1;i<=L.length;i++){const e=L[(i0+i+L.length)%L.length];if(pkNeeds(e))return e}return null}
function pkStart(){const K=PK();stopTimer();if(!B||!Array.isArray(B.qs)){return}const pl=pkActive();if(pl.length<2||K.qi+1>=B.qs.length){pkEnd();return}
  const all=ents().map(x=>x[0]);const st=all.indexOf(K.dealer);let dl=pl[0];for(let i=1;i<=all.length;i++){const c=all[(st+i+all.length*2)%all.length];if(pl.includes(c)){dl=c;break}}K.dealer=dl;
  const di=pl.indexOf(dl),seats=pl.slice(di).concat(pl.slice(0,di)),n=seats.length;K.hand++;K.qi++;const lv=pkLevel(K.hand);K.lv=lv;
  const sbp=n===2?seats[0]:seats[1],bbp=n===2?seats[1]:seats[2];
  K.H={k:uid(6),q:K.qi,ph:'ans',st:0,seats,dl,sbp,bbp,ans:{},fold:{},allin:{},bet:{},tot:{},cb:0,mr:lv.bb,act:null,acted:{},last:{},res:null};
  pkPut(sbp,lv.sb);pkPut(bbp,lv.bb);const H=K.H;H.cb=Math.max(H.bet[sbp]||0,H.bet[bbp]||0);H.last[sbp]={a:'sb',v:H.bet[sbp]};H.last[bbp]={a:'bb',v:H.bet[bbp]};
  if(K.set.ta>0)startTimer(K.set.ta,'pkans');if(hostSounds())SFX.open();commit()}
function pkAnswer(e,v){const H=PK().H;if(!H||H.ph!=='ans'||!H.seats.includes(e)||H.ans[e]!=null)return;const n=parseNum(v);if(n==null)return;H.ans[e]=n;
  if(H.seats.every(x=>H.ans[x]!=null))pkCloseAns();else commit()}
function pkCloseAns(){const H=PK().H;if(!H||H.ph!=='ans')return;stopTimer();H.ph='bet';H.st=0;pkStreet(true)}
function pkStreet(pre){const K=PK(),H=K.H;H.acted={};if(!pre){H.bet={};H.cb=0;H.mr=K.lv.bb;H.last={}}
  const n=H.seats.length,first=pre?(n===2?H.seats[0]:H.seats[3%n]):H.seats[1%n];const can=H.seats.filter(pkCan);
  H.act=pkFindFrom(first,true);
  if(!H.act||can.length<=1&&(!can.length||(H.bet[can[0]]||0)>=H.cb)){H.act=null;commit();startTimer(H.st>=2?3.5:2.5,'pkrun');return}
  pkTurnTimer();commit()}
function pkTurnTimer(){const K=PK();if(K.set.tz>0&&K.H&&K.H.act)startTimer(K.set.tz,'pkact');else stopTimer()}
function pkAct(e,a,v){const K=PK(),H=K.H;if(!H||H.ph!=='bet'||H.act!==e)return;const p=S.ents[e],b=H.bet[e]||0,toCall=Math.max(0,H.cb-b);
  if(a==='fold'){if(toCall===0){a='check'}else{H.fold[e]=1;H.last[e]={a:'fold'}}}
  if(a==='check'){if(toCall>0)return;H.last[e]={a:'check'}}
  else if(a==='call'){if(toCall===0){H.last[e]={a:'check'}}else{pkPut(e,toCall);H.last[e]={a:H.allin[e]?'allin':'call',v:H.bet[e]}}}
  else if(a==='raise'||a==='allin'){let to=a==='allin'?b+p.s:Math.round(Number(v));if(!Number.isFinite(to))return;to=Math.min(to,b+p.s);
    if(to<=H.cb){pkAct(e,'call');return}if(to<H.cb+H.mr&&to<b+p.s)return;const was=H.cb;pkPut(e,to-b);if(to-was>=H.mr){H.mr=to-was;H.acted={}}H.cb=to;
    H.last[e]={a:H.allin[e]?'allin':was===0?'bet':'raise',v:to}}
  else if(a!=='fold')return;
  H.acted[e]=1;stopTimer();if(hostSounds())SFX.open();
  const live=H.seats.filter(x=>!H.fold[x]);if(live.length===1){pkFoldWin(live[0]);return}
  const nx=pkFindFrom(e,false);if(nx){H.act=nx;pkTurnTimer();commit()}else{H.act=null;pkNextStreet()}}
function pkNextStreet(){const H=PK().H;if(!H||H.ph!=='bet')return;stopTimer();if(H.st>=3){pkShowdown();return}H.st++;pkStreet(false)}
function pkPots(H){const T=Object.entries(H.tot).filter(([,v])=>v>0);const lv=[...new Set(T.map(([,v])=>v))].sort((a,b)=>a-b);let prev=0;const pots=[];
  for(const L of lv){let amt=0;for(const[,v]of T)amt+=Math.min(v,L)-Math.min(v,prev);const el=H.seats.filter(e=>!H.fold[e]&&(H.tot[e]||0)>=L);
    if(amt>0){const last=pots[pots.length-1];if(!el.length){if(last)last.a+=amt}else if(last&&last.e.join()===el.join())last.a+=amt;else pots.push({a:amt,e:el})}prev=L}return pots}
function pkSplit(H,pot,win){const k=win.length,each=Math.floor(pot.a/k);let rest=pot.a-each*k;const ord=H.seats.slice(1).concat(H.seats.slice(0,1)).filter(x=>win.includes(x));const got={};for(const e of ord){got[e]=each+(rest>0?1:0);if(rest>0)rest--}return got}
function pkShowdown(){const K=PK(),H=K.H,q=B.qs[H.q],sol=parseNum(q&&q.a);stopTimer();const D={};for(const e of H.seats)D[e]=H.ans[e]==null||sol==null?null:Math.abs(H.ans[e]-sol);
  const pots=pkPots(H).map(p=>{const ds=p.e.map(e=>D[e]==null?Infinity:D[e]);const best=Math.min(...ds);const win=p.e.filter((e,i)=>ds[i]===best);const got=pkSplit(H,p,win);for(const[e,x]of Object.entries(got))S.ents[e].s+=x;return{a:p.a,e:p.e,w:win,got}});
  H.res={pots,d:D};pkAfter()}
function pkFoldWin(w){const H=PK().H;stopTimer();let tot=0;for(const v of Object.values(H.tot))tot+=v;S.ents[w].s+=tot;H.res={pots:[{a:tot,e:[w],w:[w],got:{[w]:tot}}],fold:1,d:{}};pkAfter()}
function pkAfter(){const K=PK(),H=K.H;H.ph='show';H.act=null;for(const e of H.seats)if(S.ents[e]&&S.ents[e].s<=0)K.out[e]=K.hand;if(hostSounds())SFX.right();
  if(PLAY())startTimer(20,'pknext');commit()}
function pkEnd(){stopTimer();const K=PK();if(K.H&&K.H.ph!=='show'){/* laufende Hand abbrechen: Einsätze zurück */for(const[e,v]of Object.entries(K.H.tot))if(S.ents[e])S.ents[e].s+=v}K.H=null;S.status='end';commit()}
function pkTimer(kind){const H=PK().H;
  if(kind==='pkans'){pkCloseAns();return}
  if(kind==='pkact'&&H&&H.ph==='bet'&&H.act){const toCall=H.cb-(H.bet[H.act]||0);pkAct(H.act,toCall>0?'fold':'check');return}
  if(kind==='pkrun'&&H&&H.ph==='bet'){pkNextStreet();return}
  if(kind==='pknext'&&H&&H.ph==='show'){pkStart();return}
  pushState()}
function pkMsg(e,m){if(!m.t||!String(m.t).startsWith('pk'))return false;const H=PK().H,k=String(m.k||'');if(!e||!S.ents[e])return true;
  if(m.t==='pkans'){if(H&&H.k===k)pkAnswer(e,m.v)}
  else if(m.t==='pkact'){if(H&&H.k===k)pkAct(e,String(m.a||''),m.v)}
  else if(m.t==='pknext'){if(!PLAY())return true;if(S.status==='end')return true;if(!H||H.ph==='show'&&H.k===k){if(H&&!(PK().qi+1<B.qs.length&&pkActive().length>=2))pkEnd();else pkStart()}}
  return true}
// was ein Zuschauer/Spieler sehen darf; v = 'stage' | 'mod' | Eintrag des Spielers
function pkPub(v){const K=PK();if(!K)return null;const H=K.H,q=H&&B&&B.qs?B.qs[H.q]:null,all=v==='stage'||v==='mod';
  const P={hand:K.hand,lv:K.lv,set:{chips:K.set.chips,inc:K.set.inc,ta:K.set.ta,tz:K.set.tz},n:B&&B.qs?B.qs.length:0,out:K.out,dealer:K.dealer,next:K.qi+1<(B&&B.qs?B.qs.length:0)};if(!H)return P;
  const rev=H.st>=3||H.ph==='show',sd=H.ph==='show';const ans={};for(const e of H.seats)if(H.ans[e]!=null&&(all||e===v||(sd&&!H.fold[e]&&!H.res.fold)))ans[e]=H.ans[e];
  let pot=0;for(const x of Object.values(H.tot))pot+=x;
  P.h={k:H.k,ph:H.ph,st:H.st,seats:H.seats,dl:H.dl,sbp:H.sbp,bbp:H.bbp,act:H.act,cb:H.cb,mr:H.mr,bet:H.bet,tot:H.tot,fold:H.fold,allin:H.allin,last:H.last,pot,
    has:H.seats.filter(e=>H.ans[e]!=null),ans,q:q?q.q:'',u:q?q.u:'',tips:q?q.h.slice(0,Math.min(PKTIPS,H.st)).map(t=>t||'—'):[],sol:rev&&q?q.a:'',res:sd?H.res:null};return P}

/* --- Quizpoker: Anzeige --- */
const PKA={sb:'Small Blind',bb:'Big Blind',check:'Check',call:'Call',bet:'Setzt',raise:'Raise',allin:'All-in',fold:'Fold'};
function pkLast(l){if(!l)return'';return PKA[l.a]+(l.v&&l.a!=='check'&&l.a!=='fold'?' '+fmt(l.v):'')}
function pkTag(h,e){return[e===h.dl?'D':'',e===h.sbp?'SB':'',e===h.bbp?'BB':''].filter(Boolean).join(' · ')}
function pkPhaseText(pk,ents,me){const h=pk.h;if(!h)return'';const nm=e=>ents[e]?ents[e].n:'?';
  if(h.ph==='ans')return h.has.length+' von '+h.seats.length+' haben geantwortet';
  if(h.ph==='show'){const r=h.res;if(!r)return'';if(r.fold)return nm(r.pots[0].w[0])+' gewinnt '+fmt(r.pots[0].a)+', alle anderen haben gefoldet';
    return r.pots.map((p,i)=>(r.pots.length>1?(i?'Side-Pot':'Hauptpot')+': ':'')+p.w.map(nm).join(' & ')+' gewinnt '+fmt(p.a)).join(' · ')}
  if(!h.act)return h.st===2?'Die Lösung wird aufgedeckt …':h.st>=3?'Showdown …':'Der nächste Tipp kommt …';
  return PKSTREET[h.st]+' · '+(h.act===me?'Du bist dran':nm(h.act)+' ist dran')}
// Moderator-Ansicht
function renderHPk(){const K=S.pk;if(!K)return;const P=pkPub('mod'),h=P.h,q=h&&B&&B.qs?B.qs[K.H.q]:null;
  $('#hkNum').textContent=h?`Runde ${P.hand} · Frage ${K.H.q+1} / ${P.n}`:'Quizpoker';$('#hkLv').textContent=P.lv?`Blinds ${fmt(P.lv.sb)} / ${fmt(P.lv.bb)}`:`Start: ${fmt(K.set.chips)} Chips · Blinds ${fmt(K.set.sb)} / ${fmt(K.set.bb)}`;
  $('#hkQ').textContent=S.status==='end'?'Spiel beendet.':q?q.q+(q.u?' (in '+q.u+')':''):pkActive().length<2?'Warte auf mindestens zwei Spieler mit Chips.':P.n+' Fragen bereit. Starte die erste Runde, sobald alle da sind.';
  $('#hkA').textContent=q?fmtN(parseNum(q.a))+(q.u?' '+q.u:''):'–';$('#hkSecret').hidden=!q;
  $('#hkTips').innerHTML=q?q.h.map((t,i)=>`<li class="${h&&i<h.tips.length?'on':''}"><b>Tipp ${i+1}</b>${esc(t||'—')}</li>`).join(''):'';
  $('#hkSt').textContent=h?pkPhaseText(P,S.ents,null)+(h.ph!=='show'?' · Pot '+fmt(h.pot):''):'';
  const seats=h?h.seats:pkActive();
  $('#hkTab').innerHTML=seats.length?`<table><thead><tr><th>Spieler</th><th>Chips</th><th>Antwort</th><th>Einsatz</th><th>Status</th>${h&&h.res&&!h.res.fold?'<th>Abstand</th>':''}</tr></thead><tbody>${seats.map(e=>{const p=S.ents[e];if(!p)return'';
    const a=h&&h.ans[e]!=null?esc(fmtN(h.ans[e])):h&&h.ph==='ans'?`<input data-pkans="${e}" inputmode="decimal" placeholder="eintragen">`:'—';
    const st=!h?'':h.fold[e]?'Fold':h.allin[e]?'All-in':h.act===e?'am Zug':pkLast(h.last[e]);
    const won=h&&h.res?h.res.pots.reduce((n,x)=>n+(x.got[e]||0),0):0;
    return`<tr class="${h&&h.act===e?'act':''}${h&&h.fold[e]?' fold':''}"><td><b>${esc(p.n)}</b> <span class="mut small">${h?pkTag(h,e):''}</span></td><td>${fmt(p.s)}${won?` <span class="acc">+${fmt(won)}</span>`:''}</td><td>${a}</td><td>${h&&h.bet[e]?fmt(h.bet[e]):''}</td><td>${esc(st)}</td>${h&&h.res&&!h.res.fold?`<td>${h.res.d[e]==null?'—':esc(fmtN(h.res.d[e]))}</td>`:''}</tr>`}).join('')}</tbody></table>`:'<p class="mut" style="margin:0">Noch keine Spieler.</p>';
  const act=h&&h.ph==='bet'&&h.act,ae=act&&S.ents[h.act];
  $('#hkAct').hidden=!act;if(act){const toCall=h.cb-(h.bet[h.act]||0),mx=(h.bet[h.act]||0)+ae.s,mn=Math.min(mx,h.cb+h.mr);
    $('#hkActL').textContent='Für '+ae.n+' setzen:';$('#hkCall').textContent=toCall>0?'Call '+fmt(Math.min(toCall,ae.s)):'Check';$('#hkFold').hidden=toCall<=0;
    const r=$('#hkRv');if(document.activeElement!==r){r.min=mn;r.max=mx;r.value=mn}$('#hkRaise').textContent=h.cb>0?'Raise':'Setzen'}
  $('#hkClose').hidden=!(h&&h.ph==='ans');const go=$('#hkGo');go.hidden=S.status==='end'||!!(h&&h.ph!=='show');go.textContent=!h?'Erste Runde starten':P.next&&pkActive().length>=2?'Nächste Runde':'Spiel beenden';
  go.disabled=!h&&pkActive().length<2;$('#hkEnd').hidden=S.status==='end';$('#hkNew').hidden=S.status!=='end'}
$('#hPk').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!S||!S.pk)return;const H=S.pk.H;
  if(b.id==='hkGo'){ac();if(H&&H.ph==='show'&&!(S.pk.qi+1<B.qs.length&&pkActive().length>=2))pkEnd();else pkStart()}
  else if(b.id==='hkClose')pkCloseAns();
  else if(b.id==='hkEnd'){if(await ask({title:'Spiel beenden?',text:'Der Endstand wird angezeigt. Eine laufende Runde wird abgebrochen, die Einsätze gehen zurück.',ok:'Beenden'}))pkEnd()}
  else if(b.id==='hkNew')resetGame();
  else if(H&&H.act){if(b.id==='hkFold')pkAct(H.act,'fold');else if(b.id==='hkCall')pkAct(H.act,'call');else if(b.id==='hkAll')pkAct(H.act,'allin');else if(b.id==='hkRaise')pkAct(H.act,'raise',+$('#hkRv').value)}});
$('#hPk').addEventListener('change',e=>{const i=e.target.closest('[data-pkans]');if(!i||!S||!S.pk)return;pkAnswer(i.dataset.pkans,i.value)});
// Spieler-Ansicht
let ppK='';
function renderPPk(st){const pk=st.pk,h=pk&&pk.h,eid=myEntry(),me=eid&&st.ents[eid];
  ['#pBoard','#pClue','#pBuzz','#pFin','#pNext','#pTeams'].forEach(x=>$(x).hidden=true);const rk=$('#pRank');if(rk)rk.hidden=true;$('#pPk').hidden=false;
  $('#pScore').textContent=me?fmt(me.s):'–';const stat=$('#pStat');
  if(!me){stat.textContent='Warte, bis der Spielleiter dich aufnimmt…';$('#pPk').hidden=true;return}
  if(st.st==='end'){const L=(st.order||[]).filter(id=>st.ents[id]).sort((a,b)=>st.ents[b].s-st.ents[a].s);const pos=L.indexOf(eid)+1;stat.textContent=pos===1?'Gewonnen!':'Spiel beendet – Platz '+pos}
  else if(!h)stat.textContent=pk&&pk.out&&pk.out[eid]?'Du bist raus':'Gleich geht es los';
  else stat.textContent=pk.out[eid]&&h.ph==='show'?'Du bist raus':!h.seats.includes(eid)?'Du spielst ab der nächsten Runde mit':h.ph==='ans'?(h.has.includes(eid)?'Warte auf die anderen':'Gib deine Schätzung ab'):pkPhaseText(pk,st.ents,eid);
  $('#ppMeta').textContent=h?`Runde ${pk.hand} · Blinds ${fmt(pk.lv.sb)} / ${fmt(pk.lv.bb)} · Frage ${pk.hand} von ${pk.n}`:pk?`Startchips ${fmt(pk.set.chips)}`:'';
  $('#ppQ').textContent=h?h.q+(h.u?' ('+h.u+')':''):'';$('#ppQC').hidden=!h||st.st==='end';
  $('#ppTips').innerHTML=h?[0,1].map(i=>`<li class="${i<h.tips.length?'on':''}"><b>Tipp ${i+1}</b>${i<h.tips.length?esc(h.tips[i]):'kommt nach der Setzrunde'}</li>`).join(''):'';
  const sol=$('#ppSol');sol.hidden=!(h&&h.sol);if(h&&h.sol)sol.innerHTML=`<span>Lösung</span><b>${esc(fmtN(parseNum(h.sol))+(h.u?' '+h.u:''))}</b>`;
  const canAns=h&&h.ph==='ans'&&h.seats.includes(eid)&&!h.has.includes(eid)&&st.st!=='end';const af=$('#ppAnsF');if(af.hidden!==!canAns){af.hidden=!canAns;if(canAns){$('#ppAnsIn').value='';setTimeout(()=>$('#ppAnsIn').focus(),30)}}
  $('#ppMe').innerHTML=h&&h.ans[eid]!=null?`<span>Deine Antwort</span><b>${esc(fmtN(h.ans[eid]))}${h.u?' '+esc(h.u):''}</b>`:'';
  $('#ppPot').innerHTML=h&&h.ph!=='ans'?`<span>Pot</span><b>${esc(fmt(h.pot))}</b>${h.cb?`<small>Aktueller Einsatz ${esc(fmt(h.cb))}</small>`:''}`:'';
  // Aktionen
  const my=h&&h.ph==='bet'&&h.act===eid&&st.st!=='end';const A=$('#ppAct');A.hidden=!my;
  if(my){const b=h.bet[eid]||0,toCall=Math.max(0,h.cb-b),mx=b+me.s,mn=Math.min(mx,h.cb+h.mr);$('#ppCall').textContent=toCall>0?(toCall>=me.s?'All-in '+fmt(me.s):'Call '+fmt(toCall)):'Check';$('#ppFold').hidden=toCall<=0;
    const can=mx>h.cb;$('#ppRaiseW').hidden=!can;const k=h.k+h.st+h.cb+eid;if(ppK!==k){ppK=k;const r=$('#ppR'),v=$('#ppRv');r.min=v.min=mn;r.max=v.max=mx;r.step=Math.max(1,pk.lv.bb/2|0);r.value=v.value=mn}
    $('#ppRaise').textContent=h.cb>0?'Raise auf':'Setzen'}
  // Tisch
  const seats=h?h.seats:(st.order||[]).filter(id=>st.ents[id]&&!(pk&&pk.out[id]));
  $('#ppList').innerHTML=seats.map(e=>{const p=st.ents[e];if(!p)return'';const won=h&&h.res?h.res.pots.reduce((n,x)=>n+(x.got[e]||0),0):0;
    const s2=!h?'':h.fold[e]?'Fold':h.allin[e]?'All-in':h.act===e?'am Zug':pkLast(h.last[e]);
    return`<li class="${e===eid?'me':''}${h&&h.act===e?' act':''}${h&&h.fold[e]?' fold':''}"><span class="l"><b>${esc(p.n)}</b>${h&&pkTag(h,e)?`<small>${pkTag(h,e)}</small>`:''}</span><span class="m">${h&&h.ans[e]!=null&&e!==eid?esc(fmtN(h.ans[e])):''}${h&&h.bet[e]?`<em>${esc(fmt(h.bet[e]))}</em>`:''}<small>${esc(s2)}</small></span><span class="r">${esc(fmt(p.s))}${won?`<i>+${esc(fmt(won))}</i>`:''}</span></li>`}).join('');
  $('#ppRes').textContent=h&&h.ph==='show'?pkPhaseText(pk,st.ents,eid):'';
  const nx=$('#ppNext');const enough=(st.order||[]).filter(id=>st.ents[id]&&st.ents[id].s>0&&!(pk&&pk.out&&pk.out[id])).length>=2;nx.hidden=!(st.ctl!=='mod'&&st.st!=='end'&&(h?h.ph==='show':enough));nx.textContent=!h?'Erste Runde starten':pk.next&&enough?'Nächste Runde':'Endstand zeigen'}
$('#ppAnsF').addEventListener('submit',e=>{e.preventDefault();const h=PS&&PS.pk&&PS.pk.h;if(!h)return;const v=$('#ppAnsIn').value;if(parseNum(v)==null){toast('Bitte eine Zahl eingeben');return}ac();psend({t:'pkans',k:h.k,v})});
$('#ppAct').addEventListener('click',e=>{const b=e.target.closest('button');const h=PS&&PS.pk&&PS.pk.h;if(!b||!h)return;const pot=h.pot,cb=h.cb,eid=myEntry(),me=PS.ents[eid];if(!me)return;
  const r=$('#ppR'),v=$('#ppRv'),set=x=>{x=Math.max(+r.min,Math.min(+r.max,Math.round(x)));r.value=v.value=x};
  if(b.dataset.q==='min'){set(+r.min);return}if(b.dataset.q==='half'){set(cb+Math.max(pot/2,0)+ (cb-(h.bet[eid]||0)));return}if(b.dataset.q==='pot'){set(cb+pot+(cb-(h.bet[eid]||0)));return}
  const a=b.dataset.a;if(!a)return;ac();psend({t:'pkact',k:h.k,a,v:a==='raise'?+v.value:0})});
$('#ppR').addEventListener('input',e=>{$('#ppRv').value=e.target.value});
$('#ppRv').addEventListener('input',e=>{$('#ppR').value=e.target.value});
$('#ppNext').addEventListener('click',()=>{const h=PS&&PS.pk&&PS.pk.h;ac();psend({t:'pknext',k:h?h.k:''})});
// Stream-Ausgabe
function renderSPk(st){const pk=st.pk,h=pk&&pk.h;let k,html;
  if(!h){k='pkidle'+(pk?pk.n:0);html=`<div class="s-idle"><b>Quizpoker</b><span>${pk?fmt(pk.set.chips)+' Chips für alle · gleich geht es los':'Gleich geht es los'}</span></div>`;return[k,html]}
  const nm=e=>st.ents[e]?st.ents[e].n:'';
  k='pk'+h.k+h.ph+h.st+h.tips.length+(h.sol?1:0)+h.pot+(h.act||'')+(h.res?1:0)+h.has.length;
  const cards=[0,1].map(i=>`<div class="pkc${i<h.tips.length?' up':''}"><span>Tipp ${i+1}</span><p>${i<h.tips.length?esc(h.tips[i]):''}</p></div>`).join('')+`<div class="pkc sol${h.sol?' up':''}"><span>Lösung</span><p>${h.sol?esc(fmtN(parseNum(h.sol))+(h.u?' '+h.u:'')):''}</p></div>`;
  const msg=h.ph==='ans'?'Alle schätzen verdeckt · '+h.has.length+' / '+h.seats.length:h.ph==='show'?pkPhaseText(pk,st.ents,null):h.act?PKSTREET[h.st]+' · '+nm(h.act)+' ist dran':h.st>=3?'Showdown':'Nächste Karte …';
  html=`<div class="s-pk"><div class="pk-top"><span>Runde ${pk.hand}</span><span>Blinds ${fmt(pk.lv.sb)} / ${fmt(pk.lv.bb)}</span><span>Frage ${pk.hand} von ${pk.n}</span></div>
    <p class="pk-q${h.q.length>110?' s':h.q.length>60?' m':''}">${esc(h.q)}${h.u?` <small>(${esc(h.u)})</small>`:''}</p>
    <div class="pk-cards">${cards}</div>
    <div class="pk-foot"><div class="pk-pot"><span>Pot</span><b>${fmt(h.pot)}</b></div><div class="pk-msg${h.ph==='show'?' win':''}">${esc(msg)}</div></div></div>`;return[k,html]}
function patchSPkSlot(el,st,id){const h=st.pk&&st.pk.h,cam=el.querySelector('.cam');let box=el.querySelector('.s-pkb');if(!box){box=document.createElement('div');box.className='s-pkb';cam.appendChild(box)}
  const out=st.pk&&st.pk.out&&st.pk.out[id];el.classList.toggle('turn',!!(h&&h.act===id));el.classList.toggle('lock',!!(h&&h.fold[id])||!!out&&!(h&&h.seats.includes(id)));el.classList.toggle('first',false);
  const won=h&&h.res?h.res.pots.reduce((n,x)=>n+(x.got[id]||0),0):0;el.classList.toggle('win',won>0);
  const parts=[];if(h&&h.seats.includes(id)){const t=pkTag(h,id);if(t)parts.push(`<i class="tg">${t}</i>`);if(h.ans[id]!=null)parts.push(`<i class="an">${esc(fmtN(h.ans[id]))}</i>`);
    const s=h.fold[id]?'Fold':h.allin[id]?'All-in':h.act===id?'Am Zug':pkLast(h.last[id]);if(s)parts.push(`<i class="ac${h.act===id?' on':''}">${esc(s)}</i>`);if(won)parts.push(`<i class="wn">+${esc(fmt(won))}</i>`)}
  else if(out)parts.push('<i class="ac">Raus</i>');
  const html=parts.join('');if(box._h!==html){box._h=html;box.innerHTML=html}const chip=el.querySelector('.s-chip');if(chip)chip.remove()}

/* ================= Fragen (eigener Fragen-Speicher) ================= */
// Ein Dokument "QBANK" im boards-Store, damit es wie die Quizze mit dem Google-Konto abgeglichen wird.
// Quiz-Fragen tragen bid = Id im Fragen-Speicher. Ändert man eine Frage im Reiter „Fragen“, wird sie in allen Quizzen mit dieser bid nachgezogen.
const QT={list:'Buzzer-Quiz',board:'Jeopardy',poker:'Quizpoker'};
const kindOf=d=>d&&d.kind==='list'?'list':d&&d.kind==='poker'?'poker':'board';
function normBank(b){b=b&&typeof b==='object'?b:{};const s=(v,n=1000)=>typeof v==='string'?v.slice(0,n):(v==null?'':String(v).slice(0,n));const seen=new Set();
  const qs=(Array.isArray(b.qs)?b.qs:[]).slice(0,20000).map(x=>{x=x&&typeof x==='object'?x:{};let id=validId(x.id)?x.id:uid(10);if(seen.has(id))id=uid(10);seen.add(id);const t=Array.isArray(x.t)?x.t:[];
    return{id,q:s(x.q),a:s(x.a,400),h:s(x.h,200),u:s(x.u,30),t:[s(t[0],300),s(t[1],300)],cat:s(x.cat,80),src:x.src==='sys'?'sys':'own',off:!!x.off,at:Number(x.at)||Date.now()}}).filter(x=>x.q);
  return{id:'QBANK',kind:'bank',title:'Fragen',qs,hide:(Array.isArray(b.hide)?b.hide:[]).filter(x=>typeof x==='string').slice(0,50000).map(x=>x.slice(0,400)),createdAt:Number(b.createdAt)||Date.now(),updatedAt:Number(b.updatedAt)||Date.now()}}
let BANK=null;
async function loadBank(){try{BANK=normBank(await IDB.get('boards','QBANK'))}catch{BANK=normBank(null)}return BANK}
async function saveBank(){if(!BANK)return;BANK.updatedAt=Date.now();try{await IDB.put('boards',BANK)}catch(e){storeErr(e)}}
function quizItems(d){const k=kindOf(d),out=[];
  if(k==='list')for(const q of d.qs){if(q.q&&!q.qi)out.push({ref:q,k,q:q.q,a:q.a,h:q.h})}
  else if(k==='poker')for(const q of d.qs){if(q.q)out.push({ref:q,k,q:q.q,a:q.a,u:q.u,t:q.h})}
  else for(const cs of[d.cats,d.rounds===2?d.cats2:null])if(cs)for(const c of cs)if((c.t||'classic')==='classic')for(const q of c.clues)if(q.q&&!q.qi)out.push({ref:q,k,q:q.q,a:q.a,cat:c.name});
  return out}
// Fragen eines Quiz in den Fragen-Speicher übernehmen (neue anlegen, bekannte aktualisieren). Gibt true zurück, wenn im Quiz bids gesetzt wurden.
async function bankSync(d,src='own'){if(!BANK)await loadBank();const byId=new Map(BANK.qs.map(x=>[x.id,x])),byQ=new Map(BANK.qs.map(x=>[qKey(x.q),x]));let quizCh=false,bankCh=false;
  for(const it of quizItems(d)){let e=it.ref.bid&&byId.get(it.ref.bid);if(!e){e=byQ.get(qKey(it.q));if(e){it.ref.bid=e.id;quizCh=true}}
    if(!e){e={id:uid(10),q:it.q,a:it.a||'',h:it.h||'',u:it.u||'',t:it.t?[it.t[0]||'',it.t[1]||'']:['',''],cat:it.cat||'',src,at:Date.now()};BANK.qs.push(e);byId.set(e.id,e);byQ.set(qKey(e.q),e);it.ref.bid=e.id;quizCh=bankCh=true;continue}
    const set=(f,v)=>{if(v!=null&&e[f]!==v){e[f]=v;bankCh=true}};set('q',it.q);set('a',it.a);if(it.k==='list')set('h',it.h);if(it.k==='poker'){set('u',it.u);if(it.t&&(it.t[0]||it.t[1]))set('t',[it.t[0]||'',it.t[1]||''])}if(it.k==='board'&&it.cat&&!/^(Kategorie|Trivia) \d+$/.test(it.cat))set('cat',it.cat)}
  if(bankCh)await saveBank();return quizCh}
// Änderung im Fragen-Speicher in alle Quizze übernehmen
async function bankPropagate(ids){const W=new Set(ids),by=new Map(BANK.qs.filter(x=>W.has(x.id)).map(x=>[x.id,x]));let n=0;
  for(const d of await listBoards()){let ch=false;for(const it of quizItems(d)){const e=by.get(it.ref.bid);if(!e)continue;const r=it.ref;
      const set=(f,v)=>{if(r[f]!==v){r[f]=v;ch=true}};set('q',e.q);set('a',e.a);if(it.k==='list')set('h',e.h);if(it.k==='poker'){set('u',e.u);if(e.t[0]||e.t[1]){if(r.h[0]!==e.t[0]||r.h[1]!==e.t[1]){r.h=[e.t[0],e.t[1]];ch=true}}}}
    if(ch){d.updatedAt=Date.now();await IDB.put('boards',d).catch(storeErr);n++}}return n}
// Fragen aus dem Speicher in ein Quiz übernehmen
function addBankTo(d,list){const k=kindOf(d);let n=0;
  if(k==='list'){d.qs=d.qs.filter(q=>q.q||q.a||q.qi);for(const e of list){d.qs.push({q:e.q,a:e.a,h:e.h,qi:'',ai:'',bid:e.id});n++}}
  else if(k==='poker'){d.qs=d.qs.filter(q=>q.q||q.a);for(const e of list){if(parseNum(e.a)==null)continue;d.qs.push({q:e.q,a:e.a,u:e.u,h:e.t[0]||e.t[1]?[e.t[0],e.t[1]]:genTips(e.a,undefined,e),bid:e.id});n++}}
  else{const L=[...list];for(const cs of[d.cats,d.rounds===2?d.cats2:null])if(cs)for(const c of cs){if((c.t||'classic')!=='classic')continue;for(const q of c.clues){if(filled(q)||!L.length)continue;const e=L.shift();q.q=e.q;q.a=e.a;q.bid=e.id;n++}}}
  return n}
// Fragen aus einem importierten Quiz (Datei/KI) in ein bestehendes Quiz übernehmen
function mergeInto(d,src){const k=kindOf(d),sk=kindOf(src);let n=0;
  const flat=sk==='list'?src.qs.filter(q=>q.q).map(q=>({q:q.q,a:q.a,h:q.h})):sk==='poker'?src.qs.filter(q=>q.q).map(q=>({q:q.q,a:q.a,u:q.u,t:q.h})):quizItems(src).map(x=>({q:x.q,a:x.a,cat:x.cat}));
  if(k==='board'&&sk==='board'&&!quizItems(d).length){d.cats=src.cats;if(src.fin&&src.fin.q)d.fin=src.fin;return quizItems(d).length}
  if(k==='list'){d.qs=d.qs.filter(q=>q.q||q.a||q.qi);for(const x of flat){d.qs.push({q:x.q,a:x.a,h:x.h||'',qi:'',ai:'',bid:''});n++}}
  else if(k==='poker'){d.qs=d.qs.filter(q=>q.q||q.a);for(const x of flat){if(parseNum(x.a)==null)continue;d.qs.push({q:x.q,a:x.a,u:x.u||'',h:x.t&&(x.t[0]||x.t[1])?[x.t[0]||'',x.t[1]||'']:genTips(x.a,undefined,x),bid:''});n++}}
  else n=addBankTo(d,flat.map(x=>({q:x.q,a:x.a,id:''})));
  return n}
async function readImport(f){let txt='';try{txt=await f.text()}catch{toast('Datei konnte nicht gelesen werden.');return null}let o=null;try{o=JSON.parse(txt)}catch{}
  const name=f.name.replace(/\.[^.]+$/,'');if(!o)return deckFromText(txt,name);
  if(o.board||o.cats)return normBoard(o.board||o);if(o.poker||o.kind==='poker')return normPoker(o.poker||o);
  const items=o.list||Array.isArray(o.qs)?normList(o.list||o).qs:parseQA(txt,o);return items.length?normList({title:name,qs:items}):null}

/* --- Reiter „Fragen“ --- */
// Eigene Fragen (bearbeitbar), Fragen aus den Paketen (nur ansehen, ausblenden, melden), für den Betreiber: Meldungen.
const ADMIN='officialhoschi@gmail.com';
const isAdmin=()=>!!(Cloud.user&&Cloud.user.email===ADMIN&&Cloud.user.emailVerified!==false);
let QBN=100,qbT=null,QBTAB='own',QBPACK=new Map(),QBREP=null;const qbDirty=new Set();
const hideKey=(src,q)=>src+'|'+qKey(q);
function hiddenSet(){return new Set(BANK&&BANK.hide||[])}
async function setHidden(key,on){if(!BANK)await loadBank();const S2=new Set(BANK.hide||[]);if(on)S2.add(key);else S2.delete(key);BANK.hide=[...S2];await saveBank()}
async function packRows(src){if(QBPACK.has(src))return QBPACK.get(src);let rows=[];
  if(src==='quizraster'){for(const P of PACKS.filter(p=>p.game==='poker'||p.id==='quizraster')){const D=await loadPack(P.id).catch(()=>null);if(D&&Array.isArray(D.qs))rows=rows.concat(D.qs.map(q=>({q:q.q,a:q.a+(q.u?' '+q.u:''),ctx:P.title})))}}
  else{const D=await loadPack(src).catch(()=>null);if(D&&D.eps)for(const e of D.eps)for(const q of e.qs)rows.push({q:q[0],a:q[1],ctx:[e.t,q[2]].filter(Boolean).join(' · ')})}
  QBPACK.set(src,rows);return rows}
async function enterFragen(){showView('fragen');const tok=viewTok;await loadBank();BOARDS=await listBoards();if(tok!==viewTok)return;QBN=100;qbTabs();renderQB();cleanup.push(()=>{if(qbDirty.size)qbFlush()})}
function qbTabs(){$('#qbRepTab').hidden=!isAdmin();if(QBTAB==='reports'&&!isAdmin())QBTAB='own';$$('#qbTabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===QBTAB));
  const own=QBTAB==='own',rep=QBTAB==='reports';$('#qbAdd').hidden=!own;$('#qbBar').hidden=rep;$('#qbFilter').querySelector('[value=num]').hidden=!own;
  $('#qbHead').textContent=own?'Deine Fragen':rep?'Gemeldete Fragen':QBTAB==='pietsmiet'?'Fragen von PietSmiet':QBTAB==='schmobin'?'Fragen von Schmobin':'Fragen von Quizraster';
  $('#qbNote').textContent=own?'Fragen, die du selbst hinzugefügt hast. Änderungen landen auch in den Quizzen, die diese Frage benutzen.':rep?'Meldungen von Spielern. Nur du siehst diese Liste.':'Ausgeblendete Fragen kommen in deinen Spielen nicht mehr dran. Falsche Fragen kannst du melden.'}
function qbUse(){const m=new Map();for(const d of BOARDS)for(const it of quizItems(d))if(it.ref.bid)m.set(it.ref.bid,(m.get(it.ref.bid)||0)+1);return m}
async function renderQB(){if(!BANK)return;const L=$('#qbList');
  if(QBTAB==='reports'){await renderReports();return}
  const s=qKey($('#qbSearch').value),f=$('#qbFilter').value,H=hiddenSet();
  if(QBTAB==='own'){const U=qbUse();const all=BANK.qs.filter(e=>e.src==='own'),M=all.filter(e=>(f==='all'||f==='on'&&!e.off||f==='off'&&e.off||f==='num'&&parseNum(e.a)!=null)&&(!s||qKey(e.q+' '+e.a+' '+e.cat).includes(s))).sort((a,b)=>b.at-a.at);
    $('#qbCount').textContent=M.length===all.length?all.length+' Fragen':M.length+' von '+all.length+' Fragen';
    L.innerHTML=M.length?M.slice(0,QBN).map(e=>{const num=parseNum(e.a)!=null,u=U.get(e.id)||0;
      return`<div class="qbrow${e.off?' off':''}" data-id="${esc(e.id)}"><textarea data-f="q" rows="2" placeholder="Frage">${esc(e.q)}</textarea><input data-f="a" placeholder="Antwort" value="${esc(e.a)}"><input data-f="h" placeholder="Hinweis (optional)" value="${esc(e.h)}">
        <span class="qbmeta">${e.cat?`<span class="mut small">${esc(e.cat)}</span>`:''}<span class="mut small">${u?'in '+u+(u===1?' Quiz':' Quizzen'):'in keinem Quiz'}${e.off?' · ausgeblendet':''}</span><span class="sp"></span><button class="btn sm" data-off>${e.off?'Einblenden':'Ausblenden'}</button><button class="btn sm danger" data-del>Löschen</button></span>
        ${num?`<div class="qbpk"><span class="mut small">Für Quizpoker</span><input data-f="u" placeholder="Einheit" value="${esc(e.u)}"><input data-f="t0" placeholder="Tipp 1" value="${esc(e.t[0])}"><input data-f="t1" placeholder="Tipp 2" value="${esc(e.t[1])}"></div>`:''}</div>`}).join(''):`<div class="empty">${all.length?'Keine Fragen gefunden.':'Noch keine eigenen Fragen. Sobald du in einem Quiz eigene Fragen einträgst, landen sie hier.'}</div>`;
    $('#qbMore').hidden=M.length<=QBN;return}
  L.innerHTML='<div class="empty">Lade Fragen …</div>';const src=QBTAB,tok=viewTok;const rows=await packRows(src);if(tok!==viewTok||QBTAB!==src)return;
  const M=rows.filter(r=>{const off=H.has(hideKey(src,r.q));return(f==='all'||f==='num'||f==='on'&&!off||f==='off'&&off)&&(!s||qKey(r.q+' '+r.a+' '+r.ctx).includes(s))});const nOff=rows.filter(r=>H.has(hideKey(src,r.q))).length;
  $('#qbCount').textContent=(M.length===rows.length?rows.length+' Fragen':M.length+' von '+rows.length+' Fragen')+(nOff?' · '+nOff+' ausgeblendet':'');
  L.innerHTML=M.length?M.slice(0,QBN).map(r=>{const off=H.has(hideKey(src,r.q));return`<div class="qbro${off?' off':''}" data-k="${esc(hideKey(src,r.q))}"><div class="t"><b>${esc(r.q)}</b><span>${esc(r.a)}</span>${r.ctx?`<small>${esc(r.ctx)}</small>`:''}</div><div class="b"><button class="btn sm" data-hide>${off?'Einblenden':'Ausblenden'}</button><button class="btn sm" data-rep>Melden</button></div></div>`}).join('')
    :`<div class="empty">${rows.length?'Keine Fragen gefunden.':src==='quizraster'?'Hier erscheinen bald die Fragen, die Quizraster selbst bereitstellt.':'Keine Fragen.'}</div>`;
  $('#qbMore').hidden=M.length<=QBN}
async function qbFlush(){clearTimeout(qbT);const ids=[...qbDirty];qbDirty.clear();if(!ids.length)return;await saveBank();const n=await bankPropagate(ids);if(n)toast('Auch in '+n+(n===1?' Quiz':' Quizzen')+' geändert')}
$('#qbTabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;QBTAB=b.dataset.tab;QBN=100;$('#qbFilter').value='all';qbTabs();renderQB()});
$('#qbList').addEventListener('input',e=>{const r=e.target.closest('.qbrow');const f=e.target.dataset.f;if(!r||!f||!BANK)return;const x=BANK.qs.find(y=>y.id===r.dataset.id);if(!x)return;
  if(f==='t0'||f==='t1')x.t[+f[1]]=e.target.value.slice(0,300);else x[f]=e.target.value.slice(0,f==='q'?1000:400);qbDirty.add(x.id);clearTimeout(qbT);qbT=setTimeout(qbFlush,900)});
$('#qbList').addEventListener('change',e=>{if(e.target.dataset.f==='a'){qbFlush().then(renderQB)}});
$('#qbList').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!BANK)return;
  const r=b.closest('.qbrow');if(r){const x=BANK.qs.find(y=>y.id===r.dataset.id);if(!x)return;
    if(b.dataset.off!==undefined){x.off=!x.off;await saveBank();renderQB();return}
    if(b.dataset.del!==undefined){if(!(await ask({title:'Frage löschen?',text:'Sie verschwindet aus deinen Fragen. Quizze, die sie schon enthalten, behalten ihre Kopie.',ok:'Löschen',danger:true})))return;BANK.qs=BANK.qs.filter(y=>y!==x);await saveBank();renderQB()}return}
  const o=b.closest('.qbro');if(o){const k=o.dataset.k;if(b.dataset.hide!==undefined){await setHidden(k,!hiddenSet().has(k));renderQB()}
    else if(b.dataset.rep!==undefined){const row=(QBPACK.get(QBTAB)||[]).find(x=>hideKey(QBTAB,x.q)===k);if(row)openReport({src:QBTAB,q:row.q,a:row.a,ctx:row.ctx||''})}}});
$('#qbSearch').addEventListener('input',()=>{QBN=100;renderQB()});$('#qbFilter').addEventListener('change',()=>{QBN=100;renderQB()});
$('#qbMore').addEventListener('click',()=>{QBN+=200;renderQB()});
$('#qbAdd').addEventListener('click',async()=>{if(!BANK)await loadBank();BANK.qs.unshift({id:uid(10),q:'Neue Frage',a:'',h:'',u:'',t:['',''],cat:'',src:'own',at:Date.now()});await saveBank();$('#qbSearch').value='';$('#qbFilter').value='all';QBTAB='own';qbTabs();renderQB();const t=$('#qbList textarea');if(t){t.focus();t.select()}});

/* --- Fragen melden --- */
let REP=null;
function openReport(r){REP={src:clean(r.src,20)||'own',q:String(r.q||'').slice(0,1000),a:String(r.a||'').slice(0,400),ctx:String(r.ctx||'').slice(0,300)};
  $('#rpQ').textContent=REP.q;$('#rpA').textContent='Antwort: '+(REP.a||'—');$('#rpWhy').value='';$('#rpFix').value='';$('#rpInfo').textContent='';
  $('#rpForm').hidden=!Cloud.user;$('#rpLogin').hidden=!!Cloud.user;openModal('mRep');if(Cloud.user)setTimeout(()=>$('#rpWhy').focus(),40)}
$('#rpSignIn').addEventListener('click',async()=>{await signIn();if(Cloud.user){$('#rpForm').hidden=false;$('#rpLogin').hidden=true}});
$('#rpForm').addEventListener('submit',async e=>{e.preventDefault();if(!REP||!Cloud.user)return;const why=$('#rpWhy').value.trim().slice(0,1000);if(!why)return;
  $('#rpInfo').textContent='Wird gesendet …';
  try{await FSAPI.report({uid:Cloud.user.uid,name:String(Cloud.prof&&Cloud.prof.n||Cloud.user.displayName||'').slice(0,60),src:REP.src,q:REP.q,a:REP.a,why,fix:$('#rpFix').value.trim().slice(0,400),ctx:REP.ctx,at:Date.now()});closeModal('mRep');toast('Danke! Die Frage wurde gemeldet.')}
  catch(err){console.warn(err);$('#rpInfo').textContent='Melden hat nicht geklappt.'}});
async function renderReports(){const L=$('#qbList');$('#qbMore').hidden=true;L.innerHTML='<div class="empty">Lade Meldungen …</div>';
  try{QBREP=await FSAPI.reports()}catch(err){console.warn(err);L.innerHTML='<div class="empty">Meldungen konnten nicht geladen werden.</div>';return}
  $('#qbRepTab').textContent='Meldungen ('+QBREP.length+')';
  const SRC={pietsmiet:'PietSmiet',schmobin:'Schmobin',quizraster:'Quizraster',own:'Eigenes Quiz'};
  L.innerHTML=QBREP.length?QBREP.map(r=>`<div class="rprow" data-id="${esc(r.id)}"><div class="m">${esc(SRC[r.src]||r.src||'')} · ${esc(r.name||'Unbekannt')} · ${esc(ago(r.at||0))}${r.ctx?' · '+esc(r.ctx):''}</div><b>${esc(r.q)}</b><div>Antwort: <b>${esc(r.a||'—')}</b>${r.fix?` · Vorschlag: <b>${esc(r.fix)}</b>`:''}</div><div class="w">${esc(r.why)}</div>
    <div class="b">${['pietsmiet','schmobin','quizraster'].includes(r.src)?'<button class="btn sm" data-rhide>Für mich ausblenden</button>':''}<button class="btn sm pri" data-rdone>Erledigt</button></div></div>`).join(''):'<div class="empty">Keine offenen Meldungen.</div>'}
$('#qbList').addEventListener('click',async e=>{const b=e.target.closest('[data-rdone],[data-rhide]');if(!b)return;const row=b.closest('.rprow'),r=(QBREP||[]).find(x=>x.id===row.dataset.id);if(!r)return;
  if(b.dataset.rhide!==undefined){await setHidden(hideKey(r.src,r.q),true);toast('Ausgeblendet');return}
  try{await FSAPI.delReport(r.id);QBREP=QBREP.filter(x=>x!==r);row.remove();$('#qbRepTab').textContent='Meldungen ('+QBREP.length+')'}catch(err){console.warn(err);toast('Löschen hat nicht geklappt.')}});
// im Spiel melden
$('#pRep').addEventListener('click',()=>{const C=PS&&PS.cur;if(!C)return;openReport({src:PS.src||'own',q:C.txt,a:C.ans,ctx:C.hint||''})});
$('#hlRep').addEventListener('click',()=>{if(!S||!B||!isList())return;const q=B.qs[S.li|0];if(q)openReport({src:S.src||'own',q:q.q,a:q.a,ctx:q.h||''})});

/* --- Spielen: Modus wählen --- */
let PLQ=null;
function openPlay(b){const k=kindOf(b);PLQ=b;$('#plHead').textContent='„'+b.title+'“ spielen';let c=LS.get('qr.ctl','auto');if(k==='poker'&&c==='alone')c='auto';
  $('#plCtl [data-ctl=alone]').hidden=k==='poker';$$('#plCtl .mode').forEach(x=>x.classList.toggle('on',x.dataset.ctl===c));plSync();openModal('mPlay')}
function plCtl(){return($('#plCtl .mode.on')||{}).dataset?.ctl||'auto'}
function plSync(){const k=kindOf(PLQ),c=plCtl();$('#plModeW').hidden=c==='alone'||k==='poker';$('#plRuleW').hidden=c==='alone'||k!=='board';$('#plOpts').hidden=$('#plModeW').hidden&&$('#plRuleW').hidden}
$('#plCtl').addEventListener('click',e=>{const b=e.target.closest('[data-ctl]');if(!b)return;$$('#plCtl .mode').forEach(x=>x.classList.toggle('on',x===b));plSync()});
$('#plGo').addEventListener('click',()=>{if(!PLQ)return;const b=PLQ,k=kindOf(b),ctl=plCtl();LS.set('qr.ctl',ctl);CTL=ctl;closeModal('mPlay');ac();
  const mode=($('input[name=plMode]:checked')||{}).value||'solo';
  if(k==='board')createRoom({name:b.title,boardId:b.id,ctl,mode,rule:$('#plRule').checked});else createRoom({name:b.title,game:k,listRef:'own:'+b.id,ctl,mode})});

/* --- Auswahl „Aus deinen Fragen“ --- */
let QPICK=null;
async function openQPick(d,done){await loadBank();QPICK={d,done,sel:new Set()};$('#pkSearch').value='';renderQPick();openModal('mPick')}
function qPickList(){const k=kindOf(QPICK.d),have=new Set(quizItems(QPICK.d).map(x=>x.ref.bid).filter(Boolean)),s=qKey($('#pkSearch').value);
  return BANK.qs.filter(e=>!have.has(e.id)&&(k!=='poker'||parseNum(e.a)!=null)&&(!s||qKey(e.q+' '+e.a+' '+e.cat).includes(s))).sort((a,b)=>b.at-a.at)}
function renderQPick(){const L=qPickList(),show=L.slice(0,300);$('#pkInfo').textContent=QPICK.sel.size+' ausgewählt · '+L.length+' verfügbar'+(kindOf(QPICK.d)==='poker'?' (nur mit Zahl als Antwort)':'');
  $('#pickList').innerHTML=show.length?show.map(e=>`<label class="pickrow"><input type="checkbox" data-id="${esc(e.id)}"${QPICK.sel.has(e.id)?' checked':''}><span><b>${esc(e.q)}</b><small>${esc(e.a)}${e.u?' '+esc(e.u):''}</small></span></label>`).join(''):`<div class="empty">${BANK.qs.length?'Keine passenden Fragen.':'Du hast noch keine gespeicherten Fragen.'}</div>`}
$('#pkSearch').addEventListener('input',renderQPick);
$('#pickList').addEventListener('change',e=>{const c=e.target.closest('[data-id]');if(!c)return;if(c.checked)QPICK.sel.add(c.dataset.id);else QPICK.sel.delete(c.dataset.id);$('#pkInfo').textContent=QPICK.sel.size+' ausgewählt'});
$('#pickAll').addEventListener('click',()=>{for(const e of qPickList().slice(0,300))QPICK.sel.add(e.id);renderQPick()});
$('#pickGo').addEventListener('click',()=>{if(!QPICK)return;const by=new Map(BANK.qs.map(x=>[x.id,x]));const L=[...QPICK.sel].map(id=>by.get(id)).filter(Boolean);const n=addBankTo(QPICK.d,L);closeModal('mPick');QPICK.done(n)});

/* --- Neues Quiz (Assistent) --- */
let NQ=null;
function pkSetHTML(P){const o=(v,L,f)=>L.map(x=>`<option value="${x}"${+v===x?' selected':''}>${f(x)}</option>`).join('');const sec=x=>x?x+' Sekunden':'ohne Zeitlimit';
  return`<div class="pkgrid"><div><label>Startchips pro Person</label><input type="number" data-k="chips" min="100" step="100" value="${P.chips}"></div>
  <div><label>Small Blind</label><input type="number" data-k="sb" min="1" value="${P.sb}"></div><div><label>Big Blind</label><input type="number" data-k="bb" min="2" value="${P.bb}"></div>
  <div><label>Blinds steigen nach jeder Runde um</label><select data-k="inc">${o(P.inc,[0,25,50,75,100],x=>x?x+' %':'gar nicht')}</select></div>
  <div><label>Zeit zum Antworten</label><select data-k="ta">${o(P.ta,[0,30,45,60,90,120],sec)}</select></div>
  <div><label>Zeit pro Zug</label><select data-k="tz">${o(P.tz,[0,20,30,45,60,90],sec)}</select></div></div>
  <p class="mut small pksum" style="margin:8px 0 0">${esc(pkSum(P))}</p>`}
function pkSum(P){let h=1,f=1;if(P.inc>0){while(P.bb*f<P.chips/4&&h<60){h++;f*=1+P.inc/100}}return P.inc>0?`Ab etwa Runde ${h} ist der Big Blind ein Viertel der Startchips – realistisch sind also rund ${Math.max(6,Math.round(h*.8))} bis ${Math.round(h*1.3)+2} Runden.`:'Ohne steigende Blinds kann ein Spiel sehr lange dauern.'}
function bindPkSet(box,get,set){box.innerHTML=pkSetHTML(get());if(box._b)return;box._b=1;const up=e=>{const el=e.target.closest('[data-k]');if(!el)return;const P=Object.assign({},get(),{[el.dataset.k]:el.value});const N=normPkSet(P);set(N);const s=box.querySelector('.pksum');if(s)s.textContent=pkSum(N)};box.addEventListener('input',up);box.addEventListener('change',up)}
function nShow(step){$('#nStep1').hidden=step!==1;$('#nStep2').hidden=step!==2;$('#nHead').textContent=step===1?'Neues Quiz':QT[NQ.g]+' erstellen'}
$('#bNewDeck').addEventListener('click',()=>{NQ={g:'list',rules:null,pk:normPkSet(null),pts:1};nShow(1);openModal('mNew')});
$('#nGame').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;const g=b.dataset.g;NQ={g,rules:normRules(null,g==='board'?'board':'list'),pk:normPkSet(null),pts:1};
  $('#nName').value='';const T=g==='list'?[['l20','20 Fragen'],['l50','50 Fragen'],['l100','100 Fragen']]:g==='board'?TPL.board.map(t=>[t.id,t.n]):[['p10','10 Fragen'],['p20','20 Fragen'],['p30','30 Fragen'],['p50','50 Fragen']];
  $('#nTplL').textContent=g==='board'?'Aufbau':'Umfang';$('#nTpl').innerHTML=T.map(([v,n])=>`<option value="${v}"${v==='l50'||v==='p20'?' selected':''}>${esc(n)}</option>`).join('');
  $('#nPtsW').hidden=g==='poker';$('#nPkW').hidden=g!=='poker';$('#nPtsRow').hidden=g!=='list';$('#nPts').value=1;
  if(g!=='poker')setRulesBox($('#nRules'),g==='board'?'board':'list',()=>NQ.rules,R=>{NQ.rules=R},()=>NQ.pts);else bindPkSet($('#nPkSet'),()=>NQ.pk,P=>{NQ.pk=P});
  nShow(2);setTimeout(()=>$('#nName').focus(),30)});
$('#nPts').addEventListener('input',e=>{const v=Math.round(+e.target.value);if(v>0&&NQ){NQ.pts=Math.min(1000,v);const r=$('#nRules .rsum');if(r)r.textContent=rulesSum(NQ.rules,'list',NQ.pts)}});
$('#nBack').addEventListener('click',()=>nShow(1));
$('#nStep2').addEventListener('submit',async e=>{e.preventDefault();if(!NQ)return;const g=NQ.g,t=$('#nTpl').value,name=clean($('#nName').value,100)||'Neues Quiz';let d;
  if(g==='poker')d=normPoker({title:name,goal:+t.slice(1),pk:NQ.pk,qs:[]});else{d=makeQuiz(g,t);d.title=name;d.rules=NQ.rules;if(g==='list')d.pts=NQ.pts}
  closeModal('mNew');try{await IDB.put('boards',d);location.hash=(g==='board'?'edit-':'ledit-')+d.id}catch(err){storeErr(err)}});

/* --- Profil (beim Anmelden) --- */
let PFE='';
function applyProfile(p){if(!p||!p.n)return;ME.prof.n=clean(p.n,24);if(p.emo)ME.prof.emo=clean(p.emo,8);LS.set('qr.profile',ME.prof);try{paintProfile()}catch{}renderAcct()}
async function loadProfile(u){try{const p=await FSAPI.getProfile(u.uid);if(!Cloud.user||Cloud.user.uid!==u.uid)return;if(p&&p.n){Cloud.prof={n:clean(p.n,24),emo:clean(p.emo||'',8)};applyProfile(Cloud.prof)}else openProfile(true)}catch(e){console.warn('Profil',e)}}
function openProfile(first){if(!Cloud.user)return;const g=(Cloud.user.displayName||'').split(' ')[0];$('#pfHead').textContent=first?'Profil erstellen':'Dein Profil';
  $('#pfName').value=(Cloud.prof&&Cloud.prof.n)||ME.prof.n||g||'';PFE=(Cloud.prof&&Cloud.prof.emo)||ME.prof.emo||EMOJIS[0];
  $('#pfEmo').innerHTML=EMOJIS.map(x=>`<button type="button" data-e="${x}" class="${x===PFE?'on':''}">${x}</button>`).join('');acctPop(false);openModal('mProf');setTimeout(()=>{$('#pfName').focus();$('#pfName').select()},40)}
$('#pfEmo').addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(!b)return;PFE=b.dataset.e;$$('#pfEmo button').forEach(x=>x.classList.toggle('on',x===b))});
$('#pfForm').addEventListener('submit',async e=>{e.preventDefault();if(!Cloud.user)return;const n=clean($('#pfName').value,24);if(!n)return;const p={n,emo:PFE||''};
  try{await FSAPI.setProfile(Cloud.user.uid,p);Cloud.prof=p;applyProfile(p);closeModal('mProf');toast('Profil gespeichert')}catch(err){console.warn(err);toast('Speichern hat nicht geklappt.')}});
$('#acctProf').addEventListener('click',()=>openProfile(false));
/* ================= boot ================= */
{const q=new URLSearchParams(location.search).get('join');if(q&&/^[A-Za-z0-9]{4}$/.test(q)&&!location.hash)location.hash='join-'+q.toUpperCase()}
if(!window.indexedDB)toast('Dieser Browser kann nichts speichern (privater Modus?).',6000);
if(new URLSearchParams(location.search).has('qrtest'))window.__qr={IDB,Cloud,FSAPI,cloudSync,cloudPush,onUser,chunkStr,normBoard,listBoards,createRoom,setCtl:v=>{CTL=v},setBoards:v=>{BOARDS=v},get SINK(){return SINK},get INK(){return INK},get PINK(){return PINK},get SAUD(){return SAUD}};
route();
}
