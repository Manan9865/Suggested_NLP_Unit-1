/* =========================================================
   Student progress: sign-in, time per section or topic, quizzes,
   pass-to-unlock, visitor count, and syncing to a Google Sheet.
   Settings come from tracking.json. Shared by every unit site.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const fmtTime=s=>{s=Math.round(s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return h?`${h} h ${m} min`:(m?`${m} min ${r} s`:`${r} s`);};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

let App=null, C=null, student=null, P=null, review=false;
let pending={}, lastAct=Date.now(), quiz=null, stats=null, ticks=0;
const DEFAULTS={endpoint:'',unitId:'unit',unitName:'',sectionWord:'section',requireStudentDetails:true,questionsPerQuiz:5,passMark:70,minReadSeconds:90,lockSections:true,idleSeconds:90,reviewKey:''};

/* ---------------- identity and storage ---------------- */
function deviceId(){let d=LS.get('nlpp-device',null);if(!d){d='d-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);LS.set('nlpp-device',d);}return d;}
const progKey=()=>`nlpp-${C.unitId}-${student?student.enrol:'guest'}`;
function loadProgress(){P=LS.get(progKey(),null)||{time:{},quiz:{}};P.time=P.time||{};P.quiz=P.quiz||{};}
function save(){LS.set(progKey(),P);}
const online=()=>!!(C.endpoint&&/^(https:\/\/|http:\/\/localhost)/.test(C.endpoint));

/* ---------------- sending events ---------------- */
function base(){return {unit:C.unitId,unitName:C.unitName,deviceId:deviceId(),name:student?student.name:'',enrol:student?student.enrol:'',ts:new Date().toISOString()};}
function queue(ev){if(review)return;const q=LS.get('nlpp-queue',[]);q.push(Object.assign(base(),ev));LS.set('nlpp-queue',q.slice(-500));}
let sending=false;
function flush(beacon){
  if(!online()||review)return;const q=LS.get('nlpp-queue',[]);if(!q.length||sending)return;
  const batch=q.slice(0,50),body=JSON.stringify({events:batch});
  if(beacon&&navigator.sendBeacon){if(navigator.sendBeacon(C.endpoint,new Blob([body],{type:'text/plain;charset=utf-8'})))LS.set('nlpp-queue',q.slice(batch.length));return;}
  sending=true;
  fetch(C.endpoint,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body})
    .then(()=>{const now=LS.get('nlpp-queue',[]);LS.set('nlpp-queue',now.slice(batch.length));})
    .catch(()=>{}).finally(()=>{sending=false;});
}
function flushTime(){Object.entries(pending).forEach(([id,s])=>{if(s>0){const t=App.T[id];queue({type:'time',topicId:id,label:label(t),title:t?t.title:id,seconds:s});}});pending={};save();}

/* ---------------- sections: labels, locks ---------------- */
function label(t){if(!t)return '';return t.section?`Section ${t.section}`:`Step ${t.order}`;}
const passed=id=>!!(P&&P.quiz[id]&&P.quiz[id].passed);
function firstOpenIndex(){const i=App.topics.findIndex(t=>!passed(t.id));return i<0?App.topics.length:i;}
function isLocked(id){if(review||!C.lockSections)return false;const i=App.topics.findIndex(t=>t.id===id);return i>firstOpenIndex();}
function status(id){if(passed(id))return 'passed';if(isLocked(id))return 'locked';const q=P&&P.quiz[id];return q&&q.attempts?'attempted':'open';}
function marker(id){const s=status(id);return s==='passed'?'<span class="pmark ok" title="Quiz passed">✓</span>':(s==='locked'?'<span class="pmark lock" title="Locked">🔒</span>':'');}
const w=()=>C.sectionWord||'section', W=()=>w().charAt(0).toUpperCase()+w().slice(1), ws=()=>w()+'s', Ws=()=>W()+'s';
const required=()=>Math.ceil(C.passMark/100*C.questionsPerQuiz-1e-9);

/* ---------------- panel blocks ---------------- */
function canTake(id){const q=P.quiz[id];return review||(q&&(q.attempts||q.passed))||(P.time[id]||0)>=C.minReadSeconds;}
function quizButtonText(id){const q=P.quiz[id];if(q&&q.passed)return 'Retake the quiz (optional)';if(canTake(id))return q&&q.attempts?'Try the quiz again':`Take the ${w()} quiz`;
  const left=Math.max(0,C.minReadSeconds-(P.time[id]||0));return `Quiz opens after ${fmtTime(left)} more reading`;}
function panelBlock(t){
  if(!t||!t.quiz||!t.quiz.length)return '';
  const q=P.quiz[t.id]||{},n=Math.min(C.questionsPerQuiz,t.quiz.length),need=Math.ceil(C.passMark/100*n-1e-9);
  const i=App.topics.indexOf(t),next=App.topics[i+1];
  let st;
  if(q.passed)st=`<p><b>Passed.</b> Best score ${q.best} of ${n}${q.attempts>1?`, after ${q.attempts} attempts`:''}.${next?` The next ${w()} is open.`:''}</p>`;
  else if(q.attempts)st=`<p>Best score so far: ${q.best} of ${n}. You need ${need} of ${n} (${C.passMark}%) to pass${next&&C.lockSections?` and open the next ${w()}`:''}. Re-read the ${w()}, then try again; the questions are reshuffled each time.</p>`;
  else st=`<p>${n} multiple-choice questions on this ${w()}. You need ${need} of ${n} (${C.passMark}%) to pass${next&&C.lockSections?` and open the next ${w()}`:''}.</p>`;
  return `<div class="box quizbox${q.passed?' done':''}"><b class="t">${W()} quiz</b>${st}
    <p class="small">Time spent on this ${w()}: <span data-ptime="${t.id}">${fmtTime(P.time[t.id])}</span></p>
    <button class="btn ${q.passed?'':'primary'}" data-quiz="${t.id}" ${canTake(t.id)?'':'disabled'}>${quizButtonText(t.id)}</button></div>`;
}
function lockedBody(t){const i=App.topics.indexOf(t),prev=App.topics[firstOpenIndex()];
  return `<p class="one">${t.one||''}</p><div class="box lockbox"><b class="t">Locked</b><p>This ${w()} opens when you pass the quiz for <a href="#" data-go="${prev.id}">${esc(label(prev))}: ${esc(prev.title)}</a>. ${Ws()} open one at a time, in order, so that each builds on the last.</p></div>`;}
function statsLine(){
  if(!online())return '';
  if(!stats)return '<p class="small" data-pstats>Visitor count loading…</p>';
  return `<p class="small" data-pstats>This unit has had ${Number(stats.visits||0).toLocaleString()} visits from ${Number(stats.visitors||0).toLocaleString()} visitors${stats.students?`, and ${Number(stats.students).toLocaleString()} students have registered`:''}.</p>`;}
function bind(root){
  root.querySelectorAll('[data-quiz]').forEach(b=>b.onclick=()=>openQuiz(b.dataset.quiz));
  root.querySelectorAll('.lockbox [data-go]').forEach(a=>a.onclick=e=>{e.preventDefault();App.goTo(a.dataset.go);});
}

/* ---------------- quiz ---------------- */
function openQuiz(id){
  const t=App.T[id];if(!t||!t.quiz)return;if(!canTake(id))return;
  const n=Math.min(C.questionsPerQuiz,t.quiz.length);
  const items=shuffle(t.quiz).slice(0,n).map(q=>{const order=shuffle(q.options.map((o,k)=>k));return {q:q.q,options:order.map(k=>q.options[k]),answer:order.indexOf(q.answer),explain:q.explain};});
  quiz={id,items,started:Date.now(),answers:new Array(n).fill(-1),done:false};
  renderQuiz();$('quizModal').classList.add('open');
}
function renderQuiz(){
  const t=App.T[quiz.id],need=Math.ceil(C.passMark/100*quiz.items.length-1e-9);
  $('quizTitle').textContent=`Quiz: ${label(t)}`;
  let h=`<p class="intro"><b>${esc(t.title)}</b><br>Answer all ${quiz.items.length} questions, then submit. You need ${need} correct answers to pass.</p><ol class="quizlist">`;
  quiz.items.forEach((it,i)=>{
    h+=`<li class="qitem"><p>${it.q}</p>${it.options.map((o,k)=>{
      let cls='';if(quiz.done){if(k===it.answer)cls='right';else if(k===quiz.answers[i])cls='wrong';}
      return `<label class="qchoice ${cls}"><input type="radio" name="q${i}" value="${k}" ${quiz.answers[i]===k?'checked':''} ${quiz.done?'disabled':''}> <span>${String.fromCharCode(97+k)}) ${o}</span></label>`;}).join('')}
      ${quiz.done?`<p class="qexp">${quiz.answers[i]===it.answer?'<b>Correct.</b>':`<b>Incorrect.</b> The answer is (${String.fromCharCode(97+it.answer)}).`} ${it.explain}</p>`:''}</li>`;});
  h+='</ol>';
  if(!quiz.done)h+=`<p><button class="btn primary" id="quizSubmit" ${quiz.answers.includes(-1)?'disabled':''}>Submit answers</button> <span class="small" id="quizLeft">${quiz.answers.filter(a=>a<0).length} unanswered</span></p>`;
  else{const i=App.topics.findIndex(x=>x.id===quiz.id),next=App.topics[i+1];
    h=`<div class="box ${quiz.passed?'quizpass':'lockbox'}"><b class="t">${quiz.passed?'Passed':'Not yet passed'}</b><p>You scored <b>${quiz.score} of ${quiz.items.length}</b> (${Math.round(quiz.score/quiz.items.length*100)}%). ${quiz.passed?(next?`${esc(label(next))} is now open.`:'You have completed every section of this unit.'):`You need ${need} of ${quiz.items.length}. Review the explanations below and the ${w()} notes, then try again.`}</p>
      <p>${quiz.passed&&next?`<button class="btn primary" id="quizNext">Continue to ${esc(label(next))}</button> `:''}${quiz.passed?'':'<button class="btn primary" id="quizRetry">Try again with new questions</button> '}<button class="btn" id="quizClose">Back to the ${w()}</button></p></div>`+h;}
  $('quizBody').innerHTML=h;$('quizBody').scrollTop=0;
  if(!quiz.done){
    $('quizBody').querySelectorAll('input[type=radio]').forEach(r=>r.onchange=()=>{const i=+r.name.slice(1);quiz.answers[i]=+r.value;
      $('quizSubmit').disabled=quiz.answers.includes(-1);$('quizLeft').textContent=`${quiz.answers.filter(a=>a<0).length} unanswered`;});
    $('quizSubmit').onclick=submitQuiz;
  } else {
    const close=()=>{$('quizModal').classList.remove('open');quiz=null;App.renderPanel();};
    $('quizClose').onclick=close;
    if($('quizRetry'))$('quizRetry').onclick=()=>openQuiz(quiz.id);
    if($('quizNext'))$('quizNext').onclick=()=>{const i=App.topics.findIndex(x=>x.id===quiz.id);const next=App.topics[i+1];close();if(next)App.goTo(next.id);};
  }
}
function submitQuiz(){
  const n=quiz.items.length,score=quiz.items.reduce((s,it,i)=>s+(quiz.answers[i]===it.answer?1:0),0);
  const pass=score/n*100>=C.passMark-1e-9,secs=Math.round((Date.now()-quiz.started)/1000);
  const q=P.quiz[quiz.id]||{attempts:0,best:0,passed:false};
  q.attempts=(q.attempts||0)+1;q.best=Math.max(q.best||0,score);q.last=score;q.lastAt=new Date().toISOString();
  if(pass&&!q.passed){q.passed=true;q.passedAt=q.lastAt;}
  P.quiz[quiz.id]=q;save();
  const t=App.T[quiz.id];
  queue({type:'quiz',topicId:quiz.id,label:label(t),title:t.title,score,total:n,percent:Math.round(score/n*100),passed:pass,attempt:q.attempts,seconds:secs});flushTime();flush();
  quiz.done=true;quiz.score=score;quiz.passed=pass;renderQuiz();
}

