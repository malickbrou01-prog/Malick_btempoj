import { Capacitor, registerPlugin } from '@capacitor/core';
import './style.css';
import { initAnimations, transition, countUp, stagger } from './animations.js';

const Native = registerPlugin('TempoNative');
const $ = id => document.getElementById(id);
const days = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
const todayKey = () => dk(new Date());
const P=x=>x.split(';').map(y=>{const [t,n]=y.split('|'),[a,b]=t.split('-').map(z=>z.includes(':')?z:z+':00');return[a,b,n]});
const catOf=n=>/Anglais/.test(n)?'Anglais':/Informatique/.test(n)?'Informatique':/Sport/.test(n)?'Sport':/Finance|Agronomie|Éloquence/.test(n)?'Formation':/^Cours( \(|$)|Révision/.test(n)?'Cours & révisions':/Prière|Messe|FRAT|Yaoré|Cours que/.test(n)?'Personnel':'Repos';
const HEAD='04:30-05|Réveil;05-06|Prière du matin;06-06:30|Toilette;06:30-07:10|Messe;';
const TAIL=';23-23:30|Préparation coucher;23:30-23:59|Coucher';
const NS='07:10-07:45|Petit-déjeuner / trajet;07:45-12|Cours;12-13|Repas / repos;13-14|Anglais;14-15|';
const LS='07:10-08|Petit-déjeuner / trajet;08-14|Cours (sans pause);14-15|Repas / repos;';
const W='Informatique – Web / HTML',PP='Informatique – Photoshop & Premiere Pro',F='Finance & trading',AG='Agronomie (parcelle, actualité agricole)',EL='Éloquence & social',R='20-21|Révision des cours du jour;21-22|Dîner;',DT='22-23|Détente / préparer demain',PS='22-23|Prière du soir';
const NORM={1:[W,'18-19|Sport;19-20|FRAT;'+R+PS],2:[W,'18-19|Sport;19-20|Révision des cours du jour;20-21|'+PP+';21-22|Dîner;'+DT],3:[F,'18-19|Sport;19-20|Révision des cours du jour;20-21|'+W+';21-22|Dîner;'+DT],4:[W,'18-19|Sport;19-20|Révision des cours du jour;20-21|'+AG+';21-22|Dîner;'+PS],5:[PP,'18-19|Sport;19-20|Révision des cours du jour;20-21|'+EL+';21-22|Dîner;'+DT]};
const LEG={1:'15-16|Anglais;16-18|'+W+';18-19|Sport;19-20|FRAT;'+R+PS,2:'15-16|Anglais;16-17|'+W+';17-18|'+F+';18-19|Sport;19-20|Anglais;'+R+DT,3:'15-16|Anglais;16-18|'+W+';18-19|Sport;19-20|'+AG+';'+R+DT,4:'15-16|Anglais;16-17|'+PP+';17-18|'+F+';18-19|Sport;19-20|'+W+';'+R+PS,5:'15-16|Anglais;16-18|Informatique – projet perso;18-19|Sport;19-20|'+EL+';'+R+DT};
const FIX={6:HEAD+'07:10-08|Petit-déjeuner / trajet;08-12|Cours que je donne;12-13|Repas / repos;13-15|Anglais;15-17|Informatique – projet perso;17-18|Sport;18-19|'+F+';19-20|'+EL+';20-21|'+PP+';21-22|Dîner;22-23|Détente'+TAIL,0:'06-06:30|Réveil + toilette;06:30-07:10|Messe;07:10-07:30|Préparation / départ;07:30-12|Yaoré;12-14|Repas / repos;14-15|Anglais;15-17|Informatique – projet perso;17-18|'+AG+';18-19|'+EL+';19-20|Préparer la semaine;20-21|Libre;21-22|Dîner;22-23:30|Détente;23:30-23:59|Coucher'};
const seedActivities = () => {
  const list=[];
  const add=(day,type,txt)=>P(txt).forEach(([start,end,name])=>list.push({id:`${day}${type}${start.replace(':','')}`,name,start,end,day,type,category:catOf(name),status:'planned',timer:false,reminder:true}));
  for(let d=1;d<=5;d++){add(d,'N',HEAD+NS+NORM[d][0]+';15-18|Cours;'+NORM[d][1]+TAIL);add(d,'L',HEAD+LS+LEG[d]+TAIL)}
  add(6,'F',FIX[6]);add(0,'F',FIX[0]);
  return list;
};
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const nextDate=wd=>{const d=new Date();d.setDate(d.getDate()+(wd-d.getDay()+7)%7);return d};
const dayType=(wd,date)=>wd===0||wd===6?'F':(data.dayTypes[dk(date)]||data.lastType[wd]||'N');
const match=(a,date)=>!a.type||a.type===dayType(a.day,date);
const defaultData = () => ({
  activities: seedActivities(),dayTypes:{},lastType:{},
  projects: [],
  learning: [
    {id:'en',name:'Anglais',active:true,progress:0,category:'Anglais'},
    {id:'html',name:'HTML / CSS / JavaScript',active:true,progress:0,category:'Informatique'},
    {id:'premiere',name:'Adobe Premiere Pro',active:true,progress:0,category:'Informatique'},
    {id:'trading',name:'Trading',active:true,progress:0,category:'Formation'}
  ],
  habits: [{id:'h1',name:'Lecture / apprentissage',checks:{}},{id:'h2',name:'Sport ou mouvement',checks:{}},{id:'h3',name:'Prière / temps personnel',checks:{}}],
  settings:{lead:5,wake:'04:30',evening:'21:00',reminders:true,calendar:false,weights:[40,30,20,10]},
  sessions:[], scores:{}
});
let data;
try { data = {...defaultData(), ...JSON.parse(localStorage.getItem('tempo-data')||'{}')}; } catch { data=defaultData(); }
const save=()=>localStorage.setItem('tempo-data',JSON.stringify(data));
const id=()=>Math.random().toString(36).slice(2,10);
const todayActivities=()=>data.activities.filter(a=>a.day===new Date().getDay()&&match(a,new Date())).sort((a,b)=>a.start.localeCompare(b.start));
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
function streak(h){let n=0,d=new Date();while(true){let k=dk(d);if(!h.checks[k])break;n++;d.setDate(d.getDate()-1)}return n}
function renderPlanning(){
 $('planningList').innerHTML=data.activities.filter(a=>a.day===Number($('dayFilter').value)&&match(a,nextDate(Number($('dayFilter').value)))).sort((a,b)=>a.start.localeCompare(b.start)).map(a=>`<div class="timeline-item"><div class="timeline-time">${a.start}<small>${a.end}</small></div><div class="timeline-info"><b>${esc(a.name)}</b><small>${esc(a.category)} · ${a.status}</small></div><div class="item-actions"><button class="mini-btn" data-edit="${a.id}">Modifier</button></div></div>`).join('')||'<div class="panel"><p style="color:var(--muted)">Aucune activité pour ce jour.</p></div>';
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
 const hist=[];for(let i=6;i>=0;i--){let d=new Date();d.setDate(d.getDate()-i);let k=dk(d);hist.push({k,score:data.scores[k]??(k===todayKey()?sc:0)})}
 $('scoreChart').innerHTML=hist.map(x=>`<div class="chart-col"><b>${x.score}</b><div class="chart-bar" style="height:${Math.max(3,x.score)}%"></div><small>${new Date(x.k+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short'})}</small></div>`).join('');
 $('habitManager').innerHTML=data.habits.map(h=>`<div class="habit-row" style="padding:9px 0"><span>${esc(h.name)} · 🔥 ${streak(h)} j</span><button class="mini-btn" data-habit-delete="${h.id}">Retirer</button></div>`).join('');
 document.querySelectorAll('[data-habit-delete]').forEach(b=>b.onclick=()=>{data.habits=data.habits.filter(h=>h.id!==b.dataset.habitDelete);save();renderAll()});
}
function renderTypeBars(){
 const mk=(id,before,getWd)=>{let bar=$(id);if(!bar){bar=document.createElement('div');bar.id=id;bar.style.cssText='display:flex;gap:8px;margin:8px 0';bar.innerHTML=['N|Normale','L|Légère'].map(x=>{const [t,l]=x.split('|');return `<button type="button" data-t="${t}" style="flex:1;padding:10px;border-radius:12px;border:1px solid #888;background:transparent;color:inherit;font-weight:600">${l}</button>`}).join('');bar.onclick=e=>{const t=e.target.dataset&&e.target.dataset.t;if(t)setType(getWd(),t)};before.parentNode.insertBefore(bar,before)}
  const wd=getWd();bar.hidden=wd===0||wd===6;const cur=dayType(wd,nextDate(wd));bar.querySelectorAll('button').forEach(b=>{const on=b.dataset.t===cur;b.style.background=on?'#2f7d5b':'transparent';b.style.color=on?'#fff':'inherit'})};
 mk('typeBarToday',$('todayTimeline'),()=>new Date().getDay());
 mk('typeBarPlan',$('planningList'),()=>Number($('dayFilter').value));
}
async function setType(wd,t){
 const d=nextDate(wd);data.dayTypes[dk(d)]=t;data.lastType[wd]=t;save();renderAll();
 if(!Capacitor.isNativePlatform()||!data.settings.reminders)return;
 for(const a of data.activities.filter(x=>x.day===wd))for(const sfx of ['',':s',':e'])try{await Native.cancelAlarm({id:a.id+sfx})}catch{}
 for(const a of data.activities.filter(x=>x.day===wd&&x.reminder&&match(x,d)))try{await scheduleActivity(a)}catch{break}
 toast('Journée '+(t==='N'?'normale':'légère')+' enregistrée')
}
function renderAll(){renderClock();renderPlanning();renderProjects();renderLearning();renderBilan();renderTypeBars()}
function editActivity(aid){const a=data.activities.find(x=>x.id===aid);if(!a)return;$('activityDialogTitle').textContent='Modifier l’activité';$('activityId').value=a.id;$('activityName').value=a.name;$('activityStart').value=a.start;$('activityEnd').value=a.end;$('activityDay').value=a.day;$('activityCategory').value=a.category;$('activityStatus').value=a.status;$('activityTimer').checked=a.timer;$('activityReminder').checked=a.reminder;$('deleteActivityBtn').hidden=false;openDialog($('activityDialog'))}
$('activityForm').onsubmit=async e=>{e.preventDefault();const a={id:$('activityId').value||id(),name:$('activityName').value,start:$('activityStart').value,end:$('activityEnd').value,day:Number($('activityDay').value),category:$('activityCategory').value,status:$('activityStatus').value,timer:$('activityTimer').checked,reminder:$('activityReminder').checked};if(toMin(a.end)<=toMin(a.start)){toast('L’heure de fin doit être après le début.');return}const i=data.activities.findIndex(x=>x.id===a.id);if(i>=0)data.activities[i]=a;else data.activities.push(a);save();closeDialogs();renderAll();await syncNative(a);toast('Activité enregistrée')};
$('deleteActivityBtn').onclick=()=>{data.activities=data.activities.filter(a=>a.id!==$('activityId').value);save();closeDialogs();renderAll()};
async function scheduleActivity(a){
 const now=Date.now(),[h,m]=a.start.split(':').map(Number);
 const d=new Date();d.setDate(d.getDate()+(a.day-d.getDay()+7)%7);d.setHours(h,m,0,0);
 const st=d.getTime(),en=st+(toMin(a.end)-toMin(a.start))*60000;
 const items=[[a.id,st-(data.settings.lead||5)*60000,a.name,'Ton activité commence dans '+(data.settings.lead||5)+' minutes.'],
  [a.id+':s',st,a.name==='Réveil'&&a.day>=1&&a.day<=5?'Réveil':'C’est l’heure : '+a.name,a.name==='Réveil'&&a.day>=1&&a.day<=5?'Journée normale ou légère ? Ouvre Tempo pour choisir.':'As-tu commencé ? Lance ton chrono.'],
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
function showView(v){transition(()=>{document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id==='view-'+v));document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.view===v));renderAll();window.scrollTo(0,0);stagger(document.querySelector('.view.active .cards-list, .view.active .timeline'))})}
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
 for(const a of data.activities.filter(x=>x.reminder&&match(x,nextDate(x.day)))){
  try{await scheduleActivity(a)}catch{break}
 }
}
async function init(){initAnimations();if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});if('Notification'in window&&Notification.permission==='default'&&data.settings.reminders){/* permission demandée après action utilisateur */}renderAll();setInterval(()=>{renderClock();reminders()},1000);if(Capacitor.isNativePlatform()){try{await Native.requestPermissions()}catch{}await scheduleAll()}}
init();
/* ===== Thème clair/sombre + effets ludiques ===== */
(()=>{
 const KEY='tempoTheme',mq=matchMedia('(prefers-color-scheme: dark)'),names={light:'Clair',dark:'Sombre',futur:'Futuriste',auto:'Automatique'};
 const get=()=>{try{return localStorage.getItem(KEY)||'futur'}catch{return 'light'}};
 function apply(m){const dark=m==='dark'||(m==='auto'&&mq.matches);document.documentElement.dataset.theme=m==='futur'?'futur':dark?'dark':'light';const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=m==='futur'?'#05070f':dark?'#0b1020':'#f3f7ff';const b=document.getElementById('themeBtn');if(b)b.textContent={light:'☀️',dark:'🌙',futur:'🚀',auto:'🌗'}[m]}
 apply(get());mq.onchange=()=>apply(get());
 const ta=document.querySelector('.top-actions');
 if(ta){const b=document.createElement('button');b.className='icon-btn';b.id='themeBtn';b.setAttribute('aria-label','Changer de thème');ta.insertBefore(b,$('settingsBtn'));apply(get());
  b.onclick=()=>{const n={light:'dark',dark:'futur',futur:'auto',auto:'light'}[get()];try{localStorage.setItem(KEY,n)}catch{}apply(n);b.classList.remove('spin');void b.offsetWidth;b.classList.add('spin');toast('Thème : '+names[n])}}
 const fl=document.createElement('div');fl.className='floaties';fl.innerHTML=['⭐','✨','🎯','📚','🔥','⚡','💡','🏆'].map((e,i)=>`<span style="left:${8+i*12}%;animation-delay:${i*1.7}s;animation-duration:${12+i%3*4}s">${e}</span>`).join('');document.body.prepend(fl);
 function burst(x,y,n,big){const em=big?['🎉','⭐','✨','🔥','💪','🏆']:['✨','⭐','💫'];for(let i=0;i<n;i++){const s=document.createElement('span');s.className='fx';s.textContent=em[i%em.length];const a=Math.random()*6.28,d=40+Math.random()*(big?140:60);s.style.cssText=`left:${x}px;top:${y}px;--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-30}px`;document.body.appendChild(s);setTimeout(()=>s.remove(),900)}}
 document.addEventListener('pointerdown',e=>{const b=e.target.closest('button,.nav-item,input[type=checkbox]');if(!b||b.id==='themeBtn')return;const big=/fait|termin|✓|valid/i.test(b.textContent||'')||(b.type==='checkbox'&&!b.checked);burst(e.clientX,e.clientY,big?18:4,big)});
})();
