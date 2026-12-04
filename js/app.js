{
const NAMES=['Schneeflocke','Zimtstern','Lebkuchen','Polarstern','Eiszapfen','Tannenzapfen','Glöckchen','Pfeffernuss'];
const COLS=['#e63946','#2a9df4','#f39c32','#9b59b6','#2ecc71','#f1c40f','#ff6fb5','#1abc9c'];
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const copy=async(t,btn,label)=>{try{await navigator.clipboard.writeText(t);btn.textContent='Kopiert!'}catch(e){btn.textContent='Kopieren nicht möglich'}setTimeout(()=>btn.textContent=label,1800)};

let S=Object.assign({count:4,teams:NAMES.map((n,i)=>({name:'Team '+n,color:COLS[i]})),n:10,m:2,pen:2,consec:false,hide:true,timer:0,sound:true,quiz:'sample',mode:'handy',lobby:[],room:null,gen:{topic:'',subj:'',grade:'5',n:'20',diff:'mittel',type:'mc',note:''}},load('rr.settings')||{});
let LIB=load('rr.lib');
if(!Array.isArray(LIB)){
  LIB=[{id:'sample',title:'Weihnachten und Winter',meta:'ab Klasse 3',src:'Beispiel',created:Date.now(),q:SAMPLE}];
  if(S.q&&S.q.trim()!==SAMPLE.trim())LIB.unshift({id:uid(),title:'Meine Fragen',meta:'',src:'Eigenes',created:Date.now(),q:S.q});
  save('rr.lib',LIB);
}
delete S.q;
let G=load('rr.game');
let tick=null,tLeft=0,ac=null,EID=null,ESRC='Eigenes';
const persist=()=>save('rr.settings',S),saveLib=()=>save('rr.lib',LIB);

const cleanLine=l=>l.trim().replace(/^(\d+[.)]|[-*•])\s+/,'');
const parseQ=t=>String(t||'').split('\n').map(cleanLine).filter(l=>l&&!l.startsWith('#')&&!l.startsWith('```')).map(l=>l.split('|').map(x=>x.trim()).filter(Boolean)).filter(p=>p.length>=2).map(p=>({q:p[0],a:p.slice(1,5)}));
const badLines=t=>String(t||'').split('\n').map(cleanLine).filter(l=>l&&!l.startsWith('#')&&!l.startsWith('```')&&l.split('|').map(x=>x.trim()).filter(Boolean).length<2).length;
const mtns=(n,k)=>{const r=[];for(let i=1;i<=k;i++){const p=Math.round(n*i/(k+1));if(p>0&&p<n&&!r.includes(p))r.push(p)}return r};
const live=()=>!!(G&&!G.over);

/* ---------- Ton ---------- */
function tone(fs,d=.18,type='sine'){if(!S.sound)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();fs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*d;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.25,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d*2.2);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d*2.4)})}catch(e){}}

/* ---------- Strecke ---------- */
const setupTeams=()=>(S.mode==='handy'?S.lobby:S.teams.slice(0,S.count)).map(t=>({cid:t.cid||null,name:t.name,color:t.color}));
function cfg(){return live()?{n:G.n,M:G.M,teams:G.teams,pen:G.pen}:{n:S.n,M:mtns(S.n,S.m),pen:S.pen,teams:setupTeams().map(t=>({...t,pos:0,climb:0,wrong:0,fin:0}))}}
function buildTrack(){
  const {n,M,teams,pen}=cfg(),c=n+1,lh=teams.length<=3?92:teams.length<=5?78:teams.length<=6?66:56;
  const tr=$('#track');tr.style.setProperty('--c',c);tr.style.setProperty('--lh',lh+'px');
  let h=`<div class="thead"><span></span><div class="cells">`;
  for(let i=0;i<=n;i++)h+=i===0?'<b>Start</b>':i===n?'<b>Ziel</b>':M.includes(i)?`<span>Berg</span>`:`<span>${i}</span>`;
  h+='</div></div>';
  teams.forEach((t,i)=>{
    h+=`<div class="lane" id="l${i}" style="--tc:${esc(t.color)}"><div class="lab"><span class="nm">${esc(t.name)}</span><span class="st" id="st${i}"></span></div><div class="road">`;
    for(let k=0;k<=n;k++){
      if(k===0)h+='<div class="pole"><svg viewBox="0 0 60 80"><use href="#pole" width="60" height="80"/></svg></div>';
      else if(k===n)h+='<div class="fin"><svg viewBox="0 0 60 80" preserveAspectRatio="xMaxYMax meet"><use href="#tree" width="60" height="80"/></svg><span class="gifts"><i></i><i></i><i></i></span></div>';
      else if(M.includes(k))h+='<div class="mt"><svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMax meet"><use href="#mtn" width="100" height="60"/></svg></div>';
      else h+='<div></div>';
    }
    h+=`<div class="sled" id="s${i}"><span class="bub" id="b${i}"></span><svg viewBox="0 0 132 58"><use href="#sled" width="132" height="58"/></svg></div></div></div>`;
  });
  if(!teams.length)h+=`<div class="lane"><span></span><div class="road" style="display:grid;place-items:center;grid-template-columns:1fr;color:#40557f;font-weight:900;font-size:20px">Noch keine Teams – scannt den QR-Code und steigt in euren Schlitten!</div></div>`;
  tr.innerHTML=h;
  $('#legend').innerHTML=`<span>Start am Nordpol, Ziel am Weihnachtsbaum</span><span>${M.length?M.length+(M.length>1?' Berge':' Berg')+': je 2 richtige Antworten':'Keine Berge'}</span><span>Ein Feld zurück nach ${pen} Fehlern</span>`;
  updateTrack(false);
}
function updateTrack(anim=true){
  const {n,teams,pen}=cfg();
  teams.forEach((t,i)=>{
    const s=$('#s'+i);if(!s)return;
    const x=t.fin?n-.5:t.pos+(t.climb?.5:0);
    s.style.left=`calc(${x} * 100% / ${n+1})`;
    s.classList.toggle('climb',!!t.climb&&!t.fin);
    $('#l'+i).classList.toggle('done',!!t.fin);
    $('#st'+i).innerHTML=t.fin?`<span style="color:var(--gold);font-weight:900">Im Ziel · Platz ${t.fin}</span>`:`<span class="dots" title="Fehler">${Array.from({length:pen},(_,k)=>`<i class="${k<t.wrong?'on':''}"></i>`).join('')}</span>`+(t.climb?'<span>Aufstieg 1/2</span>':'');
    const b=$('#b'+i);
    b.style.cssText=x<1?'left:0;transform:none':x>n-1.5?'left:auto;right:0;transform:none':'';
    if(anim&&t.msg){b.textContent=t.msg;b.className='bub show '+(t.res?'ok':'bad')}else b.className='bub';
    if(anim&&t.res===false&&t.back){s.classList.remove('shake');void s.offsetWidth;s.classList.add('shake')}
  });
}

