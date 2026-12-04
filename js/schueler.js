{
const PFX='merryquizmas-';
const CNAMES={'#e63946':'Rot','#2a9df4':'Blau','#f39c32':'Orange','#9b59b6':'Lila','#2ecc71':'Grün','#f1c40f':'Gelb','#ff6fb5':'Pink','#1abc9c':'Türkis'};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const VIEWS=['vCode','vConn','vJoin','vWait','vQ','vRev','vFin','vBusy'];
const show=v=>VIEWS.forEach(x=>$('#'+x).hidden=x!==v);

let cid=load('mq.cid');if(!cid){cid='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);save('mq.cid',cid)}
let code=(new URLSearchParams(location.search).get('raum')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
let peer=null,conn=null,st=null,pick=null,editing=false,waitT=null,retryT=null,lastRound=0,lastT='';

function setMe(team){
  const m=$('#me');if(!team){m.hidden=true;return}
  m.hidden=false;m.style.setProperty('--tc',team.color);$('#meName').textContent=team.name;
  document.documentElement.style.setProperty('--tc',team.color);
}

/* ---------- Verbindung ---------- */
function connect(){
  clearTimeout(waitT);clearTimeout(retryT);
  if(!code){show('vCode');$('#code').focus();return}
  if(typeof Peer==='undefined'){fail('Die Verbindung konnte nicht geladen werden. Seite neu laden.',false);return}
  if(!st)show('vConn');
  $('#connMsg').textContent=st?'Verbindung verloren – verbinde neu …':'Verbinde mit dem Spiel '+code+' …';
  $('#bRetry').hidden=true;$('#bOther').hidden=true;
  try{if(peer)peer.destroy()}catch(e){}
  const p=peer=new Peer(Object.assign({debug:0},window.MQ_PEER||{}));
  p.on('open',()=>{
    if(p!==peer)return;
    const c=conn=p.connect(PFX+code,{reliable:true});
    c.on('open',()=>{if(c===conn)c.send({t:'hello',cid})});
    c.on('data',d=>{if(c===conn)onData(d)});
    c.on('close',()=>{if(c===conn)lost()});
    c.on('error',()=>{if(c===conn)lost()});
  });
  p.on('error',e=>{
    if(p!==peer)return;
    if(e.type==='peer-unavailable')fail(`Spiel „${code}“ nicht gefunden. Ist es am Lehrer-PC geöffnet? Stimmt der Code?`,true);
    else fail('Die Verbindung ist gestört. Neuer Versuch …',true);
  });
  p.on('disconnected',()=>{if(p===peer&&!(conn&&conn.open)){try{p.reconnect()}catch(e){}}});
  waitT=setTimeout(()=>{if(!(conn&&conn.open))fail('Die Verbindung dauert zu lange. Seid ihr im Internet?',true)},15000);
}
function fail(msg,again){
  clearTimeout(waitT);clearTimeout(retryT);
  show('vConn');$('#connMsg').textContent=msg;$('#bRetry').hidden=false;$('#bOther').hidden=false;
  if(again)retryT=setTimeout(connect,5000);
}
function lost(){clearTimeout(retryT);retryT=setTimeout(connect,1500);$('#connMsg').textContent='Verbindung verloren – verbinde neu …';show('vConn')}
const send=m=>{if(conn&&conn.open){try{conn.send(m);return true}catch(e){}}return false};

/* ---------- Anzeigen ---------- */
function onData(d){
  clearTimeout(waitT);if(!d||typeof d!=='object')return;
  if(d.t==='err'){$('#jErr').textContent=d.msg||'';return}
  if(d.t==='kicked'){editing=true;setMe(null);send({t:'hello',cid});return}
  st=d;render();
}
function render(){
  const d=st;if(!d)return;
  setMe(d.team);
  if(d.t==='lobby'){
    if(d.team&&!editing){$('#wName').textContent=d.team.name;$('#wSled').style.setProperty('--tc',d.team.color);$('#bEdit').hidden=false;$('#jErr').textContent='';return show('vWait')}
    return renderJoin(d);
  }
  editing=false;
  if(d.t==='busy')return show('vBusy');
  if(d.t==='q')return renderQ(d);
  if(d.t==='rev')return renderRev(d);
  if(d.t==='fin'){$('#fSled').style.setProperty('--tc',d.team.color);$('#fTitle').textContent=`Im Ziel – Platz ${d.fin}!`;$('#fText').textContent='Eure Geschenke liegen unter dem Weihnachtsbaum. Feuert die anderen an!';return show('vFin')}
  if(d.t==='end'){$('#fSled').style.setProperty('--tc',d.team.color);$('#fTitle').textContent=`Platz ${d.place} von ${d.of}`;$('#fText').textContent=d.place===1?'Ihr habt das Rennen gewonnen! Frohe Weihnachten!':'Super gefahren! Frohe Weihnachten!';return show('vFin')}
}
function renderJoin(d){
  if(d.full){$('#jErr').textContent='Alle 8 Schlitten sind schon besetzt.'}
  const cols=d.cols||Object.keys(CNAMES);
  if(d.team&&!pick)pick=d.team.color;
  if(pick&&d.taken.includes(pick))pick=null;
  if(!$('#tName').value)$('#tName').value=(d.team&&d.team.name)||load('mq.name')||'';
  $('#cols').innerHTML=cols.map(c=>{const t=d.taken.includes(c);return `<button type="button" role="radio" aria-checked="${c===pick}" data-c="${esc(c)}" style="--tc:${esc(c)}" ${t?'disabled':''} aria-label="${esc(CNAMES[c]||c)}${t?' (vergeben)':''}"><svg viewBox="0 0 132 58"><use href="#sled" width="132" height="58"/></svg>${t?'vergeben':esc(CNAMES[c]||'')}</button>`}).join('');
  $('#bJoin').disabled=!!d.full;
  $('#bJoin').textContent=d.team?'Änderung speichern':'Mitfahren!';
  show('vJoin');
}
function renderQ(d){
  if(lastRound!==d.round||lastT!=='q'){$('#qHint').textContent='';window.scrollTo(0,0)}
  lastRound=d.round;lastT='q';
  $('#qMeta').textContent=`${d.quiz||'Quiz'} · Frage ${d.round}`;
  $('#qText').textContent=d.q;
  if(!d.opts){$('#sOpts').className='sopts';$('#sOpts').innerHTML='<div class="openq">Offene Frage: Sagt eure Antwort laut. Eure Lehrkraft bewertet sie.</div>';$('#qHint').textContent='';return show('vQ')}
  $('#sOpts').className='sopts'+(d.ans!=null?' chosen':'');
  $('#sOpts').innerHTML=d.opts.map((o,i)=>`<button type="button" class="o${i} ${d.ans===i?'sel':''}" data-a="${i}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></button>`).join('');
  $('#qHint').textContent=d.ans!=null?'Antwort abgegeben. Ihr könnt sie bis zum Auflösen noch ändern.':'Tippt auf eure Antwort.';
  show('vQ');
}
function renderRev(d){
  lastT='rev';
  const v=$('#vd');
  v.className='verdict '+(d.ok?'ok':'bad');v.textContent=d.ok?'Richtig!':'Leider falsch';
  $('#rMsg').textContent=d.msg||'';
  $('#rSol').textContent=d.sol?'Richtige Antwort: '+d.sol:'';
  const x=Math.min(d.pos+(d.climb?.5:0),d.n),pct=x/d.n*100;
  $('#prog').innerHTML=`<div class="bar" style="width:${pct}%"></div><svg viewBox="0 0 132 58" style="left:calc(${pct}% - ${pct/100*84}px)"><use href="#sled" width="132" height="58"/></svg><span>${d.pos} / ${d.n}</span>`;
  try{if(navigator.vibrate)navigator.vibrate(d.ok?[60]:[120,60,120])}catch(e){}
  show('vRev');
}

/* ---------- Bedienung ---------- */
$('#cols').onclick=e=>{const b=e.target.closest('button[data-c]');if(!b||b.disabled)return;pick=b.dataset.c;document.querySelectorAll('#cols button').forEach(x=>x.setAttribute('aria-checked',x===b))};
$('#bJoin').onclick=()=>{
  const name=$('#tName').value.trim();
  if(!name){$('#jErr').textContent='Bitte gebt einen Teamnamen ein.';$('#tName').focus();return}
  if(!pick){$('#jErr').textContent='Bitte wählt eine Farbe.';return}
  $('#jErr').textContent='';save('mq.name',name);editing=false;
  if(!send({t:'join',name,color:pick}))lost();
};
$('#tName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#bJoin').click()}};
$('#bEdit').onclick=()=>{editing=true;if(st&&st.t==='lobby')renderJoin(st)};
$('#sOpts').onclick=e=>{
  const b=e.target.closest('button[data-a]');if(!b||!st||st.t!=='q')return;
  const a=+b.dataset.a;st.ans=a;renderQ(st);
  if(!send({t:'answer',a,round:st.round})){$('#qHint').textContent='Keine Verbindung – Antwort wird nach dem Neuverbinden erneut nötig.';lost()}
};
$('#bRetry').onclick=connect;
$('#bOther').onclick=()=>{clearTimeout(retryT);try{peer&&peer.destroy()}catch(e){}peer=null;st=null;$('#code').value=code;code='';show('vCode');$('#code').focus()};
$('#bGo').onclick=()=>{const c=$('#code').value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);if(c.length<5){$('#code').focus();return}code=c;try{history.replaceState(null,'','?raum='+c)}catch(e){}connect()};
$('#code').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#bGo').click()}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&code&&!(conn&&conn.open))connect()});
$('#snow').innerHTML=Array.from({length:24},()=>`<i style="left:${Math.random()*100}%;animation-duration:${8+Math.random()*10}s;animation-delay:-${Math.random()*18}s;transform:scale(${.4+Math.random()})"></i>`).join('');

connect();
}
