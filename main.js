import { Capacitor, registerPlugin } from '@capacitor/core';
import './style.css';

const Native = registerPlugin('TempoNative');
const $ = id => document.getElementById(id);
const days = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
const todayKey = () => new Date().toISOString().slice(0,10);
const seedActivities = () => {
  const list=[];
  const add=(day,name,start,end,category)=>list.push({id:`s${day}-${start.replace(':','')}`,name,start,end,day,category,status:'planned',timer:false,reminder:true});
  for(let d=1;d<=6;d++){
    add(d,'Réveil','04:30','05:00','Personnel');
    add(d,'Prière','05:00','06:00','Personnel');
    add(d,'Messe','06:30','07:10','Personnel');
    add(d,'Cours (matin)','07:45','12:00','Cours & révisions');
    add(d,'Cours (après-midi)','15:00','18:00','Cours & révisions');
    add(d,'Coucher','23:30','23:45','Repos');
  }
  for(const d of [1,4]) add(d,'Prière du soir','22:00','23:00','Personnel');
  add(0,'Réveil et toilette','06:00','07:30','Personnel');
  add(0,'Départ pour Yaouré','07:30','08:00','Personnel');
  add(0,'Coucher','23:30','23:45','Repos');
  return list;
};
const defaultData = () => ({
  activities: seedActivities(),
  projects: [],
  learning: [
    {id:'en',name:'Anglais',active:true,progress:0,category:'Anglais'},
    {id:'html',name:'HTML / CSS / JavaScript',active:true,progress:0,category:'Informatique'},
    {id:'premiere',name:'Adobe Premiere Pro',active:true,progress:0,category:'Informatique'},
    {id:'trading',name:'Trading',active:true,progress:0,category:'Formation'}
  ],
  habits: [{id:'h1',name:'Lecture / apprentissage',checks:{}},{id:'h2',name:'Sport ou mouvement',checks:{}},{id:'h3',name:'Prière / temps personnel',checks:{}}],
  settings:{wake:'04:30',evening:'21:00',reminders:true,calendar:false,weights:[40,30,20,10]},
  sessions:[], scores:{}
});
let data;
try { data = {...defaultData(), ...JSON.parse(localStorage.getItem('tempo-data')||'{}')}; } catch { data=defaultData(); }
const save=()=>localStorage.setItem('tempo-data',JSON.stringify(data));
const id=()=>Math.random().toString(36).slice(2,10);
const todayActivities=()=>data.activities.filter(a=>a.day===new Date().getDay()).sort((a,b)=>a.start.localeCompare(b.start));
const toMin=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const fmtDuration=s=>{s=Math.max(0,Math.floor(s));return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let timer={activityId:null,start:null,elapsed:0,paused:false,interval:null};
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2600)}
function openDialog(d){d.showModal()}
function closeDialogs(){document.querySelectorAll('dialog[open]').forEach(d=>d.close())}
document.querySelectorAll('.close-dialog').forEach(b=>b.onclick=closeDialogs);