/* ---------- Ansichten ---------- */
const VIEWS=['lib','edit','gen','setup','game'];
function view(v){
  if(v==='game'&&!live())v='setup';
  VIEWS.forEach(x=>$('#'+x).hidden=x!==v);
  const nav=v==='edit'||v==='gen'?'lib':v;
  document.querySelectorAll('.tools [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===nav));
  $('#nGame').hidden=!live();
  if(v!=='game'){stopTimer();if(live()){G.inSetup=true;save('rr.game',G)}}
  if(v==='lib')renderLib();
  if(v==='setup')renderSetup();
  if(v==='gen')renderGen();
  if(v==='game'){G.inSetup=false;renderGame();updateTrack(false);if(G.phase==='ask')startTimer()}
}
$('.tools').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)view(b.dataset.v)});

/* ---------- Bibliothek ---------- */
function libMsg(t,err){const m=$('#libMsg');m.textContent=t||'';m.className='msg'+(err?' err':'')}
function renderLib(){
  $('#libGrid').innerHTML=LIB.length?LIB.map(z=>{const qs=parseQ(z.q);return `<article class="qz ${z.id===S.quiz?'cur':''}">
    <div class="qzt"><h3>${esc(z.title)}</h3>${z.src?`<span class="tag">${esc(z.src)}</span>`:''}</div>
    <p class="hint">${qs.length} Fragen${z.meta?' · '+esc(z.meta):''} · ${new Date(z.created).toLocaleDateString('de-DE')}</p>
    <p class="ex">${qs[0]?esc(qs[0].q):'Noch keine Fragen'}</p>
    <div class="row"><button type="button" class="pri" data-act="play" data-id="${esc(z.id)}">Spielen</button><button type="button" data-act="edit" data-id="${esc(z.id)}">Bearbeiten</button><button type="button" data-act="exp" data-id="${esc(z.id)}">Exportieren</button><button type="button" data-act="del" data-id="${esc(z.id)}">Löschen</button></div>
  </article>`}).join(''):'<div class="empty"><p>Die Bibliothek ist leer.</p><button type="button" class="gold" data-act="gen">Erstes Quiz mit Claude erstellen</button></div>';
}
function download(name,obj){
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();a.remove();libMsg(`„${name}“ wird heruntergeladen. Falls nichts passiert: Quiz öffnen und „Als Text kopieren“ nutzen.`)}
  catch(e){libMsg('Download nicht möglich. Öffne das Quiz und nutze „Als Text kopieren“.',true)}
}
const fname=t=>(t||'quiz').toLowerCase().replace(/[äöüß]/g,c=>({ä:'ae',ö:'oe',ü:'ue',ß:'ss'}[c])).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'quiz';
$('#libGrid').onclick=e=>{
  const b=e.target.closest('button[data-act]');if(!b)return;
  const id=b.dataset.id,z=LIB.find(x=>x.id===id);
  if(b.dataset.act==='gen')return view('gen');
  if(!z)return;
  if(b.dataset.act==='play'){S.quiz=id;persist();view('setup')}
  if(b.dataset.act==='edit')openEdit(id);
  if(b.dataset.act==='exp')download(`merry-quizmas-${fname(z.title)}.json`,{format:'merry-quizmas',version:1,quizzes:[z]});
  if(b.dataset.act==='del'){
    if(b.dataset.sure){LIB=LIB.filter(x=>x.id!==id);saveLib();if(S.quiz===id){S.quiz=LIB[0]?LIB[0].id:null;persist()}libMsg(`„${z.title}“ wurde gelöscht.`);renderLib()}
    else{b.dataset.sure='1';b.textContent='Wirklich löschen?';b.classList.add('pri');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Löschen';b.classList.remove('pri')}},3000)}
  }
};
$('#bGen').onclick=()=>view('gen');
$('#bNewQ').onclick=()=>openEdit(null);
$('#bImp').onclick=()=>$('#fImp').click();
$('#bExpAll').onclick=()=>LIB.length?download('merry-quizmas-bibliothek.json',{format:'merry-quizmas',version:1,quizzes:LIB}):libMsg('Die Bibliothek ist leer.',true);
$('#fImp').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    const txt=await f.text();let add=[];
    if(/\.json$/i.test(f.name)||txt.trim().startsWith('{')||txt.trim().startsWith('[')){
      const d=JSON.parse(txt),arr=Array.isArray(d)?d:Array.isArray(d.quizzes)?d.quizzes:[d];
      add=arr.filter(z=>z&&typeof z.q==='string').map(z=>({id:LIB.some(x=>x.id===z.id)||!z.id?uid():String(z.id),title:String(z.title||'Importiertes Quiz').slice(0,60),meta:String(z.meta||'').slice(0,60),src:String(z.src||'Import').slice(0,20),created:+z.created||Date.now(),q:z.q}));
    }else if(parseQ(txt).length)add=[{id:uid(),title:f.name.replace(/\.[^.]+$/,'').slice(0,60),meta:'',src:'Import',created:Date.now(),q:txt}];
    if(!add.length)return libMsg('In dieser Datei wurden keine Quizze gefunden.',true);
    LIB=add.concat(LIB);saveLib();renderLib();libMsg(`${add.length} ${add.length>1?'Quizze':'Quiz'} importiert.`);
  }catch(err){libMsg('Die Datei konnte nicht gelesen werden.',true)}
};