/* ---------------- progress view ---------------- */
function openProgress(){
  const rows=App.topics.map(t=>{const q=P.quiz[t.id]||{},n=Math.min(C.questionsPerQuiz,(t.quiz||[]).length);const s=status(t.id);
    return `<tr><td>${esc(label(t))}</td><td>${esc(t.title)}</td><td>${fmtTime(P.time[t.id])}</td><td>${q.attempts||0}</td><td>${q.attempts?`${q.best} / ${n}`:'–'}</td><td class="st-${s}">${{passed:'Passed',locked:'Locked',attempted:'Not yet passed',open:'Open'}[s]}</td></tr>`;}).join('');
  const done=App.topics.filter(t=>passed(t.id)).length,total=Object.values(P.time).reduce((a,b)=>a+b,0);
  $('progressBody').innerHTML=`${review?'<div class="box lockbox"><b class="t">Review mode</b><p>All ${ws()} are open and nothing is recorded.</p></div>':''}
    <p class="intro"><b>${esc(student?student.name:'Guest')}</b>${student?` · Enrolment no. ${esc(student.enrol)}`:''}<br>${esc(C.unitName)}</p>
    <div class="pgsum"><div><b>${done} / ${App.topics.length}</b><span>quizzes passed</span></div><div><b>${fmtTime(total)}</b><span>active study time</span></div></div>
    <div class="pbar big"><i style="width:${100*done/App.topics.length}%"></i></div>
    <div class="tw"><table class="t"><tr><th>${W()}</th><th>Title</th><th>Time</th><th>Attempts</th><th>Best</th><th>Status</th></tr>${rows}</table></div>
    <p class="small">Time is counted only while this page is open and in use, and the ${w()} is shown in Brief or In-depth view. It pauses after ${Math.round(C.idleSeconds)} seconds without activity.</p>
    <p class="small">${online()?'Your name, enrolment number, study time and quiz results are sent to your course teacher.':'This site is not yet connected to a results sheet, so your progress is saved on this device only.'}</p>
    ${statsLine()}
    ${student?'<p><button class="btn" id="pgSwitch">Not you? Change student</button></p>':''}`;
  if($('pgSwitch'))$('pgSwitch').onclick=()=>{$('progressModal').classList.remove('open');askStudent(true);};
  $('progressModal').classList.add('open');
}

