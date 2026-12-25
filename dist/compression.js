// Calendar cadence from the curated collection. Not an inference about global science.
const CADENCE_DAY = 86400000;
const EVIDENCE_STAGES = {
  announced: ['Announced', '#c4a164'],
  documented: ['Documented', '#83b8ca'],
  'independently-verified': ['Independent check', '#b9a5de'],
  validated: ['Scientific validation', '#9bc9a1'],
  'real-world': ['Real-world use', '#e1af77'],
  unclassified: ['Not yet classified', '#647674']
};
// Conservative retrospective labels based on evidence specifically described by the
// existing record, not new independent audits. Unclear/mixed cases remain unclassified.
const LEGACY_EVIDENCE = {
  'halicin':'validated','abaucin':'validated','fusion-control':'validated','rfdiffusion':'validated',
  'mattergen':'validated','robin':'validated','opencrispr-1':'validated','generative-antibiotics':'validated',
  'deep-loop-shaping':'validated','crest':'validated','rfantibody':'validated','electrolytegpt':'validated',
  'pinal-text-protein':'validated','designed-proteases':'validated','epipred-stxbp1':'validated',
  'iris-signaling':'validated','riemann-lean':'independently-verified','yang-mills-existence':'independently-verified',
  'unit-distance-disproof':'independently-verified','alphafold2':'independently-verified',
  'deep-think-imo':'independently-verified','alphadev':'real-world','melissa-forecast':'real-world',
  'antigravity-peptide':'announced','art-enzyme':'announced','torax-cfs':'announced',
  'rsna-lung-nodules':'documented','axiom-erh':'documented','claude-lattice-papers':'documented',
  'axiom-collatz':'documented','craig-lattice':'documented','storm-data-assimilation':'documented',
  'chefnmr2':'documented','openai-math-collection':'documented','navier-stokes-2026':'documented',
  'eth-disproof':'documented','local-smoothing':'documented','kls-conjecture':'documented',
  'autodna':'documented','maestro-prostate':'documented','rfd4-lenacapavir':'documented',
  'scorpion-binders':'documented','distributed-biology-atlas':'documented'
};
const evidenceStage = d => d.evidenceStage || LEGACY_EVIDENCE[d.id] || 'unclassified';
function evidenceStageBadge(d){
  const stage=evidenceStage(d);
  return stage==='unclassified'?'': '<span class="badge evidence-stage '+stage+'" title="Evidence type, separate from overall verification">'+EVIDENCE_STAGES[stage][0]+'</span>';
}
function cadenceWindow(items,end,days,offset=0){
  return items.filter(d=>{const t=Date.parse(d.date);return t>end-(days+offset)*CADENCE_DAY&&t<=end-offset*CADENCE_DAY});
}
function cadenceGaps(items){
  const ordered=items.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
  return ordered.slice(1).map((d,i)=>({d,from:ordered[i],days:(Date.parse(d.date)-Date.parse(ordered[i].date))/CADENCE_DAY}));
}
function cadenceMedian(values){
  const v=values.slice().sort((a,b)=>a-b),n=v.length;
  return n?(v[Math.floor((n-1)/2)]+v[Math.floor(n/2)])/2:null;
}
const daysLabel = d => d==null?'—':d.toLocaleString('en-US',{maximumFractionDigits:1})+'d';
function renderMetricStrip(el,title, entries){
  const total=entries.reduce((s,x)=>s+x.n,0);
  el.innerHTML='<h3>'+esc(title)+'</h3><div class="metric-strip" aria-hidden="true">'+entries.filter(x=>x.n).map(x=>'<span style="width:'+(100*x.n/(total||1))+'%;background:'+x.c+'"></span>').join('')+'</div><div class="metric-keys">'+entries.map(x=>'<span><i class="dot" style="--color:'+x.c+'"></i>'+esc(x.label)+' '+x.n+'</span>').join('')+'</div>';
}
function renderMetrics(){
  const recent=cadenceWindow(data,cutoffMs,90),previousYear=cadenceWindow(data,cutoffMs,90,365);
  const rate=previousYear.length? (recent.length/previousYear.length).toFixed(1)+'×':'—';
  const med=cadenceMedian(cadenceGaps(recent).map(g=>g.days));
  const cards=[
    [cadenceWindow(data,cutoffMs,7).length,'Last 7 days','Curated entries'],
    [cadenceWindow(data,cutoffMs,30).length,'Last 30 days','Curated entries'],
    [recent.length,'Last 90 days','Curated entries'],
    [daysLabel(med),'Median gap','Last 90 days · same-day = 0'],
    [rate,'90-day year-over-year','vs '+previousYear.length+' entries 365 days earlier']
  ];
  $('metric-cutoff').textContent='Editorial cutoff · '+fmtDate(CUTOFF);
  $('metric-grid').innerHTML=cards.map(([val,label,note])=>'<article class="metric-card"><span>'+esc(label)+'</span><strong>'+esc(val)+'</strong><small>'+esc(note)+'</small></article>').join('');
  renderMetricStrip($('metric-fields'),'Field counts · last 90 days',fields.map(f=>({label:f,c:colors[f],n:recent.filter(d=>d.field===f).length})));
  const stages=Object.entries(EVIDENCE_STAGES).map(([key,[label,c]])=>({label,c,n:recent.filter(d=>evidenceStage(d)===key).length}));
  const validated=stages[3].n+stages[4].n, preliminary=stages[0].n+stages[1].n;
  renderMetricStrip($('metric-evidence'),'Evidence · last 90 days · '+validated+' validated / '+preliminary+' announced or documented',stages);
  const note=document.createElement('p');
  note.className='metric-note';note.textContent='Independent checks have their own category. Labels describe the strongest stated evidence in this collection and are not a uniform ladder. Unclassified entries are excluded from the comparison.';
  $('metric-evidence').append(note);
}