/* ---------- Editor ---------- */
function openEdit(id,preset){
  EID=id;const z=id?LIB.find(x=>x.id===id):(preset||{title:'',meta:'',q:'',src:'Eigenes'});
  ESRC=z.src||'Eigenes';
  $('#eHead').textContent=id?'Quiz bearbeiten':preset?'Von Claude erstellt – kurz prüfen':'Neues Quiz';
  $('#eTitle').value=z.title||'';$('#eMeta').value=z.meta||'';$('#eText').value=z.q||'';
  view('edit');renderPrev();(id||preset?$('#eText'):$('#eTitle')).focus();
}
function renderPrev(){
  const t=$('#eText').value,qs=parseQ(t),bad=badLines(t);
  $('#eInfo').innerHTML=`${qs.length} Fragen erkannt${qs.filter(q=>q.a.length===1).length?`, davon ${qs.filter(q=>q.a.length===1).length} offen`:''}${bad?` · <span style="color:#ff8a98">${bad} Zeile${bad>1?'n':''} ohne | wird übersprungen</span>`:''}`;
  $('#ePrev').innerHTML=qs.map(q=>`<li><b>${esc(q.q)}</b><span class="ok">${esc(q.a[0])}</span>${q.a.slice(1).map(x=>`<span>${esc(x)}</span>`).join('')}</li>`).join('');
}
$('#eText').oninput=renderPrev;
$('#eCancel').onclick=()=>view('lib');
$('#eCopy').onclick=e=>copy($('#eText').value,e.target,'Als Text kopieren');
$('#eSave').onclick=()=>{
  const q=$('#eText').value.trim();
  if(!parseQ(q).length){$('#eInfo').innerHTML='<span style="color:#ff8a98">Bitte mindestens eine Frage im richtigen Format eintragen.</span>';return}
  const title=$('#eTitle').value.trim()||'Unbenanntes Quiz',meta=$('#eMeta').value.trim();
  if(EID){const z=LIB.find(x=>x.id===EID);Object.assign(z,{title,meta,q})}
  else{EID=uid();LIB.unshift({id:EID,title,meta,src:ESRC,created:Date.now(),q})}
  S.quiz=EID;persist();saveLib();view('lib');libMsg(`„${title}“ ist in der Bibliothek gespeichert.`);
};