/* ---------------- sign-in ---------------- */
function askStudent(canCancel){
  return new Promise(res=>{
    $('stuName').value=student?student.name:'';$('stuEnrol').value=student?student.enrol:'';$('stuErr').textContent='';
    $('stuCancel').hidden=!canCancel;$('stuUnit').textContent=C.unitName;
    $('stuNote').textContent=online()?`Your name, enrolment number, time spent on each ${w()} and quiz results will be shared with your course teacher.`:'Your progress will be saved on this device.';
    $('studentModal').classList.add('open');setTimeout(()=>$('stuName').focus(),50);
    $('stuCancel').onclick=()=>{$('studentModal').classList.remove('open');res(false);};
    $('stuForm').onsubmit=e=>{e.preventDefault();
      const name=$('stuName').value.trim().replace(/\s+/g,' '),enrol=$('stuEnrol').value.trim().toUpperCase().replace(/\s+/g,'');
      if(name.length<2){$('stuErr').textContent='Please enter your full name.';return;}
      if(!/^[A-Z0-9\/\-]{3,30}$/.test(enrol)){$('stuErr').textContent='Please enter your enrolment number (letters and digits only).';return;}
      if(student)flushTime();
      student={name,enrol};LS.set('nlpp-student',student);loadProgress();
      queue({type:'register'});flush();
      $('studentModal').classList.remove('open');updateChip();App.renderPanel();res(true);};
  });
}
function updateChip(){const c=$('studentChip');if(!c)return;c.querySelector('.long').textContent=review?'Review mode':(student?student.name.split(' ')[0]:'Sign in');}

