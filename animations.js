// TEMPO 2.0 — noyau d'animation. Ne lit ni n'écrit jamais les données métier.
import './animations.css';
const KEY='tempo-motion';
const root=document.documentElement;
const rm=matchMedia('(prefers-reduced-motion: reduce)');
export const getMotion=()=>localStorage.getItem(KEY)||(rm.matches?'reduced':'full');
export function setMotion(level){try{localStorage.setItem(KEY,level)}catch{}root.dataset.motion=level}
const ok=()=>root.dataset.motion!=='off';

/** Transition de vue : View Transitions API avec repli sans effet. */
export function transition(update){
  if(ok()&&document.startViewTransition&&root.dataset.motion==='full'){document.startViewTransition(update)}else update();
}
/** Chiffre animé vers sa vraie valeur (affichage uniquement). */
export function countUp(el,to,ms=700){
  if(!el)return;const from=parseFloat(el.dataset.v||0);el.dataset.v=to;
  if(!ok()||from===to){el.textContent=to;return}
  const t0=performance.now();(function f(t){const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=Math.round(from+(to-from)*e);if(p<1)requestAnimationFrame(f)})(t0);
}
/** Apparition décalée des enfants d'un conteneur. */
export function stagger(container){
  if(!container||!ok())return;container.classList.remove('stagger');
  [...container.children].forEach((c,i)=>c.style.setProperty('--i',Math.min(i,12)));
  void container.offsetWidth;container.classList.add('stagger');
}
/** Indicateur lumineux mobile de la barre de navigation. */
function navGlow(){
  const nav=document.querySelector('.bottom-nav');if(!nav)return;
  let g=nav.querySelector('.nav-glow');if(!g){g=document.createElement('i');g.className='nav-glow';nav.append(g)}
  const move=()=>{const a=nav.querySelector('.nav-item.active');if(!a)return;const r=a.getBoundingClientRect(),n=nav.getBoundingClientRect();g.style.width=r.width*.6+'px';g.style.transform=`translateX(${r.left-n.left+r.width*.2}px)`};
  move();new MutationObserver(move).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});addEventListener('resize',move);
}
function ripples(){
  document.addEventListener('pointerdown',e=>{
    const b=e.target.closest('.primary-btn,.secondary-btn,.mini-btn,.icon-btn,.nav-item');if(!b||!ok())return;
    const r=b.getBoundingClientRect(),s=Math.max(r.width,r.height)*2,d=document.createElement('span');
    d.className='ripple';d.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;
    b.append(d);setTimeout(()=>d.remove(),600);
  },{passive:true});
}
/** Splash : une seule fois par lancement, 2,3 s max, désactivable. */
function splash(){
  const lvl=root.dataset.motion;if(lvl==='off'||sessionStorage.getItem('tempo-splash'))return;
  sessionStorage.setItem('tempo-splash','1');
  const s=document.createElement('div');s.id='splash';s.setAttribute('aria-hidden','true');
  const dots=Array.from({length:14},()=>`<i class="sp-dot" style="left:${Math.random()*100}%;top:${30+Math.random()*40}%;animation-delay:${Math.random()*.8}s"></i>`).join('');
  s.innerHTML=`${dots}<div class="sp-line"></div><svg viewBox="0 0 100 100"><circle class="sp-ring" cx="50" cy="50" r="45" transform="rotate(-90 50 50)"/><path class="sp-t" d="M32 36H68M50 36V68"/></svg><div class="sp-slogan">Maîtrise ton temps. Construis ta progression.</div>`;
  document.body.append(s);
  const end=()=>{s.classList.add('out');setTimeout(()=>s.remove(),500)};
  setTimeout(end,lvl==='reduced'?600:2000);s.addEventListener('click',end);
}
/** Sélecteur d'intensité dans les paramètres. */
function settingsControl(){
  const dlg=document.getElementById('settingsDialog');if(!dlg||dlg.querySelector('#motionLevel'))return;
  const row=document.createElement('label');row.innerHTML=`Animations<select id="motionLevel"><option value="full">Complètes</option><option value="reduced">Réduites</option><option value="off">Désactivées</option></select>`;
  const first=dlg.querySelector('.toggle-row');first?first.before(row):dlg.append(row);
  const sel=row.querySelector('select');sel.value=getMotion();sel.onchange=()=>setMotion(sel.value);
}
export function initAnimations(){
  root.dataset.motion=getMotion();
  document.addEventListener('visibilitychange',()=>root.classList.toggle('paused',document.hidden));
  navGlow();ripples();settingsControl();splash();
}