/* ---------- Claude-Generator ---------- */
const GF={gTopic:'topic',gSubj:'subj',gGrade:'grade',gN:'n',gDiff:'diff',gType:'type',gNote:'note'};
function gStat(t,err){const m=$('#gStat');m.textContent=t||'';m.className='msg'+(err?' err':'')}
const level=g=>g.grade==='E'?'Erwachsene':g.grade==='V'?'Vorschulkinder':`Schülerinnen und Schüler der Klassenstufe ${g.grade}`;
const metaOf=g=>(g.grade==='E'?'Erwachsene':g.grade==='V'?'Vorschule':'Klasse '+g.grade)+(g.subj?' · '+g.subj:'');
function prompt(g){
  return `Erstelle ${g.n} Quizfragen auf Deutsch für ${level(g)} zum Thema „${g.topic||'…'}“${g.subj?` im Fach ${g.subj}`:''}. Schwierigkeit: ${g.diff}.
${g.type==='mix'?'Die meisten Fragen sind Multiple Choice mit vier Antworten. Etwa jede vierte Frage darf eine offene Frage mit kurzer Musterantwort sein.':'Alle Fragen sind Multiple Choice mit genau vier Antwortmöglichkeiten.'}
${g.note.trim()?'Zusätzliche Wünsche: '+g.note.trim()+'\n':''}
Antworte ausschließlich mit den Fragen, eine Frage pro Zeile, in genau diesem Format:
Frage | richtige Antwort | falsche Antwort | falsche Antwort | falsche Antwort
${g.type==='mix'?'Offene Fragen in diesem Format: Frage | Musterantwort\n':''}
Regeln:
- Die richtige Antwort steht immer an zweiter Stelle, direkt nach der Frage.
- Genau eine Antwort ist richtig. Die falschen Antworten sind plausibel, aber eindeutig falsch.
- Antworten kurz halten (höchstens etwa sechs Wörter).
- Das Zeichen | nur als Trennzeichen verwenden.
- Keine Nummerierung, keine Überschriften, keine Erklärungen, kein Codeblock.
- Prüfe jede Frage und Antwort sorgfältig auf fachliche Richtigkeit und darauf, dass sie für die Zielgruppe passt.`;
}
function renderGen(){
  $('#gGrade').innerHTML='<option value="V">Vorschule</option>'+Array.from({length:13},(_,i)=>`<option value="${i+1}">Klasse ${i+1}</option>`).join('')+'<option value="E">Erwachsene</option>';
  Object.entries(GF).forEach(([id,k])=>$('#'+id).value=S.gen[k]??'');
  $('#gPrompt').textContent=prompt(S.gen);gStat('');
}
$('#gen').addEventListener('input',e=>{const k=GF[e.target.id];if(!k)return;S.gen[k]=e.target.value;persist();$('#gPrompt').textContent=prompt(S.gen)});
$('#gen').addEventListener('change',e=>{const k=GF[e.target.id];if(!k)return;S.gen[k]=e.target.value;persist();$('#gPrompt').textContent=prompt(S.gen)});
$('#gCopy').onclick=async e=>{
  if(!S.gen.topic.trim()){gStat('Bitte zuerst ein Thema eingeben.',true);$('#gTopic').focus();return}
  try{await navigator.clipboard.writeText(prompt(S.gen));e.target.textContent='Kopiert!';gStat('Auftrag kopiert. Jetzt in claude.ai einfügen und abschicken.')}
  catch(err){$('#gPrompt').closest('details').open=true;gStat('Kopieren war nicht möglich. Markiere den Auftrag unten und kopiere ihn mit Strg+C.',true)}
  setTimeout(()=>e.target.textContent='Auftrag kopieren',1800);
};
$('#gUse').onclick=()=>{
  const t=$('#gPaste').value,qs=parseQ(t);
  if(!qs.length){gStat('In der eingefügten Antwort wurden keine Fragen gefunden. Kopiere bitte Claudes komplette Antwort.',true);return}
  const lines=String(t).split('\n').map(cleanLine).filter(l=>l&&!l.startsWith('```')&&l.split('|').map(x=>x.trim()).filter(Boolean).length>=2);
  $('#gPaste').value='';
  openEdit(null,{title:S.gen.topic.trim()||'Neues Quiz',meta:metaOf(S.gen),src:'Claude',q:lines.join('\n')});
};

/* ---------- Spiel einrichten ---------- */
function renderSetup(){
  $('#mHandy').setAttribute('aria-pressed',S.mode==='handy');$('#mPc').setAttribute('aria-pressed',S.mode!=='handy');
  $('#handyTeams').hidden=S.mode!=='handy';$('#pcTeams').hidden=S.mode==='handy';
  renderLobby();renderJoin();
  $('#tCount').innerHTML=Array.from({length:8},(_,i)=>`<option ${i+1===S.count?'selected':''}>${i+1}</option>`).join('');
  $('#tList').innerHTML=S.teams.slice(0,S.count).map((t,i)=>`<div class="row"><input type="color" data-c="${i}" value="${esc(t.color)}" aria-label="Farbe Team ${i+1}"><input type="text" data-n="${i}" value="${esc(t.name)}" maxlength="24" aria-label="Name Team ${i+1}"></div>`).join('');
  $('#sN').value=S.n;$('#sM').value=S.m;$('#sP').value=S.pen;$('#sC').checked=S.consec;$('#sH').checked=S.hide;$('#sT').value=S.timer;
  if(!LIB.some(z=>z.id===S.quiz))S.quiz=LIB[0]?LIB[0].id:null;
  $('#qSel').innerHTML=LIB.length?LIB.map(z=>`<option value="${esc(z.id)}" ${z.id===S.quiz?'selected':''}>${esc(z.title)} (${parseQ(z.q).length} Fragen)</option>`).join(''):'<option value="">Noch kein Quiz in der Bibliothek</option>';
  qInfo();
  $('#bResume').hidden=!live();
  $('#bStart').textContent=live()?'Neues Rennen starten':'Rennen starten';
}
function qInfo(err){const z=LIB.find(x=>x.id===S.quiz);$('#qInfo').innerHTML=err?`<span style="color:#ff8a98">${err}</span>`:z?`${esc(z.meta||'')}${z.meta?' · ':''}${parseQ(z.q).length} Fragen. Reichen die Fragen nicht, werden sie neu gemischt.`:'Lege zuerst ein Quiz in der Bibliothek an.'}
$('#qSel').onchange=e=>{S.quiz=e.target.value;persist();qInfo()};
$('#bToLib').onclick=()=>view('lib');$('#bToGen').onclick=()=>view('gen');
$('#tCount').onchange=e=>{S.count=+e.target.value;persist();renderSetup();if(!live())buildTrack()};
$('#tList').oninput=e=>{const c=e.target.dataset.c,n=e.target.dataset.n;if(c!=null)S.teams[c].color=e.target.value;if(n!=null)S.teams[n].name=e.target.value;persist();if(!live())buildTrack()};
const num=(v,a,b,d)=>Math.min(b,Math.max(a,Math.round(+v)||d));
$('#sN').onchange=e=>{S.n=num(e.target.value,5,20,10);e.target.value=S.n;persist();if(!live())buildTrack()};
$('#sM').onchange=e=>{S.m=+e.target.value;persist();if(!live())buildTrack()};
$('#sP').onchange=e=>{S.pen=+e.target.value;persist();if(!live())buildTrack()};
$('#sC').onchange=e=>{S.consec=e.target.checked;persist()};
$('#sH').onchange=e=>{S.hide=e.target.checked;persist();if(G)G.hide=S.hide};
$('#sT').onchange=e=>{S.timer=+e.target.value;persist()};