/* ---------------- timing loop ---------------- */
function activeTopic(){if(quiz&&!quiz.done&&$('quizModal').classList.contains('open'))return quiz.id;if(!App.focusId||App.level<1)return null;if(document.querySelector('.modal.open:not(#quizModal)'))return null;return App.focusId;}
function tick(){
  ticks++;
  const vis=document.visibilityState==='visible'&&(document.hasFocus?document.hasFocus():true);
  const id=activeTopic();
  if(!review&&student&&vis&&id&&!isLocked(id)&&Date.now()-lastAct<C.idleSeconds*1000){
    P.time[id]=(P.time[id]||0)+1;pending[id]=(pending[id]||0)+1;
    document.querySelectorAll(`[data-ptime="${id}"]`).forEach(el=>el.textContent=fmtTime(P.time[id]));
    const b=document.querySelector(`[data-quiz="${id}"]`);if(b){const ok=canTake(id);if(b.disabled===ok){b.disabled=!ok;}b.textContent=quizButtonText(id);}
  }
  if(ticks%5===0)save();
  if(ticks%30===0){flushTime();flush();}
}
['pointerdown','keydown','wheel','touchstart','scroll','mousemove'].forEach(ev=>window.addEventListener(ev,()=>{lastAct=Date.now();},{passive:true,capture:true}));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){flushTime();flush(true);}else lastAct=Date.now();});
window.addEventListener('pagehide',()=>{flushTime();flush(true);});