function renderClock(){
 const now=new Date();$('clock').innerHTML=now.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+'<span>:'+String(now.getSeconds()).padStart(2,'0')+'</span>';
 $('todayDate').textContent=now.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
 const mins=now.getHours()*60+now.getMinutes();const acts=todayActivities();
 const current=acts.find(a=>mins>=toMin(a.start)&&mins<toMin(a.end));
 const next=acts.find(a=>toMin(a.start)>mins);
 $('currentActivity').textContent=current?`En cours : ${current.name}`:'Aucune activité en cours';
 $('nextActivity').textContent=next?`${next.start} · ${next.name}`:'Plus d’activité prévue';
 if(next){let secs=Math.max(0,(toMin(next.start)-mins)*60-now.getSeconds());$('countdown').textContent=fmtDuration(secs)}else $('countdown').textContent='--:--:--';
 if(current && current.timer && !timer.activityId && !timer.paused && !data.sessions.some(s=>s.activityId===current.id&&s.date===todayKey())) startTimer(current.id,true);
 renderTodayTimeline();
}
function renderTodayTimeline(){
 const acts=todayActivities();const now=new Date();const mins=now.getHours()*60+now.getMinutes();
 $('todayTimeline').innerHTML=acts.length?acts.map(a=>`<div class="timeline-item"><div class="timeline-time">${a.start}<small>${a.end}</small></div><div class="timeline-info"><b><i class="status-dot status-${a.status==='done'?'done':a.status==='doing'?'doing':a.status==='missed'?'missed':''}"></i>${esc(a.name)}</b><small>${esc(a.category)} · ${a.status==='done'?'Fait':a.status==='missed'?'Manqué':a.status==='doing'?'En cours':'À faire'}</small></div><div class="item-actions"><button class="mini-btn" data-timer="${a.id}">▶</button></div></div>`).join(''):'<div class="panel"><p style="color:var(--muted);font-size:13px">Ton planning est vide. Ajoute une activité pour commencer.</p></div>';
 document.querySelectorAll('[data-timer]').forEach(b=>b.onclick=()=>startTimer(b.dataset.timer));
 $('todayHabits').innerHTML=data.habits.map(h=>`<div class="habit-row"><label><input type="checkbox" data-habit="${h.id}" ${h.checks[todayKey()]?'checked':''}>${esc(h.name)}</label><span class="streak">🔥 ${streak(h)} j</span></div>`).join('');
 document.querySelectorAll('[data-habit]').forEach(c=>c.onchange=()=>{const h=data.habits.find(x=>x.id===c.dataset.habit);h.checks[todayKey()]=c.checked;save();renderAll()});
}
function streak(h){let n=0,d=new Date();while(true){let k=d.toISOString().slice(0,10);if(!h.checks[k])break;n++;d.setDate(d.getDate()-1)}return n}
function renderPlanning(){
 $('planningList').innerHTML=data.activities.filter(a=>a.day===Number($('dayFilter').value)).sort((a,b)=>a.start.localeCompare(b.start)).map(a=>`<div class="timeline-item"><div class="timeline-time">${a.start}<small>${a.end}</small></div><div class="timeline-info"><b>${esc(a.name)}</b><small>${esc(a.category)} · ${a.status}</small></div><div class="item-actions"><button class="mini-btn" data-edit="${a.id}">Modifier</button></div></div>`).join('')||'<div class="panel"><p style="color:var(--muted)">Aucune activité pour ce jour.</p></div>';
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editActivity(b.dataset.edit));
}
function renderProjects(){
 $('projectsList').innerHTML=data.projects.map(p=>`<div class="data-card"><h3>${esc(p.name)}</h3><p>${esc(p.status)} · Échéance : ${p.deadline||'Non définie'}</p><div class="card-meta"><span>Progression</span><b>${p.progress}%</b></div><div class="progress"><i style="width:${p.progress}%"></i></div><div class="card-actions"><button class="mini-btn" data-project-edit="${p.id}">Modifier</button><button class="mini-btn" data-project-delete="${p.id}">Supprimer</button></div></div>`).join('')||'<div class="panel"><p style="color:var(--muted)">Aucun projet pour le moment.</p></div>';
 document.querySelectorAll('[data-project-edit]').forEach(b=>b.onclick=()=>editProject(b.dataset.projectEdit));
 document.querySelectorAll('[data-project-delete]').forEach(b=>b.onclick=()=>{data.projects=data.projects.filter(p=>p.id!==b.dataset.projectDelete);save();renderAll()});
}
function renderLearning(){
 $('learningList').innerHTML=data.learning.map(l=>`<div class="data-card"><div class="toggle-row" style="padding-top:0"><div><h3>${esc(l.name)}</h3><small>${l.active?'Parcours activé':'Parcours en pause'}</small></div><input type="checkbox" data-learn-active="${l.id}" ${l.active?'checked':''}></div><div class="card-meta"><span>Progression</span><b>${l.progress}%</b></div><input type="range" min="0" max="100" value="${l.progress}" data-learn-progress="${l.id}" style="width:100%;accent-color:var(--accent2)"><button class="mini-btn" style="width:100%;margin-top:12px" data-insert="${l.id}">＋ Insérer au planning</button></div>`).join('');
 document.querySelectorAll('[data-learn-active]').forEach(c=>c.onchange=()=>{data.learning.find(l=>l.id===c.dataset.learnActive).active=c.checked;save();renderLearning()});
 document.querySelectorAll('[data-learn-progress]').forEach(c=>c.oninput=()=>{const l=data.learning.find(l=>l.id===c.dataset.learnProgress);l.progress=Number(c.value);save();c.previousElementSibling.querySelector('b').textContent=l.progress+'%'});
 document.querySelectorAll('[data-insert]').forEach(b=>b.onclick=()=>{const l=data.learning.find(x=>x.id===b.dataset.insert);$('activityName').value=l.name;$('activityCategory').value=l.category;$('activityDay').value=String(new Date().getDay());openDialog($('activityDialog'))});
}
function score(){
 const acts=todayActivities();const completed=acts.filter(a=>a.status==='done').length;const punctual=acts.length?completed/acts.length*100:0;
 const target=acts.reduce((s,a)=>s+(toMin(a.end)-toMin(a.start))*60,0);const worked=data.sessions.filter(s=>s.date===todayKey()).reduce((s,x)=>s+x.seconds,0);const work=target?Math.min(100,worked/target*100):0;
 const habits=data.habits.length?data.habits.filter(h=>h.checks[todayKey()]).length/data.habits.length*100:0;
 const projects=data.projects.length?data.projects.reduce((s,p)=>s+p.progress,0)/data.projects.length:0;
 const w=data.settings.weights;return Math.round((punctual*w[0]+work*w[1]+habits*w[2]+projects*w[3])/100);
}
function renderBilan(){
 const sc=score();$('todayScore').innerHTML=sc+'<span>/100</span>';$('scoreBar').style.width=sc+'%';$('bilanScore').textContent=sc+'/100';$('bilanScoreBar').style.width=sc+'%';
 const worked=data.sessions.filter(s=>s.date===todayKey()).reduce((s,x)=>s+x.seconds,0);$('workTime').innerHTML=Math.round(worked/60)+'<span> min</span>';
 $('scoreExplanation').textContent='Ponctualité, temps de travail réel, habitudes et progression des projets contribuent à ce score.';
 const hist=[];for(let i=6;i>=0;i--){let d=new Date();d.setDate(d.getDate()-i);let k=d.toISOString().slice(0,10);hist.push({k,score:data.scores[k]??(k===todayKey()?sc:0)})}
 $('scoreChart').innerHTML=hist.map(x=>`<div class="chart-col"><b>${x.score}</b><div class="chart-bar" style="height:${Math.max(3,x.score)}%"></div><small>${new Date(x.k+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short'})}</small></div>`).join('');
 $('habitManager').innerHTML=data.habits.map(h=>`<div class="habit-row" style="padding:9px 0"><span>${esc(h.name)} · 🔥 ${streak(h)} j</span><button class="mini-btn" data-habit-delete="${h.id}">Retirer</button></div>`).join('');
 document.querySelectorAll('[data-habit-delete]').forEach(b=>b.onclick=()=>{data.habits=data.habits.filter(h=>h.id!==b.dataset.habitDelete);save();renderAll()});
}
function renderAll(){renderClock();renderPlanning();renderProjects();renderLearning();renderBilan()}
function editActivity(aid){const a=data.activities.find(x=>x.id===aid);if(!a)return;$('activityDialogTitle').textContent='Modifier l’activité';$('activityId').value=a.id;$('activityName').value=a.name;$('activityStart').value=a.start;$('activityEnd').value=a.end;$('activityDay').value=a.day;$('activityCategory').value=a.category;$('activityStatus').value=a.status;$('activityTimer').checked=a.timer;$('activityReminder').checked=a.reminder;$('deleteActivityBtn').hidden=false;openDialog($('activityDialog'))}
$('activityForm').onsubmit=async e=>{e.preventDefault();const a={id:$('activityId').value||id(),name:$('activityName').value,start:$('activityStart').value,end:$('activityEnd').value,day:Number($('activityDay').value),category:$('activityCategory').value,status:$('activityStatus').value,timer:$('activityTimer').checked,reminder:$('activityReminder').checked};if(toMin(a.end)<=toMin(a.start)){toast('L’heure de fin doit être après le début.');return}const i=data.activities.findIndex(x=>x.id===a.id);if(i>=0)data.activities[i]=a;else data.activities.push(a);save();closeDialogs();renderAll();await syncNative(a);toast('Activité enregistrée')};
$('deleteActivityBtn').onclick=()=>{data.activities=data.activities.filter(a=>a.id!==$('activityId').value);save();closeDialogs();renderAll()};
async function scheduleActivity(a){
 const now=Date.now(),[h,m]=a.start.split(':').map(Number);
 const d=new Date();d.setDate(d.getDate()+(a.day-d.getDay()+7)%7);d.setHours(h,m,0,0);
 const st=d.getTime(),en=st+(toMin(a.end)-toMin(a.start))*60000;
 const items=[[a.id,st-600000,a.name,'Ton activité commence dans 10 minutes.'],
  [a.id+':s',st,'C’est l’heure : '+a.name,'As-tu commencé ? Lance ton chrono.'],
  [a.id+':e',en,a.name+' : terminé ?','L’heure de fin est arrivée. Marque l’activité comme faite.']];
 for(const [aid,at,title,body] of items){
  const t=at<=now?at+7*86400000:at;
  await Native.scheduleAlarm({id:aid,title,at:t,body});
 }
}
async function syncNative(a){if(!Capacitor.isNativePlatform()||!data.settings.reminders)return;if(a.reminder){try{await scheduleActivity(a)}catch{}}if(data.settings.calendar){const date=new Date();date.setDate(date.getDate()+(a.day-date.getDay()+7)%7);const [h,m]=a.start.split(':').map(Number);date.setHours(h,m,0,0);if(date<=new Date())date.setDate(date.getDate()+7);Native.addCalendarEvent({title:a.name,start:date.getTime(),end:date.getTime()+(toMin(a.end)-toMin(a.start))*60000,description:a.category}).catch(()=>{})}}
$('addActivityBtn').onclick=()=>{resetActivity();openDialog($('activityDialog'))};
function resetActivity(){$('activityDialogTitle').textContent='Nouvelle activité';$('activityForm').reset();$('activityId').value='';$('activityDay').value=$('dayFilter').value;$('deleteActivityBtn').hidden=true}
$('addProjectBtn').onclick=()=>{ $('projectForm').reset();$('projectId').value='';$('projectProgressValue').textContent='0 %';openDialog($('projectDialog'))};
$('projectProgress').oninput=()=>$('projectProgressValue').textContent=$('projectProgress').value+' %';
$('projectForm').onsubmit=e=>{e.preventDefault();const p={id:$('projectId').value||id(),name:$('projectName').value,deadline:$('projectDeadline').value,status:$('projectStatus').value,progress:Number($('projectProgress').value)};const i=data.projects.findIndex(x=>x.id===p.id);if(i>=0)data.projects[i]=p;else data.projects.push(p);save();closeDialogs();renderAll()};
function editProject(pid){const p=data.projects.find(x=>x.id===pid);$('projectId').value=p.id;$('projectName').value=p.name;$('projectDeadline').value=p.deadline;$('projectStatus').value=p.status;$('projectProgress').value=p.progress;$('projectProgressValue').textContent=p.progress+' %';openDialog($('projectDialog'))}
$('addHabitBtn').onclick=()=>{const name=prompt('Nom de cette habitude ?');if(name?.trim()){data.habits.push({id:id(),name:name.trim(),checks:{}});save();renderAll()}};
$('dayFilter').innerHTML=days.map((d,i)=>`<option value="${i}">${d}</option>`).join('');$('activityDay').innerHTML=$('dayFilter').innerHTML;$('dayFilter').value=String(new Date().getDay());$('dayFilter').onchange=renderPlanning;
$('settingsBtn').onclick=()=>{const s=data.settings;$('wakeTime').value=s.wake;$('eveningTime').value=s.evening;$('remindersEnabled').checked=s.reminders;$('calendarEnabled').checked=s.calendar;[$('weightTime'),$('weightWork'),$('weightHabits'),$('weightProjects')].forEach((x,i)=>x.value=s.weights[i]);openDialog($('settingsDialog'))};
$('settingsForm').onsubmit=e=>{e.preventDefault();const w=[$('weightTime'),$('weightWork'),$('weightHabits'),$('weightProjects')].map(x=>Number(x.value));if(w.reduce((a,b)=>a+b,0)!==100){toast('Les pondérations doivent totaliser 100 %.');return}data.settings={wake:$('wakeTime').value,evening:$('eveningTime').value,reminders:$('remindersEnabled').checked,calendar:$('calendarEnabled').checked,weights:w};save();if(data.settings.reminders&&'Notification'in window&&Notification.permission==='default'&&!Capacitor.isNativePlatform())Notification.requestPermission();closeDialogs();toast('Paramètres enregistrés')};
$('nativePermissionsBtn').onclick=async()=>{if(!Capacitor.isNativePlatform()){toast('Installe la version Android pour les permissions système.');return}try{const r=await Native.requestPermissions();toast(r.message||'Permissions vérifiées')}catch(e){toast('Vérifie les autorisations dans les paramètres Android.')}};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>showView(b.dataset.view));
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>showView(b.dataset.go));
function showView(v){document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id==='view-'+v));document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.view===v));renderAll();window.scrollTo(0,0)}
function startTimer(aid,auto=false){const a=data.activities.find(x=>x.id===aid);if(!a)return;if(timer.interval)clearInterval(timer.interval);timer={activityId:aid,start:Date.now(),elapsed:0,paused:false,interval:null};a.status='doing';$('timerTitle').textContent=a.name;openDialog($('timerDialog'));updateTimer();timer.interval=setInterval(updateTimer,1000);if(!auto)toast('Chronomètre démarré')}
function updateTimer(){if(!timer.activityId)return;const s=timer.elapsed+(timer.paused?0:Math.floor((Date.now()-timer.start)/1000));$('timerDisplay').textContent=fmtDuration(s);if(timer.activityId){const a=data.activities.find(x=>x.id===timer.activityId);if(a&&Date.now()>=new Date().setHours(...a.end.split(':').map(Number),0,0)){if(!timer.paused)finishTimer(true)}}}
$('pauseTimer').onclick=()=>{if(!timer.activityId||timer.paused)return;timer.elapsed+=Math.floor((Date.now()-timer.start)/1000);timer.paused=true;clearInterval(timer.interval);toast('Chronomètre en pause')};
$('resumeTimer').onclick=()=>{if(!timer.activityId||!timer.paused)return;timer.start=Date.now();timer.paused=false;timer.interval=setInterval(updateTimer,1000)};
$('plusFive').onclick=()=>{if(timer.activityId){timer.elapsed+=300;updateTimer()}};
$('stopTimer').onclick=()=>finishTimer(false);
function finishTimer(auto){if(!timer.activityId)return;const s=timer.elapsed+(timer.paused?0:Math.floor((Date.now()-timer.start)/1000));const a=data.activities.find(x=>x.id===timer.activityId);data.sessions.push({id:id(),activityId:timer.activityId,seconds:s,date:todayKey()});if(a&&auto)a.status='done';clearInterval(timer.interval);timer={activityId:null,start:null,elapsed:0,paused:false,interval:null};save();closeDialogs();renderAll();if(auto){if('vibrate'in navigator)navigator.vibrate([300,150,300]);toast('Activité terminée !')}else toast('Session enregistrée : '+Math.round(s/60)+' min')}
function reminders(){if(!data.settings.reminders)return;const now=new Date();todayActivities().forEach(a=>{if(!a.reminder)return;const [h,m]=a.start.split(':').map(Number);const t=new Date();t.setHours(h,m,0,0);t.setMinutes(t.getMinutes()-10);if(now>=t&&now<t.getTime()+60000&&Notification.permission==='granted'){new Notification('Tempo · Dans 10 minutes',{body:a.name})}})}
async function scheduleAll(){
 if(!data.settings.reminders)return;
 for(const a of data.activities.filter(x=>x.reminder)){
  try{await scheduleActivity(a)}catch{break}
 }
}
async function init(){if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});if('Notification'in window&&Notification.permission==='default'&&data.settings.reminders){/* permission demandée après action utilisateur */}renderAll();setInterval(()=>{renderClock();reminders()},1000);if(Capacitor.isNativePlatform()){try{await Native.requestPermissions()}catch{}await scheduleAll()}}
init();