/* ---------- Spiel ---------- */
function startGame(){
  const z=LIB.find(x=>x.id===S.quiz),qs=z?parseQ(z.q):[];
  if(!qs.length){qInfo(z?'Dieses Quiz enthält keine Fragen.':'Bitte zuerst ein Quiz auswählen.');return}
  if(!setupTeams().length){qInfo('Es hat sich noch kein Team angemeldet.');return}
  G={quiz:z.title,n:S.n,M:mtns(S.n,S.m),pen:S.pen,consec:S.consec,hide:S.hide,timer:S.timer,qs:shuffle(qs),qi:-1,round:0,place:0,over:false,
     teams:setupTeams().map(t=>({cid:t.cid,name:t.name.trim()||'Team',color:t.color,pos:0,climb:0,wrong:0,fin:0,ans:null}))};
  buildTrack();nextQ(true);view('game');
}
function nextQ(silent){
  G.qi++;G.round++;
  if(G.qi>=G.qs.length){G.qs=shuffle(G.qs);G.qi=0}
  const q=G.qs[G.qi];
  G.cur=q.a.length===1?{q:q.q,open:true,sol:q.a[0]}:(()=>{const o=shuffle(q.a.map((t,i)=>({t,r:i===0})));return{q:q.q,opts:o.map(x=>x.t),right:o.findIndex(x=>x.r)}})();
  G.phase='ask';G.prev=null;
  G.teams.forEach(t=>{t.ans=null;t.res=null;t.msg='';t.back=false});
  save('rr.game',G);sync();if(silent===true)return;renderGame();updateTrack(false);startTimer();
}
function renderGame(){
  const c=G.cur,rev=G.phase==='rev';
  $('#qNum').textContent=`${G.quiz||'Quiz'} · Frage ${G.round}`;
  $('#qT').textContent=c.q;
  $('#qCard').classList.toggle('revealed',rev);
  $('#qO').innerHTML=c.open?`<div class="open">${rev?'Lösung: '+esc(c.sol):'Offene Frage – bewerte jedes Team mit Richtig oder Falsch.'}</div>`
    :`<div class="opts">${c.opts.map((o,i)=>`<div class="opt o${i} ${i===c.right?'right':''}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></div>`).join('')}</div>`;
  const letters=c.open?['Richtig','Falsch']:c.opts.map((_,i)=>'ABCD'[i]);
  $('#ans').className='ans'+(G.hide&&!rev?' hide':'');
  $('#ans').innerHTML=G.teams.map((t,i)=>{
    const done=t.fin&&t.res==null;
    const cls=done?'fin':rev&&t.res!=null?(t.res?'ok':'bad'):(t.ans!=null?'has':'');
    const sub=done?`Im Ziel · Platz ${t.fin}`:rev?esc(t.msg):t.ans!=null?(G.hide?'Antwort abgegeben':'Antwort: '+letters[t.ans]):'wartet …';
    const bs=done?'':letters.map((L,k)=>`<button type="button" data-t="${i}" data-a="${k}" class="${t.ans===k?'sel':''}" ${rev?'disabled':''} aria-label="${esc(t.name)}: ${L}">${L}</button>`).join('');
    const ph=t.cid&&!t.cid.startsWith('pc-'),on=ph&&conns.has(t.cid);
    return `<div class="ar ${cls}" style="--tc:${esc(t.color)}"><span class="n">${ph?`<i class="net ${on?'on':''}" title="${on?'Handy verbunden':'Handy nicht verbunden'}"></i>`:''}${esc(t.name)}<small>${sub}</small></span><span class="bs">${bs}</span></div>`}).join('');
  $('#bReveal').hidden=rev;$('#bNext').hidden=!rev;$('#bUndo').hidden=!rev||!G.prev;
}
$('#ans').onclick=e=>{const b=e.target.closest('button[data-t]');if(!b||G.phase!=='ask')return;const t=G.teams[b.dataset.t],a=+b.dataset.a;t.ans=t.ans===a?null:a;save('rr.game',G);renderGame()};