/* ---------------- visitor statistics ---------------- */
function loadStats(){if(!online())return;
  fetch(C.endpoint+(C.endpoint.includes('?')?'&':'?')+'action=stats&unit='+encodeURIComponent(C.unitId),{cache:'no-store'})
    .then(r=>r.json()).then(s=>{stats=s;document.querySelectorAll('[data-pstats]').forEach(el=>el.outerHTML=statsLine());}).catch(()=>{});}

/* ---------------- start ---------------- */
async function init(app,cfg){
  App=app;C=Object.assign({},DEFAULTS,cfg||{});
  const url=new URLSearchParams(location.search);
  if(url.has('review')&&C.reviewKey&&url.get('review')===C.reviewKey)sessionStorage.setItem('nlpp-review-'+C.unitId,'1');
  review=sessionStorage.getItem('nlpp-review-'+C.unitId)==='1';
  student=LS.get('nlpp-student',null);loadProgress();
  $('studentChip').onclick=openProgress;
  document.querySelectorAll('#progressModal [data-close],#quizModal [data-close]').forEach(b=>b.onclick=()=>{b.closest('.modal').classList.remove('open');if(quiz){quiz=null;App.renderPanel();}});
  updateChip();
  if(!review){
    const firstKey='nlpp-visited-'+C.unitId,first=!LS.get(firstKey,false);LS.set(firstKey,true);
    if(!student&&C.requireStudentDetails)await askStudent(false);
    queue({type:'visit',first});flush();
  }
  loadStats();
  setInterval(tick,1000);
}
window.Progress={init,isLocked,status,marker,panelBlock,lockedBody,statsLine,bind,label,openProgress,isReview:()=>review};
})();
