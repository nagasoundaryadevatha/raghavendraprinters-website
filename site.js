(function(){
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
window.RP={ss,reduce};
function init(){
/* menu */
const menu=document.getElementById('menu');
document.querySelectorAll('[data-menu]').forEach(b=>b.addEventListener('click',()=>{const o=menu.classList.toggle('open');document.body.style.overflow=o?'hidden':'';b.setAttribute('aria-expanded',o);}));
/* word reveal */
const reveals=[...document.querySelectorAll('[data-reveal]')].map(el=>{el.innerHTML=el.textContent.trim().split(/\s+/).map(w=>`<span>${w}</span>`).join(' ');return el;});
/* coverflow */
document.querySelectorAll('.flowSec').forEach(sec=>{
 const flow=sec.querySelector('.flow'),cards=[...flow.children],dots=sec.querySelector('.dots'),cnt=sec.querySelector('.count'),desc=sec.querySelector('.desc'),link=sec.querySelector('[data-flowlink]');
 if(dots)dots.innerHTML=cards.map((_,i)=>`<i${i?'':' class="on"'}></i>`).join('');
 const n=String(cards.length).padStart(2,'0');let last=-1;
 function cover(){const c=flow.scrollLeft+flow.clientWidth/2;let best=0,bd=1e9;
  cards.forEach((k,i)=>{const d=(k.offsetLeft+k.offsetWidth/2-c)/k.offsetWidth;if(Math.abs(d)<bd){bd=Math.abs(d);best=i;}
   if(!reduce)k.style.transform=k.classList.contains('hcard')?'':`rotate(${Math.max(-1,Math.min(1,d))*8}deg) translateY(${Math.min(1,Math.abs(d))*34}px) scale(${1-Math.min(1,Math.abs(d))*.1})`;});
  if(best===last)return;last=best;
  if(cnt)cnt.textContent=`${String(best+1).padStart(2,'0')} / ${n}`;
  if(dots)[...dots.children].forEach((d,i)=>d.classList.toggle('on',i==best));
  if(desc&&cards[best].dataset.desc)desc.innerHTML=cards[best].dataset.desc;
  if(link&&cards[best].dataset.name)link.textContent=cards[best].dataset.name;
  sec.querySelectorAll('[data-go]').forEach((t,i)=>{t.classList.toggle('on',i==best);t.setAttribute('aria-selected',i==best);});
  sec.querySelectorAll('[data-step]').forEach(b=>{b.disabled=(+b.dataset.step<0&&best==0)||(+b.dataset.step>0&&best==cards.length-1);});cur=best;}
 flow.addEventListener('scroll',()=>requestAnimationFrame(cover),{passive:true});
 const goTo=i=>{const k=cards[Math.max(0,Math.min(cards.length-1,i))];flow.scrollTo({left:k.offsetLeft+k.offsetWidth/2-flow.clientWidth/2,behavior:'smooth'});};let cur=0;
 sec.querySelectorAll('[data-go]').forEach(t=>t.addEventListener('click',()=>goTo(+t.dataset.go)));
 sec.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>goTo(cur+ +b.dataset.step)));
 cards.forEach(k=>k.addEventListener('click',()=>flow.scrollTo({left:k.offsetLeft+k.offsetWidth/2-flow.clientWidth/2,behavior:'smooth'})));
 addEventListener('resize',cover);cover();
});
/* stacked cards */
const sc=[...document.querySelectorAll('.sc')];
function stack(){sc.forEach((c,i)=>{const nx=sc[i+1];c.style.top=(80+(i%8)*12)+'px';if(!nx||nx.parentNode!==c.parentNode||reduce){c.style.transform='';c.style.filter='';return;}
 const r1=c.getBoundingClientRect(),r2=nx.getBoundingClientRect();const p=ss(r1.top+r1.height,r1.top+80,r2.top);c.style.transform=`scale(${1-.06*p})`;c.style.filter=`brightness(${1-.12*p})`;});}
/* chips */
const chips=[...document.querySelectorAll('.chips a')];
/* header */
const hdr=document.getElementById('hdr'),darks=[...document.querySelectorAll('.dark')],solidAfter=()=>+(hdr.dataset.solid||0);
function onScroll(){
 let onDark=false;for(const d of darks){const r=d.getBoundingClientRect();if(r.top<64&&r.bottom>64){onDark=true;break;}}
 hdr.classList.toggle('onDark',onDark);hdr.classList.toggle('solid',!onDark&&scrollY>solidAfter());
 reveals.forEach(el=>{const r=el.getBoundingClientRect();const q=ss(innerHeight*.9,innerHeight*.3-r.height*.3,r.top);const w=el.children,n=Math.round(q*w.length);for(let i=0;i<w.length;i++)w[i].className=i<n-3?'on':(i<n?'edge':'');});
 stack();
 if(chips.length){let cur=chips[0];chips.forEach(a=>{const t=document.querySelector(a.getAttribute('href'));if(t&&t.getBoundingClientRect().top<180)cur=a;});
  chips.forEach(a=>a.classList.toggle('on',a===cur));}
 if(window.RPscroll)window.RPscroll();}
addEventListener('scroll',()=>requestAnimationFrame(onScroll),{passive:true});
addEventListener('resize',onScroll);
window.RPupdate=onScroll;onScroll();
/* WhatsApp order links */
document.querySelectorAll('[data-order]').forEach(a=>{a.href='https://wa.me/918500006130?text='+encodeURIComponent(`Hi Raghavendra Printers, I would like a quote for ${a.dataset.order}.`);a.target='_blank';a.rel='noopener';});
}
(window.RPready||Promise.resolve()).then(init);
})();
/* smooth gliding scroll (mouse wheel / trackpad); touch keeps native momentum */
(function(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!matchMedia('(pointer:fine)').matches)return;
 let target=scrollY,cur=scrollY,running=false;
 const max=()=>document.documentElement.scrollHeight-innerHeight;
 function step(){const d=target-cur;if(Math.abs(d)<.5){cur=target;window.scrollTo({top:cur,behavior:'instant'});running=false;return;}
  cur+=d*.09;window.scrollTo({top:cur,behavior:'instant'});requestAnimationFrame(step);}
 function go(){if(!running){running=true;requestAnimationFrame(step);}}
 addEventListener('wheel',e=>{if(e.ctrlKey||document.body.style.overflow==='hidden')return;
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.shiftKey)return;
  let el=e.target;while(el&&el!==document.body){const cs=getComputedStyle(el);if(/(auto|scroll)/.test(cs.overflowY)&&el.scrollHeight>el.clientHeight)return;el=el.parentElement;}
  e.preventDefault();if(!running){cur=scrollY;target=scrollY;}
  const k=e.deltaMode===1?40:(e.deltaMode===2?innerHeight:1);
  target=Math.max(0,Math.min(max(),target+e.deltaY*k));go();},{passive:false});
 addEventListener('scroll',()=>{if(!running){cur=target=scrollY;}},{passive:true});
 document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;let t=null;try{t=document.querySelector(a.getAttribute('href'));}catch(_){}if(!t)return;
  e.preventDefault();cur=scrollY;target=Math.min(max(),t.getBoundingClientRect().top+scrollY-(parseInt(getComputedStyle(t).scrollMarginTop)||70));go();});
})();