function reveal(){
  if(G.phase!=='ask')return;stopTimer();
  G.prev=JSON.stringify({teams:G.teams,place:G.place});
  const c=G.cur;let any=false,back=false,fin=false;
  G.teams.forEach(t=>{
    if(t.fin){t.res=null;return}
    const ok=c.open?t.ans===0:t.ans===c.right;t.res=ok;t.back=false;
    if(ok){
      any=true;if(G.consec)t.wrong=0;
      const nx=t.pos+1;
      if(G.M.includes(nx)){t.climb++;if(t.climb>=2){t.pos=nx;t.climb=0;t.msg='Berg geschafft!'}else t.msg='Aufstieg 1/2'}
      else{t.pos=nx;t.msg='Ein Feld weiter'}
      if(t.pos>=G.n){t.pos=G.n;t.fin=++G.place;t.msg='Im Ziel! Geschenke abgelegt';fin=true}
    }else{
      t.wrong++;
      if(t.wrong>=G.pen){t.wrong=0;t.climb=0;if(t.pos>0){t.pos--;t.msg='Ein Feld zurück'}else t.msg=`${G.pen}. Fehler – bleibt am Nordpol`;t.back=true;back=true}
      else t.msg=`Fehler ${t.wrong}/${G.pen}`+(t.ans==null?' (keine Antwort)':'');
    }
  });
  G.phase='rev';save('rr.game',G);renderGame();updateTrack(true);sync();
  if(fin)tone([523,659,784,1047],.14,'triangle');else if(any)tone([1319,1760],.12,'triangle');
  if(back)setTimeout(()=>tone([220,165],.2,'sawtooth'),any?350:0);
  if(G.teams.every(t=>t.fin))setTimeout(podium,1600);
}
function undo(){if(!G.prev)return;const p=JSON.parse(G.prev);G.teams=p.teams;G.place=p.place;G.teams.forEach(t=>{t.res=null;t.msg=''});G.phase='ask';G.prev=null;save('rr.game',G);renderGame();updateTrack(false);sync()}
$('#bReveal').onclick=reveal;$('#bNext').onclick=()=>nextQ();$('#bUndo').onclick=undo;$('#bEnd').onclick=podium;
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||$('#game').hidden||!$('#pod').hidden||/TEXTAREA|INPUT|BUTTON|SELECT/.test(e.target.tagName))return;e.preventDefault();G.phase==='ask'?reveal():nextQ()});

function startTimer(){stopTimer();const bar=$('#tBar');if(!G.timer){bar.hidden=true;$('#tLeft').textContent='';return}
  bar.hidden=false;tLeft=G.timer;const i=bar.firstElementChild;i.style.transition='none';i.style.width='100%';bar.classList.remove('low');void i.offsetWidth;i.style.transition='';
  const step=()=>{$('#tLeft').textContent=tLeft>0?`noch ${tLeft} s`:'Zeit um!';i.style.width=(tLeft/G.timer*100)+'%';bar.classList.toggle('low',tLeft<=5);
    if(tLeft<=0){stopTimer();tone([392,330],.25,'square');return}tLeft--};
  step();tick=setInterval(step,1000)}
function stopTimer(){clearInterval(tick);tick=null}

/* ---------- Siegerehrung ---------- */
function ranking(){return G.teams.slice().sort((a,b)=>(a.fin||99)-(b.fin||99)||b.pos-a.pos||b.climb-a.climb||a.wrong-b.wrong)}
function podium(){
  stopTimer();const r=ranking(),ord=[1,0,2],hs=[150,200,110],bg=['#e6e9f0','#f4c74f','#d79b5e'];
  $('#steps').innerHTML=ord.filter(k=>r[k]).map(k=>`<div class="step" style="--tc:${esc(r[k].color)}"><svg viewBox="0 0 132 58"><use href="#sled" width="132" height="58"/></svg><span class="nm">${esc(r[k].name)}</span><div class="s" style="height:${hs[ord.indexOf(k)]}px;background:${bg[ord.indexOf(k)]}">${k+1}</div></div>`).join('');
  $('#rest').innerHTML=r.slice(3).map((t,i)=>`<li><b>${i+4}.</b><span>${esc(t.name)}</span><span class="muted" style="margin-left:auto">${t.fin?'im Ziel':'Feld '+t.pos}</span></li>`).join('');
  G.ended=true;save('rr.game',G);sync();
  $('#pod').hidden=false;tone([523,659,784,659,784,1047],.16,'triangle');$('#bBack').focus();
}
$('#bBack').onclick=()=>{$('#pod').hidden=true;if(G){G.ended=false;save('rr.game',G);sync()}if(G&&G.phase==='ask'&&!$('#game').hidden)startTimer()};
$('#bNew').onclick=()=>{$('#pod').hidden=true;G=null;save('rr.game',null);buildTrack();view('setup');sync()};