let pulsePoints=[], pulseGroups=[], pulseStart=0,pulseEnd=0,pulseTime=0,pulseFrame=null,pulseLast=null,pulseIndex=0,pulseOn=false,pulseAudio=null,pulseSound=false;
const PX0=28,PX1=772,PY=126, PULSE_MS=24000;
const pulseX=t=>PX0+(PX1-PX0)*(t-pulseStart)/Math.max(CADENCE_DAY,pulseEnd-pulseStart);
const pulseShort=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const pulseFmt=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
function pausePulse(){
  pulseOn=false;cancelAnimationFrame(pulseFrame);pulseFrame=null;pulseLast=null;
  if($('pulse-play')){$('pulse-play').textContent='▶ Play pulse';$('pulse-play').setAttribute('aria-label','Play discovery pulse')}
  if(typeof view!=='undefined'&&view==='compression'&&$('play')){$('play').textContent='▶ Play';$('play').setAttribute('aria-label','Play timeline')}
}
function pulseTone(){
  if(!pulseSound||!pulseAudio||pulseAudio.state!=='running')return;
  // A brief unpitched-ish measurement click; data sonification, not a soundtrack.
  const t=pulseAudio.currentTime, osc=pulseAudio.createOscillator(),g=pulseAudio.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(510,t);osc.frequency.exponentialRampToValueAtTime(180,t+.055);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.045,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+.09);
  osc.connect(g);g.connect(pulseAudio.destination);osc.start(t);osc.stop(t+.1);
}
function paintPulse(){
  const x=pulseX(pulseTime);
  const cursor=$('pulse-cursor');
  if(cursor){cursor.setAttribute('x1',x);cursor.setAttribute('x2',x)}
  $('pulse-date').textContent=pulseFmt(pulseTime);
  const reached=pulsePoints.filter(p=>p.t<=pulseTime).length;
  $('pulse-count').textContent=reached+' / '+pulsePoints.length;
  $('pulse-scrub').value=Math.round((pulseTime-pulseStart)/Math.max(CADENCE_DAY,pulseEnd-pulseStart)*1000);
  for(const el of document.querySelectorAll('[data-pulse]'))el.classList.toggle('future',Date.parse(byId.get(el.dataset.pulse).date)>pulseTime);
  const span=pulseEnd-pulseStart,rate=span/PULSE_MS;
  const ringWindow=rate*Number($('pulse-speed').value)*950;
  $('pulse-rings').innerHTML=(!pulseOn||reducedMotion())?'':pulseGroups.filter(g=>g.t<=pulseTime&&pulseTime-g.t<ringWindow).map(g=>{
    const age=(pulseTime-g.t)/ringWindow;return '<circle class="pulse-ring" cx="'+pulseX(g.t)+'" cy="'+PY+'" r="'+(4+age*45)+'" stroke="#9bc9a1" stroke-width="1.6" opacity="'+(.85*(1-age))+'"/>';
  }).join('');
}
function resetPulse(t){
  pulseTime=Math.max(pulseStart,Math.min(pulseEnd,t));
  pulseIndex=pulseGroups.findIndex(g=>g.t>pulseTime);
  if(pulseIndex===-1)pulseIndex=pulseGroups.length;
  paintPulse();
}
function tickPulse(now){
  if(!pulseOn)return;
  if(pulseLast==null)pulseLast=now;
  const dt=Math.min(120,now-pulseLast);pulseLast=now;
  pulseTime=Math.min(pulseEnd,pulseTime+dt*(pulseEnd-pulseStart)/PULSE_MS*Number($('pulse-speed').value));
  let fired=false;while(pulseIndex<pulseGroups.length&&pulseGroups[pulseIndex].t<=pulseTime){pulseIndex++;fired=true;}
  if(fired)pulseTone();
  paintPulse();
  if(pulseTime>=pulseEnd){pausePulse();paintPulse();return;}
  pulseFrame=requestAnimationFrame(tickPulse);
}
function togglePulse(){
  if(pulseOn){pausePulse();paintPulse();return}
  if(!pulsePoints.length)return;
  if(pulseTime>=pulseEnd){resetPulse(pulseStart);if(pulseGroups[0]?.t===pulseStart)pulseTone();}
  pulseOn=true;pulseLast=null;$('pulse-play').textContent='Ⅱ Pause pulse';$('pulse-play').setAttribute('aria-label','Pause discovery pulse');
  $('play').textContent='Ⅱ Pause';$('play').setAttribute('aria-label','Pause timeline');
  pulseFrame=requestAnimationFrame(tickPulse);
}
function renderCompression(items){
  pausePulse();
  const end=Math.min(cutoffMs,Date.UTC(year,11,31));
  const win=$('pulse-window').value;
  pulseEnd=end;
  const startAll=Date.UTC(firstYear,0,1);
  pulseStart=win==='all'?startAll:Math.max(startAll,end-(Number(win)-1)*CADENCE_DAY);
  if(recentOnly)pulseStart=Math.max(pulseStart,Date.parse(recentStart));
  pulseStart=Math.min(pulseStart,pulseEnd-CADENCE_DAY);
  pulsePoints=items.filter(d=>Date.parse(d.date)>=pulseStart&&Date.parse(d.date)<=pulseEnd).map(d=>({d,t:Date.parse(d.date)}));
  pulseGroups=[];
  for(const p of pulsePoints){
    const previous=pulseGroups[pulseGroups.length-1];if(previous?.t===p.t)previous.points.push(p);else pulseGroups.push({t:p.t,points:[p]});
  }
  const last90=cadenceWindow(items,end,90),before90=cadenceWindow(items,end,90,90),max=Math.max(1,last90.length,before90.length);
  $('pulse-compare').innerHTML=[[before90.length,'Prior 90 days'],[last90.length,'Latest 90 days']].map(([n,label])=>'<div class="compare-cell"><strong>'+n+'</strong><span>'+label+'</span><div class="compare-track"><i style="width:'+100*n/max+'%"></i></div></div>').join('');
  let s='<line x1="'+PX0+'" x2="'+PX1+'" y1="'+PY+'" y2="'+PY+'" class="pulse-axis"/>';
  for(let i=0;i<=4;i++){
    const t=pulseStart+(pulseEnd-pulseStart)*i/4,x=pulseX(t);
    // Keep phone labels sparse and at the edges; precise dates also shown in readout.
    if(i!==0&&i!==4)s+='<line x1="'+x+'" x2="'+x+'" y1="34" y2="184" class="pulse-grid"/>';
    if(i===0||i===2||i===4)s+='<text class="pulse-axis-label" x="'+x+'" y="213" text-anchor="'+(i===0?'start':i===4?'end':'middle')+'">'+esc(pulseEnd-pulseStart>365*CADENCE_DAY?String(new Date(t).getUTCFullYear()):pulseShort(t))+'</text>';
  }
  for(const g of pulseGroups){
    const x=pulseX(g.t);s+='<line x1="'+x+'" x2="'+x+'" y1="'+(PY-18)+'" y2="'+(PY+18)+'" stroke="#62817c" opacity=".45"/>';
    g.points.forEach((p,i)=>{
      // Same publication day shares x position; stack those points without inventing time.
      const y=PY-15-11*i;
      s+='<g class="pulse-marker" tabindex="0" role="button" data-pulse="'+p.d.id+'" aria-label="'+esc(p.d.title+' · '+p.d.date)+'"><title>'+esc(p.d.title+' · '+p.d.date)+'</title><circle cx="'+x+'" cy="'+y+'" r="9" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="3.7" fill="'+colors[p.d.field]+'"/></g>';
    });
  }
  s+='<g id="pulse-rings" aria-hidden="true"></g><line id="pulse-cursor" class="pulse-cursor" x1="'+PX1+'" x2="'+PX1+'" y1="26" y2="185"/>';
  if(!pulsePoints.length)s+='<text x="400" y="65" class="pulse-axis-label" text-anchor="middle">No entries in this window</text>';
  $('pulse-plot').innerHTML=s;
  $('pulse-legend').innerHTML=fields.map(f=>'<span><i class="dot" style="--color:'+colors[f]+'"></i>'+esc(f)+'</span>').join('');
  const gaps=cadenceGaps(pulsePoints.map(p=>p.d)),shown=gaps.slice(-18),maxGap=Math.max(1,...shown.map(g=>g.days));
  $('gap-summary').textContent=gaps.length?'Median '+daysLabel(cadenceMedian(gaps.map(g=>g.days))):'No consecutive pairs';
  $('pulse-gaps').innerHTML=shown.length?shown.map(g=>'<button class="gap-row" data-gap="'+g.d.id+'" title="'+esc(g.from.date+' → '+g.d.date+' · '+g.d.title)+'"><span class="gap-date">'+esc(pulseShort(Date.parse(g.d.date)))+'</span><span class="gap-track"><i class="'+(g.days===0?'gap-zero':'')+'" style="width:'+100*g.days/maxGap+'%"></i></span><span class="gap-days">'+g.days+' days</span></button>').join(''):'<p class="gap-empty">Choose a larger window to compare gaps.</p>';
  document.querySelectorAll('[data-pulse],[data-gap]').forEach(el=>{
    const click=()=>{pausePulse();const id=el.dataset.pulse||el.dataset.gap;resetPulse(Date.parse(byId.get(id).date));choose(id);};
    el.onclick=click;
    if(el.dataset.pulse)el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click()}};
  });
  resetPulse(pulseEnd);
  $('pulse-play').disabled=!pulsePoints.length;$('pulse-restart').disabled=!pulsePoints.length;
}
function highlightPulse(id){
  document.querySelectorAll('[data-pulse],[data-gap]').forEach(el=>el.classList.toggle('chosen',(el.dataset.pulse||el.dataset.gap)===id));
}
function initCompression(){
  renderMetrics();
  $('pulse-window').onchange=()=>renderCompression(visible());
  $('pulse-play').onclick=togglePulse;
  $('pulse-restart').onclick=()=>{pausePulse();resetPulse(pulseStart);togglePulse()};
  $('pulse-scrub').oninput=e=>{pausePulse();resetPulse(pulseStart+(pulseEnd-pulseStart)*Number(e.target.value)/1000)};
  $('pulse-sound').onclick=async()=>{
    try {
      if(!pulseSound){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Audio unavailable');pulseAudio=pulseAudio||new AC();await pulseAudio.resume();pulseSound=true;}
      else{pulseSound=false;}
      $('pulse-sound').textContent=pulseSound?'♪ Sound on':'♪ Sound off';$('pulse-sound').setAttribute('aria-pressed',pulseSound);
    }catch(e){pulseSound=false;$('pulse-sound').textContent='Sound unavailable';$('pulse-sound').setAttribute('aria-pressed','false');}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&pulseOn){pausePulse();paintPulse()}});
}
