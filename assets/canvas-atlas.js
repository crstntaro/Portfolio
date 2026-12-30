// Wide views use readable landmarks; the full portfolio stays in the same DOM.
export function mountCanvasAtlas(scenes, nodes) {
  const heights={home:870,about:850,nippon:900,whered:900,index:1000,skills:850,reviews:850,contact:650};
  const labels = {home:'Cristian Gannaban',about:'The person',nippon:'Nippon Hasha',whered:'Where’d It Go?',index:'More work',skills:'The practice',reviews:'In their words',contact:'Let’s talk'};
  const records = [];
  const media = (image, className = '') => {
    const element = document.createElement('span'); element.className = 'atlas-media ' + className; element.setAttribute('aria-hidden','true');
    if (image) element.style.backgroundImage = `url("${image.getAttribute('src')}")`;
    return element;
  };
  const text = (className, value) => { const element=document.createElement('span'); element.className=className; element.textContent=value; return element; };
  for (const scene of scenes) {
    const source = nodes[scene.key]; source.classList.add('canvas-detail');
    const button = document.createElement('button'); button.type='button'; button.className='canvas-atlas-landmark'; button.dataset.atlasGo=scene.key;
    button.setAttribute('aria-label', 'Explore ' + labels[scene.key]); button.setAttribute('aria-hidden','true'); button.tabIndex=-1;
    button.style.setProperty('--atlas-height',heights[scene.key]+'px');
    if (scene.key === 'home') {
      button.append(text('atlas-home-label',labels.home));
    } else {
      if (scene.key === 'about') button.append(media(source.querySelector('img'),'atlas-portrait'));
      if (scene.key === 'nippon' || scene.key === 'whered') button.append(media(source.querySelector('img'),'atlas-screen'));
      if (scene.key === 'index') {
        const fan=document.createElement('span'); fan.className='atlas-project-fan'; fan.setAttribute('aria-hidden','true');
        [...source.querySelectorAll('article img')].slice(0,3).forEach(image=>fan.append(media(image))); button.append(fan);
      }
      if (scene.key === 'skills') { const glyph=text('atlas-glyph','技'); glyph.lang='ja'; glyph.setAttribute('aria-hidden','true'); button.append(glyph); }
      if (scene.key === 'reviews') { const quote=text('atlas-quote','“'); quote.setAttribute('aria-hidden','true'); button.append(quote); }
      const caption=document.createElement('span'); caption.className='atlas-caption';
      caption.append(text('atlas-title',labels[scene.key]));
      const subtitle={about:'Designer’s eye. Developer’s curiosity.',nippon:'Customer feedback, made simple.',whered:'A clearer picture of everyday spending.',index:source.querySelectorAll('article').length+' more projects to explore',skills:'Design · Development · Data',reviews:source.querySelectorAll('.client-review-card').length+' client notes',contact:'Bring your next idea.'}[scene.key];
      caption.append(text('atlas-note',subtitle)); button.append(caption);
    }
    scene.element.append(button); records.push({scene,source,button});
  }
  const homeDetails=[...nodes.home.querySelectorAll('.reading-hero-eyebrow,.reading-hero-role,.reading-hero-japanese,.canvas-index-cue')];
  let previous=0, interactive=false;
  return {
    update(value) {
      const amount=Math.max(0,Math.min(1,value));
      if (amount===previous || Math.abs(amount-previous)<.0005 && amount!==0 && amount!==1) return;
      previous=amount;
      const nextInteractive=amount>.85;
      for (const {scene,source,button} of records) {
        if (scene.key!=='home') { if (amount===0) source.style.removeProperty('opacity'); else source.style.opacity=1-amount; }
        button.style.opacity=amount;
        if (scene.element.firstElementChild?.classList.contains('canvas-scene-tag')) scene.element.firstElementChild.style.opacity=1-amount;
        if (nextInteractive!==interactive) {
          source.inert=nextInteractive;
          if(nextInteractive)source.setAttribute('aria-hidden','true');else source.removeAttribute('aria-hidden');
          button.tabIndex=nextInteractive?0:-1; button.setAttribute('aria-hidden',String(!nextInteractive));
        }
      }
      for(const element of homeDetails) { if(amount===0)element.style.removeProperty('opacity');else element.style.opacity=1-amount; }
      if (nextInteractive!==interactive) document.body.classList.toggle('canvas-atlas-active',nextInteractive);
      interactive=nextInteractive;
    },
    getAmount:()=>previous,
    getHeight:key=>heights[key],
  };
}