/* ---------- Anmeldung per Handy (PeerJS) ---------- */
const PFX='merryquizmas-',CODECH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let peer=null,retryT=null;const conns=new Map();
const newCode=()=>Array.from({length:5},()=>CODECH[Math.floor(Math.random()*CODECH.length)]).join('');
const joinUrl=()=>new URL('mitspielen.html?raum='+S.room,location.href).href;
function netStat(t,err){const m=$('#netStat');m.textContent=t||'';m.className='msg'+(err?' err':'')}
function qrSvg(text){
  try{const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let d='';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c} ${r}h1v1h-1z`;
    return `<svg viewBox="-2 -2 ${n+4} ${n+4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n+4}" height="${n+4}" fill="#fff"/><path d="${d}" fill="#0b1a3a"/></svg>`}
  catch(e){return '<p style="color:#0b1a3a;padding:10px">QR-Code nicht verfügbar</p>'}
}
function renderJoin(){
  if(S.mode!=='handy'||!S.room)return;
  const u=joinUrl(),svg=qrSvg(u);
  $('#qr').innerHTML=svg;$('#qrBig').innerHTML=svg;
  $('#jUrl').textContent=u;$('#qrUrl2').textContent=u;$('#jCode').textContent=S.room;$('#qrCode2').textContent=S.room;
}
function renderLobby(){
  $('#lCount').textContent=S.lobby.length;$('#qrCount').textContent=S.lobby.length;
  $('#lobby').innerHTML=S.lobby.length?S.lobby.map(t=>{const pc=t.cid.startsWith('pc-'),on=conns.has(t.cid);
    return `<li style="--tc:${esc(t.color)}"><svg viewBox="0 0 132 58"><use href="#sled" width="132" height="58"/></svg><b>${esc(t.name)}</b><span class="st-on ${pc||on?'yes':''}">${pc?'ohne Handy':on?'verbunden':'nicht verbunden'}</span><button type="button" data-kick="${esc(t.cid)}" ${live()?'disabled':''}>Entfernen</button></li>`}).join('')
    :'<li class="hint">Noch niemand angemeldet. Die Schlitten erscheinen hier und auf der Strecke, sobald sich ein Team anmeldet.</li>';
}
function lobbyChanged(){persist();if(!$('#setup').hidden)renderLobby();$('#qrCount').textContent=S.lobby.length;if(!live())buildTrack();sync()}
function refreshOnline(){if(!$('#setup').hidden)renderLobby();if(!$('#game').hidden&&live())renderGame()}
function send(cid,m){const c=conns.get(cid);if(c&&c.open){try{c.send(m)}catch(e){}}}
function sync(){for(const cid of conns.keys())sendState(cid)}
function sendState(cid){
  if(live()){
    const t=G.teams.find(x=>x.cid===cid);
    if(!t)return send(cid,{t:'busy'});
    const team={name:t.name,color:t.color};
    if(G.ended)return send(cid,{t:'end',team,place:ranking().indexOf(t)+1,of:G.teams.length});
    const base={team,pos:t.pos,n:G.n,climb:t.climb,wrong:t.wrong,pen:G.pen,fin:t.fin,round:G.round,quiz:G.quiz};
    if(t.fin&&(G.phase==='ask'||t.res==null))return send(cid,{...base,t:'fin'});
    if(G.phase==='ask')return send(cid,{...base,t:'q',q:G.cur.q,opts:G.cur.open?null:G.cur.opts,ans:t.ans});
    return send(cid,{...base,t:'rev',ok:t.res,msg:t.msg,q:G.cur.q,sol:G.cur.open?G.cur.sol:G.cur.opts[G.cur.right]});
  }
  const me=S.lobby.find(t=>t.cid===cid);
  send(cid,{t:'lobby',team:me?{name:me.name,color:me.color}:null,taken:S.lobby.filter(t=>t.cid!==cid).map(t=>t.color),full:!me&&S.lobby.length>=8,cols:COLS});
}
function onMsg(c,d){
  if(!d||typeof d!=='object')return;
  if(d.t==='hello'){
    c.cid=String(d.cid||'').slice(0,40);if(!c.cid||c.cid.startsWith('pc-'))return;
    const old=conns.get(c.cid);if(old&&old!==c){try{old.close()}catch(e){}}
    conns.set(c.cid,c);refreshOnline();sendState(c.cid);return;
  }
  const cid=c.cid;if(!cid)return;
  const err=msg=>{send(cid,{t:'err',msg});sendState(cid)};
  if(d.t==='join'){
    if(live())return sendState(cid);
    const name=String(d.name||'').trim().slice(0,20),color=String(d.color||'');
    if(!name)return err('Bitte gebt einen Teamnamen ein.');
    if(!COLS.includes(color))return err('Bitte wählt eine Farbe.');
    if(S.lobby.some(t=>t.cid!==cid&&t.color===color))return err('Diese Farbe ist schon vergeben. Wählt eine andere.');
    if(S.lobby.some(t=>t.cid!==cid&&t.name.toLowerCase()===name.toLowerCase()))return err('Diesen Teamnamen gibt es schon.');
    const me=S.lobby.find(t=>t.cid===cid);
    if(!me&&S.lobby.length>=8)return err('Alle 8 Schlitten sind schon besetzt.');
    if(me)Object.assign(me,{name,color});else S.lobby.push({cid,name,color});
    tone([988,1319],.1,'triangle');return lobbyChanged();
  }
  if(d.t==='leave'){if(!live()){S.lobby=S.lobby.filter(t=>t.cid!==cid);lobbyChanged()}return}
  if(d.t==='answer'){
    if(!live()||G.phase!=='ask'||d.round!==G.round||G.cur.open)return;
    const t=G.teams.find(x=>x.cid===cid),a=Math.floor(+d.a);
    if(!t||t.fin||!(a>=0&&a<G.cur.opts.length))return;
    t.ans=a;save('rr.game',G);if(!$('#game').hidden)renderGame();sendState(cid);
  }
}
function openRoom(){
  if(S.mode!=='handy')return;
  if(typeof Peer==='undefined'){netStat('Die Verbindungsbibliothek fehlt (js/vendor/peerjs.min.js).',true);return}
  if(!S.room){S.room=newCode();persist()}
  renderJoin();
  if(peer&&!peer.destroyed&&peer.id===PFX+S.room)return;
  closeRoom();netStat('Raum wird geöffnet …');
  try{peer=new Peer(PFX+S.room,Object.assign({debug:0},window.MQ_PEER||{}))}catch(e){netStat('Verbindung nicht möglich.',true);return}
  const me=peer;
  me.on('open',()=>{if(me===peer)netStat('Raum ist offen – die Teams können sich anmelden.')});
  me.on('connection',c=>{c.on('data',d=>onMsg(c,d));c.on('close',()=>{if(c.cid&&conns.get(c.cid)===c){conns.delete(c.cid);refreshOnline()}})});
  me.on('disconnected',()=>{if(me!==peer||me.destroyed)return;netStat('Verbindung zum Anmelde-Server unterbrochen – verbinde neu …',true);setTimeout(()=>{try{if(me===peer&&!me.destroyed)me.reconnect()}catch(e){}},2000)});
  me.on('error',e=>{
    if(me!==peer)return;
    if(e.type==='unavailable-id'){netStat('Der Raum wird noch freigegeben – neuer Versuch in 5 Sekunden …',true);closeRoom();retryT=setTimeout(openRoom,5000)}
    else if(['network','server-error','socket-error','socket-closed'].includes(e.type)){netStat('Keine Verbindung zum Anmelde-Server. Ist der PC online? Neuer Versuch in 5 Sekunden …',true);closeRoom();retryT=setTimeout(openRoom,5000)}
    else if(e.type==='browser-incompatible')netStat('Dieser Browser unterstützt die Handy-Verbindung nicht.',true);
  });
}
function closeRoom(){clearTimeout(retryT);const p=peer;peer=null;conns.clear();if(p){try{p.destroy()}catch(e){}}}
$('#mHandy').onclick=()=>{S.mode='handy';persist();openRoom();renderSetup();if(!live())buildTrack()};
$('#mPc').onclick=()=>{S.mode='pc';persist();closeRoom();renderSetup();if(!live())buildTrack()};
$('#bNewRoom').onclick=()=>{if(live())return;S.room=newCode();S.lobby=S.lobby.filter(t=>t.cid.startsWith('pc-'));persist();closeRoom();openRoom();renderSetup();buildTrack()};
$('#bQrBig').onclick=()=>{renderJoin();renderLobby();$('#qrOv').hidden=false;$('#bQrClose').focus()};
$('#bQrClose').onclick=()=>$('#qrOv').hidden=true;
$('#lobby').onclick=e=>{const b=e.target.closest('[data-kick]');if(!b||live())return;const cid=b.dataset.kick;S.lobby=S.lobby.filter(t=>t.cid!==cid);send(cid,{t:'kicked'});lobbyChanged()};
$('#bAdd').onclick=()=>{
  if(live())return;const i=$('#addName'),name=i.value.trim().slice(0,20),free=COLS.find(c=>!S.lobby.some(t=>t.color===c));
  if(!name){i.focus();return}if(!free||S.lobby.length>=8){netStat('Alle 8 Schlitten sind schon besetzt.',true);return}
  S.lobby.push({cid:'pc-'+uid(),name,color:free});i.value='';lobbyChanged();
};
$('#addName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#bAdd').click()}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#qrOv').hidden)$('#qrOv').hidden=true});

/* ---------- Start ---------- */
$('#bStart').onclick=()=>{if(live()){G=null;save('rr.game',null)}startGame();if(!live())sync()};
$('#bResume').onclick=()=>view('game');
$('#bSound').onclick=e=>{S.sound=!S.sound;persist();e.target.textContent=S.sound?'Ton an':'Ton aus';e.target.setAttribute('aria-pressed',S.sound)};
$('#bFull').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch(e){}};
$('#bSound').textContent=S.sound?'Ton an':'Ton aus';
$('#snow').innerHTML=Array.from({length:40},()=>`<i style="left:${Math.random()*100}%;animation-duration:${8+Math.random()*10}s;animation-delay:-${Math.random()*18}s;transform:scale(${.4+Math.random()})"></i>`).join('');

if(!live())G=null;
persist();buildTrack();view(live()?'setup':'lib');openRoom();
}
