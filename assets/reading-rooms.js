import Lenis from './vendor/lenis.mjs';
import { mountReadingSpatial } from './reading-spatial.js?v=depth-20261229';

const ids = ['plain-home','plain-about','plain-work','plain-skills','plain-contact','plain-footer'];
const labels = ['Arrival','The person','Selected work','The practice','Your next chapter','After hours'];
const clamp = (n,a=0,b=1) => Math.max(a,Math.min(b,n));
const ease = n => n*n*(3-2*n);

export function mountReadingRooms(root, reducedMotion, { prepare, reveal, onChange, onMode }) {
  const sections = ids.map(id => root.querySelector('#'+id));
  const markers = sections.map(section => { const marker=document.createComment('Spatial reading position');section.before(marker);return marker; });
  let enabled=false,requested=false,current=0,stage,rooms=[],controls,status,spatial,scroll;
  let step=innerHeight,offset=0,frame,run=0,navTimer,progress=0;
  const prepared=new Set(),revealed=new Set();

  function warm(index) {
    if(index<0||index>=sections.length||prepared.has(index))return;
    prepared.add(index);prepare(sections[index]).catch(()=>{});
  }
  function syncScroll() {
    const allowed=enabled&&!root.inert&&!document.hidden&&!document.querySelector('dialog[open]');
    if(!allowed){scroll?.destroy();scroll=undefined;return;}
    if(scroll)return;
    scroll=new Lenis({autoRaf:true,lerp:.11,syncTouch:false,smoothKeyboard:false,anchors:false,allowNestedScroll:true,
      prevent:node=>node.matches('dialog,input,textarea,select,[contenteditable],.reading-project-track,.client-review-grid,.reading-room-tabs,.dojo-invitation-panel')});
  }
  function updateControls(){
    status.textContent=String(current+1).padStart(2,'0')+' / '+labels[current];
    controls.querySelectorAll('[data-room-dot]').forEach((button,index)=>button.setAttribute('aria-current',index===current?'step':'false'));
  }
  function render(){
    frame=undefined;if(!enabled||document.hidden)return;
    progress=clamp((window.scrollY-offset)/step,0,5);
    const nearest=Math.round(progress),base=Math.min(4,Math.floor(progress));
    const local=progress>=5?1:clamp((progress-base-.12)/.76),t=ease(local);
    const within=Math.abs(progress-nearest)<.2;
    rooms.forEach((room,index)=>{
      let alpha=0,transform='none';
      if(index===base){alpha=1-clamp(t*1.45);transform=`translate3d(${-t*7}%,${-t*3}% ,${-t*520}px) rotateY(${-t*10}deg) scale(${1-t*.05})`;}
      if(index===base+1){alpha=clamp((t-.24)/.62);transform=`translate3d(${(1-t)*5}%,${(1-t)*8}%,${(1-t)*280}px) rotateY(${(1-t)*9}deg)`;}
      if(progress===0&&index===0){alpha=1;transform='none';}
      const visible=alpha>.001;
      room.style.visibility=visible?'visible':'hidden';room.style.opacity=String(alpha);room.style.transform=transform;
      room.style.zIndex=index===base+1?'3':'2';
      const interactive=index===nearest&&within;
      if(room.inert===interactive)room.inert=!interactive;
      room.dataset.roomActive=String(index===nearest);
      room.setAttribute('aria-hidden',String(index!==nearest));
      if(visible&&!revealed.has(index)){revealed.add(index);reveal(sections[index]);}
    });
    warm(base);warm(base+1);if(progress-base>.4)warm(base+2);
    spatial.render(progress);
    if(current!==nearest){current=nearest;updateControls();onChange(ids[current]);}
  }
  function schedule(){if(enabled&&!frame&&!document.hidden)frame=requestAnimationFrame(render);}
  function resize(){
    if(!enabled)return;
    const old=progress;
    step=Math.max(580,innerHeight*(innerWidth<800?1.1:1.22));
    offset=root.getBoundingClientRect().top+window.scrollY;
    root.style.height=(step*5+innerHeight)+'px';
    stage.style.height=(innerHeight-root.querySelector('.reading-nav').offsetHeight)+'px';
    spatial?.resize();scroll?.resize();
    window.scrollTo({top:offset+old*step,behavior:'instant'});render();
  }
  async function go(id,{smooth=true,focus=false,history=false}={}){
    const index=ids.indexOf(id==='plain-listening'?'plain-footer':id);if(index<0||!enabled)return false;
    const ticket=++run;clearTimeout(navTimer);warm(index);
    if(history&&location.hash!=='#'+ids[index])window.history.pushState(null,'','#'+ids[index]);
    await prepare(sections[index]);if(ticket!==run||!enabled)return false;
    const target=offset+index*step;
    return new Promise(resolve=>{
      const finish=()=>{if(ticket!==run||!enabled){resolve(false);return;}clearTimeout(navTimer);render();
        if(focus){const heading=sections[index].querySelector('h1,h2')||sections[index];heading.tabIndex=-1;heading.focus({preventScroll:true});}
        resolve(true);};
      if(smooth&&scroll){scroll.scrollTo(target,{duration:1.35,easing:p=>1-Math.pow(1-p,3),onComplete:finish});navTimer=setTimeout(finish,1700);}
      else{window.scrollTo({top:target,behavior:'instant'});finish();}
    });
  }
  function enable(id){
    enabled=true;prepared.clear();revealed.clear();stage=document.createElement('div');stage.className='reading-room-stage';
    stage.setAttribute('aria-label','A continuous journey through the portfolio');root.querySelector('.reading-nav').after(stage);
    rooms=sections.map((section,index)=>{const room=document.createElement('div');room.className='reading-room';room.dataset.room=ids[index];room.tabIndex=-1;room.setAttribute('aria-label',labels[index]);room.append(section);stage.append(room);return room;});
    controls=document.createElement('nav');controls.className='reading-room-controls';controls.setAttribute('aria-label','Portfolio chapters');
    status=document.createElement('span');status.className='reading-room-status';controls.append(status);
    const dots=document.createElement('div');dots.className='reading-room-dots';controls.append(dots);
    labels.forEach((label,index)=>{const button=document.createElement('button');button.type='button';button.dataset.roomDot=index;button.setAttribute('aria-label','Go to '+label);button.addEventListener('click',()=>go(ids[index],{focus:true,history:true}));dots.append(button);});stage.append(controls);
    root.dataset.readingRooms='';document.documentElement.classList.add('reading-rooms-open');onMode(true);
    spatial=mountReadingSpatial(stage,root,reducedMotion,{prepare,reveal});
    current=Math.max(0,ids.indexOf(id==='plain-listening'?'plain-footer':id));progress=current;
    resize();updateControls();onChange(ids[current]);syncScroll();warm(current);warm(current+1);
    queueMicrotask(()=>{if(enabled&&document.activeElement===root)rooms[current].focus({preventScroll:true});});
  }
  function disable(){
    if(!enabled)return;enabled=false;run++;clearTimeout(navTimer);cancelAnimationFrame(frame);frame=undefined;scroll?.destroy();scroll=undefined;
    spatial.dispose();onMode(false);sections.forEach((section,index)=>markers[index].after(section));stage.remove();rooms=[];
    delete root.dataset.readingRooms;root.style.removeProperty('height');document.documentElement.classList.remove('reading-rooms-open');
  }
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('wheel',()=>{if(enabled){run++;clearTimeout(navTimer);}},{passive:true});
  window.addEventListener('pointerdown',()=>{if(enabled){run++;clearTimeout(navTimer);scroll?.reset();}},{passive:true});
  window.addEventListener('keydown',event=>{
    if(!enabled||event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Tab','Escape'].includes(event.key))return;
    if(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable]'))return;
    run++;clearTimeout(navTimer);scroll?.reset();
  });
  root.addEventListener('keydown',event=>{
    if(!enabled||event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||document.querySelector('dialog[open]'))return;
    if(event.target.closest('input,textarea,select,[contenteditable],[role=tablist],.reading-room-selector,.reading-project-track,.client-review-grid,.dojo-invitation'))return;
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();go(ids[clamp(current+(event.key==='ArrowRight'?1:-1),0,5)],{focus:true,history:true});}
  });
  const observer=new MutationObserver(syncScroll);observer.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open','inert']});
  document.addEventListener('visibilitychange',()=>{syncScroll();schedule();});
  reducedMotion.addEventListener('change',()=>{if(!requested)return;const id=ids[current];if(reducedMotion.matches){disable();sections[current].scrollIntoView({block:'start'});}else if(!enabled)enable(id);});
  return{get enabled(){return enabled;},get currentId(){return ids[current];},
    open(id){requested=true;if(!reducedMotion.matches&&Element.prototype.animate){if(!enabled)enable(id);else go(id,{smooth:false});}},
    navigate:go,close(){requested=false;disable();},refresh(){scroll?.resize();},prepareScene(){return spatial?.ready||Promise.resolve(false);}};
}
