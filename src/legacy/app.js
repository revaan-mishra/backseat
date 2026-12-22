'use strict';
import {norm,searchText,searchTerms,matchAll} from '../lib/text.js';
import {prepChips,sortChips} from '../lib/chips.js';
import {TARGET_KINDS,classifyTarget,targetsByKind,getaway,changeLoot,atRisk,depositCash,sellGoods,emptyLoot,freshLook} from '../lib/score.js';
import {ATLAS_WIDTH,ATLAS_HEIGHT,ATLAS_M_PER_UNIT,dist,relative,fullBearing} from '../lib/geo.js';
import {choose,whyPicked,pushRecent} from '../lib/pick.js';
import {HUBS,hubItems,hubOf,hubOverview,splitTitle,carKind,sortAZ,letterOf,hubProgress,ringDash} from '../lib/hubs.js';
import {createPlaceIndex} from '../lib/places.js';
import {createPlanner} from '../lib/planner.js';
import {createStoreResolver} from '../lib/stores.js';
import {createStateModel} from '../lib/state.js';
import {loadPhotos,putPhoto,deletePhoto} from '../lib/photos.js';
import {askConfirm,askText} from '../lib/dialogs.js';
import {leadNotice} from '../lib/lead.js';
const D=BACKSEAT_DATA;
const $=s=>document.querySelector(s);
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr=h;
const sourceURL=u=>{try{return new URL(u).protocol==='https:'?u:''}catch{return ''}};
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return 'source'}};
const currency=n=>'$'+Number(n).toLocaleString('en-US');
const allRoutes=[...D.routes,...D.references];
const all=[...allRoutes,...D.pois,...D.fits,...D.scenes,...D.places.map(([id])=>({id}))];
const byId=Object.fromEntries(all.map(x=>[x.id,x]));
const {gaz,indexPlaces,placeStatus,mapPrecision}=createPlaceIndex(D);
const {rank,sanitizeSessionConfig,cleanSession,sessionClockMatches,sessionPoint,buildSession,sessionTotal,replan}=createPlanner({D,byId,indexPlaces,placeStatus,state:()=>state});
const {defaults,cleanState}=createStateModel({D,byId,cleanSession});
const {STORE_ALIASES,resolveStore,storeLocations}=createStoreResolver({gaz,placeStatus});
let state=structuredClone(defaults),storageOK=true,persistedPhotos={},hasPriorProgress=false;
try{const raw=localStorage.getItem('backseat3')||localStorage.getItem('backseat1'),photos=localStorage.getItem('backseat3-personal-photos');hasPriorProgress=Boolean(raw||photos);if(raw)state=cleanState(JSON.parse(raw));}catch(e){storageOK=false}
loadPhotos().then(p=>{if(Object.keys(p).length){persistedPhotos=p;render(true)}}).catch(()=>toast('Personal photos are unavailable in this browser.'));
function save(){try{localStorage.setItem('backseat3',JSON.stringify(state));storageOK=true}catch{storageOK=false;toast('Storage unavailable. Export before closing.');}}
function has(k,id){return state[k].includes(id)}
function toggle(k,id){state[k]=has(k,id)?state[k].filter(x=>x!==id):[...state[k],id];save()}
function markSteps(id,i){let s=state.steps[id]||[];state.steps[id]=s.includes(i)?s.filter(x=>x!==i):[...s,i];save()}
let hubMapIds=new Set(),hubMapLabel='';
let tab='Explore',view='list',detail=null,query={Explore:'',Wardrobe:''},shelf='Saved',showFilters=false,catalogScope='All',modeRide=false,uploadTarget=null,restoreScroll=0,sortFits='Curated',explorePage='home',surpriseId=null,pickWhy='',hubFilter={region:'All',kind:'All',missing:false};
const MAIN=$('#main');
const icons={
 Explore:'<path d="m21 3-6.8 17-3.1-7.2L4 9.8 21 3Z"/><path d="M11 13l4-4"/>',
 Wardrobe:'<path d="M8 4 3 7l2 5 3-1v9h8v-9l3 1 2-5-5-3c-1 2-2 3-4 3s-3-1-4-3Z"/>',
 Scenes:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 10h4M3 15h4M17 10h4M17 15h4"/>',
 Saved:'<path d="M6 4h12a1 1 0 0 1 1 1v16l-7-5-7 5V5a1 1 0 0 1 1-1Z"/>',
 map:'<path d="M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 Supernatural:'<path d="M13 2a9 9 0 1 0 9 11 8 8 0 0 1-9-11Z"/><path d="M18 3v4M16 5h4M8 5l-1 1"/>',
 'Hidden places':'<path d="M4 20 3 7l6-4 6 4 6-4v13l-6 4-6-4-5 4Z"/><path d="M9 3v13M15 7v13"/>',
 'Odd jobs':'<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 6V4h8v2M4 12h16M10 10h4v4h-4z"/>',
 'Cinema & cars':'<path d="m5 11 2-5h10l2 5M3 13l1-2h16l1 2v5H3v-5ZM6 18v2M18 18v2M6 14h2M16 14h2"/>',
 'Slow living':'<path d="M3 13h18M8 13a4 4 0 1 1 8 0M12 2v3M5 5l2 2M19 5l-2 2M3 17h18M6 21h12"/>',
 Music:'<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/>'
};
const colors={'Supernatural':['#44363e','#ffc3ad'],'Hidden places':['#234644','#b5e2d4'],'Odd jobs':['#493b32','#f7bd87'],'Cinema & cars':['#3c414e','#c9c9f9'],'Slow living':['#394a39','#dbe8aa'],Music:['#493644','#fbc0e0']};
function svg(name){return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+((name==='Atlas'?icons.map:icons[name])||icons['Hidden places'])+'</svg>'}
const b=(act,text,cls='secondary',extra='')=>'<button type="button" class="'+cls+'" data-act="'+attr(act)+'" '+extra+'>'+text+'</button>';
const detailBar=id=>'<div class="row between">'+b('back','← Back','back')+toolsFor(id)+'</div>';
const bookmark=(id,cls='icon-button')=>b('save:'+id,svg('Saved'),cls+(has('saved',id)?' on':''),'aria-label="'+(has('saved',id)?'Remove from saved':'Save')+'" aria-pressed="'+has('saved',id)+'"');
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2400)}
function chips(values,key,current){return '<div class="chipbar">'+values.map(x=>b('pref:'+key+':'+x,h(key==='photos'?({'Screenshots':'In-game photos','All recipes':'All outfits'}[x]||x):x),'chip'+(x===current?' active':''),'aria-pressed="'+(x===current)+'"')).join('')+'</div>'}
function segment(values,key,current){return '<div class="segment">'+values.map(x=>b('pref:'+key+':'+x,h(x),x===current?'active':'','aria-pressed="'+(x===current)+'"')).join('')+'</div>'}
const choices=new Map(),pages={browse:1,looks:1,saved:1,scenes:1};
function choice(key,label,values,value){
 choices.set(key,{label,values,value});
 const current=values.find(([v])=>String(v)===String(value))?.[1]||values[0]?.[1];
 return b('choose:'+key,'<span><small>'+h(label)+'</small><strong>'+h(current)+'</strong></span><span aria-hidden="true">›</span>','choice','aria-haspopup="dialog"')
}
function select(key,values,label){return choice(key,label,values,state.prefs[key])}
function openChoices(key){
 const cfg=choices.get(key);if(!cfg)return;
 const d=document.createElement('dialog');d.className='choice-sheet';d.setAttribute('aria-labelledby','choice-title');
 d.innerHTML='<header><h2 id="choice-title">'+h(cfg.label)+'</h2><button type="button" class="secondary" data-close>Close</button></header>'+(cfg.values.length>9?'<input type="search" aria-label="Filter options" placeholder="Find an option…">':'')+'<div class="choice-list">'+cfg.values.map(([v,label],i)=>'<button type="button" data-option="'+i+'" aria-pressed="'+(String(v)===String(cfg.value))+'">'+h(label)+'</button>').join('')+'</div><p hidden>No matches</p>';
 document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});
 d.querySelector('input')?.addEventListener('input',e=>{let count=0;for(const el of d.querySelectorAll('[data-option]')){el.hidden=!searchTerms(e.target.value).every(t=>searchText(el.textContent).includes(t));if(!el.hidden)count++}d.querySelector('p').hidden=!!count});
 d.onclick=e=>{if(e.target===d||e.target.closest('[data-close]'))return d.close();const el=e.target.closest('[data-option]');if(!el)return;
 const v=cfg.values[Number(el.dataset.option)][0];d.close();
 if(key.startsWith('session-'))updateSessionPref(key.slice(8),v);
 else if(key==='waypoint')setRouteStop(v);
 else if(key==='sort'){sortFits=v;pages.looks=1;render(true)}
 else changePref(key,v);
 MAIN.querySelector('[data-act="choose:'+key+'"]')?.focus({preventScroll:true})};
 d.showModal()
}
function moreBlock(items,key,card,cls,size=12){
 const shown=Math.min(items.length,(pages[key]||1)*size),left=items.length-shown;
 return '<section class="page-block" id="page-'+key+'" tabindex="-1"><div class="'+cls+'">'+items.slice(0,shown).map(card).join('')+'</div>'+(left>0?'<div class="more-row"><span>Showing '+shown+' of '+items.length+'</span>'+b('more:'+key,'Show '+Math.min(size,left)+' more','secondary')+'</div>':items.length>size?'<p class="more-end">That’s all '+items.length+'.</p>':'')+'</section>'
}
function pageBlock(items,key,card,cls){
 const size=key==='atlas'?8:6,total=Math.max(1,Math.ceil(items.length/size)),page=Math.min(total,key==='atlas'?atlasPage:pages[key]),offset=(page-1)*size;
 const nav=total>1?'<div class="pager">'+b('page:'+key+':'+(page-1),'← Previous','secondary',page===1?'disabled':'')+'<span>'+page+' / '+total+'</span>'+b('page:'+key+':'+(page+1),'Next →','secondary',page===total?'disabled':'')+'</div>':'';
 return '<section class="page-block" id="page-'+key+'" tabindex="-1">'+nav+'<div class="'+cls+'">'+items.slice(offset,offset+size).map(card).join('')+'</div>'+nav+'</section>'
}
function section(title,detail=''){return '<div class="section-head"><h2>'+h(title)+'</h2>'+detail+'</div>'}
function meta(x){return '<div class="meta"><span>'+h(x.region)+'</span><span>~'+x.minutes+' min</span><span>'+h(x.clock)+'</span></div>'}
function tone(x){const c=colors[x.theme]||colors['Hidden places'];return '<span class="glyph-tile" style="--tile:'+c[0]+';--tiletext:'+c[1]+'">'+svg(x.theme)+'</span>'}
function routeCard(x){return '<article class="route-card"><button type="button" class="open" data-act="open:'+x.id+'">'+tone(x)+'<div class="open-text"><div class="theme-label">'+h(x.reference?'Reference lead':x.category||x.kind)+(x.verification?.status==='verified'?' · Verified':'')+(has('done',x.id)?' · Done':'')+'</div><h3>'+h(x.title)+'</h3><p>'+h(state.level==='Discover'?x.theme:x.hook)+'</p>'+meta(x)+'<span class="card-map-quality">'+h(D.questMaps[x.id]?.[0]?mapQuality(D.questMaps[x.id][0]):'No map pin')+'</span></div></button><div class="save-area">'+bookmark(x.id,'icon-button')+'</div></article>'}
function searchBox(value,placeholder){return '<div class="search"><input type="search" id="search" aria-label="'+attr(placeholder)+'" placeholder="'+attr(placeholder)+'" value="'+attr(value)+'" autocomplete="off">'+b('filters',showFilters?'Hide filters':'Filters','secondary','aria-expanded="'+showFilters+'"')+'</div>'}
function matchRoute(x,p,fuzzy=false){
 if(p.exclude&&(has('done',x.id)||has('hidden',x.id)))return false;
 if(p.mode==='Cars'?(x.kind!=='Car hunt'&&x.theme!=='Cars'&&x.category!=='Rare rides'):p.mode!=='All'&&x.mode!==p.mode&&!x.crossover)return false;
 if(p.theme!=='All'&&x.theme!==p.theme)return false;
 if(p.minutes!=='All'&&x.minutes>Number(p.minutes))return false;
 if(p.region!=='All'&&x.region!==p.region)return false;
 if(p.party!=='All'){const allowed={Solo:['Solo','Either','Jason','Lucia','Open'],Jason:['Jason','Solo','Either','Open'],Lucia:['Lucia','Solo','Either','Open'],Duo:['Duo']};if(!allowed[p.party]?.includes(x.party))return false;}
 const clock=x.clock.toLowerCase(),night=/night|midnight|after 02|01:|00:|22:|21:|19:|club|dive/.test(clock),day=/day|sunset|12:00/.test(clock),flex=/any|suggested|recommended/.test(clock);
 if(p.clock==='Day'&&night&&!flex)return false;
 if(p.clock==='Night'&&day&&!night&&!flex)return false;
 const terms=searchTerms(query.Explore);
 const hay=searchText([x.title,x.hook,x.anchor,x.theme,x.region,x.kind,x.category,x.prep,...(x.tags||[]),...(x.steps||[x.note]),...(D.questMaps[x.id]||[]).flatMap(m=>[m.label,m.sourceName,indexPlaces.get(m.id)?.address])].join(' '));
 return matchAll(hay,terms,fuzzy);
}
// Play Session: deterministic local planning. No console or live traffic access.
let sessionConfig=sanitizeSessionConfig(),sessionDraft=null,sessionNotice='';
function activeSessionStop(){return state.session?.stops.find(s=>s.status==='pending')}
function sessionEntry(){
 const s=state.session,active=activeSessionStop();
 return '<section class="session-entry"><div><div class="session-overline">'+(active?'SESSION IN PROGRESS':'PLAY SESSION')+'</div><h2>'+ (active?h(byId[active.id].title):'Plan a play session.')+'</h2><p>'+(active?s.stops.filter(x=>x.status==='done').length+' of '+s.stops.length+' stops discovered · '+s.config.minutes+' min planned':'Choose your time, start and mood. Get up to three mapped stops.')+'</p></div>'+b('sessionOpen',active?'Resume →':'Plan →','primary')+'</section>';
}
function sessionSelect(key,label,values){
 return choice('session-'+key,label,values,sessionConfig[key]);
}
function sessionSummaryMap(stops){
 const entries=stops.map((st,i)=>({st,i,r:byId[st.id],m:D.questMaps[st.id]?.[0],p:sessionPoint(byId[st.id])})).filter(e=>e.p);
 if(!entries.length)return '';
 const start=indexPlaces.get((state.session?.config||sessionConfig).start);
 const extra=start?[placeEntry(start,{label:'Chosen start · '+start.name,role:'start',type:'Other',action:'place:'+start.id})]:[];
 return '<div class="session-map"><div class="map-list-head"><strong>Session on the map</strong><span>Named stops · tap to inspect</span></div>'+routeMapCanvas(entries,null,'fit','sessionPin','session:'+stops.map(s=>s.id).join(','),extra)+'<p class="sub">No turn-by-turn route. Distances and travel allowances are approximate; plan your own route in game.</p></div>';
}
function sessionStopList(stops,active=false){
 const current=active?activeSessionStop():null;
 return '<div class="session-stops">'+stops.map((st,i)=>{const r=byId[st.id],m=D.questMaps[r.id][0],now=current===st,from=sessionPoint(byId[stops.slice(0,i).reverse().find(t=>t.status!=='skipped')?.id]||{})||indexPlaces.get((state.session?.config||sessionConfig).start),to=sessionPoint(r),leg=from&&to?'<small>Map position: '+h(fullBearing(from,to))+' from '+h(from.name)+' (straight line)</small>':'';return '<article class="session-stop '+(now?'current':'')+'"><div class="session-number">'+(i+1)+'</div><div><div class="theme-label">'+h(st.status==='skipped'?'Skipped':st.status==='done'?'Discovered':now?'Next stop':r.kind)+' · '+h(r.region)+'</div><h3>'+h(r.title)+'</h3><p>'+h(r.hook)+'</p><small>'+h(m.label)+' · '+h(mapQuality(m))+'</small><small>~'+r.minutes+' min activity + '+st.travel+' min travel allowance · '+h(r.clock)+' · '+h(r.party)+'</small>'+leg+(now?'<div class="row">'+(r.steps?b('sessionRide','Start / resume ride →','primary'):b('open:'+st.id,'Open this stop →','primary'))+b('sessionSwap','Swap','secondary')+b('sessionSkip','Skip','textbtn')+'</div>':'<div class="row">'+b('open:'+st.id,'View directions →','secondary')+'</div>')+'</div></article>'}).join('')+'</div>';
}
function elapsedText(since){const m=Math.max(0,Math.floor((Date.now()-since)/60000));return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min'}
setInterval(()=>{const el=document.getElementById('session-elapsed');if(el)el.textContent=elapsedText(Number(el.dataset.since))},30000);
function sessionScreen(){
 const s=state.session,active=activeSessionStop();
 let out=b('sessionClose','← Explore','back')+'<div class="eyebrow">PLAY SESSION</div><h1 class="title">'+(s?'Your itinerary':'Plan a play session.')+'</h1>';
 if(s){
  out+='<p class="lead">'+(active?'Take one stop at a time. If something isn’t available, swap or skip.':'Your session is finished. Discoveries stay saved; skipped stops remain available for another day.')+'</p><div class="session-stat"><strong>'+s.stops.filter(x=>x.status==='done').length+' / '+s.stops.length+'</strong><span>discovered</span><strong>~'+sessionTotal(s.stops)+' / '+s.config.minutes+' min</strong><span>planned</span>'+(s.startedAt&&active?'<strong id="session-elapsed" data-since="'+s.startedAt+'">'+elapsedText(s.startedAt)+'</strong><span>elapsed</span>':'')+'</div>'+sessionSummaryMap(s.stops)+sessionStopList(s.stops,true);
  return out+(sessionNotice?'<p class="notice" role="status">'+h(sessionNotice)+'</p>':'')+'<div class="row">'+b('sessionNew',active?'End session & plan another':'Plan another session','secondary')+'</div>';
 }
 const regions=['All',...new Set([...D.routes,...D.pois].map(r=>r.region))].sort((a,b)=>a==='All'?-1:b==='All'?1:a.localeCompare(b));
 const start=indexPlaces.get(sessionConfig.start);
 out+='<p class="lead">Choose a starting place and an amount of real-world play time. We’ll suggest discoveries with mapped starts.</p><div class="session-form"><div class="session-field"><span>Starting point</span>'+(start?'<div class="starting-pin"><strong>'+h(start.address)+'</strong>'+b('sessionClearPin','Clear','textbtn')+'</div>':sessionSelect('region','Region (approximate)',regions.map(x=>[x,x==='All'?'Anywhere in Leonida':x])))+b('sessionChooseMap','Choose a mapped Atlas pin →','secondary full')+'</div><div class="session-field"><span>Time available</span><div class="session-time">'+[15,30,45,60,90].map(n=>b('sessionTime:'+n,n+'m','chip'+(sessionConfig.minutes===n?' active':''),'aria-pressed="'+(sessionConfig.minutes===n)+'"')).join('')+'</div></div>'+interests([['All','Surprise me'],['Side stories','Side stories'],['Supernatural','Mysteries & strange encounters'],['Hidden places','Hidden places'],['Slow living','Slow living'],['Cinema & cars','Cinema & cars'],['Music','Music & nightlife'],['Odd jobs','Odd jobs'],['Quick stops','Quick stops (map pins)'],['Easter eggs','Easter eggs'],['Activities','Activities'],['Sightseeing','Sightseeing'],['Underwater','Underwater (gear required)'],['Flamingos','Flamingos cards'],['Wildlife','Wildlife'],['Together','Together'],['Locals','Locals'],['Chance encounters','Chance encounters'],['Interiors','Interiors'],['Gear','Gear'],['Rare rides','Rare rides'],['Photography','Photography']])+ '<div class="session-pair">'+sessionSelect('clock','Game time',[['Flexible','Flexible / willing to wait'],['Day','Daylight'],['Night','Night']])+sessionSelect('party','Playing as',[['Either','Flexible'],['Solo','Solo'],['Jason','Jason'],['Lucia','Lucia'],['Duo','Together']])+'</div>'+b('sessionGenerate','Build my session →','primary full')+'</div><p class="sub">Times use straight-line distance and assume a five-minute first leg.</p>';
 if(sessionDraft)out+=sessionDraft.length?'<section class="session-preview"><h2>Choose a plan</h2>'+planPicker()+'<p>~'+sessionTotal(sessionDraft)+' min of '+sessionConfig.minutes+' min · '+sessionDraft.length+' mapped '+(sessionDraft.length===1?'stop':'stops')+'</p>'+sessionSummaryMap(sessionDraft)+sessionStopList(sessionDraft)+b('sessionStart','Start this session →','primary full')+'</section>':'<div class="empty" role="status">No suitable mapped stops match these settings and time. Try more time, another region, a flexible character/time or another interest.</div>';
 return out;
}
let scoreKind='Bank',scoreShown=8,scoreWho='Either',scoreSeed=0,scoreEntry=false;
function openScore(placeId){scoreEntry=Boolean(placeId);tab='Explore';view='score';detail=placeId||null;modeRide=false;historyStack=[];if(placeId){const k=classifyTarget(indexPlaces.get(placeId));if(k)scoreKind=k}render()}
function scoreScreen(){
 const target=detail?indexPlaces.get(detail):null;
 let out=b('scoreClose',target?(scoreEntry?'← Back':'← All targets'):'← Explore','back')+'<div class="eyebrow">SCORE PLANNER</div><h1 class="title">'+(target?h(target.name):'Plan a score.')+'</h1>';
 if(!target){
  const from=state.base?indexPlaces.get(state.base):null,list=targetsByKind(gaz,scoreKind,from);
  out+='<p class="lead">Pick a target to see where to change your look, swap the vehicle and lie low. The app cannot see your game, so the numbers and lists below are yours to keep.</p>';
  out+='<div class="chipbar" role="group" aria-label="Target type">'+TARGET_KINDS.map(k=>b('scoreKind:'+k,h(k),'chip'+(k===scoreKind?' active':''),'aria-pressed="'+(k===scoreKind)+'"')).join('')+'</div>';
  out+=section(scoreKind==='Gas station'?'Gas stations':scoreKind+'s','<span>'+list.length+(from?' · nearest to '+h(from.name):'')+'</span>');
  out+='<div class="score-targets">'+list.slice(0,scoreShown).map(p=>b('scoreTarget:'+p.id,'<strong>'+h(p.name)+'</strong><small>'+h(p.area||'Leonida')+(from?' · '+relative(from,p):'')+'</small>','score-target')).join('')+'</div>';
  if(list.length>scoreShown)out+=b('scoreMore','Show more','secondary full');
  if(!from)out+='<p class="small-note">Set a start point in Atlas to sort targets by distance.</p>';
 }else{
  out+='<p class="map-place-heading">'+h(target.area||'Leonida')+' · '+h(classifyTarget(target)||'Place')+'</p><div class="row">'+b('place:'+target.id,'Open on the map','secondary')+'</div>';
  out+=section('Getaway','<span>Straight-line distance</span>')+'<div class="getaway">'+getaway(target,gaz).map(r=>r.place?'<button type="button" class="getaway-row" data-act="place:'+attr(r.place.id)+'"><small>'+h(r.label)+'</small><strong>'+h(r.place.name)+'</strong><span>'+(r.meters>=1000?(r.meters/1000).toFixed(1)+' km':Math.round(r.meters/10)*10+' m')+' · '+h(r.near)+'</span></button>':'<div class="getaway-row"><small>'+h(r.label)+'</small><strong>None mapped</strong></div>').join('')+'</div>';
  const look=freshLook(D.fits,state.hot,scoreWho,scoreSeed);
  out+='<div class="panel"><h3>A fresh look</h3><p class="sub">Police remember the face, clothes, vehicle and partner they saw. Wear something you have not used on a job.</p><div class="chipbar">'+['Either','Jason','Lucia'].map(w=>b('scoreWho:'+w,h(w),'chip'+(w===scoreWho?' active':''),'aria-pressed="'+(w===scoreWho)+'"')).join('')+'</div>'+(look?'<div class="score-look"><strong>'+h(look.name)+'</strong><small>'+h(look.who)+' · '+h(look.style)+'</small></div><div class="row">'+b('open:'+look.id,'See the outfit','secondary')+b('scoreLook','Another look','secondary')+b('hotLook:'+look.id,'Mark as used','textbtn')+'</div>':'<p class="sub">Every outfit is marked as used. Clear some below.</p>')+'<p class="sub">Use a vehicle that is not on your marked list, and split from your partner before the change.</p></div>';
 }
 return out+robberyReading()+lootPanel()+markedPanel()+goesWrongPanel()+'<p class="small-note">Based on community reports about the pre-release game; details may change. Nothing here reads your console.</p>'
}
const ROBBERY_IDS=['n49','n45','n35','n36','n42'];
function robberyReading(){
 const list=ROBBERY_IDS.map(id=>byId[id]).filter(Boolean);
 return list.length?section('Read before you go','<span>'+list.length+' guides and leads</span>')+list.map(x=>summaryLink(x.id,x.reference?'Lead · '+(x.verification?.status||'unchecked'):'Guide · '+(x.verification?.status||'unchecked'))).join(''):''
}
function lootPanel(){
 const l=state.loot,row=(k,label)=>'<div class="loot-row"><span>'+label+'</span><strong>'+currency(l[k])+'</strong><span class="loot-btns">'+b('lootAdd:'+k,'Add','smallbtn')+b('lootSpend:'+k,'Spend','smallbtn')+'</span></div>';
 return '<section class="panel loot-panel"><h3>The take</h3>'+row('bank','In the bank')+row('cash','Cash on you')+row('goods','Stolen goods')+'<p class="loot-risk">At risk if you are caught: <strong>'+currency(atRisk(l))+'</strong></p><div class="row">'+(l.cash?b('lootDeposit','Deposit cash','secondary'):'')+(l.goods?b('lootSell','Goods sold…','secondary'):'')+((l.bank||l.cash||l.goods)?b('lootReset','Reset','textbtn'):'')+'</div><p class="sub">Only money in the bank is safe. Goods become cash when you sell them, so enter what the fence actually paid.</p></section>'
}
function markedPanel(){
 const looks=state.hot.looks.map(id=>byId[id]).filter(Boolean),rides=state.hot.rides;
 return '<section class="panel"><h3>Marked as used</h3><p class="sub">Looks and vehicles the police may recognise. Mark one after a job and avoid it for the next.</p>'+(looks.length||rides.length?'<ul class="marked-list">'+looks.map(f=>'<li><span>'+h(f.name)+'<small>Look</small></span>'+b('hotLookOff:'+f.id,'Clear','textbtn')+'</li>').join('')+rides.map((r,i)=>'<li><span>'+h(r)+'<small>Vehicle</small></span>'+b('hotRideOff:'+i,'Clear','textbtn')+'</li>').join('')+'</ul>':'<p class="sub">Nothing marked.</p>')+'<div class="row">'+b('hotRide','Mark a vehicle','secondary')+'</div></section>'
}
function goesWrongPanel(){
 return '<details class="panel wrong-panel"><summary>If it goes wrong</summary><ol><li>Break line of sight before anything else.</li><li>Leave the hot area. It lingers, and going back can restart the chase.</li><li>Once out of sight, change what they saw: your outfit, your vehicle, or both. Reports say police can remember outfit, vehicle, weapon and your partner.</li><li>Split from your partner if you have one.</li><li>Cash you carry and unsold goods can be lost if you are caught or killed. Banked money is safer.</li></ol></details>'
}
function openSession(){sessionDetailReturn=false;tab='Explore';view='session';detail=null;modeRide=false;historyStack=[];sessionNotice='';render();}
function updateSessionPref(k,v){sessionConfig=sanitizeSessionConfig({...sessionConfig,[k]:v});sessionDraft=null;render(true);}
function sessionRide(){const st=activeSessionStop();if(!st)return;if(byId[st.id].steps){state.active=st.id;save()}openId(st.id,true);}
function finishSessionStop(status){
 const st=activeSessionStop();if(!st)return;st.status=status;
 if(status==='done'&&!has('done',st.id))state.done.push(st.id);
 if(state.active===st.id)state.active=null;
 if(status==='done'){state.base=sessionPoint(byId[st.id]).id;sessionConfig={...sessionConfig,start:state.base,region:'All'}}
 if(status==='skipped')replan(state.session);
 save();openSession();
}
function swapSessionStop(){
 const s=state.session,st=activeSessionStop();if(!st)return;
 const i=s.stops.indexOf(st),spent=sessionTotal(s.stops.slice(0,i).filter(t=>t.status==='done')),old=sessionTotal(s.stops.slice(i)),remaining=Math.max(0,s.config.minutes-spent);
 const prior=s.stops.slice(0,i).reverse().find(x=>x.status==='done'),point=prior?sessionPoint(byId[prior.id]):indexPlaces.get(s.config.start);
 const replacement=buildSession(s.config,s.stops.map(x=>x.id),point,Math.min(remaining,old),Math.min(3-i,s.stops.length-i));
 if(!replacement.length){sessionNotice='No alternative fits your remaining estimate and choices. You can skip, or end and plan another session.';render(true);return}
 s.stops.splice(i,s.stops.length-i,...replacement);if(state.active===st.id)state.active=null;save();sessionNotice='Remaining stops updated; completed discoveries were preserved.';render(true);
}

const collections=[
 ['Easter eggs','Easter eggs & mysteries','Supernatural','Secrets, puzzles and strange details'],
 ['Side stories','Side stories','Odd jobs','People, encounters and optional quests'],
 ['Activities','Activities','Cinema & cars','Races, games and everyday activities'],
 ['Collectibles','Collectibles','Cinema & cars','Rare rides, cards and gear to hunt down'],
 ['POI','Points of interest','map','Mapped stops from community data, also a layer on the Atlas'],
 ['Flamingos','Vice City Flamingos','map','Collectible cards by player, colour and location'],
 ['Photography','Photo stops','Sightseeing','Camera angles to try at six mapped landmarks'],
 ['Guided outings','All guides','Explore','Step-by-step directions and conditions'],
 ['Reference leads','Research leads','Hidden places','Incomplete or unverified directions']
].filter(c=>collectionRoutes(c[0]).length);
function flamingosProgress(){
 const cards=D.routes.filter(r=>r.category==='Flamingos');
 const found=cards.filter(r=>has('done',r.id)).length;
 return found+' of '+cards.length+' found';
}
function collectionRoutes(scope){
 if(scope==='Photography')return [...D.routes,...D.pois].filter(r=>r.photoTip);
 if(scope==='POI')return D.pois;
 if(scope==='All')return allRoutes;
 if(scope==='Guided outings')return D.routes;
 if(scope==='Reference leads')return D.references;
 if(scope==='Side stories')return D.routes.filter(r=>r.mode==='Side stories');
 if(scope==='Easter eggs')return D.routes.filter(r=>r.type==='Easter egg'||r.type==='Mystery'||r.category==='Easter eggs');
 if(scope==='Collectibles')return D.routes.filter(r=>r.type==='Collectible');
 return D.routes.filter(r=>r.category===scope)
}
function mappedDiscovery(r){if(!r)return false;const m=D.questMaps[r.id]?.[0];const p=m&&indexPlaces.get(m.id);return !r.reference&&p&&!m.conflict&&['point','landmark'].includes(m.kind)&&!placeStatus(p)&&!has('hidden',r.id)&&!has('done',r.id)}
function shownRecent(){try{return JSON.parse(localStorage.getItem('backseat-shown')||'[]').filter(id=>byId[id])}catch{return []}}
function pickContext(){
 const recent=shownRecent(),from=state.base?indexPlaces.get(state.base):null;
 return {recent,seen:state.seen,done:state.done,allItems:[...D.routes,...D.pois],last:recent.slice(-3).map(id=>byId[id]).filter(Boolean),near:from?x=>{const q=sessionPoint(x);return q?dist(from,q):null}:null};
}
function chooseSurprise(){
 const pool=[...D.routes,...D.pois].filter(mappedDiscovery).filter(r=>!r.conditional&&!['Underwater','Flamingos'].includes(r.category)&&!/return days later|final ritual|several days|multi.day/i.test(r.clock||''));
 const ctx=pickContext(),picked=choose(pool,ctx);
 if(!picked)return null;
 pickWhy=whyPicked(picked,ctx);
 try{localStorage.setItem('backseat-shown',JSON.stringify(pushRecent(ctx.recent,picked.id)))}catch{}
 return picked.id
}
function discoveryCard(r,why,another){
 const m=D.questMaps[r.id]?.[0],p=m&&indexPlaces.get(m.id),loc=p?.area||r.region,css=p?'--map-x:'+Math.max(0,Math.min(100,p.x/ATLAS_WIDTH*100))+'%;--map-y:'+Math.max(0,Math.min(100,p.y/ATLAS_HEIGHT*100))+'%':'';
 return '<article class="discovery-feature"><div class="discovery-art" style="'+css+'"><span>'+svg(r.theme)+'</span><small>'+h(r.poi?'Map spot':r.category||r.theme)+'</small></div><div class="discovery-content"><div class="discovery-location">'+h(loc)+' · ~'+r.minutes+' min · '+h(m?mapQuality(m):'No pin')+'</div><h3>'+h(r.title)+'</h3><p>'+h(state.level==='Discover'?r.theme:r.hook)+'</p>'+(why?'<p class="pick-why">'+h(why)+'</p>':'')+'<div class="row">'+b('open:'+r.id,'Open →','primary')+(another?b('shuffle','Another ↻','secondary'):'')+bookmark(r.id)+'</div></div></article>'
}
function huntBar(){
 const total=allRoutes.length,left=allRoutes.filter(x=>!has('done',x.id)).length;
 const parts=HUBS.map(hub=>{const items=hubItems(hub,allRoutes),pr=hubProgress(items,state.done);return items.length?'<i style="flex:'+items.length+';--accent:'+hub.accent+'"><em style="width:'+pr.pct+'%"></em></i>':''}).join('');
 return b('hub:Left','<span class="hunt-top"><strong><b>'+left+'</b> left to find</strong><span>'+(total-left)+' of '+total+' found ›</span></span><span class="hunt-bar" aria-hidden="true">'+parts+'</span>','hunt')
}
function exploreHome(){
 const active=byId[state.active],activeCount=active?(state.steps[active.id]||[]).length:0;
 if(!surpriseId||!mappedDiscovery(byId[surpriseId])||byId[surpriseId].conditional||byId[surpriseId].category==='Flamingos')surpriseId=chooseSurprise();
 const pick=byId[surpriseId];
 let out='<div class="explore-home"><div class="home-heading"><div><h1 class="title">Explore Leonida.</h1><p class="sub">Find somewhere worth going next.</p></div><span class="home-count">'+D.routes.length+' guides · '+D.pois.length+' map stops</span></div>';
 out+=huntBar();
 const onRoute=Boolean(active&&active.steps&&!has('done',active.id)&&active.id!==activeSessionStop()?.id);
 if(onRoute){out=out.replace('class="explore-home"','class="explore-home on-route"');out+=b('resume:'+active.id,'<div><span>On your route · '+activeCount+'/'+active.steps.length+' steps</span><strong>'+h(active.title)+'</strong></div><strong>Resume →</strong>','resume')}
 out+='<div class="home-top">';
 out+=pick?'<div class="pick-for-you"><div class="eyebrow">Pick for you</div>'+discoveryCard(pick,pickWhy,true)+'</div>':'<div class="empty">You have discovered or hidden all mapped suggestions. Browse the full catalogue to revisit places.</div>';
 out+='<div class="home-launch single">'+sessionEntry()+'</div>';out+='</div>';
 out+=section('Library',b('catalog:All','Browse all '+allRoutes.length+' →','textbtn'))+libraryTiles();
 out+='<div id="around19">'+around()+'</div>';
  out+='<div class="home-more">'+b('tab:Scenes','<strong>Scenes</strong><span>Look, ride and route →</span>','home-more-link')+b('catalog:Guided outings','<strong>All guides</strong><span>'+collectionRoutes('Guided outings').length+' step-by-step routes →</span>','home-more-link')+b('catalog:Reference leads','<strong>Research leads</strong><span>'+D.references.length+' less certain →</span>','home-more-link')+b('reading','<strong>Field collections</strong><span>Curated trails →</span>','home-more-link')+b('scoreOpen','<strong>Score planner</strong><span>Banks, stores and getaways →</span>','home-more-link')+'</div></div>';return out
}
function filterSummary(p){return [['mode','Type'],['theme','Theme'],['minutes','Duration'],['clock','Time'],['party','Character'],['region','Region']].filter(([k])=>p[k]!=='All').map(([k,label])=>[k,label+': '+(k==='minutes'?'≤'+p[k]+' min':p[k])])}
function exploreBrowse(){
 const p=state.prefs,base=collectionRoutes(catalogScope),terms=searchTerms(query.Explore);
 let pool=base.filter(x=>matchRoute(x,p));
 let fuzzyUsed=false;if(!pool.length&&terms.length){pool=base.filter(x=>matchRoute(x,p,true));fuzzyUsed=pool.length>0}
 pool.sort((a,z)=>rank(z)-rank(a));
 const active=filterSummary(p),description=collections.find(c=>c[0]===catalogScope)?.[3]||'Search across all guides, quick stops and research leads.';
 let s=b('exploreHome','← Explore home','back')+'<div class="browse-heading"><h1 class="title">'+h(catalogScope==='All'?'Browse discoveries':collections.find(c=>c[0]===catalogScope)?.[1]||catalogScope)+'</h1><p class="sub">'+h(description)+'</p></div>'+searchBox(query.Explore,'Search all places, encounters, themes');
 if(catalogScope==='Flamingos')s+='<section class="panel"><strong>'+flamingosProgress()+'</strong><p>Match the player and colour in your game. Mark each card discovered here to count it on this device.</p><details><summary>Reveal the set reward</summary><p>Guides report that the full set unlocks the Bubblegum filter cheat after the story.</p></details></section>';
 s+='<div class="browse-collection-strip" aria-label="Discovery collections">'+[['All','All'],...collections.map(c=>[c[0],c[1]])].map(([v,l])=>b('catalog:'+v,h(l)+' <small>'+collectionRoutes(v).length+'</small>','chip'+(catalogScope===v?' active':''),'aria-pressed="'+(catalogScope===v)+'"')).join('')+'</div>';
 s+='<div class="filter-summary">'+b('exclude',p.exclude?'Unvisited only ✓':'Include discovered','chip'+(p.exclude?' active':''),'aria-pressed="'+p.exclude+'"')+active.map(([k,v])=>b('pref:'+k+':All',h(v)+' ×','chip active','aria-label="Remove '+h(v)+' filter"')).join('')+(active.length?b('clearFilters','Clear filters','textbtn'):'')+'</div>';
 if(showFilters)s+='<div class="browse-filter-panel">'+segment(['All','Free roam','Side stories','Cars'],'mode',p.mode)+chips(['All',...new Set(allRoutes.map(x=>x.theme))],'theme',p.theme)+'<div class="filters">'+select('minutes',[['All','Any duration'],['15','≤15 min'],['30','≤30 min'],['45','≤45 min'],['60','≤60 min'],['90','≤90 min']],'Session duration')+select('clock',[['All','Any game time'],['Day','Daylight'],['Night','After dark']],'Game time')+select('party',[['All','Anyone'],['Solo','Solo'],['Jason','Jason'],['Lucia','Lucia'],['Duo','Together']],'Playing as')+select('region',[['All','All regions'],...Array.from(new Set(allRoutes.map(x=>x.region))).sort().map(x=>[x,x])],'Region')+'</div></div>';
 s+=section('Results','<span aria-live="polite">'+pool.length+' of '+base.length+'</span>');
 if(fuzzyUsed)s+='<p class="sub">Showing close matches for “'+h(query.Explore)+'”.</p>';
 const bulk=pool.filter(x=>!has('done',x.id));if(catalogScope!=='All'&&catalogScope!=='Reference leads'&&bulk.length>1)s+='<div class="row bulk-row">'+b('bulkDone:'+catalogScope,'I’ve already done all '+bulk.length+' of these','textbtn')+'</div>';
 s+=pool.length?pageBlock(pool,'browse',routeCard,'cards'):'<div class="empty">No matches in this collection with these filters. '+b('clearFilters','Clear filters','secondary')+' '+(catalogScope!=='All'?b('catalog:All','Search all discoveries','secondary'):'')+(terms.length?b('clearSearch','Clear search','secondary'):'')+'</div>';

 return s
}
function ring(pct,color){const {circumference,offset}=ringDash(pct,15);return '<svg class="ring" viewBox="0 0 36 36" width="40" height="40" role="img" aria-label="'+pct+' percent found"><circle cx="18" cy="18" r="15" fill="none" stroke="#ffffff17" stroke-width="3"/><circle class="ring-arc" cx="18" cy="18" r="15" fill="none" stroke="'+color+'" stroke-width="3" stroke-linecap="round" stroke-dasharray="'+circumference+'" stroke-dashoffset="'+offset+'" transform="rotate(-90 18 18)"/></svg>'}
function libraryTiles(){
 const tile=(act,color,icon,label,blurb,count,i)=>b(act,'<span class="lib-ring"><span class="lib-glyph">'+svg(icon)+'</span></span><span class="lib-copy"><strong>'+h(label)+'</strong><small>'+h(blurb)+'</small><span class="lib-count">'+count+'</span></span>','lib-tile','style="--accent:'+color+';--i:'+i+'"');
 const tiles=HUBS.map((hub,i)=>{const items=hubItems(hub,allRoutes),pr=hubProgress(items,state.done);return b('hub:'+hub.id,'<span class="lib-ring">'+ring(pr.pct,hub.accent)+'<span class="lib-glyph">'+svg(hub.glyph)+'</span></span><span class="lib-copy"><strong>'+h(hub.label)+'</strong><small>'+h(hub.blurb)+'</small><span class="lib-count">'+(pr.found?pr.found+' of '+pr.total+' found':pr.total+' to find')+(pr.pct===100?' ✓':'')+'</span></span>','lib-tile','style="--accent:'+hub.accent+';--i:'+i+'"')});
 tiles.push(tile('catalog:POI','#9fd0e8','map','Map stops','Mapped places worth a detour',D.pois.length+' stops',HUBS.length));
 tiles.push(tile('tab:Wardrobe','#ffb3c7','Wardrobe','Outfits','Recipes, shops and prices',D.fits.length+' looks',HUBS.length+1));
 return '<div class="library">'+tiles.join('')+'</div>'
}
function hubDef(id){return id==='Left'?{id:'Left',label:'Left to find',accent:'#f7bd87',glyph:'Explore'}:HUBS.find(x=>x.id===id)||HUBS[0]}
const openGroups=new Set();
document.addEventListener('toggle',e=>{const g=e.target.dataset?.group;if(!g)return;if(e.target.open)openGroups.add(g);else openGroups.delete(g)},true);
function hubRow(x,cars){
 const done=has('done',x.id),{livery,model}=splitTitle(x.title),conf=x.verification?.status;
 return '<div class="hub-row'+(done?' found':'')+'"><button type="button" class="found-box'+(done?' on':'')+'" data-act="hubFound:'+x.id+'" aria-pressed="'+done+'" aria-label="'+(done?'Unmark ':'Mark ')+attr(x.title)+(done?' as not found':' as found')+'"></button><button type="button" class="hub-open" data-act="open:'+x.id+'"><span class="hub-name">'+(livery?'<small>'+h(livery)+'</small>':'')+'<strong>'+h(model)+'</strong></span><span class="hub-meta"><span class="dot'+(conf==='verified'?' sure':'')+'" title="'+(conf==='verified'?'Confirmed by independent sources':x.reference?'Lead: less certain':'Single source or unconfirmed')+'"></span>'+(cars?'<em>'+h(carKind(x))+'</em>':'')+'<span>'+h(x.region)+'</span></span><span class="hub-chev">›</span></button></div>'
}
function hubScreen(){
 const hub=hubDef(catalogScope),left=hub.id==='Left',base=left?allRoutes:hubItems(hub,allRoutes),pr=hubProgress(base,state.done),all=sortAZ(left?base.filter(x=>!has('done',x.id)):base);
 const regions=['All',...new Set(all.map(x=>x.region))].sort((a,c)=>a==='All'?-1:c==='All'?1:a.localeCompare(c));
 const facet=carKind,kinds=hub.id==='Cars'?['All',...new Set(all.map(facet))].sort((a,c)=>a==='All'?-1:c==='All'?1:a.localeCompare(c)):['All'];
 const list=all.filter(x=>(hubFilter.region==='All'||x.region===hubFilter.region)&&(hubFilter.kind==='All'||facet(x)===hubFilter.kind)&&(!hubFilter.missing||!has('done',x.id)));
 let out=b('exploreHome','← Explore','back')+'<div class="hub-head" style="--accent:'+hub.accent+'"><div class="hub-title"><span class="lib-ring">'+ring(pr.pct,hub.accent)+'<span class="lib-glyph">'+svg(hub.glyph)+'</span></span><div><div class="eyebrow">'+(left?'Across the Library':'Library')+'</div><h1 class="title">'+h(hub.label)+'</h1></div></div>';
 out+='<div class="hub-progress" role="progressbar" aria-valuemin="0" aria-valuemax="'+pr.total+'" aria-valuenow="'+pr.found+'" aria-label="Found"><div style="width:'+pr.pct+'%"></div></div><div class="hub-sub"><span><strong>'+pr.found+'</strong> of '+pr.total+' found</span>'+b('hubMap:'+hub.id,svg('map')+' Show on map','smallbtn')+'</div></div>';
 if(!left&&pr.found<pr.total)out+='<div class="bulk-row">'+b('hubBulk:'+hub.id,'I’ve already found all '+(hubFilter.region==='All'&&hubFilter.kind==='All'?'the remaining '+(pr.total-pr.found):'listed below'),'textbtn')+'</div>';
 const filtered=hubFilter.region!=='All'||hubFilter.kind!=='All'||hubFilter.missing;
 out+='<details class="hub-filters"'+(filtered?' open':'')+'><summary>Filters<span>'+list.length+' shown</span></summary><div class="chipbar" aria-label="Region">'+regions.map(r=>b('hubRegion:'+r,h(r==='All'?'All regions':r),'chip'+(hubFilter.region===r?' active':''),'aria-pressed="'+(hubFilter.region===r)+'"')).join('')+'</div>';
 if(kinds.length>1)out+='<div class="chipbar" aria-label="Kind">'+kinds.map(k=>b('hubKind:'+k,h(k==='All'?'All kinds':k),'chip'+(hubFilter.kind===k?' active':''),'aria-pressed="'+(hubFilter.kind===k)+'"')).join('')+'</div>';
 out+='<div class="chipbar">'+b('hubMissing','Not found yet','chip'+(hubFilter.missing?' active':''),'aria-pressed="'+hubFilter.missing+'"')+(filtered?b('hubClear','Clear filters','chip clear'):'')+'</div></details>';
 if(!list.length)return out+'<div class="empty">Nothing matches these filters.<br>'+b('hubClear','Clear filters','secondary')+'</div>';
 if(left){
  const groups=HUBS.map(g=>[g,list.filter(x=>hubOf(x).id===g.id)]).filter(([,items])=>items.length);
  return out+groups.map(([g,items])=>'<details class="hub-group" data-group="'+g.id+'" style="--accent:'+g.accent+'"'+(filtered||openGroups.has(g.id)?' open':'')+'><summary>'+h(g.label)+' · '+items.length+'</summary><div class="hub-list">'+items.map(x=>hubRow(x,false)).join('')+'</div></details>').join('')
 }
 let letter='',rows='';const letters=[];
 for(const x of list){const L=letterOf(x);
  if(L!==letter){letter=L;letters.push(L);rows+='<div class="hub-letter" id="hub-'+(L==='#'?'num':L)+'">'+L+'</div>'}
  rows+=hubRow(x,hub.id==='Cars')}
 out+='<div class="hub-list">'+rows+'</div><nav class="alpha-strip" aria-label="Jump to letter">'+letters.map(L=>'<a href="#hub-'+(L==='#'?'num':L)+'" data-alpha="'+L+'">'+L+'</a>').join('')+'</nav>';
 return out
}
function explore(){return explorePage==='browse'?exploreBrowse():explorePage==='hub'?'<div class="hub" style="--accent:'+hubDef(catalogScope).accent+'">'+hubScreen()+'</div>':exploreHome()}
function nearbyDiscoveries(p,excluded=[],limit=4){if(!p||mapPrecision(p)==='area'||placeStatus(p))return [];return [...D.routes,...D.pois].filter(r=>mappedDiscovery(r)&&!r.conditional&&r.category!=='Flamingos'&&!excluded.includes(r.id)).map(r=>({r,d:dist(p,sessionPoint(r))})).filter(x=>x.d<=3500).sort((a,b)=>a.d-b.d||rank(b.r)-rank(a.r)).slice(0,limit)}
function nearbyCards(p,excluded=[]){const hits=nearbyDiscoveries(p,excluded);return hits.length?section('Discoveries nearby','<span>Straight-line distance</span>')+'<div class="nearby-discoveries">'+hits.map(({r,d})=>b('open:'+r.id,tone(r)+'<span><strong>'+h(r.title)+'</strong><small>'+h(r.category||r.theme)+' · ~'+r.minutes+' min</small></span><em>'+h(d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km')+' ›</em>','nearby-discovery')).join('')+'</div>':''}
function verificationNote(v){
 if(!v)return '';
 const lead={verified:'Checked '+v.checked+': '+v.independent+' independent guides agree on the location and trigger.',agreed:'Checked '+v.checked+': the guides agree, but they may share a source, so this counts as one.','single-source':'Checked '+v.checked+': only one source could be read. Treat the details as unconfirmed.',unconfirmed:'Checked '+v.checked+': no readable page confirms where this is or how it triggers. Treat every detail as unverified.',disputed:'Checked '+v.checked+': guides disagree on the core of this encounter.'}[v.status];
 return '<p><b>'+h(lead)+'</b></p>'+(v.conflicts?.length?'<p class="sub">Notes from checking:</p><ul class="source-list">'+v.conflicts.map(c=>'<li>'+h(c)+'</li>').join('')+'</ul>':'')+(v.note?'<p class="sub">'+h(v.note)+'</p>':'')+(v.unreadable?.length?'<p class="sub">Could not be read automatically: '+v.unreadable.map(u=>h(hostOf(u))).join(', ')+'.</p>':'');
}
function sources(x){return '<details id="sources-panel"><summary>Sources & reliability</summary>'+verificationNote(x.verification)+'<p>'+h(x.certainty||'Community guide')+'. '+(x.sources?.length>1?'Multiple listed guide links; not necessarily independent.':'One listed source; check reported conditions.')+' Durations are estimates, not in-game verification.</p><ul class="source-list">'+(x.sources||[]).map(u=>'<li><a href="'+attr(sourceURL(u))+'" target="_blank" rel="noopener noreferrer">'+h(hostOf(u))+' ↗</a></li>').join('')+'</ul></details>'}
const questMapState=new Map();
const MAP_TIPS_KEY='backseat-hints-v1';
let seenHints={};
try{seenHints=JSON.parse(localStorage.getItem(MAP_TIPS_KEY)||'{}')||{}}catch{}
function contextHint(id,copy){return seenHints[id]?'':'<div class="context-hint"><span>'+h(copy)+'</span>'+b('hint:'+id,'×','hint-close','aria-label="Dismiss tip"')+'</div>'}
function dismissHint(id){seenHints[id]=true;try{localStorage.setItem(MAP_TIPS_KEY,JSON.stringify(seenHints))}catch{}}
function mapQuality(m){return m.conflict?'Position disputed':m.cross!=null?'Two maps agree':m.kind==='point'?'Community destination':m.kind==='landmark'?'Named landmark':'Area only'}
function routeMapCanvas(entries,focused,z,action='routeStop',key='route:'+detail,extras=[]){
 const pins=entries.map((e,i)=>({p:e.p,label:e.m.label,type:'Activities',kind:e.m.kind,number:e.i!==undefined?e.i+1:i+1,selected:focused===e||Boolean(e.st&&e.st===activeSessionStop()),status:e.st?.status,action:action==='sceneStop'?'open:'+e.x.id:action+':'+i}));
 return cartography(key,[...pins,...extras],{focus:focused?.p,title:'Map of '+(focused?.m.label||'the itinerary')});
}
function routeMap(x){
 const entries=(D.questMaps[x.id]||[]).map((m,i)=>({m,p:indexPlaces.get(m.id),i})).filter(e=>e.p);
 const zstate=questMapState.get(x.id)||{stop:0,z:1};const focus=entries[Math.min(zstate.stop,entries.length-1)];
 let out='<section class="quest-map" id="routeMap"><div class="quest-map-header"><div><h2>Map & waypoints</h2><p>'+(!entries.length?'No exact map pin yet':entries.length===1?'One mapped location':entries.length+' map references')+'</p></div><span class="map-quality '+(focus?.m.kind||'area')+'">'+(focus?mapQuality(focus.m):'No pin')+'</span></div>';
 if(!focus)return out+'<p class="notice">No reliable position found for this lead. There is no destination pin to navigate to. Check the in-game mission marker if available.</p>'+b('tab:Atlas','Explore named places in Atlas','secondary full')+'</section>';
 const {m,p}=focus,near=m.kind==='area'?null:namedAnchor(p,indexPlaces.get(m.near)),extra=near&&!entries.some(e=>e.p.id===near.id)?[placeEntry(near,{role:'reference',type:'Sights',kind:'landmark'})]:[];
 out+='<div class="quest-location"><div class="waypoint-heading">'+mapBadge({number:focus.i+1,kind:m.kind,type:'Activities',selected:true})+'<div><b>'+h(m.label)+'</b><p>'+h(p.area||x.region)+'</p></div></div><p class="sub">'+(m.kind==='point'?'Set the in-game waypoint on this reported site. The encounter may not spawn.':m.kind==='landmark'?'Find this named landmark first; the actual entrance or objective may be nearby.':'Approximate area only — not a precise waypoint. Look for an in-game marker.')+'</p></div>';
 out+=reliability(m)+routeMapCanvas(entries,focus,zstate.z,'routeStop','route:'+x.id,extra)+orientationCard(p,near);
 if(entries.length>1){
  out+='<div class="map-stop-directory"><div class="map-list-head"><strong>Map references</strong><span>Choose a name to focus the map</span></div>';
  if(entries.length>6)out+=choice('waypoint','Choose a waypoint',entries.map((e,i)=>[i,e.m.label+' · '+mapQuality(e.m)]),zstate.stop);
  out+=(entries.length>6?'<details><summary>All '+entries.length+' map references</summary>':'')+entries.map((e,i)=>b('routeStop:'+i,mapBadge({number:e.i+1,kind:e.m.kind,type:'Activities',selected:i===zstate.stop})+'<span><strong>'+h(e.m.label)+'</strong><small>'+h(mapQuality(e.m))+' · '+h(e.p.area||x.region)+'</small></span><em>'+(i===zstate.stop?'Selected':'Center ›')+'</em>','map-directory-row'+(i===zstate.stop?' selected-row':''),'aria-pressed="'+(i===zstate.stop)+'"')).join('')+(entries.length>6?'</details>':'')+'</div>';
 }
 out+=b('place:'+p.id,'Explore surrounding places in Atlas →','secondary full');
 out+='<details class="map-source"><summary>Map accuracy & source</summary><p>'+h(m.verification)+(m.sourceName?' · Source label: '+h(m.sourceName):'')+' · <a href="'+attr(sourceURL(m.url))+'" target="_blank" rel="noopener noreferrer">'+h(m.provider)+'</a>. Positions are reprojected onto the embedded GTADB map. Backseat has not independently visited this location in game.</p>'+mapCredit+'</details>';
 if(x.mapPhoto)out+='<details class="map-source"><summary>Original guide image (may contain spoilers)</summary>'+(state.remote?'<img class="reference-map-photo" loading="lazy" referrerpolicy="no-referrer" src="'+attr(sourceURL(x.mapPhoto))+'" alt="Original guide location reference">':'<p class="sub">Online images are disabled.</p>')+'</details>';
 return out+'</section>';
}
function setRouteStop(id){const x=byId[detail],q=(D.questMaps[x?.id]||[]).filter(m=>indexPlaces.has(m.id)),i=Number(id);if(!Number.isInteger(i)||i<0||i>=q.length)return;questMapState.set(x.id,{stop:i,z:1});resetMap('route:'+x.id);render(true);requestAnimationFrame(()=>$('#routeMap')?.scrollIntoView({block:'start',behavior:motion()}))}
function sceneRouteMap(stops){
 const entries=stops.map((x,i)=>({x,i,m:D.questMaps[x.id]?.[0]})).filter(x=>x.m).map(x=>({...x,p:indexPlaces.get(x.m.id)})).filter(x=>x.p);
 if(!entries.length)return '<p class="notice">No mapped stops for this outing.</p>';
 return '<section class="quest-map"><div class="quest-map-header"><div><h2>Outing map</h2><p>'+entries.length+' of '+stops.length+' stops mapped · tap a pin or name to open the guide.</p></div></div>'+routeMapCanvas(entries,null,'fit','sceneStop','scene:'+detail)+'<div class="scene-map-stops">'+entries.map(e=>b('open:'+e.x.id,mapBadge({number:e.i+1,kind:e.m.kind,type:'Activities'})+'<div><b>'+h(e.x.title)+'</b><small>'+h(e.m.label)+' · '+h(mapQuality(e.m))+' · '+h(e.p.area||e.x.region)+'</small></div>','scene-map-stop')).join('')+'</div>'+(entries.length<stops.length?'<p class="sub">Unmapped stops remain listed under The route; no waypoint has been invented.</p>':'')+'</section>';
}

function requirementChips(x){const c=sortChips(prepChips(x.prep));return c.length?'<ul class="req-chips" aria-label="Requirements">'+c.map(k=>'<li class="req '+k.kind.toLowerCase()+'"><small>'+h(k.kind)+'</small>'+h(k.text)+'</li>').join('')+'</ul>':''}
function confidenceChip(x){
 const v=x.verification;if(!v)return '';
 const map={verified:['Verified','sure'],agreed:['Sources agree','sure'],'single-source':['One source','soft'],unconfirmed:['Unconfirmed','soft'],disputed:['Disputed','soft']},m=map[v.status];
 return m?'<button type="button" class="conf-chip '+m[1]+'" data-act="openSources" aria-label="'+attr(m[0])+'. Show sources"><i></i>'+h(m[0])+'</button>':''
}
function notePanel(id){
 const text=state.notes[id];
 return '<div class="panel note-panel"><h3>Your note</h3>'+(text?'<p class="note-text">'+h(text)+'</p>'+b('note:'+id,'Edit note','textbtn'):'<p class="sub">Keep a reminder about this, such as where you parked or what is still missing.</p>'+b('note:'+id,'Add a note','secondary'))+'</div>'
}
function fact(label,val){return '<div class="fact"><label>'+h(label)+'</label><strong>'+h(val)+'</strong></div>'}
// Tiered hints: a step with `hints[i]=[nudge,directions]` shows a nudge first, then directions, then the full step.
const HINT_TIERS=['Nudge','Directions'];
let hintShown={};
function hintLevel(x,i,level){const t=x.hints?.[i];if(!t||level==='Reveal')return 2;return hintShown[x.id+':'+i]||0}
function hintBlock(x,i,level){
 const lv=hintLevel(x,i,level),t=x.hints?.[i];
 if(lv>=2||!t)return '<p id="ride-step" class="ride-step">'+h(x.steps[i])+'</p>';
 const next=lv===0?'Need more? Show directions':'Show the full step';
 return '<div class="hint-tier">'+HINT_TIERS[lv]+'</div><p id="ride-step" class="ride-step">'+h(t[lv])+'</p>'+b('stepHint:'+x.id+':'+i,next+' →','textbtn hint-more');
}
function detailRoute(x){
 const level=guideOverride||state.level;const checks=state.steps[x.id]||[],current=x.steps.findIndex((_,i)=>!checks.includes(i));
 const count=checks.length,total=x.steps.length,done=has('done',x.id),inSession=activeSessionStop()?.id===x.id;
 let content='<div class="detail-wrap">'+detailBar(x.id)+'<div class="eyebrow">'+h(x.kind)+' · '+h(x.theme)+'</div><div class="detail-top"><h1 class="title">'+h(x.title)+'</h1>'+bookmark(x.id)+'</div><p class="lead">'+h(level==='Discover'?x.theme+' · '+x.region:x.hook)+'</p><div class="factgrid">'+fact('Session','~'+x.minutes+' min')+fact('In-game time',x.clock)+fact('Area',x.region)+fact('Play as',x.party)+'</div>'+requirementChips(x)+confidenceChip(x);
 content+=segment19(guideLevels,level,'override');
 if(level==='Discover'&&!modeRide)return content+'<div class="panel"><h3>'+h(x.region)+'</h3><p>Choose Guide for a map and directions, or Reveal for available answers.</p></div>'+rabbit(x)+'</div>';
 if(inSession)content+='<div class="session-route-actions"><b>Current Play Session stop</b><p>Finish only when you have actually reached the discovery.</p><div class="row">'+b('sessionOpen','← Itinerary','secondary')+b('sessionSkip','Skip stop','textbtn')+'</div></div>';
 let ride='';
 const rideTop='<div class="ride-top"><strong>'+h(x.title)+'</strong>'+b('rideOff','Exit','smallbtn')+'</div>';
 if(modeRide&&!x.reference){
  if(current<0){ride+='<section class="ride-mode">'+rideTop+'<div class="eyebrow">Route complete</div><h2 class="headline">You reached the end.</h2><p>'+h(level==='Reveal'?x.finish:'Mark discovered after you have visited the site.')+'</p>'+(inSession?b('sessionFinish','Discovered · next stop →','primary full'):b('complete:'+x.id,done?'Undo completed':'Mark as discovered','primary full'))+'</section>';}
  else{ride+='<section class="ride-mode">'+rideTop+'<div class="eyebrow">Step '+(current+1)+' of '+total+'</div><div class="progress-track"><div style="width:'+count/total*100+'%"></div></div>'+hintBlock(x,current,level)+''+(canSpeak?b('rideSpeak','Read aloud · '+(rideSpeak?'on':'off'),'textbtn ride-speak','aria-pressed="'+rideSpeak+'"'):'')+'<div class="row stretch">'+b('routeLocate','Map','secondary')+b('step:'+x.id+':'+current,'Done · next →','primary')+'</div></section>';}
 }
 if(ride)content=content.replace('<div class="detail-wrap">',()=>'<div class="detail-wrap">'+ride);
 if(x.reference)content+='<p class="ref-banner">'+h(leadNotice(x,Boolean(D.questMaps[x.id]?.length)))+'</p>';
 if(!x.reference&&!modeRide)content+='<div class="row route-start">'+b('ride:'+x.id,count?'Resume ride →':'Start ride →','primary')+b('routeLocate','Locate on map ↓','secondary')+'</div>';
 content+=routeMap(x);
 if(!x.reference)content+=contextHint('ride','Ride mode shows one direction at a time. Map waypoints stay available; optional answers are tucked away.');
 if(x.photoTip)content+='<div class="panel"><h3>Try this shot</h3><p>'+h(x.photoTip)+'</p></div>';
 if(x.category==='Flamingos')content+=b('catalog:Flamingos','Vice City Flamingos · '+flamingosProgress()+' →','secondary full');
 if(x.variable)content+='<p class="small-note">Chance sighting · This pin marks a reported area. An appearance or repeat visit is never guaranteed.</p>';
 if(x.prep)content+='<div class="panel"><h3>Before you head out</h3><div>'+h(x.prep)+'</div></div>';
 if(modeRide&&!x.reference)content+='<details><summary>See remaining directions and clues</summary>';content+=section('Directions','<span>'+count+'/'+total+' steps</span>');
 
 content+='<div class="route-steps">'+x.steps.map((step,i)=>'<button type="button" class="step '+(checks.includes(i)?'completed':i===current?'current':'')+'" data-act="step:'+x.id+':'+i+'" aria-pressed="'+checks.includes(i)+'"><span class="step-no">'+(checks.includes(i)?'✓':i+1)+'</span><span class="step-copy">'+h(step)+'</span></button>').join('')+'</div>';
 if(level==='Reveal'&&x.finish)content+='<div class="panel finish"><h3>When you know you’re done</h3>'+h(x.finish)+'</div>';
 if(x.retry)content+='<div class="notice"><b>Not showing up?</b><br>'+h(x.retry)+'</div>';
 if(x.spoiler)content+='<details '+(level==='Reveal'?'open':'')+'><summary>Reveal payoff / puzzle answer</summary><p>'+h(x.spoiler)+'</p></details>';
 if(x.next&&byId[x.next])content+='<div class="panel"><h3>Keep the story going</h3>'+b('open:'+x.next,h(byId[x.next].title)+' →','secondary full')+'</div>';
 if(x.followups?.length)content+='<details><summary>Further leads · '+x.followups.length+'</summary>'+x.followups.map(([note,u])=>'<p>'+h(note)+' <a href="'+attr(sourceURL(u))+'" target="_blank" rel="noopener noreferrer">Guide ↗</a></p>').join('')+'</details>';
 if(modeRide&&!x.reference)content+='</details>';content+=sources(x);
 content+=rabbit(x)+nearbyCards(sessionPoint(x),[x.id]);
 content+=notePanel(x.id)+'<div class="route-footer row">'+b('like:'+x.id,has('liked',x.id)?'Liked ✓':'More like this','secondary')+(inSession?b('sessionFinish','Mark discovered · next stop','secondary'):b('complete:'+x.id,done?'Undo discovered':'Mark discovered','secondary'))+'</div>'+b('hide:'+x.id,has('hidden',x.id)?'Show in recommendations':'Not interested','textbtn')+'</div>';
 return content;
}
function poiDetail(x){
 const done=has('done',x.id),inSession=activeSessionStop()?.id===x.id,m=D.questMaps[x.id]?.[0];
 let c='<div class="detail-wrap">'+detailBar(x.id)+'<div class="eyebrow">Point of interest · '+h(x.category||x.theme)+'</div><div class="detail-top"><h1 class="title">'+h(x.title)+'</h1>'+bookmark(x.id)+'</div><p class="lead">'+h(x.hook)+'</p><div class="factgrid">'+fact('Area',x.region)+fact('Map position',m?mapQuality(m):'Not pinned')+fact('Visit',x.minutes?'~'+x.minutes+' min':'Short stop')+'</div>';
 if(inSession)c+='<div class="session-route-actions"><b>Current Play Session stop</b><p>Mark it only when you have actually reached the spot.</p><div class="row">'+b('sessionOpen','← Itinerary','secondary')+b('sessionSkip','Skip stop','textbtn')+'</div></div>';
 c+='<p class="ref-banner">A mapped site from community map data. Backseat has not confirmed access, interactions or a quest trigger.</p>'+routeMap(x);
 if(x.note)c+='<div class="panel"><h3>What to look for</h3><p>'+h(x.note)+'</p></div>';
 if(x.photoTip)c+='<div class="panel"><h3>Try this shot</h3><p>'+h(x.photoTip)+'</p></div>';
 if(x.variable)c+='<p class="small-note">Chance sighting · This pin marks a reported area. An appearance or repeat visit is never guaranteed.</p>';
 c+=notePanel(x.id)+'<div class="row route-footer">'+(inSession?b('sessionFinish','Reached it · next stop →','primary full'):b('complete:'+x.id,done?'Undo discovered':'Mark discovered','primary full'))+'</div>';
 return c+sources(x)+rabbit(x)+nearbyCards(sessionPoint(x),[x.id])+b('hide:'+x.id,has('hidden',x.id)?'Show in recommendations':'Not interested','textbtn')+'</div>'
}
function photograph(f,detail=false){
 const personal=persistedPhotos[f.id],url=personal||((state.remote&&f.photo)?f.photo:'');
 return '<div class="photo '+(f.photoType==='Source video preview'?'preview ':'')+(url?'':'empty-photo')+'">'+(url?'<img src="'+attr(url)+'" alt="'+attr(f.name+' — '+(personal?'your photo':f.photoType))+'" referrerpolicy="no-referrer" loading="'+(detail?'eager':'lazy')+'">':'')+'<div class="photo-fallback">'+svg('Wardrobe')+'<span>'+h(personal?'Photo unavailable':f.photo?(state.remote?'Image unavailable':'Online photos disabled'):'No verified still')+'</span></div></div>';
}
function fitCost(f){return f.completeCost?currency(f.knownCost):f.knownCost?currency(f.knownCost)+' so far, some items unpriced':'Prices not listed'}
function fitCard(f){return '<article class="fit-card"><button class="openfit" data-act="open:'+f.id+'">'+photograph(f)+'<div class="fit-copy"><div class="theme-label">'+h(f.who)+' · '+h(f.style)+'</div><h3>'+h(f.name)+'</h3><div class="fit-meta">'+f.items.length+' pieces · '+h(fitCost(f))+'</div><div class="creator">'+h(f.by)+(f.photoType==='Source video preview'?' · Video preview':'')+'</div></div></button>'+bookmark(f.id,'savefit')+'</article>'}
const styles=['All','Screen icons','Streetwear','Tailored','After dark','Coastal','Backroads','Sport','Racing'];
function wardrobe(){
 const p=state.prefs,q=query.Wardrobe.trim().toLowerCase();
 let pool=D.fits.filter(f=>(p.who==='All'||f.who===p.who)&&(p.style==='All'||f.style===p.style)&&(p.photos==='Screenshots'?((f.photo&&f.photoType==='Community screenshot')||persistedPhotos[f.id]):p.photos==='With images'?Boolean(f.photo||persistedPhotos[f.id]):true)&&(!q||[f.name,f.by,f.style,...f.items.flatMap(i=>i)].join(' ').toLowerCase().includes(q))&&(p.budget==='All'||(f.completeCost&&f.knownCost<=Number(p.budget))));
 if(sortFits==='Owned first'){const owned=ownedPieces();pool.sort((a,b)=>fitStats(b,owned).count/b.items.length-fitStats(a,owned).count/a.items.length)}
 if(sortFits==='Price low')pool.sort((a,z)=>(a.completeCost?a.knownCost:Infinity)-(z.completeCost?z.knownCost:Infinity));
 if(sortFits==='Saved first')pool.sort((a,z)=>Number(has('saved',z.id))-Number(has('saved',a.id)));
 const nSaved=D.fits.filter(f=>has('saved',f.id)).length,narrowed=p.photos!=='Screenshots'||p.budget!=='All'||sortFits!=='Curated';
 let s='<div class="eyebrow tab-eyebrow">LEONIDA • STYLE</div><h1 class="title">Wardrobe</h1><p class="lead tab-lead">'+D.fits.length+' looks with item lists, prices and mapped stores. Save the ones you like, then run the shops.</p>'+segment(['All','Jason','Lucia','Duo'],'who',p.who)+searchBox(query.Wardrobe,'Search looks, pieces, stores')+(p.style!=='All'&&!showFilters?'<div class="filter-summary">'+b('pref:style:All',h(p.style)+' ×','chip active','aria-label="Remove '+attr(p.style)+' filter"')+'</div>':'');
 if(showFilters)s+='<div class="filters-sheet"><div class="chip-scroll">'+chips(styles,'style',p.style)+'</div><div class="filters-row"><span>Photos</span>'+chips(['Screenshots','With images','All recipes'],'photos',p.photos)+'</div><div class="filters">'+select('budget',[['All','Any budget'],['250','≤ $250'],['500','≤ $500'],['1000','≤ $1,000'],['2500','≤ $2,500']],'Outfit budget')+choice('sort','Sort looks',['Curated','Price low','Saved first','Owned first'].map(v=>[v,v]),sortFits)+b('resetFits','Reset','smallbtn')+'</div></div>';
 s+='<div class="looks-head">'+section('The collection','<span>'+pool.length+' looks'+(narrowed?' · filtered':'')+'</span>')+'</div>'+moreBlock(pool,'looks',fitCard,'wardrobe-grid',12);
 if(!pool.length)s+='<div class="empty">No matching looks. '+b('resetFits','Reset filters','secondary')+' '+b('pref:photos:All recipes','See all outfits','textbtn')+'</div>';

 return s+'<p class="small-note">Images are sourced from GTA Fits and attributed community video previews and load from the creator host when online. Looks without a matched still only appear under All outfits.</p>'+(nSaved||compare.length?'<div class="store-bar">'+(nSaved?b('plan','Store run · '+nSaved+' saved '+(nSaved===1?'look':'looks')+' →','primary'):'')+(compare.length?b('showCompare','Compare ('+compare.length+')','secondary'):'')+'</div>':'');
}
function shopOverview(shops,key){
 const candidates=[...new Map(shops.flatMap(s=>storeLocations(s)).map(p=>[p.id,p])).values()];
 if(!candidates.length)return '<p class="sub">No source-listed shop match is currently mapped for these pieces.</p>';
 return '<div class="shop-overview"><div class="map-list-head"><strong>Mapped shop choices</strong><span>'+candidates.length+' mapped choices</span></div>'+cartography('shops:'+key,candidates.map(p=>placeEntry(p,{type:mapType(p)==='Style'?'Style':'Shops'})),{categories:true,cluster:true,title:'Map of source-listed stores'})+'<p class="sub">These are source-listed shop names or explicit branch matches, not a routed shopping itinerary. Where a branch is unspecified, all mapped name matches are candidates; stock and access are unverified.</p></div>';
}
function shopPlan(f){const inventory=ownedPieces();
 const remaining=f.items.map((item,i)=>({item,i,stores:[...new Set(String(item[2]).split(', ').filter(Boolean))]})).filter(x=>!inventory.has(norm(x.item[0])));
 const shops=[];
 const isShop=s=>!/^special unlock|^see creator|^story|^wardrobe|^unknown|^—|^not known/i.test(s)&&!s.includes('not identified');
 let pending=remaining.slice();while(pending.length){
  const counts={};pending.forEach(x=>x.stores.filter(isShop).forEach(s=>counts[s]=(counts[s]||0)+1));
  let shop=Object.keys(counts).sort((a,z)=>counts[z]-counts[a]||Number(storeLocations(z).length>0)-Number(storeLocations(a).length>0)||a.localeCompare(z))[0];
  if(!shop)break;
  const chosen=pending.filter(x=>x.stores.includes(shop));shops.push({shop,items:chosen});pending=pending.filter(x=>!chosen.includes(x));
 }
 if(pending.length)shops.push({shop:'Unlocks / uncertain stores',items:pending});
 return shops;
}
function fitDetail(f){
 const stats=fitStats(f);let owned=stats.count;
 const wardrobeOwned=ownedPieces();
 let s='<div class="look-detail">'+detailBar(f.id)+'<div class="eyebrow">'+h(f.who)+' · '+h(f.style)+'</div><div class="detail-top"><h1 class="title">'+h(f.name)+'</h1>'+bookmark(f.id)+'</div>'+photograph(f,true)+'<div class="credit"><span>'+h(persistedPhotos[f.id]?'Your photo (local)':f.photo?f.photoType+' · '+f.by:'No verified photo for this recipe')+'</span><a target="_blank" rel="noopener noreferrer" href="'+attr(f.url)+'">Creator ↗</a></div>'+b('personal:'+f.id,persistedPhotos[f.id]?'Replace personal screenshot':'Add my screenshot','textbtn')+(persistedPhotos[f.id]?b('removePhoto:'+f.id,'Remove local photo','textbtn'):'');
 s+='<div class="factgrid">'+fact('Tagged pieces',f.items.length)+fact('Estimated total',fitCost(f))+fact('Owned',owned+'/'+f.items.length)+fact('Remaining known cost',currency(stats.cost))+'</div><div class="progress-track"><div style="width:'+owned/f.items.length*100+'%"></div></div>';
 if(stats.unknown)s+='<p class="small-note">Total is incomplete: some prices vary, items are unlocks, or the creator did not list a price.</p>';
 if(f.who==='Duo')s+='<div class="notice">The source lists pieces across both protagonists. The photo is the reference for who wears each piece; Backseat does not invent assignments.</div>';
 s+=studio(f);s+=section('Shop the look','<span>'+owned+' owned</span>')+'<div class="panel">';
 f.items.forEach((item,i)=>{const key=f.id+'-'+i;s+='<div class="item-row">'+b('bought:'+key,wardrobeOwned.has(norm(item[0]))?'✓':'',''+(wardrobeOwned.has(norm(item[0]))?'on':''),'aria-label="'+(wardrobeOwned.has(norm(item[0]))?'Unmark ':'Mark owned ')+attr(item[0])+'" aria-pressed="'+wardrobeOwned.has(norm(item[0]))+'"')+'<div class="item-info"><h4>'+h(item[0])+'</h4><p>'+h([...new Set(item[2].split(', '))].join(' · '))+'</p>'+itemStoreMap(item[2])+'</div><span class="price">'+h(item[1])+'</span></div>'});
 s+='</div>'+section('Store run','<span>Unowned pieces only</span>');
 const shops=shopPlan(f);
 s+=shops.length?shopOverview(shops.map(x=>x.shop),f.id)+shops.map(x=>'<div class="store-plan"><b>'+h(x.shop)+'</b>'+storeMapLinks(x.shop)+'<ul>'+x.items.map(i=>'<li>'+h(i.item[0])+'</li>').join('')+'</ul></div>').join(''):'<div class="empty">All tagged items owned.</div>';
 s+='<p class="small-note">Grouped by available branch to reduce visits. No travel-time optimisation or live stock data. Substitute labels are retained from the guide.</p>';
 if(f.unlockGuide)s+=b('open:'+f.unlockGuide,'Open the unlock route →','primary full');
 s+='<div class="panel"><h3>Wear it somewhere</h3>'+D.scenes.filter(sc=>sc.fit===f.id).map(sc=>b('open:'+sc.id,h(sc.title)+' →','secondary full')).join('')+(D.scenes.some(sc=>sc.fit===f.id)?'':b(' tab:Scenes'.trim(),'Browse cinematic scenes →','secondary full'))+'</div></div>';
 return s;
}
const CLOCK_GROUPS={Daytime:['Daylight','Day','Any; reserve an hour'],'Golden hour':['Late afternoon','Sunset','Dusk into night'],Night:['Night','After dark','Club hours','Day into night']};
let sceneClock='All';
function sceneCard(sc){const f=byId[sc.fit];return '<button class="scene-card" data-act="open:'+sc.id+'"><div class="scene-photo">'+photograph(f)+'<span class="scene-clock">'+h(sc.clock)+'</span></div><div class="scene-copy"><h3 class="headline">'+h(sc.title)+'</h3><p>'+h(sc.hook)+'</p><div class="scene-foot"><span>'+sc.stops.length+' stops · '+h(f.name)+'</span><span>Open →</span></div></div></button>'}
function scenes(){
 const list=D.scenes.filter(sc=>sceneClock==='All'||(CLOCK_GROUPS[sceneClock]||[]).includes(sc.clock));
 return '<div class="eyebrow tab-eyebrow">LEONIDA • NIGHT DRIVE</div><h1 class="title">Set the scene.</h1><p class="lead tab-lead">'+D.scenes.length+' cinematic outings: a look, a ride and a mapped set of stops.</p><div class="chip-scroll"><div class="chipbar">'+['All',...Object.keys(CLOCK_GROUPS)].map(v=>b('sceneClock:'+v,h(v),'chip'+(v===sceneClock?' active':''),'aria-pressed="'+(v===sceneClock)+'"')).join('')+'</div></div>'+moreBlock(list,'scenes',sceneCard,'scene-grid',20)+(list.length?'':'<div class="empty">No scenes at that time of day.</div>')+'<p class="small-note">Music is a listening suggestion for your own soundtrack. These are not claimed to be on the in-game radio.</p>'
}
function sceneDetail(sc){const f=byId[sc.fit],stops=sc.stops.map(id=>byId[id]).filter(Boolean);return '<div class="detail-wrap">'+detailBar(sc.id)+'<div class="eyebrow">Cinematic outing · '+h(sc.clock)+'</div><div class="detail-top"><h1 class="title">'+h(sc.title)+'</h1>'+bookmark(sc.id)+'</div><p class="lead">'+h(sc.hook)+'</p><div class="panel"><div class="scene-top">'+photograph(f)+'<div class="scene-copy"><div class="theme-label">Wear this</div><h2 class="headline">'+h(f.name)+'</h2><p>'+h(f.who)+' · '+h(f.by)+'</p>'+b('open:'+f.id,'Shop the look →','textbtn')+'</div></div></div><div class="factgrid">'+fact('Ride',sc.ride)+fact('Soundtrack suggestion',sc.song)+'</div>'+sceneRouteMap(stops)+section('The route','<span>~'+stops.reduce((n,x)=>n+x.minutes,0)+' min + travel</span>')+'<div class="cards">'+stops.map(routeCard).join('')+'</div><div class="panel"><h3>Make it your own</h3><p class="sub">Use Photo Studio for a wide shot at the first stop. Leave time to drive between the locations; change the plan if the in-game clock makes a stop impractical.</p></div></div>'}
function progressPanel(){
 const o=hubOverview(allRoutes,state.done),mapStops={label:'Map stops',done:D.pois.filter(p=>has('done',p.id)).length,total:D.pois.length};
 const rows=[...o.rows,mapStops],all={done:o.all.done+mapStops.done,total:o.all.total+mapStops.total},pct=all.total?Math.round(all.done/all.total*100):0;
 return '<section class="panel progress-panel" aria-label="Progress"><div class="progress-head"><div><div class="eyebrow">YOUR PROGRESS</div><b>'+all.done+' of '+all.total+' found</b></div><span class="progress-pct">'+pct+'%</span></div><div class="progress-rows">'+rows.map(r=>'<div class="progress-row"><span>'+h(r.label)+'</span><div class="progress-track" role="img" aria-label="'+r.done+' of '+r.total+' '+attr(r.label)+'"><div style="width:'+(r.done/r.total*100)+'%"></div></div><em>'+r.done+'/'+r.total+'</em></div>').join('')+'</div>'+(all.done?'':'<p class="small-note">Nothing found yet. Open the Library and tick what you have already found.</p>'+b('exploreHome','Open the Library','secondary'))+'</section>'
}
function saved(){let list=(shelf==='Saved'?state.saved:shelf==='Discovered'?state.done:state.hidden).map(id=>byId[id]).filter(Boolean);return '<div class="eyebrow tab-eyebrow">YOUR BACKSEAT</div><h1 class="title">Saved & discoveries</h1>'+progressPanel()+collections19()+'<p class="lead">Return to saved outfits and places, or review what you’ve already discovered.</p><div class="segment">'+['Saved','Discovered','Hidden'].map(v=>b('shelf:'+v,h(v),v===shelf?'active':'')).join('')+'</div>'+(list.length?'':'<div class="empty">'+({Saved:'Save a place, quest or outfit to find it again.',Discovered:'Mark an outing discovered after you visit it.',Hidden:'Items hidden from recommendations will appear here.'}[shelf])+' '+b('tab:Explore','Browse discoveries','secondary')+'</div>')+pageBlock(list,'saved',x=>indexPlaces.has(x.id)?placeLine(indexPlaces.get(x.id)):(x.steps||x.poi)?routeCard(x):x.items?fitCard(x):sceneCard(x),'saved-grid')}
function settings(){return '<div class="detail-wrap">'+b('back','← Back','back')+'<h1 class="title">Settings</h1><div class="panel"><h3>Local & private</h3><div class="setting-row"><div><b>Online outfit and reference images</b><p class="sub">Loads images directly from the source host. Routes, outfits and the interactive Atlas are built in.</p></div><input type="checkbox" id="remote" '+(state.remote?'checked':'')+' aria-label="Load online images"></div><div class="setting-row"><div><b>Device storage</b><p class="sub">'+(storageOK?'Your progress is stored in this browser.':'Browser storage is unavailable.')+' No account or telemetry.</p></div></div>'+b('export','Export progress','secondary full')+'<div class="spacer"></div>'+b('import','Import progress','secondary full')+'</div><div class="panel"><h3>Catalogue</h3><p>'+D.routes.length+' guides · '+D.pois.length+' points of interest · '+D.references.length+' reference leads · '+D.fits.length+' outfits · '+D.scenes.length+' scenes.</p><p class="small-note">Navigation data updated 18 December 2026. Open a guide’s Sources panel to see how well it is confirmed; sources can contain spoilers.</p></div><div class="panel"><h3>iPhone access</h3><p class="small-note">Open Backseat in Safari and choose Share → Add to Home Screen. The app caches its guide and atlas on HTTPS. Community images need a connection.</p></div><p class="small-note">Independent personal fan companion. GTA VI, its map and game footage belong to their owners. Outfit imagery is attributed at each look. No affiliation with Rockstar Games.</p></div>'}
let atlasLayersOpen=false,district='All',placeQuery='',center=null,atlasPage=1,planMode=false,localOnly=false,mapReturn=null;
const mapCredit='<div class="map-caption">GTA VI Landmarks Data and Map Tiles © <a href="https://map.gtadb.org" target="_blank" rel="noreferrer">GTADB.org and contributors</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · cropped, filtered and annotated. Approximate game positions.</div>';
// Draw the map in one logical coordinate space. The embedded bitmap is 4608 × 5632 (2x).
document.documentElement.style.setProperty('--atlas-image','url("'+new URL(D.atlas,document.baseURI).href+'")');
function miniMap(p,z=1,nearby=[]){
 const ref=mapPrecision(p)==='area'?null:namedAnchor(p,null);
 const dots=nearby.filter(a=>a.id!==ref?.id&&a.cats.length&&!placeStatus(a)&&dist(a,p)<=1700&&norm(a.name)!==norm(p.name)).filter((v,i,a)=>a.findIndex(x=>norm(x.name)===norm(v.name))===i).slice(0,5);
 const entries=[placeEntry(p,{selected:true,label:p.name,action:null}),...dots.map((q,i)=>placeEntry(q,{number:i+1,kind:mapPrecision(q)})),...(ref?[placeEntry(ref,{role:'reference',kind:'landmark',type:'Sights'})]:[])];
 return cartography('place:'+p.id,entries,{focus:p,title:'Map of '+p.name,categories:true})+orientationCard(p,ref)+(dots.length?'<div class="map-stop-directory"><div class="map-list-head"><strong>Nearby marked places</strong><span>Straight-line from '+h(p.name)+'</span></div>'+dots.map((q,i)=>b('place:'+q.id,mapBadge({number:i+1,kind:mapPrecision(q),type:mapType(q)})+'<span><strong>'+h(q.name)+'</strong><small>'+h(MAP_TYPES[mapType(q)].label)+' · '+h(q.area||'Leonida')+' · '+h(fullBearing(p,q))+'</small></span><em>Map ›</em>','map-directory-row')).join('')+'</div>':'');
}
function placeLine(p,base=null,label=null){
 const status=placeStatus(p);
 return b('place:'+p.id,mapSymbol(mapType(p,district))+'<span><strong>'+h(p.name)+'</strong><small>'+h(p.area||'Leonida')+' · '+h(MAP_TYPES[mapType(p,district)].label)+'</small>'+(status?'<small class="atlas-place-status">'+h(status)+'</small>':'')+(mapPrecision(p)==='area'?'<small class="atlas-place-status">Approximate area</small>':'')+'</span><em>'+h(label||(base?relative(base,p):'Map'))+' ›</em>','placeLine')
}
// Only explicit aliases and literal names are resolved. Never invent positions or
// silently identify a different branch as the one stated in an outfit recipe.
function storeMapLinks(s){
 const r=resolveStore(s),lines=(p,label)=>p.map(x=>placeLine(x,null,label)).join('');
 if(r.exact.length)return '<div class="store-map-links">'+lines(r.exact,r.area?'Listed branch':'Name match · branch unspecified')+'</div>';
 if(r.alternatives.length)return '<div class="store-map-links"><p class="store-map-note">The listed branch is not mapped. Other mapped branches of this store (item availability unverified):</p>'+lines(r.alternatives,'Other branch')+'</div>';
 return '<p class="store-map-note">'+(r.isUnlock?'Unlock or source-specific requirement; no store waypoint.':'No matching store coordinates in the Atlas yet. Check the source or in-game map.')+'</p>';
}
function itemStoreMap(refs){
 const stores=[...new Set(String(refs).split(', ').filter(Boolean))],exact=new Map(),alternatives=new Map(),unknown=[];
 for(const store of stores){const r=resolveStore(store);for(const p of r.exact){const prior=exact.get(p.id);exact.set(p.id,{p,explicit:Boolean(r.area)||Boolean(prior?.explicit)})}for(const p of r.alternatives)alternatives.set(p.id,p);if(!r.exact.length)unknown.push({store,...r})}
 for(const id of exact.keys())alternatives.delete(id);
 const count=exact.size,label=count?'Map · '+count+' mapped '+(count===1?'shop choice':'shop choices')+(unknown.length?' + other references':''):(alternatives.size?'Map · other branches':'Location information');
 return '<details class="store-map"><summary>'+h(label)+'</summary><div class="store-map-links">'+[...exact.values()].map(({p,explicit})=>placeLine(p,null,explicit?'Listed branch':'Name match')).join('')+
 (alternatives.size?'<p class="store-map-note">Other mapped branches (listed branch missing; item availability unverified).</p>'+[...alternatives.values()].map(p=>placeLine(p,null,'Other branch')).join(''):'')+
 unknown.map(x=>'<p class="store-map-note">'+h(x.store)+' — '+(x.isUnlock?'Unlock or source-specific requirement.':x.alternatives.length?'Listed branch not mapped.':'No mapped store location yet.')+'</p>').join('')+'</div></details>';
}
function shopping(){
 const selected=D.fits.filter(f=>has('saved',f.id));
 const unique=new Map(),owned=new Set();
 for(const f of D.fits)f.items.forEach(([name],i)=>{if(has('bought',f.id+'-'+i))owned.add(norm(name))});
 for(const f of selected)f.items.forEach(([name,price,shops],i)=>{
  const key=norm(name);if(owned.has(key))return;
  if(!unique.has(key))unique.set(key,{name,price,shops:new Set(),ids:[],looks:[]});
  let row=unique.get(key);row.ids.push(f.id+'-'+i);row.looks.push(f.name);shops.split(', ').forEach(s=>row.shops.add(s))
 });
 let remaining=[...unique.values()],out='',total=0,unknown=0,chosenShops=[];
 for(const r of remaining)if(/^\$[\d,]+$/.test(r.price))total+=Number(r.price.slice(1).replaceAll(',',''));else unknown++;
 while(remaining.length){
  const count=new Map();for(const r of remaining)for(const store of r.shops)count.set(store,(count.get(store)||0)+1);
  const best=[...count].sort((a,b)=>b[1]-a[1]||Number(storeLocations(b[0]).length>0)-Number(storeLocations(a[0]).length>0))[0]?.[0];if(!best)break;
  const batch=remaining.filter(r=>r.shops.has(best));remaining=remaining.filter(r=>!r.shops.has(best));chosenShops.push(best);
  out+='<section class="panel"><h3>'+h(best.replace('See creator for unlock','Unlock or store unknown'))+'</h3>'+storeMapLinks(best)+batch.map(r=>'<div class="item-row">'+b('buyset:'+r.ids.join(','),'✓','','aria-label="Mark owned"')+'<div class="item-info"><h4>'+h(r.name)+'</h4><p>'+h(r.looks.join(' · '))+'</p></div><span class="price">'+h(r.price)+'</span></div>').join('')+'</section>'
 }
 return b('plan','← Wardrobe','back')+'<h1 class="title">Store run</h1><p class="lead">'+selected.length+' saved looks · '+unique.size+' distinct pieces left</p><p>Known spend '+currency(total)+(unknown?' · '+unknown+' variable or unpriced':'')+'</p><p class="sub">Shared pieces count once. Tap a checkmark to mark the item owned across saved looks. Shops with the most matches come first.</p>'+(out?contextHint('store','Open a shop on the Atlas, then mark owned items as you collect them.')+shopOverview(chosenShops,'combined')+out:'<div class="empty">'+(selected.length?'All saved pieces are marked owned.':'Save an outfit to build a shopping route.')+' '+b('plan','Browse wardrobe','secondary')+'</div>')
}
let outing='Night out';
function circuit(p){
 const groups={'Night out':['Food','Nightlife','Sights'],'Day trip':['Outdoors','Food','Sights'],'Makeover':['Style','Style','Nightlife'],'Garage day':['Motoring','Motoring','Food'],'Open doors':['Interiors','Interiors','Interiors']};
 const stops=[p];let total=0,rows='';
 for(const type of groups[outing]){
  const prev=stops.at(-1);
  const pool=gaz.filter(y=>y.cats.includes(type)&&!y.tags.includes('unconfirmed')&&!y.tags.includes('closed')&&!y.tags.includes('demolished')&&stops.every(x=>norm(x.name)!==norm(y.name)&&dist(x,y)>60));
  pool.sort((a,b)=>dist(prev,a)-dist(prev,b));
  const next=pool[0];if(!next)continue;
  total+=dist(prev,next);stops.push(next);
  rows+='<div class="eyebrow" style="margin-top:15px">Stop '+(stops.length-1)+' · '+h(type)+' · from '+h(prev.name)+'</div>'+placeLine(next,prev)
 }
 return '<details id="circuit"><summary>Plan a three-stop outing</summary><div class="chipbar">'+Object.keys(groups).map(k=>b('outing:'+k,k,'chip'+(k===outing?' active':''))).join('')+'</div><p class="sub">From '+h(p.name)+' · '+(total/1000).toFixed(1)+' km in straight lines. Select a pin or a leg to see its local map.</p>'+cartography('circuit:'+p.id+':'+outing,stops.map((q,i)=>placeEntry(q,i===0?{role:'start',type:'Other'}:{number:i})),{title:'Three-stop outing map'})+rows+b('saveTrip:'+stops.map(x=>x.id).join(','),'Save these stops','secondary full')+'</details>'
}

// Shared cartography. Category symbols communicate purpose; marker shape communicates
// location precision. All labels and anchors are derived from the existing source data.
const MAP_TYPES={
 Activities:{glyph:'✦',color:'#efad85',label:'Activities'},Interiors:{glyph:'▣',color:'#c3b3ec',label:'Interiors'},Style:{glyph:'W',color:'#f0b4d4',label:'Clothing'},Motoring:{glyph:'M',color:'#e8da9a',label:'Motoring'},Nightlife:{glyph:'♪',color:'#d3b6fa',label:'Nightlife'},Outdoors:{glyph:'▲',color:'#b7d9a1',label:'Outdoors'},Food:{glyph:'F',color:'#f7ca94',label:'Food'},Shops:{glyph:'S',color:'#abd8f6',label:'Shops'},Sights:{glyph:'◇',color:'#9adbd0',label:'Landmarks'},Other:{glyph:'·',color:'#e0e7e2',label:'Other places'}
};
const MAP_PRIORITY=['Style','Food','Nightlife','Motoring','Activities','Outdoors','Interiors','Shops','Sights'];
function mapType(p,preferred){return preferred&&MAP_TYPES[preferred]&&p.cats.includes(preferred)?preferred:MAP_PRIORITY.find(k=>p.cats.includes(k))||'Other'}
const pinIcons={Style:'Wardrobe',Motoring:'Cinema & cars',Nightlife:'Music',Shops:'Odd jobs',Activities:'Explore',Outdoors:'Slow living',Sights:'map',Other:'map',Food:'dining',Interiors:'building'};
icons.dining='<path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18M19 21V3q-5 2-5 11h5"/>';
icons.building='<path d="M3 21h18M5 21V4h14v17M10 21v-6h4v6M9 8h1m4 0h1M9 11h1m4 0h1"/>';
icons.stack='<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>';
function mapSymbol(type){const t=MAP_TYPES[type]||MAP_TYPES.Other;return '<span class="map-symbol" style="--marker:'+t.color+'" aria-hidden="true">'+svg(pinIcons[type]||'map')+'</span>'}
const MAP_LOCALITIES=[
 ['Lummox County',0],['Kelly County',0],['Leonard County',0],['Mariana County',0],['Vice City',0],['Vice Beach',0],['Port Gellhorn',0],['Capri',0],['Hamlet',0],['Key Lento',0],['Ambrosia',0],['Waning Sands',0],['Watson Bay',0],['Southwind',0],['Belville',0],
 ['Bonanza',1],['Moreau',1],['Little Hardin Island',1],['Buckskin',1],['Millport',1],['Grayson',1],['Downtown',1],['Tequesta',1],['Ocean Beach',1],['Gloriana Key',1],['Washington Beach',1],['Gellhorn International Raceway',1],['Rockridge',1],['Southside',1],['Little Cuba',1],['Stockyard',1],['Balsero',1],['Bayside',1],['Crosstown',1],['Decor District',1],['Salton',1],['Peacock Bay',1],['Shoreline',1],['Port Vice City',1],['Rialto Islands',1],['Vice City International Airport',1],['Catalan Key',1],['Emerald Springs',1],['Peregrine Bay',1],['Tequesta Retreat',1],['Washington Island',1]
];
const localityLabels=MAP_LOCALITIES.map(([name,level])=>{
 const matches=gaz.filter(p=>p.id.startsWith('L')&&p.area.split(', ').includes(name)&&!placeStatus(p));
 if(!matches.length)return null;
 const median=k=>{const a=matches.map(p=>p[k]).sort((a,b)=>a-b);return a[Math.floor(a.length/2)]};
 const x=median('x'),y=median('y');
 // Use an actual source member nearest the median, not a fabricated boundary/centroid pin.
 const p=matches.reduce((best,q)=>Math.hypot(q.x-x,q.y-y)<Math.hypot(best.x-x,best.y-y)?q:best,matches[0]);
 return {name,level,x:p.x,y:p.y,source:p.id,count:matches.length};
}).filter(Boolean);
function namedAnchor(p,preferred){
 if(preferred&&preferred.id!==p.id&&!placeStatus(preferred)&&dist(p,preferred)<=4000)return preferred;
 const candidates=gaz.filter(q=>q.id.startsWith('L')&&q.id!==p.id&&!placeStatus(q)&&q.name!==p.name&&q.name.length>=7&&!/^(?:building|house|car park|parking garage|store|shop|residential|lake|pier|marina|gas station|restaurant|warehouse|hotel|unmarked|unidentified)$/i.test(q.name)&&(q.cats.some(c=>['Sights','Outdoors','Motoring','Food','Shops'].includes(c))||/station|airport|bridge|park|lighthouse|school|hospital/i.test(q.name))&&dist(p,q)<=2500);
 candidates.sort((a,b)=>dist(p,a)-dist(p,b));
 return candidates.find(q=>dist(p,q)>=30)||candidates[0]||null;
}
const mapConfigs=new Map(),mapCameras=new Map();let mapDrawers=[];
let showPlaceLabels=true;
function mapMark(e){
 if(e.role==='start')return '⚑';
 if(e.role==='reference')return '◇';
 if(e.status==='done')return '✓';
 if(e.status==='skipped')return '–';
 return svg(e.selected?'map':pinIcons[e.type]||'map');
}
function mapMarkClass(e){
 return 'map-marker precision-'+(e.kind||'point')+(e.selected?' selected':'')+(e.role==='reference'?' reference-marker':'')+(e.role==='start'?' start-marker':'')+(e.status==='done'?' done-marker':e.status==='skipped'?' skipped-marker':'');
}
function mapBadge(e){return '<span class="'+mapMarkClass(e)+' map-badge" style="--marker:'+((MAP_TYPES[e.type]||MAP_TYPES.Other).color)+'" aria-hidden="true">'+mapMark(e)+'</span>'}
function legendEntry(mark,label){return '<span class="map-key-item">'+mark+'<span>'+h(label)+'</span></span>'}
function mapLegend(entries,opt){
 let keys=[];
 if(opt.categories){
  const types=[...new Set(entries.map(e=>e.type))];keys=Object.keys(MAP_TYPES).filter(t=>types.includes(t)).map(t=>legendEntry(mapSymbol(t),MAP_TYPES[t].label));
 }else{
  if(entries.some(e=>e.number!==undefined&&e.kind==='point'))keys.push(legendEntry(mapBadge({number:'1',kind:'point',type:'Activities'}),'Reported destination'));
  if(entries.some(e=>e.number!==undefined&&e.kind==='landmark'))keys.push(legendEntry(mapBadge({number:'2',kind:'landmark',type:'Sights'}),'Named landmark'));
  if(entries.some(e=>e.number!==undefined&&e.kind==='area'))keys.push(legendEntry(mapBadge({number:'3',kind:'area',type:'Activities'}),'Approximate area'));
  if(entries.some(e=>e.role==='start'))keys.push(legendEntry(mapBadge({role:'start',type:'Other'}),'Your chosen start'));
  if(entries.some(e=>e.role==='reference'))keys.push(legendEntry(mapBadge({role:'reference',type:'Sights',kind:'landmark'}),'Orientation landmark'));
  if(entries.some(e=>e.selected))keys.push(legendEntry(mapBadge({number:'1',type:'Activities',selected:true}),'Selected / next'));
  if(entries.some(e=>e.status==='done'))keys.push(legendEntry(mapBadge({number:'1',type:'Activities',status:'done'}),'Discovered'));
  if(entries.some(e=>e.status==='skipped'))keys.push(legendEntry(mapBadge({number:'1',type:'Activities',status:'skipped'}),'Skipped'));
 }
 if(opt.cluster&&entries.length>1)keys.push(legendEntry('<span class="map-group-example">'+svg('stack')+'</span>','Group · tap to zoom'));
 if(entries.some(e=>e.kind==='uncertain'||(opt.categories&&e.kind==='area')))keys.push(legendEntry(mapBadge({kind:'uncertain',type:'Other'}),'Dashed: uncertain / area'));
 if(opt.categories&&entries.some(e=>e.number!==undefined))keys.push(legendEntry(mapBadge({number:'1',type:'Other'}),'Nearby place · matches the list'));
 if(opt.categories&&entries.some(e=>e.role==='reference'))keys.push(legendEntry(mapBadge({role:'reference',type:'Sights',kind:'landmark'}),'Orientation landmark'));
 if(opt.categories&&entries.some(e=>e.selected))keys.push(legendEntry(mapBadge({type:'Other',selected:true}),'Selected place'));
 return '<div class="map-key"><strong>Map key</strong><div class="map-key-items">'+keys.join('')+'</div><p>North is up. Pins are community map positions.</p></div>';
}
function cartography(key,entries,opt={}){
 const target=entries.find(e=>e.selected)||entries.find(e=>e.p.id===opt.focus?.id);
 const caption=target?'<div class="focus-caption"><span>'+mapBadge(target)+'</span><div><strong>'+h(target.label)+'</strong><small>'+h([target.p.area,target.kind==='area'?'Approximate area':target.kind==='landmark'?'Landmark':target.kind==='uncertain'?'Unconfirmed':'Reported site'].filter(Boolean).join(' · '))+'</small></div></div>':'';
 mapConfigs.set(key,{entries,opt});return '<div class="cartography">'+caption+b('wideMap','Full screen','textbtn expand19','aria-pressed="false"')+'<div class="navmap '+(opt.home?'navmap-home':'navmap-local')+'" data-navmap="'+attr(key)+'" tabindex="0" role="region" aria-label="'+attr(opt.title||'Interactive map')+'. Drag to pan or use arrow keys. Plus and minus zoom."><div class="navmap-plane"></div><div class="navmap-labels" aria-hidden="true"></div><div class="navmap-markers"></div><div class="map-focus-name" hidden></div><div class="navmap-compass"  aria-label="North is up"><strong>▲</strong><span>N</span></div><div class="navmap-controls"><button type="button" data-camera="in" aria-label="Zoom in">+</button><button type="button" data-camera="out" aria-label="Zoom out">−</button><button type="button" data-camera="fit" aria-label="'+(opt.home||opt.categories?'Fit matching places':'Fit mapped stops')+'">'+(opt.home||opt.categories?'Fit pins':'Fit stops')+'</button><button type="button" data-camera="world" aria-label="Show entire Leonida">Full map</button>'+(opt.focus?'<button type="button" data-camera="area">Area</button><button type="button" data-camera="center" aria-label="Center selected marker">Site</button>':'')+'<button type="button" data-camera="labels" aria-label="Toggle place name labels" aria-pressed="'+showPlaceLabels+'">Names</button></div><div class="navmap-locator" aria-hidden="true"><i></i></div><div class="navmap-scale" aria-hidden="true"><span></span><i></i></div></div><div class="map-cluster-list" hidden></div><details class="legend-drawer"><summary>Symbols & controls</summary>'+mapLegend(entries,opt)+'<p class="map-instructions">Drag to move. Pinch or use + and − to zoom. Tap stacked layers to separate places. Full map shows all of Leonida.</p></details></div>';
}
const labelPen=document.createElement('canvas').getContext('2d');
// Sizes mirror the .navmap-label rules: localities are heavier and letter-spaced.
function labelWidth(text,cls){const major=cls==='locality-major';labelPen.font=(major?'850 12px ':'700 '+(cls.startsWith('locality')?10:11)+'px ')+'-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif';return Math.ceil(labelPen.measureText(text).width+text.length*(major?.55:.12)+17)}
// Position marker labels in screen space; prioritise selected pin and named source anchors.
// Cluster only generic place pins. Named itinerary references always have a tappable list.
function mountNavigationMaps(){
 MAIN.querySelectorAll('[data-navmap]').forEach(box=>{
  const key=box.dataset.navmap,cfg=mapConfigs.get(key);if(!cfg)return;
  const {entries,opt}=cfg,plane=box.querySelector('.navmap-plane'),labels=box.querySelector('.navmap-labels'),layer=box.querySelector('.navmap-markers'),scaleEl=box.querySelector('.navmap-scale'),locator=box.querySelector('.navmap-locator'),clusterList=box.parentElement.querySelector('.map-cluster-list');
  let preview=null,previousCamera=null,cam=mapCameras.get(key),groups=[],pointers=new Map(),last=null,dragged=false,lastSize='';
  const W=()=>box.clientWidth,H=()=>box.clientHeight;
  const worldFit=()=>Math.min(W()/ATLAS_WIDTH,H()/ATLAS_HEIGHT);
  const cover=()=>Math.max(W()/ATLAS_WIDTH,H()/ATLAS_HEIGHT);
  function fitEntries(){
   if(!entries.length)return {x:ATLAS_WIDTH/2,y:ATLAS_HEIGHT/2,z:worldFit()};
   const points=entries.map(e=>e.p),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
   return {x:(left+right)/2,y:(top+bottom)/2,z:Math.max(worldFit(),Math.min(1.1,Math.max(20,W()-112)/Math.max(1,right-left),Math.max(20,H()-100)/Math.max(1,bottom-top)))};
  }
  function focusCam(){return {x:opt.focus.x,y:opt.focus.y,z:Math.max(worldFit(),1.05)}}
  function initial(){if(opt.focus&&opt.categories)return focusCam();if(opt.focus){const local=entries.filter(e=>e.p.id===opt.focus.id||e.role==='reference'||(opt.categories&&e.number!==undefined));if(local.length>1){const xs=local.map(e=>e.p.x),ys=local.map(e=>e.p.y),loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys);return {x:(loX+hiX)/2,y:(loY+hiY)/2,z:Math.max(worldFit(),Math.min(1.05,Math.max(40,W()-120)/Math.max(1,hiX-loX),Math.max(40,H()-100)/Math.max(1,hiY-loY)))}}return focusCam()}if(opt.home&&entries.length>120)return {x:ATLAS_WIDTH/2,y:ATLAS_HEIGHT/2,z:cover()};return fitEntries()}
  function clamp(){const hw=W()/(2*cam.z),hh=H()/(2*cam.z);cam.x=hw*2>=ATLAS_WIDTH?ATLAS_WIDTH/2:Math.max(hw,Math.min(ATLAS_WIDTH-hw,cam.x));cam.y=hh*2>=ATLAS_HEIGHT?ATLAS_HEIGHT/2:Math.max(hh,Math.min(ATLAS_HEIGHT-hh,cam.y));}
  function xy(p){return {x:W()/2+(p.x-cam.x)*cam.z,y:H()/2+(p.y-cam.y)*cam.z}}
  function draw(){
   if(!W()||!H())return;if(!cam)cam=initial();cam.z=Math.max(worldFit(),Math.min(4,cam.z));clamp();mapCameras.set(key,{...cam});
   const left=W()/2-cam.x*cam.z,top=H()/2-cam.y*cam.z;plane.style.width=ATLAS_WIDTH+'px';plane.style.height=ATLAS_HEIGHT+'px';plane.style.transform='translate('+left+'px,'+top+'px) scale('+cam.z+')'; // composited scale: no layout per frame
   const visible=[];
   for(const entry of entries){
    const pt=xy(entry.p);
    if(pt.x<-14||pt.x>W()+14||pt.y<-14||pt.y>H()+14)continue;
    visible.push({...entry,selected:entry===preview||entry.selected,xy:pt});
   }
   const singles=[],grouped=new Map();
   for(const e of visible){if(!opt.cluster||e.number!==undefined||e.selected||e.role){singles.push(e);continue}const c=cam.z>=1.3?44:cam.z>.55?65:96;kGroup(Math.floor(e.xy.x/c)+','+Math.floor(e.xy.y/c),e)}
   function kGroup(k,e){if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(e)}
   groups=[...grouped.values()].filter(g=>g.length>1);for(const g of grouped.values())if(g.length===1)singles.push(g[0]);
   const markerRects=[],markerHTML=[];
   const pos=(x,y)=>'left:'+x+'px;top:'+y+'px';
   // A named marker can overlap another at state scale. Offset it with a short leader
   // back to its true position. This is a visual callout, never a route line.
   const priority=e=>e.selected?4:e.role==='start'?3:e.number!==undefined?2:e.role==='reference'?1:0;
   singles.sort((a,b)=>priority(b)-priority(a));
   for(const e of singles){
    const {x,y}=e.xy;let mx=x,my=y;
    if(e.number!==undefined||e.role||e.selected){for(const [dx,dy] of [[0,0],[27,-27],[-27,-27],[27,27],[-27,27],[0,-40],[0,40],[44,0],[-44,0]]){if(!markerRects.some(r=>Math.hypot(r.x-(x+dx),r.y-(y+dy))<34)&&x+dx>=15&&x+dx<=W()-15&&y+dy>=15&&y+dy<=H()-15){mx=x+dx;my=y+dy;break}}}
    markerRects.push({x:mx,y:my,essential:Boolean(e.selected||e.number!==undefined||e.role)});
    if(mx!==x||my!==y){const len=Math.hypot(mx-x,my-y),angle=Math.atan2(my-y,mx-x)*180/Math.PI;markerHTML.push('<i class="marker-leader" aria-hidden="true" style="'+pos(x,y)+';width:'+len+'px;transform:rotate('+angle+'deg)"></i>')}
    const desc=(e.selected?'Selected · ':'')+e.label+' · '+(e.kind==='area'?'approximate area':e.kind==='landmark'?'named landmark':e.kind==='uncertain'?'uncertain position':MAP_TYPES[e.type]?.label||'reported point');
    const cls=mapMarkClass(e),style='style="'+pos(mx,my)+';--marker:'+((MAP_TYPES[e.type]||MAP_TYPES.Other).color)+'"';
    markerHTML.push(e.action?b(e.action,mapMark(e),cls,style+' aria-label="'+attr(desc)+'" title="'+attr(desc)+'"'):'<span class="'+cls+'" '+style+' aria-label="'+attr(desc)+'">'+mapMark(e)+'</span>');
   }
   groups.forEach((g,i)=>{const x=g.reduce((n,e)=>n+e.xy.x,0)/g.length,y=g.reduce((n,e)=>n+e.xy.y,0)/g.length;markerRects.push({x,y,essential:false});markerHTML.push('<button type="button" class="map-cluster" style="'+pos(x,y)+'" data-map-group="'+i+'" aria-label="'+g.length+' nearby places, expand group">'+svg('stack')+'</button>')});
   layer.innerHTML=markerHTML.join('');
   // Labels only for known localities and useful selected/named landmarks.
   const textRects=[],texts=[],isInside=(r)=>r.x>=5&&r.y>=5&&r.x+r.w<=W()-5&&r.y+r.h<=H()-5;
   const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
   const avoid=[{x:W()-116,y:0,w:116,h:170},{x:0,y:0,w:52,h:52},{x:0,y:H()-105,w:90,h:105},{x:W()-95,y:H()-42,w:95,h:42}];
   function labelAt(label,p,cls,preferred=false){
    if(!label)return;const {x,y}=xy(p),w=Math.min(W()-20,Math.max(34,labelWidth(label,cls))),hh=22;
    const placements=cls.startsWith('locality')?[[x-w/2,y-hh/2],[x-w/2,y-28],[x-w/2,y+15]]:[[x+19,y-11],[x-w-19,y-11],[x-w/2,y+20],[x-w/2,y-44]];
    for(const relax of [false,true]){for(const [xx,yy] of placements){const r={x:xx,y:yy,w,h:hh};if(!isInside(r)||avoid.some(a=>intersects(a,r))||textRects.some(a=>intersects(a,r))||markerRects.some(a=>(!relax||a.essential)&&intersects({x:a.x-13,y:a.y-13,w:26,h:26},r)))continue;textRects.push(r);texts.push('<span class="navmap-label '+cls+'" style="'+pos(xx,yy)+';max-width:'+w+'px">'+h(label)+'</span>');return}if(!cls.startsWith('locality'))break}
   }
   const target=preview||entries.find(e=>e.selected),tag=box.querySelector('.map-focus-name');
   tag.hidden=!target;
   if(target){
    const {x,y}=xy(target.p),off=x<0||x>W()||y<0||y>H();
    tag.hidden=false;tag.textContent=off?'Off screen · '+target.label:target.label;
    tag.style.left=Math.max(8,Math.min(W()-tag.offsetWidth-8,x-tag.offsetWidth/2))+'px';
    tag.style.top=(off?H()-tag.offsetHeight-10:Math.max(6,Math.min(H()-tag.offsetHeight-6,y>75?y-tag.offsetHeight-26:y+26)))+'px';
    textRects.push({x:tag.offsetLeft,y:tag.offsetTop,w:tag.offsetWidth,h:tag.offsetHeight});
   }
   if(showPlaceLabels){
    for(const e of singles.filter(e=>!e.selected&&(e.number!==undefined||e.role)))labelAt(e.label,e.p,e.selected?'target-label':'place-label',true);
    const locals=localityLabels.filter(l=>cam.z>=.7||l.level===0).sort((a,b)=>a.level-b.level||b.count-a.count);
    for(const l of locals)labelAt(l.name,l,l.level===0?'locality-major':'locality-minor');
    if(cam.z>=1.4)for(const e of singles.filter(e=>e.number===undefined&&!e.role&&!e.selected).slice(0,30))labelAt(e.p.name,e.p,'place-label');
   }
   labels.innerHTML=texts.join('');
   const metres=70*ATLAS_M_PER_UNIT/cam.z,base=Math.pow(10,Math.floor(Math.log10(metres))),nice=[1,2,5,10].map(n=>n*base).filter(n=>n<=metres).at(-1)||base;
   scaleEl.querySelector('span').textContent='≈ '+(nice>=1000?+(nice/1000).toFixed(1)+' km':Math.round(nice)+' m');scaleEl.querySelector('i').style.width=nice*cam.z/ATLAS_M_PER_UNIT+'px';
   const lw=100*Math.min(ATLAS_WIDTH,W()/cam.z)/ATLAS_WIDTH,lh=100*Math.min(ATLAS_HEIGHT,H()/cam.z)/ATLAS_HEIGHT;locator.querySelector('i').style.cssText='left:'+Math.max(0,100*(cam.x-W()/cam.z/2)/ATLAS_WIDTH)+'%;top:'+Math.max(0,100*(cam.y-H()/cam.z/2)/ATLAS_HEIGHT)+'%;width:'+lw+'%;height:'+lh+'%';locator.hidden=cam.z<=worldFit()*1.1;
  }
  function zoom(z,ax=W()/2,ay=H()/2){const next=Math.max(worldFit(),Math.min(4,z));cam.x+=(ax-W()/2)*(1/cam.z-1/next);cam.y+=(ay-H()/2)*(1/cam.z-1/next);cam.z=next;draw()}
  function showGroup(g){clusterList.hidden=false;clusterList.innerHTML='<div class="map-group-head"><strong>'+g.length+' nearby mapped places</strong><button type="button" class="textbtn" data-group-close>Close</button></div>'+g.map(e=>b(e.action||'place:'+e.p.id,mapSymbol(e.type)+'<span><strong>'+h(e.label)+'</strong><small>'+h(e.p.area||'Leonida')+'</small></span><em>Open ›</em>','map-group-row')).join('');}
  if(opt.home){
   const sheet=document.createElement('div');sheet.className='pin-preview';sheet.hidden=true;box.append(sheet);
   const selectPin=e=>{
    const link=e.target.closest('[data-act^="place:"]');if(!link||dragged||sheet.contains(link))return;
    const match=entries.find(item=>item.p.id===link.dataset.act.slice(6));if(!match)return;
    e.stopPropagation();clusterList.hidden=true;
    if(!preview)previousCamera={...cam};preview=match;
    const p=match.p;cam={x:p.x,y:p.y,z:Math.max(.92,cam.z)};
    sheet.innerHTML='<div><strong>'+h(p.name)+'</strong><small>'+h(p.area||'Leonida')+' · '+h(MAP_TYPES[match.type].label)+'</small></div>'+b('place:'+p.id,'Directions','primary')+'<button type="button" data-dismiss aria-label="Dismiss selection">×</button>';
    sheet.hidden=false;draw();sheet.querySelector('button').focus({preventScroll:true});
   };
   box.addEventListener('click',selectPin);clusterList.addEventListener('click',selectPin);
   function dismiss(){preview=null;sheet.hidden=true;if(previousCamera)cam=previousCamera;previousCamera=null;draw();box.focus({preventScroll:true})}
   sheet.addEventListener('click',e=>{if(e.target.closest('[data-dismiss]'))dismiss()});
   box.addEventListener('keydown',e=>{if(e.key==='Escape'&&preview)dismiss()});
  }
  box.addEventListener('click',e=>{
   if(dragged){e.stopPropagation();e.preventDefault();dragged=false;return}
   const c=e.target.closest('[data-map-group]'),z=e.target.closest('[data-camera]');
   if(c){const g=groups[Number(c.dataset.mapGroup)];if(!g?.length)return;const x=g.reduce((n,e)=>n+e.p.x,0)/g.length,y=g.reduce((n,e)=>n+e.p.y,0)/g.length;cam.x=x;cam.y=y;if(cam.z<1.8&&g.length>5){zoom(cam.z*2.25);clusterList.hidden=true}else{draw();showGroup(g);clusterList.scrollTop=0;clusterList.scrollIntoView({block:'nearest',behavior:motion()})}}
   else if(z){const k=z.dataset.camera;clusterList.hidden=true;if(k==='fit'){cam=fitEntries();draw()}else if(k==='world'){cam={x:ATLAS_WIDTH/2,y:ATLAS_HEIGHT/2,z:worldFit()};draw()}else if(k==='area'&&opt.focus){cam={...focusCam(),z:Math.max(worldFit(),.29)};draw()}else if(k==='center'&&opt.focus){cam=focusCam();draw()}else if(k==='labels'){showPlaceLabels=!showPlaceLabels;document.querySelectorAll('[data-camera="labels"]').forEach(v=>v.setAttribute('aria-pressed',String(showPlaceLabels)));mapDrawers.forEach(fn=>fn())}else if(k==='in'||k==='out')zoom(cam.z*(k==='in'?1.6:1/1.6));}
  });
  clusterList.addEventListener('click',e=>{if(e.target.closest('[data-group-close]'))clusterList.hidden=true});
  let frame=0;
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(box.isConnected)draw()})}
  box.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=box.getBoundingClientRect();zoom(cam.z*Math.exp(-e.deltaY*.002),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  box.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;const r=box.getBoundingClientRect();zoom(cam.z*1.8,e.clientX-r.left,e.clientY-r.top)});
  box.addEventListener('pointerdown',e=>{if(e.target.closest('.navmap-controls,.pin-preview'))return;dragged=false;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});last=null});
  box.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);if(!dragged&&pointers.size===1&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<5)return;box.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(last){const r=box.getBoundingClientRect();zoom(cam.z*d/last,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);dragged=true}last=d;}else if(Math.abs(e.clientX-prev.x)+Math.abs(e.clientY-prev.y)>0){cam.x-=(e.clientX-prev.x)/cam.z;cam.y-=(e.clientY-prev.y)/cam.z;dragged=true;schedule()}});
  for(const ev of ['pointerup','pointercancel'])box.addEventListener(ev,e=>{pointers.delete(e.pointerId);last=null;if(!pointers.size)setTimeout(()=>{dragged=false},80)});
  box.addEventListener('keydown',e=>{if(e.target!==box)return;const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(move){cam.x+=move[0]*70/cam.z;cam.y+=move[1]*70/cam.z;draw()}else if(e.key==='+'||e.key==='=')zoom(cam.z*1.5);else if(e.key==='-')zoom(cam.z/1.5);else return;e.preventDefault()});
  mapDrawers.push(draw);draw();
  if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>{const sz=W()+':'+H();if(sz!==lastSize){lastSize=sz;draw()}});observer.observe(box);mapObservers.push(observer)}
 });
}
let mapObservers=[];
function resetMap(key){mapCameras.delete(key)}
function placeEntry(p,extra={}){return {p,label:p.name,type:mapType(p,district),kind:mapPrecision(p),action:'place:'+p.id,...extra}}
function orientationCard(p,ref){
 const area=mapPrecision(p)==='area'||placeStatus(p);
 const cue=ref?'<p>Find <b>'+h(ref.name)+'</b> in '+h(ref.area||'Leonida')+'. Look '+h(fullBearing(ref,p))+' from there for the gold ring.</p>':'<p>Use Full map to compare the coastline and major roads with your game.</p>';
 return '<div class="orientation-card"><div><b>Find '+h(p.name)+' in game</b>'+cue+'<p>'+ (area?'Use this as a search area. Check for a game marker before travelling.':'Choose Area to match the neighbourhood, then Site to match the nearest junction or shoreline. Set your waypoint manually at the gold ring.')+'</p><small>North is up. Distances are straight-line estimates.</small></div></div>'
}
let placeTrail=[],atlasBrowseState=null,sessionPicking=false;
function atlasBrowser(candidates){
 const entries=candidates.map(p=>placeEntry(p));
 return '<section class="atlas-browser"><div class="atlas-browser-head"><strong>Map of Leonida</strong><span>'+candidates.length.toLocaleString()+' matching places</span></div>'+cartography('atlas-main',entries,{home:true,categories:true,cluster:true,title:'Atlas of Leonida'})+'</section>';
}
function layerName(){return district==='All'||district==='Hub'?'Layers':district==='POI'?'Points':EXTRA_LAYERS[district]||MAP_TYPES[district].label}
function atlasFilters(){
 return '<div class="atlas-filterbox"><div class="search"><input id="placeSearch" type="search" placeholder="Street, town or venue" value="'+h(placeQuery)+'" aria-label="Search atlas">'+b('savedOnly',localOnly?'Saved ✓':'Saved','smallbtn','aria-pressed="'+localOnly+'"')+b('atlasLayers',h(layerName()),'smallbtn layers-btn'+(district!=='All'&&district!=='Hub'?' active':''),'aria-expanded="'+atlasLayersOpen+'"')+'</div><div class="map-filter-grid'+(atlasLayersOpen?' open':'')+'">'+['All','Guides','POI','Banks','Activities','Interiors','Style','Motoring','Nightlife','Outdoors','Food','Shops','Sights','Other'].map(t=>b('category:'+t,(t==='All'?'<span class="map-all-symbol">≡</span>':mapSymbol(t==='POI'||t==='Guides'?'Activities':t==='Banks'?'Shops':t))+h(t==='All'?'All places':t==='POI'?'Points of interest':EXTRA_LAYERS[t]||MAP_TYPES[t].label),'map-filter'+(district===t?' active':''),'aria-pressed="'+(district===t)+'"')).join('')+'</div>'+((district!=='All'||localOnly||placeQuery)?'<div class="map-list-head"><span>'+(district==='Hub'?'Showing '+h(hubMapLabel):'Filtered')+(placeQuery?' · “'+h(placeQuery)+'”':'')+'</span>'+b('resetAtlas','Clear filters','textbtn')+'</div>':'')+'</div>';
}
const poiPlaces=new Set(D.pois.map(r=>D.questMaps[r.id]?.[0]?.id));
function hubPlaceSet(){return new Set([...hubMapIds].flatMap(id=>(D.questMaps[id]||[]).map(m=>m.id)))}
const guidePlaces=new Set(allRoutes.filter(r=>!r.poi).flatMap(r=>(D.questMaps[r.id]||[]).map(m=>m.id)));
const BANK_NAME=/\b(bank|credit union|lombank|fleeca|vault)\b/i;
const EXTRA_LAYERS={Guides:'Guide locations',Banks:'Banks'};
const layerTest=(t,a)=>t==='Hub'?hubPlaceSet().has(a.id):t==='POI'?poiPlaces.has(a.id):t==='Guides'?guidePlaces.has(a.id):t==='Banks'?BANK_NAME.test(a.name)&&!/parking|park|garage|station|welcome|visitor|mail|coast guard|wine|food bank|blood|sperm/i.test(a.name):t==='Other'?!a.cats.length:a.cats.includes(t);
const atlasIndex=new Map(gaz.map(a=>[a.id,searchText([a.address,...a.tags,...a.cats,...a.cats.map(c=>MAP_TYPES[c]?.label),norm(a.name)==='wehaveshoes'?'WHS':'',...Object.entries(STORE_ALIASES).filter(([_,names])=>names.some(n=>norm(n)===norm(a.name))).map(([alias])=>alias)].join(' '))]));
for(const r of [...allRoutes,...D.pois])for(const m of D.questMaps[r.id]||[])if(atlasIndex.has(m.id))atlasIndex.set(m.id,atlasIndex.get(m.id)+' '+searchText([r.title,m.label,m.sourceName,r.category].join(' ')));
function atlas(){
 const p=indexPlaces.get(center);
 const words=searchTerms(placeQuery),q=searchText(placeQuery);
 const candidates=gaz.filter(a=>a!==p&&(district==='All'||layerTest(district,a))&&(!localOnly||has('saved',a.id))&&matchAll(atlasIndex.get(a.id),words));
 const score=a=>searchText(a.name)===q?3:searchText(a.name).startsWith(q)?2:searchText(a.address).includes(q)?1:0;
 const from=p||(state.base&&!q?indexPlaces.get(state.base):null);
 candidates.sort(from?(a,b)=>dist(a,from)-dist(b,from):(a,b)=>(q?score(b)-score(a):0)||Number(!!placeStatus(a))-Number(!!placeStatus(b))||a.name.localeCompare(b.name)); // usable places before closed / unconfirmed ones
 let out='<div class="eyebrow atlas-eyebrow">Leonida atlas · '+gaz.length.toLocaleString()+' places</div>';
 if(sessionPicking)out+='<div class="atlas-pick-banner"><div><strong>Choose your starting place</strong><p>Search or tap a pin, then select Use as session start.</p></div>'+b('sessionPickCancel','← Planner','secondary')+'</div>';
 if(p){
  const associated=allRoutes.filter(r=>D.questMaps[r.id]?.some(m=>m.id===p.id)),here=D.pois.filter(r=>D.questMaps[r.id]?.some(m=>m.id===p.id));
  const outfits=D.fits.filter(f=>f.items.some(i=>i[2].split(', ').some(s=>storeLocations(s).some(q=>q.id===p.id))));
  out+=(placeTrail.length?b('previousPin','← '+h(indexPlaces.get(placeTrail.at(-1).center)?.name),'back'):'')+(mapReturn?b('returnPlace','← '+h(mapReturn.label),'back'):'')+b('clearPlace','← All locations','back')+'<div class="detail-top"><h1 class="headline">'+h(p.name)+'</h1>'+bookmark(p.id)+'</div><p class="map-place-heading">'+mapSymbol(mapType(p))+' '+h(p.area||'Leonida')+' · '+h(MAP_TYPES[mapType(p)].label)+'</p>'+(classifyTarget(p)?'<div class="row">'+b('scoreOpen:'+p.id,'Plan a score here','secondary')+'</div>':'')+notePanel(p.id);
  if(placeStatus(p))out+='<p class="notice">'+h(placeStatus(p))+'. Community map status; in-game access may vary.</p>';
  if(mapPrecision(p)==='area')out+='<p class="notice">Approximate area — not a precise destination pin.</p>';
  out+=miniMap(p,1,candidates)+(mapPrecision(p)==='area'||placeStatus(p)?'<p class="notice">Choose a mapped, usable landmark as a starting point instead of an approximate or unavailable place.</p>':b('sessionFrom:'+p.id,sessionPicking?'Use as session start →':'Plan a session from here →','primary full'))+mapCredit;
  out+=toolsFor(p.id);if(!sessionPicking&&!placeStatus(p)&&mapPrecision(p)!=='area')out+=b('setBase:'+p.id,'Use as my location','secondary full');
  if(associated.length)out+=section('Guides using this pin')+associated.map(routeCard).join('');
  if(here.length)out+=section('Points of interest here')+here.map(routeCard).join('');
  out+=nearbyCards(p,[...associated,...here].map(r=>r.id));out+=circuit(p);
  if(outfits.length)out+=section('Looks listing this store')+'<div class="wardrobe-grid">'+outfits.slice(0,4).map(fitCard).join('')+'</div>';
  out+='<details class="nearby-search"><summary>Search around '+h(p.name)+'</summary>'+atlasFilters()+'</details>';
 }else{
  if(mapReturn)out+=b('returnPlace','← '+h(mapReturn.label),'back');
  out+=atlasFilters();
  if(placeQuery.trim()&&candidates.length)out+='<div class="atlas-suggestions">'+candidates.slice(0,3).map(a=>placeLine(a)).join('')+'</div>';
  if(candidates.length)out+=atlasBrowser(candidates);
 }
 if(!candidates.length)return out+'<div class="empty">No matches. Try a shorter name or clear the current filters. '+b('resetAtlas','Clear filters','secondary')+'</div>';
 out+='<details class="place-directory" '+(atlasPage>1||placeQuery.trim()||localOnly||district!=='All'?'open':'')+'><summary>'+ (p?'Nearby places':'Place directory')+' · '+candidates.length.toLocaleString()+'</summary>'+pageBlock(candidates,'atlas',a=>placeLine(a,p),'place-rows')+'</details>';
 return out+mapCredit
}
let placeSearchTimer;
document.addEventListener('input',e=>{if(e.target.id!=='placeSearch')return;const input=e.target;placeQuery=input.value;clearTimeout(placeSearchTimer);placeSearchTimer=setTimeout(()=>{resetMap('atlas-main');atlasPage=1;render(true,'#placeSearch')},160)});

// First Ride state is intentionally independent of progress, backups, and app version.
const FIRST_RIDE_KEY='backseat-first-ride-v1';
const sectionIntroductions=[
 {tab:'Explore',text:'Plan a play session, browse a discovery collection or try Surprise me.',tone:'#264643',ink:'#b5e2d4'},
 {tab:'Atlas',text:'Drag the map, tap a pin, or start a play session from a place.',tone:'#2b4652',ink:'#b8ddec'},
 {tab:'Wardrobe',text:'Choose a look, save it and build a mapped shopping list.',tone:'#473b3b',ink:'#f5b9b3'},
 {tab:'Scenes',text:'Curated experiences built around a look, ride and route.',tone:'#473d31',ink:'#f7bd87'},
 {tab:'Saved',text:'Return to favourite discoveries, outfits and plans.',tone:'#354237',ink:'#d7e8b3'}
];
let firstRideInvited=false,firstRideStep=1;
const firstRideDialog=$('#firstRide');
function firstRideStatus(){try{return localStorage.getItem(FIRST_RIDE_KEY)}catch{return 'unavailable'}}
function rememberFirstRide(status){try{localStorage.setItem(FIRST_RIDE_KEY,status);return true}catch{return false}}
function firstRideInvite(){
 return firstRideInvited&&tab==='Explore'&&view==='list'?'<aside class="first-ride-invite" aria-label="Backseat introduction">'+
 b('intro:open','<strong>A quick look at Backseat</strong><small>Get to know the five main sections.</small>','invite-content')+
 '<span class="invite-arrow" aria-hidden="true">→</span>'+b('intro:dismiss','×','invite-dismiss','aria-label="Dismiss introduction invitation"')+'</aside>':'';
}
function renderFirstRide(){
 const header='<div class="intro-top"><div class="intro-wordmark" aria-label="Backseat">backseat<em>.</em></div>'+b('intro:skip','×','intro-close','aria-label="Close introduction"')+'</div>';
 if(firstRideStep===1){
  firstRideDialog.innerHTML=header+'<div class="intro-body"><div class="intro-hero"><p class="intro-kicker">Your second screen for GTA VI</p><h1 id="firstRideTitle" tabindex="-1">Explore Leonida your way.</h1></div><div class="intro-map-credit">Map © <a href="https://map.gtadb.org" target="_blank" rel="noopener noreferrer">GTADB.org</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></div><p class="intro-copy">Discover hidden encounters, find new places, recreate outfits and plan your next free-roam session.</p><div class="intro-actions">'+b('intro:next','Show me around →','primary')+b('intro:skip','Skip for now','textbtn')+'</div></div>';
 }else{
  firstRideDialog.innerHTML=header+'<div class="intro-body"><h1 class="intro-heading" id="firstRideTitle" tabindex="-1">Find your next experience.</h1><p class="intro-copy">Choose a section to start exploring. You can switch between them at any time.</p><div class="intro-choices">'+sectionIntroductions.map(x=>b('introTab:'+x.tab,'<span class="intro-icon" style="--tile:'+x.tone+';--tile-ink:'+x.ink+'">'+svg(x.tab)+'</span><span><strong>'+h(x.tab)+'</strong><small>'+h(x.text)+'</small></span><span class="intro-arrow" aria-hidden="true">→</span>','intro-choice')).join('')+'</div><div class="intro-footer">'+b('intro:previous','← Back','textbtn')+b('intro:skip','Skip for now','textbtn')+'</div></div>';
 }
}
function openFirstRide(){
 if(!firstRideDialog||typeof firstRideDialog.showModal!=='function')return;
 firstRideInvited=false;firstRideStep=1;rememberFirstRide('seen');renderFirstRide();
 if(!firstRideDialog.open)firstRideDialog.showModal();
 firstRideDialog.scrollTop=0;$('#firstRideTitle')?.focus({preventScroll:true});
}
function finishFirstRide(status,chosen=null){
 rememberFirstRide(status);firstRideInvited=false;
 if(firstRideDialog?.open)firstRideDialog.close();
 if(chosen){mapReturn=null;planMode=false;setTab(chosen)}
 else render(true);
}
function moveFirstRide(step){firstRideStep=step;renderFirstRide();firstRideDialog.scrollTop=0;$('#firstRideTitle')?.focus({preventScroll:true})}
function initializeFirstRide(){
 // Browser storage unavailable or denied: keep the app usable without an automatic dialog.
 if(firstRideStatus()!==null)return;
 if(hasPriorProgress){if(rememberFirstRide('invited')){firstRideInvited=true;render(true)}return;}
 if(rememberFirstRide('seen'))openFirstRide();
}
firstRideDialog?.addEventListener('cancel',e=>{e.preventDefault();finishFirstRide('skipped')});


// Glovebox is a help view; navigation remembers the screen, scroll, and Ride Mode state.
let guideOrigin=null,guideSettingsReturn=false;
const guideTopics=[
 {id:'accuracy',title:'How accurate is this?',icon:'Atlas',teaser:'What the badges and distances mean',tone:'#3c4a3e',ink:'#cfe6c8',steps:['Verified means two or more independent websites confirm both where it is and what triggers it. Agreed means sources match but share an origin. Single source and Unconfirmed mean treat it as a lead.','Pins are community map positions, and distances are straight-line estimates. Road routes, story unlocks, waiting time and travel can change a trip.','Chance encounters can fail to appear. The app has no link to your console, so progress and position are only what you mark.','If sources disagree, the guide says so on its page and lists the differences in its Sources panel.'],example:'Open any guide, then Sources & reliability, to see exactly which sites were checked.',target:'Explore',action:'Back to Explore'},
 {id:'explore',title:'Explore',icon:'Explore',teaser:'Find something worth doing',tone:'#264643',ink:'#b5e2d4',steps:['Start with Play Session for a time-budgeted itinerary, choose a discovery collection, or use Surprise me for a mapped suggestion. Search across the catalogue.','Browse results has filters for duration, game time, character, region and mood. Active filters stay visible. Play Session has its own choices, with estimated travel.','Open a guided route. Save it for later, mark it discovered when you finish, or hide recommendations you do not want.'],example:'Try Supernatural with a 30-minute limit and Night to browse encounters that fit those conditions.',target:'Explore',action:'Open Explore'},
 {id:'ride',title:'Ride Mode',icon:'Cinema & cars',teaser:'Follow an encounter while you play',tone:'#403e4c',ink:'#d2cef6',steps:['Open an experience and inspect Map & waypoints. Named references match the list below the map. Dashed areas are not exact targets; named orientation landmarks show approximate straight-line bearings. Place the waypoint yourself in GTA VI.','Select Start Ride for one instruction at a time. Tap Done · next when you complete it.','Open Reveal payoff / puzzle answer only if you want the result. The app cannot detect your game progress or location.'],example:'Use All steps to see the full set of directions or return to Ride Mode when you are ready to continue.',target:'Explore',action:'Find a guided route'},
 {id:'atlas',title:'Atlas',icon:'Atlas',teaser:'Find places, shops and nearby stops',tone:'#2b4652',ink:'#b8ddec',steps:['Search for a venue, town or street, or narrow the directory using a category. Select a location to open its map.','Tap stacked icons to zoom in, then tap a place to preview its name. Choose Directions. Match Area first and Site second, using the gold ring. Symbols & controls explains each icon.','Open Plan a three-stop outing to find nearby stops by activity. Save the stops to keep them for later.'],example:'Choose a shop in Wardrobe or a route landmark to open Atlas at that location. Distances are straight-line game-world estimates. Unmapped stores and uncertain places are labelled.',target:'Atlas',action:'Open Atlas'},
 {id:'wardrobe',title:'Wardrobe',icon:'Wardrobe',teaser:'Recreate an outfit piece by piece',tone:'#473b3b',ink:'#f5b9b3',steps:['Filter looks by protagonist, style and image availability. Screenshots and video previews are identified separately.','Open an outfit to view its tagged pieces, known prices and source-listed shops. Expand the Map information to see mapped branches and any missing locations.','Mark pieces you own and save the look. You can add a personal screenshot, stored locally on this device.'],example:'Switch to All outfits to include outfits whose reference image is missing. Known prices and availability may differ in the game.',target:'Wardrobe',action:'Browse outfits'},
 {id:'store',title:'Store run',icon:'Odd jobs',teaser:'Combine outfits into one shopping list',tone:'#483d31',ink:'#f7bd87',steps:['Save the outfits you want from Wardrobe. Open Store run · combine saved looks.','Backseat groups distinct unowned pieces by the shops listed in the recipe, so shared pieces are counted once.','Use mapped shop links to find a branch and mark items owned as you buy them. Alternate branch stock is unverified.'],example:'Save two looks that both use the same shoes. Their shoes appear once in the combined list.',target:'Store run',action:'Open Store run'},
 {id:'scenes',title:'Scenes',icon:'Scenes',teaser:'Plan a more cinematic session',tone:'#403950',ink:'#d4c6f0',steps:['Choose an outing by time of day or mood. Open the scene to see its look and suggested vehicle.','Use Shop the look if you need the clothing pieces, then tap a stop on the outing map to open its guide.','Follow the soundtrack suggestion if you like. Music playback and in-game actions remain under your control.'],example:'Choose a scene when you want a complete outing with a look and itinerary instead of browsing individual encounters.',target:'Scenes',action:'Open Scenes'},
 {id:'saved',title:'Saved',icon:'Saved',teaser:'Pick up where you left off',tone:'#354237',ink:'#d7e8b3',steps:['Tap the bookmark icon on places, outings and outfits you want to keep.','Open Saved to revisit them. Discovered shows experiences you marked complete, and Hidden shows dismissed recommendations.','Resume an active route from Explore. Your selections and completed steps are saved on this browser.'],example:'Bookmark an interesting location during play and find it again from Saved on your next session.',target:'Saved',action:'View Saved'},
 {id:'offline',title:'Install & use offline',icon:'Atlas',teaser:'Keep Backseat beside your controller',tone:'#283e4a',ink:'#b8ddec',steps:['Open the live app in Safari. Use Share → Add to Home Screen to create a shortcut.','Allow the app to load online once so the service worker can cache its embedded map, text and app files. Offline availability depends on browser storage and successful initial caching.','Community images, external source links and creator videos require an internet connection. You can turn remote images off in Settings.'],example:'A Home Screen shortcut launches Backseat in its own window on supported devices.',target:'Settings',action:'Open Settings'},
 {id:'privacy',title:'Progress, privacy & sources',icon:'Saved',teaser:'Keep your data and understand the guides',tone:'#2b4138',ink:'#b5e2d4',steps:['Backseat stores bookmarks, progress, preferences and personal screenshots locally. There is no account or live PlayStation connection.','Use Export progress in Settings before changing browsers or clearing website data. Imports replace the current local progress; personal photos are excluded from the export.','Community research and map data can change. Read the source links on individual guides and expect times, prices and positions to be estimates.'],example:'The introduction has a separate local flag. Replaying it does not change your discoveries, outfits or preferences.',target:'Settings',action:'Open Settings'}
];
function guideCard(t){
 return '<details class="guide-card"><summary><span class="guide-icon" style="--tile:'+t.tone+';--tile-ink:'+t.ink+'">'+svg(t.icon)+'</span><span><strong>'+h(t.title)+'</strong><small>'+h(t.teaser)+'</small></span><span class="guide-chevron" aria-hidden="true">›</span></summary><div class="guide-content"><ol class="guide-steps">'+t.steps.map(x=>'<li>'+h(x)+'</li>').join('')+'</ol><div class="guide-example"><strong>Good to know</strong><p>'+h(t.example)+'</p></div>'+b('guideJump:'+t.target,h(t.action)+' →','secondary full')+'</div></details>';
}
function glovebox(){
 return '<div class="guide-page">'+b('guideBack','← Back','back')+'<div class="guide-heading"><div><h1 class="title" id="guideHeading" tabindex="-1">Glovebox</h1><p class="lead">A quick guide to using Backseat.</p></div></div><div class="guide-replay"><div><h2>First Ride</h2><p>Take a short tour of the five main sections.</p></div>'+b('intro:open','Replay intro →','primary')+'</div><div class="guide-grid">'+guideTopics.slice(0,7).map(guideCard).join('')+'</div><h2 class="guide-section">On your device</h2><div class="guide-grid">'+guideTopics.slice(7).map(guideCard).join('')+'</div><p class="guide-credit">Community research is linked in each guide and outfit. Map and landmarks © <a href="https://map.gtadb.org" target="_blank" rel="noopener noreferrer">GTADB.org and contributors</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Backseat is an independent fan companion.</p></div>';
}
function openGuide(){
 if(view==='guide')return;
 if(view==='settings'&&guideSettingsReturn){guideSettingsReturn=false;view='guide';render();$('#guideHeading')?.focus({preventScroll:true});return}
 guideOrigin={tab,view,detail,modeRide,planMode,historyStack:[...historyStack],restoreScroll,scroll:window.scrollY,mapReturn};
 view='guide';guideSettingsReturn=false;render();$('#guideHeading')?.focus({preventScroll:true});
}
function closeGuide(){
 const origin=guideOrigin;guideOrigin=null;guideSettingsReturn=false;
 if(!origin){view='list';render();return}
 ({tab,view,detail,modeRide,planMode,historyStack,restoreScroll,mapReturn}=origin);
 render();window.scrollTo(0,origin.scroll);$('.header-guide')?.focus({preventScroll:true});
}
function jumpFromGuide(target){
 if(target==='Session'){openSession();return}
 if(target==='Settings'){guideSettingsReturn=true;view='settings';render();return}
 if(target==='Store run'){mapReturn=null;planMode=true;setTab('Wardrobe');return}
 if(!sectionIntroductions.some(x=>x.tab===target))return;
 if(target==='Atlas'){sessionPicking=false;placeTrail=[];atlasBrowseState=null;resetMap('atlas-main');center=null;placeQuery='';district='All';localOnly=false;atlasPage=1}
 planMode=false;mapReturn=null;setTab(target);
}

const motion=()=>state.quiet||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
// Replace everything around a live element without touching it, so focus, caret and IME
// composition survive. Both trees must have the same ancestor chain; returns false if they don't.
function patchAround(oldEl,newEl,newRoot){
 const chain=(el,root)=>{const c=[];for(let n=el;n&&n!==root;n=n.parentNode)c.push(n.nodeName);return c};
 if(chain(oldEl,MAIN).join()!==chain(newEl,newRoot).join())return false;
 for(let o=oldEl,n=newEl;o!==MAIN;o=o.parentNode,n=n.parentNode){
  const op=o.parentNode;
  while(o.previousSibling)op.removeChild(o.previousSibling);
  while(o.nextSibling)op.removeChild(o.nextSibling);
  let ref=o;while(n.previousSibling){const m=n.previousSibling;op.insertBefore(m,ref);ref=m}
  while(n.nextSibling)op.appendChild(n.nextSibling);
 }
 return true;
}
// Stable key for a <details>: summary text up to the first ' · ' (counts change), plus its ordinal.
function detailKeys(root){const seen={};return [...root.querySelectorAll('details')].map(el=>{const k=(el.querySelector('summary')?.textContent||'').split(' · ')[0].trim();seen[k]=(seen[k]||0)+1;return [el,k+'#'+seen[k]]})}
const canSpeak='speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined';
let wakeLock=null,rideSpeak=false,spokenKey='';
try{rideSpeak=localStorage.getItem('backseat-speak')==='1'}catch{rideSpeak=false}
async function setWake(on){
 try{
  if(on&&'wakeLock' in navigator&&!wakeLock&&document.visibilityState==='visible'){const lock=await navigator.wakeLock.request('screen');wakeLock=lock;lock.addEventListener('release',()=>{if(wakeLock===lock)wakeLock=null})}
  else if(!on&&wakeLock){const lock=wakeLock;wakeLock=null;await lock.release()}
 }catch{wakeLock=null}
}
// Keeps the screen on and optionally reads the current step aloud while a guide is in Ride mode.
function rideEffects(){
 const on=view==='detail'&&modeRide;setWake(on);
 if(!canSpeak)return;
 const el=on&&$('#ride-step');
 if(!el||!rideSpeak){if(!on){window.speechSynthesis.cancel();spokenKey=''}return}
 const key=detail+'|'+el.textContent;if(key===spokenKey)return;
 spokenKey=key;window.speechSynthesis.cancel();window.speechSynthesis.speak(new SpeechSynthesisUtterance(el.textContent))
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')rideEffects()});
function render(keep=false,persist=null){
 clearTimeout(searchTimer);clearTimeout(placeSearchTimer);
 document.documentElement.classList.toggle('large19',state.large);document.documentElement.classList.toggle('contrast19',state.contrast);document.documentElement.classList.toggle('quiet19',state.quiet);document.body?.classList.remove('locked');document.body?.classList.toggle('riding',view==='detail'&&modeRide&&Boolean(byId[detail]?.steps)&&!byId[detail].reference);
 const expanded=new Set(keep?detailKeys(MAIN).filter(([el])=>el.open).map(([,k])=>k):[]);
 const focus=keep?document.activeElement?.dataset?.act:null;
 choices.clear();
 const y=window.scrollY;let out;mapObservers.forEach(o=>o.disconnect());mapObservers=[];mapDrawers=[];mapConfigs.clear();
 if(view==='session')out=sessionScreen();
 else if(view==='score')out=scoreScreen();
 else if(view==='guide')out=glovebox();
 else if(view==='settings')out=settings();
 else if(view==='detail'){const x=byId[detail];out=x?.items?fitDetail(x):x?.stops?sceneDetail(x):x?.poi?poiDetail(x):x?detailRoute(x):explore()}
 else out=tab==='Atlas'?atlas():tab==='Wardrobe'&&planMode?shopping():tab==='Explore'?explore():tab==='Wardrobe'?wardrobe():tab==='Scenes'?scenes():saved();
 if(view==='settings')out+=options19();
 const html=firstRideInvite()+out,liveInput=persist&&MAIN.querySelector(persist);
 let patched=false;
 if(liveInput){const tpl=document.createElement('template');tpl.innerHTML=html;const fresh=tpl.content.querySelector(persist);
  const oldBox=liveInput.closest('.search'),newBox=fresh?.closest('.search');
  if(oldBox&&newBox)patched=patchAround(oldBox,newBox,tpl.content)}
 if(!patched)MAIN.innerHTML=html;
 if(expanded.size)detailKeys(MAIN).forEach(([el,k])=>{if(expanded.has(k))el.open=true});
 if(focus)Array.from(MAIN.querySelectorAll('[data-act]')).find(el=>el.dataset.act===focus)?.focus({preventScroll:true});
 mountNavigationMaps();
 $('.header-guide')?.setAttribute('aria-current',view==='guide'?'page':'false');
 $('#nav').innerHTML=['Explore','Atlas','Wardrobe','Scenes','Saved'].map(t=>b('tab:'+t,svg(t)+'<span>'+t+'</span>',t===tab&&view!=='guide'?'active':'','aria-current="'+(t===tab&&view!=='guide'?'page':'false')+'"')).join('');
 MAIN.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{const p=img.closest('.photo,.map-image');if(p){p.classList.add('failed');p.querySelector('.map-failure')?.classList.add('show');if(p.classList.contains('map-image'))img.style.display='none'}}));
 if(keep)window.scrollTo(0,y);else{window.scrollTo(0,0);if(MAIN.animate&&motion()==='smooth')MAIN.animate([{opacity:.72,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:155,easing:'ease-out'})}
 rideEffects();
 if(!keep){const hd=MAIN.querySelector('h1');if(hd){document.title='Backseat · '+hd.textContent.trim();if(firstPaintDone){hd.setAttribute('tabindex','-1');hd.focus({preventScroll:true})}}}
 firstPaintDone=true;
}
let firstPaintDone=false;
function openId(id,ride=false){clearTimeout(searchTimer);if(!byId[id])return;remember(id);guideOverride=''; if(view==='session')sessionDetailReturn=true;else if(view==='list')restoreScroll=window.scrollY; else if(view==='detail'&&detail!==id)historyStack.push({detail,modeRide});view='detail';detail=id;modeRide=ride;if((byId[id].steps||byId[id].poi)&&!has('seen',id)){state.seen.push(id);save()}render();}
let historyStack=[],sessionDetailReturn=false;
let settingsOrigin=null;
function goBack(){if(view==='settings'&&settingsOrigin){view=settingsOrigin.view;const y=settingsOrigin.scroll;settingsOrigin=null;render();window.scrollTo(0,y);return}if(view==='guide'){closeGuide();return}if(view==='settings'&&guideSettingsReturn){guideSettingsReturn=false;view='guide';render();$('#guideHeading')?.focus({preventScroll:true});return}if(view==='detail'&&historyStack.length){const old=historyStack.pop();detail=old.detail;modeRide=old.modeRide;render();return}if(view==='detail'&&sessionDetailReturn){sessionDetailReturn=false;openSession();return}view='list';modeRide=false;detail=null;historyStack=[];render();window.scrollTo(0,restoreScroll)}
function setTab(t){sessionDetailReturn=false;clearTimeout(searchTimer);clearTimeout(placeSearchTimer);if(!['Explore','Atlas','Wardrobe','Scenes','Saved'].includes(t))return;guideOrigin=null;settingsOrigin=null;guideSettingsReturn=false;tab=t;view='list';detail=null;modeRide=false;historyStack=[];restoreScroll=0;showFilters=false;render()}
function changePref(k,v){state.prefs[k]=v;pages[tab==='Wardrobe'?'looks':'browse']=1;save();render(true)}
function exportBackup(){const file=new Blob([JSON.stringify({version:3,...state},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='Backseat-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);toast('Progress exported')}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-act]');if(!btn)return;
 const [cmd,id,extra]=btn.dataset.act.split(':');
 if((cmd==='complete'&&has('done',id))||cmd==='sessionSkip'||cmd==='sessionSwap')snapshot19(); // destructive only: un-discover, skip or swap a stop
 switch(cmd){
 case 'wideMap':setWide(btn);break;
 case 'allSearch':findEverything();break;
 case 'reading':readingRoom();break;
 case 'period':state.period=id;save();render(true);break;
 case 'pickBase':sessionPicking=false;center=null;district='All';placeQuery='';localOnly=false;atlasPage=1;mapReturn=null;placeTrail=[];atlasBrowseState=null;resetMap('atlas-main');setTab('Atlas');$('#placeSearch')?.focus();break;
 case 'setBase':mapReturn=null;sessionPicking=false;state.base=id;sessionConfig={...sessionConfig,start:id,region:'All'};sessionDraft=null;save();explorePage='home';setTab('Explore');$('#around19')?.scrollIntoView({block:'nearest'});break;
 case 'unsetBase':if(sessionConfig.start===state.base){sessionConfig={...sessionConfig,start:''};sessionDraft=null}state.base='';save();render(true);break;
 case 'interest':setInterest(id);break;
 case 'pickPlan':sessionDraft=plans[Number(id)];render(true);break;
 case 'level':state.level=id;guideOverride='';save();render(true);break;
 case 'override':guideOverride=id;modeRide=false;render(true);break;
 case 'access':state[id]=!state[id];save();render(true);break;
 case 'updates':checkUpdate();break;
 case 'shareItem':shareItem(id);break;
 case 'toList':editLists(id);break;
 case 'createList':askText({title:'New collection',label:'Collection name',confirmLabel:'Create',validate:v=>state.lists.some(l=>l.name===v)?'That name is already in use.':''}).then(name=>{if(!name)return;state.lists.push({name,ids:id?[id]:[]});save();render(true);toast('Collection created')});break
 case 'removeList':snapshot19();state.lists.splice(Number(id),1);save();render(true);break;
 case 'inList':{const l=state.lists[Number(id)];l.ids=l.ids.includes(extra)?l.ids.filter(x=>x!==extra):[...l.ids,extra];save();render(true);toast('Collection updated');break}
 case 'undo19':if(undoState){state=undoState;undoState=null;$('#undo19').hidden=true;save();render(true)}break;
 case 'compare':compare=compare.includes(id)?compare.filter(v=>v!==id):[...compare.slice(-1),id];render(true);if(compare.length===2)compareLooks();else toast(compare.length?'Choose another look to compare':'Comparison cleared');break;
 case 'showCompare':compareLooks();break;
 case 'studioSort':sortFits='Owned first';state.prefs.photos='All recipes';pages.looks=1;save();render(true);break;

 case 'sessionOpen':if(!state.session&&!sessionDraft&&!sessionConfig.start&&state.base)sessionConfig={...sessionConfig,start:state.base,clock:state.period,region:'All'};openSession();break;
 case 'sessionClose':setTab('Explore');break;
 case 'scoreOpen':openScore(id);break;
 case 'scoreClose':if(detail){detail=null;render()}else setTab('Explore');break;
 case 'scoreTarget':scoreEntry=false;detail=id;window.scrollTo(0,0);render();break;
 case 'scoreKind':scoreKind=id;scoreShown=8;render(true);break;
 case 'scoreMore':scoreShown+=8;render(true);break;
 case 'scoreWho':scoreWho=id;scoreSeed=0;render(true);break;
 case 'scoreLook':scoreSeed++;render(true);break;
 case 'hotLook':if(!state.hot.looks.includes(id))state.hot.looks.push(id);save();render(true);toast('Marked as used');break;
 case 'hotLookOff':state.hot.looks=state.hot.looks.filter(x=>x!==id);save();render(true);break;
 case 'hotRide':askText({title:'Mark a vehicle',label:'Vehicle (for example, black sedan)',maxLength:40,confirmLabel:'Mark'}).then(v=>{if(!v)return;if(!state.hot.rides.includes(v)&&state.hot.rides.length<12)state.hot.rides.push(v);save();render(true)});break;
 case 'hotRideOff':state.hot.rides.splice(Number(id),1);save();render(true);break;
 case 'lootAdd':case 'lootSpend':askText({title:(cmd==='lootAdd'?'Add to ':'Spend from ')+({bank:'the bank',cash:'cash on you',goods:'stolen goods'}[id]),label:'Amount in dollars',maxLength:10,confirmLabel:cmd==='lootAdd'?'Add':'Spend',validate:v=>/^\d{1,10}$/.test(v.replaceAll(',',''))?'':'Enter a whole number.'}).then(v=>{if(!v)return;const n=Number(v.replaceAll(',',''));state.loot=changeLoot(state.loot,id,cmd==='lootAdd'?n:-n);save();render(true)});break;
 case 'lootDeposit':state.loot=depositCash(state.loot);save();render(true);toast('Cash deposited');break;
 case 'lootSell':askText({title:'Goods sold',label:'What the fence paid, in dollars',maxLength:10,confirmLabel:'Record sale',validate:v=>/^\d{1,10}$/.test(v.replaceAll(',',''))?'':'Enter a whole number.'}).then(v=>{if(!v)return;state.loot=sellGoods(state.loot,Number(v.replaceAll(',','')));save();render(true)});break;
 case 'lootReset':askConfirm({title:'Reset the take?',body:'Clears the bank, cash and goods amounts here.',confirmLabel:'Reset',danger:true}).then(ok=>{if(!ok)return;snapshot19();state.loot=emptyLoot();save();render(true)});break;
 case 'sessionTime':updateSessionPref('minutes',Number(id));break;
 case 'sessionGenerate':makePlans();render(true);requestAnimationFrame(()=>$('.session-preview')?.scrollIntoView({block:'start'}));break;
 case 'sessionStart':if(sessionDraft?.length){state.session={config:{...sessionConfig},stops:sessionDraft.map(x=>({...x})),startedAt:Date.now()};sessionDraft=null;save();openSession()}break;
 case 'sessionNew':{const end=()=>{if(state.session&&state.active===activeSessionStop()?.id)state.active=null;sessionConfig={...(state.session?.config||sessionConfig),...(state.base?{start:state.base,region:'All'}:{})};state.session=null;sessionDraft=null;save();openSession()};if(!activeSessionStop())end();else askConfirm({title:'End this itinerary?',body:'Completed discoveries and ride progress stay saved.',confirmLabel:'End session',danger:true}).then(ok=>{if(ok){snapshot19();end()}});break}
 case 'sessionRide':sessionRide();break;
 case 'sessionFinish':finishSessionStop('done');break;
 case 'sessionSkip':finishSessionStop('skipped');break;
 case 'sessionSwap':swapSessionStop();break;
 case 'sessionChooseMap':mapReturn=null;sessionPicking=true;center=null;district='All';placeQuery='';localOnly=false;placeTrail=[];atlasBrowseState=null;resetMap('atlas-main');setTab('Atlas');break;
 case 'sessionPickCancel':sessionPicking=false;mapReturn=null;openSession();break;
 case 'sessionClearPin':updateSessionPref('start','');break;
 case 'sessionFrom':{const start=indexPlaces.get(id);if(!start||mapPrecision(start)==='area'||placeStatus(start)){toast('Choose a mapped landmark instead.');break}}sessionPicking=false;if(activeSessionStop()){toast('End or finish the current session before planning another.');openSession();break}state.session=null;save();sessionConfig=sanitizeSessionConfig({...sessionConfig,start:id,region:'All'});sessionDraft=null;openSession();break;
 case 'sessionPin':{const st=(state.session?.stops||sessionDraft||[])[Number(id)];if(st){const p=byId[st.id];if(p)openId(p.id)}break}
 case 'intro':if(id==='open'){openFirstRide();}else if(id==='next'){moveFirstRide(2)}else if(id==='previous'){moveFirstRide(1)}else if(id==='dismiss'||id==='skip'){finishFirstRide('skipped')}break;
 case 'introTab':if(sectionIntroductions.some(x=>x.tab===id))finishFirstRide('complete',id);break;
 case 'tab':mapReturn=null;planMode=false;sessionPicking=false;if(id==='Explore'){explorePage='home';query.Explore='';}setTab(id);break;
 case 'atlasHome':mapReturn=null;sessionPicking=false;atlasBrowseState=null;center=null;placeQuery='';district='All';localOnly=false;atlasPage=1;resetMap('atlas-main');setTab('Atlas');break;
 case 'outing':outing=id;render(true);$('#circuit').open=true;break;
 case 'saveTrip':state.saved=[...new Set([...state.saved,...id.split(',')])];save();toast('Stops saved in order');break;
 case 'plan':planMode=!planMode;render();break;
 case 'buyset':state.bought=[...new Set([...state.bought,...id.split(',')])];save();render(true);toast('Added to wardrobe');break;
 case 'category':resetMap('atlas-main');district=id;atlasLayersOpen=false;atlasPage=1;render(true);break;
  case 'atlasLayers':atlasLayersOpen=!atlasLayersOpen;render(true);break;
 case 'savedOnly':localOnly=!localOnly;resetMap('atlas-main');atlasPage=1;render(true);break;
 
 case 'returnPlace':{placeTrail=[];const origin=mapReturn;if(!origin)break;mapReturn=null;tab=origin.tab;view=origin.view;detail=origin.detail;modeRide=origin.modeRide;planMode=origin.planMode;restoreScroll=origin.restoreScroll;historyStack=origin.historyStack;sessionDetailReturn=origin.sessionDetailReturn||false;render();window.scrollTo(0,origin.scroll);break}
 case 'place':{remember(id);if(tab!=='Atlas'||view!=='list')placeTrail=[];
  clearTimeout(placeSearchTimer);
  if(tab!=='Atlas'||view!=='list'){mapReturn={tab,view,detail,modeRide,planMode,restoreScroll,historyStack:[...historyStack],sessionDetailReturn,scroll:window.scrollY,label:view==='session'?'Play Session':tab==='Wardrobe'?(planMode?'Store run':'Wardrobe'):view==='detail'?'Previous guide':tab};atlasBrowseState=null}
  else if(center&&center!==id)placeTrail.push({center,scroll:window.scrollY,placeQuery,district,atlasPage,localOnly});else if(!center)atlasBrowseState={directory:!!$('.place-directory')?.open,district,placeQuery,localOnly,atlasPage,scroll:window.scrollY,camera:mapCameras.get('atlas-main')};
  center=id||null;placeQuery='';district='All';atlasPage=1;localOnly=false;resetMap('place:'+id);setTab('Atlas');break
 }
 case 'previousPin':{const last=placeTrail.pop();if(last){({center,placeQuery,district,atlasPage,localOnly}=last);render();window.scrollTo(0,last.scroll)}break}
 case 'clearPlace':{placeTrail=[];
  center=null;const prior=atlasBrowseState;atlasBrowseState=null;placeQuery=prior?.placeQuery||'';district=prior?.district||'All';atlasPage=prior?.atlasPage||1;localOnly=prior?.localOnly||false;if(prior?.camera)mapCameras.set('atlas-main',prior.camera);else resetMap('atlas-main');setTab('Atlas');if(prior){if(prior.directory&&$('.place-directory'))$('.place-directory').open=true;window.scrollTo(0,prior.scroll)}break
 }
 case 'guide':openGuide();break;
 case 'guideBack':closeGuide();break;
 case 'guideJump':jumpFromGuide(id);break;
 case 'settings':if(view==='settings'){goBack();break}settingsOrigin={view,scroll:window.scrollY};view='settings';render();break;
 case 'back':goBack();break;
 case 'open':openId(id);break;
 case 'resume':openId(id,true);break;
 case 'ride':state.active=id;save();modeRide=true;render(true);requestAnimationFrame(()=>$('.ride-mode')?.scrollIntoView({block:'center'}));break;
 case 'note':askText({title:'Your note',label:'Note',value:state.notes[id]||'',maxLength:280,confirmLabel:'Save note',allowEmpty:true}).then(v=>{if(v===null)return;const t=v.trim();if(t)state.notes[id]=t;else delete state.notes[id];save();render(true);toast(t?'Note saved':'Note removed')});break
 case 'rideOff':modeRide=false;render(true);break;
 case 'rideSpeak':rideSpeak=!rideSpeak;try{localStorage.setItem('backseat-speak',rideSpeak?'1':'0')}catch{/* storage unavailable */}spokenKey='';if(!rideSpeak&&canSpeak)window.speechSynthesis.cancel();render(true);break;
 case 'save':toggle('saved',id);btn.classList.toggle('on',has('saved',id));btn.setAttribute('aria-pressed',String(has('saved',id)));btn.setAttribute('aria-label',has('saved',id)?'Remove from saved':'Save');toast(has('saved',id)?'Saved':'Removed from saved');if(view==='list'&&(tab==='Saved'||(tab==='Atlas'&&localOnly)||(tab==='Wardrobe'&&D.fits.some(f=>f.id===id))))render(true);break;
 case 'like':toggle('liked',id);render(true);toast(has('liked',id)?'Recommendations updated':'Preference removed');break;
 case 'hide':toggle('hidden',id);render(true);toast(has('hidden',id)?'Hidden from recommendations':'Restored');break;
 case 'complete':toggle('done',id);if(has('done',id)&&state.active===id){state.active=null;save()}modeRide=false;render(true);toast(has('done',id)?'Discovered · nice detour':'Discovery undone');break;
 case 'stepHint':{const k=id+':'+extra;hintShown[k]=(hintShown[k]||0)+1;render(true)}break;
 case 'step':markSteps(id,Number(extra));render(true);if(modeRide)requestAnimationFrame(()=>$('.ride-mode')?.scrollIntoView({block:'center'}));break;
 case 'bought':{const [fit,i]=id.split('-'),piece=norm(byId[fit].items[i][0]);if(ownedPieces().has(piece))state.bought=state.bought.filter(key=>{const [k,n]=key.split('-');return norm(byId[k]?.items?.[n]?.[0])!==piece});else state.bought.push(id);save()}render(true);break;
 case 'pref':changePref(id,extra);break;
 case 'filters':showFilters=!showFilters;render(true);break;
 case 'shuffle':if(explorePage==='home'){surpriseId=chooseSurprise();render(true);}else render(true);break;
 case 'choose':openChoices(id);break;
 case 'more':pages[id]=(pages[id]||1)+1;render(true);break;
 case 'sceneClock':sceneClock=id;pages.scenes=1;render(true);break;
 case 'page':{
  if(id==='atlas')atlasPage=Number(extra);else pages[id]=Number(extra);
  render(true);const section=$('#page-'+id);section?.focus({preventScroll:true});section?.scrollIntoView({block:'start',behavior:motion()});break
 }
 case 'catalog':{if(tab!=='Explore'||view!=='list'){tab='Explore';view='list';explorePage='home';historyStack=[];detail=null;sessionDetailReturn=false;mapReturn=null}const fromHome=explorePage==='home';if(fromHome||id==='Flamingos'||id==='Photography'){query.Explore='';Object.assign(state.prefs,{mode:'All',theme:'All',minutes:'All',clock:'All',party:'All',region:'All'});save();}explorePage='browse';catalogScope=id;pages[tab==='Wardrobe'?'looks':'browse']=1;render(!fromHome);break;}
 case 'hub':explorePage='hub';catalogScope=id;hubFilter={region:'All',kind:'All',missing:false};render();break;
 case 'hubRegion':hubFilter={...hubFilter,region:id};render(true);break;
 case 'hubKind':hubFilter={...hubFilter,kind:id};render(true);break;
 case 'hubMissing':hubFilter={...hubFilter,missing:!hubFilter.missing};render(true);break;
 case 'hubClear':hubFilter={region:'All',kind:'All',missing:false};render(true);break;
 case 'hubFound':{const was=has('done',id);toggle('done',id);if(!was&&navigator.vibrate)navigator.vibrate(12);render(true);toast(was?'Unmarked: '+byId[id].title:'Found: '+byId[id].title);break}
 case 'hubMap':{const hub=hubDef(id);const pool=id==='Left'?allRoutes.filter(x=>!has('done',x.id)):hubItems(hub,allRoutes);hubMapIds=new Set(pool.map(x=>x.id));const mapped=pool.filter(x=>D.questMaps[x.id]?.[0]).length;mapReturn=null;sessionPicking=false;atlasBrowseState=null;center=null;placeQuery='';district='Hub';hubMapLabel=hub.label+' · '+mapped+' of '+pool.length+' mapped';localOnly=false;atlasPage=1;resetMap('atlas-main');setTab('Atlas');break}
 case 'exploreHome':explorePage='home';query.Explore='';showFilters=false;render();break;
 case 'clearFilters':Object.assign(state.prefs,{mode:'All',theme:'All',minutes:'All',clock:'All',party:'All',region:'All',exclude:false});pages[tab==='Wardrobe'?'looks':'browse']=1;save();render(true);break;
 case 'clearSearch':query.Explore='';pages[tab==='Wardrobe'?'looks':'browse']=1;render(true);break;
 case 'hubBulk':{const hub=hubDef(id);const ids=hubItems(hub,allRoutes).filter(x=>(hubFilter.region==='All'||x.region===hubFilter.region)&&(hubFilter.kind==='All'||carKind(x)===hubFilter.kind)&&!has('done',x.id)).map(x=>x.id);if(ids.length)askConfirm({title:'Mark '+ids.length+' as found?',body:'Everything currently listed here is marked as found. You can undo it right after.',confirmLabel:'Mark all found'}).then(ok=>{if(!ok)return;snapshot19();state.done=[...new Set([...state.done,...ids])];save();render(true);toast(ids.length+' marked found')});break}
 case 'bulkDone':{const ids=collectionRoutes(catalogScope).filter(x=>matchRoute(x,state.prefs)&&!has('done',x.id)).map(x=>x.id);if(ids.length)askConfirm({title:'Mark '+ids.length+' as done?',body:'Everything currently listed here is marked as discovered. You can undo it right after.',confirmLabel:'Mark all done'}).then(ok=>{if(!ok)return;snapshot19();state.done=[...new Set([...state.done,...ids])];save();pages.browse=1;render(true);toast(ids.length+' marked done')});break}
 case 'openSources':{const d=$('#sources-panel');if(d){d.open=true;d.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}break}
 case 'exclude':pages.browse=1;state.prefs.exclude=!state.prefs.exclude;save();render(true);break;
 case 'resetFits':pages.looks=1;Object.assign(state.prefs,{who:'All',style:'All',budget:'All',photos:'All recipes'});query.Wardrobe='';sortFits='Curated';save();render(true);break;
 case 'shelf':pages.saved=1;shelf=id;render(true);break;
 case 'hint':dismissHint(id);render(true);break;
 case 'routeLocate':$('#routeMap')?.scrollIntoView({block:'start',behavior:motion()});break;
 case 'routeStop':setRouteStop(id);break;
 case 'sceneStop':{const sc=byId[detail],stops=sc?.stops.map(id=>byId[id]).filter(x=>D.questMaps[x.id]?.length)||[];if(stops[Number(id)])openId(stops[Number(id)].id);break}
 case 'resetAtlas':district='All';placeQuery='';localOnly=false;atlasPage=1;resetMap('atlas-main');render(true);break;
 case 'export':exportBackup();break;
 case 'import':$('#backup').click();break;
 case 'personal':uploadTarget=id;$('#personalPhoto').click();break;
 case 'removePhoto':delete persistedPhotos[id];deletePhoto(id).catch(()=>toast('Could not remove the stored photo.'));render(true);break;
 }
});
document.addEventListener('change',e=>{const el=e.target;if(el.id==='remote'){state.remote=el.checked;save();render(true)}});
let searchTimer;document.addEventListener('input',e=>{if(e.target.id!=='search')return;const input=e.target;if(tab==='Explore'&&explorePage==='home'&&input.value.trim()){explorePage='browse';catalogScope='All';Object.assign(state.prefs,{mode:'All',theme:'All',minutes:'All',clock:'All',party:'All',region:'All'});}query[tab]=input.value;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{pages[tab==='Wardrobe'?'looks':'browse']=1;render(true,'#search')},180)});
$('#backup').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>5e6){toast('That file is too large to be a Backseat backup.');return}let incoming;try{incoming=JSON.parse(await file.text())}catch{toast('That file could not be read as JSON.');return}if(!incoming||!Array.isArray(incoming.saved)||!Array.isArray(incoming.done)){toast('That JSON is not a Backseat backup (no saved and done lists).');return}if(!await askConfirm({title:'Replace your progress?',body:'This backup replaces the saved places, discoveries and settings on this device. You can export your current progress first.',confirmLabel:'Replace progress',danger:true}))return;snapshot19();state=cleanState(incoming);save();render(true);toast('Backup imported. Undo is offered for a few seconds.')}catch{toast('Could not import that backup.')}finally{e.target.value=''}});
$('#personalPhoto').addEventListener('change',e=>{const file=e.target.files[0],id=uploadTarget;e.target.value='';if(!file||!byId[id]?.items)return;const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const can=document.createElement('canvas'),scale=Math.min(1,1000/Math.max(img.width,img.height));can.width=Math.max(1,Math.round(img.width*scale));can.height=Math.max(1,Math.round(img.height*scale));can.getContext('2d').drawImage(img,0,0,can.width,can.height);URL.revokeObjectURL(url);const prior=persistedPhotos[id],next=can.toDataURL('image/jpeg',.78);persistedPhotos[id]=next;putPhoto(id,next).then(()=>toast('Screenshot stored locally')).catch(()=>{if(prior)persistedPhotos[id]=prior;else delete persistedPhotos[id];toast('Storage full; photo was not saved');render(true)});render(true)};img.onerror=()=>{URL.revokeObjectURL(url);toast('Could not read that image')};img.src=url});
// Local discovery tools. Keep the same backup and storage envelope.
let guideOverride='',compare=[],searchPage=1,searchKind='All',searchQuery='',plans=[],undoState=null;
const guideLevels=['Discover','Guide','Reveal'];
function remember(id){state.recent=[id,...state.recent.filter(v=>v!==id)].slice(0,16);save()}
function summaryLink(id,note=''){
 const p=indexPlaces.get(id),r=byId[id];if(!r)return '';
 return b((p?'place:':'open:')+id,'<span><strong>'+h(p?.name||r.title||r.name)+'</strong><small>'+h(note||p?.area||r.region||r.style||r.clock)+'</small></span>›','tool-link')
}
function drawer(title,content){
 const d=document.createElement('dialog');d.className='choice-sheet tools';d.setAttribute('aria-label',title);
 d.innerHTML='<header><h2>'+h(title)+'</h2><button class="secondary" data-dismiss-tool>Close</button></header><div class="tool-body">'+content+'</div>';
 document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-dismiss-tool],[data-act]'))d.close()});d.showModal();return d
}
const index19=[...allRoutes,...D.pois,...D.fits,...D.scenes,...gaz].map(r=>{
 const kind=r.address?'Places':r.items?'Looks':r.stops?'Scenes':r.poi?'Points':'Guides',name=r.name||r.title;
 return {id:r.id,kind,name,text:searchText([name,r.address,r.region,r.style,r.who,r.hook,r.theme,r.ride,r.song,r.category,r.anchor,r.by,atlasIndex.get(r.id),...r.items?.flat()||[],...r.tags||[]].join(' '))}
});
function findEverything(q=''){
 searchQuery=q;searchPage=1;searchKind='All';
 const d=drawer('Search Backseat','<input type="search" id="all-search" aria-label="Search everything" placeholder="Place, look, discovery or scene" value="'+attr(q)+'"><div id="search-kinds" class="chipbar"></div><div id="matches"></div>');
 const input=d.querySelector('input');
 function update(){
  const words=searchTerms(searchQuery),phrase=searchText(searchQuery);
  let hits=index19.filter(x=>matchAll(x.text,words));
  let fuzzyNote='';if(!hits.length&&words.length){hits=index19.filter(x=>matchAll(x.text,words,true));fuzzyNote=hits.length?'Showing close matches for “'+h(searchQuery)+'”.':''}
  const pool=hits.filter(x=>searchKind==='All'||x.kind===searchKind).sort((a,b)=>Number(has('done',a.id))-Number(has('done',b.id)));
  if(phrase)pool.sort((a,b)=>a.text.indexOf(phrase)===0?-Number(!b.text.startsWith(phrase)):Number(b.text.startsWith(phrase)));
  d.querySelector('#search-kinds').innerHTML=['All','Guides','Points','Places','Looks','Scenes'].map(k=>'<button class="chip '+(k===searchKind?'active':'')+'" data-kind="'+k+'">'+k+' '+(k==='All'?hits.length:hits.filter(x=>x.kind===k).length)+'</button>').join('');
  d.querySelector('#matches').innerHTML=(fuzzyNote?'<p class="sub">'+fuzzyNote+'</p>':'')+(pool.length?pool.slice((searchPage-1)*7,searchPage*7).map(x=>summaryLink(x.id,x.kind+' · '+(indexPlaces.get(x.id)?.area||byId[x.id]?.region||byId[x.id]?.style||byId[x.id]?.clock||'Leonida')+(has('done',x.id)?' · Done':''))).join(''):'<p>No results. Try fewer words or another category.</p>')+'<div class="row">'+(searchPage>1?'<button class="secondary" data-delta="-1">Previous</button>':'')+(pool.length>searchPage*7?'<button class="secondary" data-delta="1">Next</button>':'')+'</div>'
 }
 input.oninput=()=>{searchQuery=input.value;searchPage=1;update()};
 d.onclick=e=>{if(e.target.dataset.kind){searchKind=e.target.dataset.kind;searchPage=1;update()}if(e.target.dataset.delta){searchPage+=Number(e.target.dataset.delta);update();d.querySelector('.tool-body').scrollTop=0}};
 update();input.focus()
}
function around(){
 const p=indexPlaces.get(state.base);
 if(!p)return b('pickBase',svg('map')+' Around Me · choose a location','secondary full');
 const options=[...D.routes,...D.pois].filter(r=>mappedDiscovery(r)&&sessionClockMatches(r,{clock:state.period})&&!r.conditional&&!['Underwater','Flamingos'].includes(r.category)).map(r=>({r,d:dist(p,sessionPoint(r))})).filter(x=>x.d<5000&&x.d>10).sort((a,b)=>a.d-b.d).slice(0,3);
 const shops=gaz.filter(q=>q!==p&&q.cats.includes('Style')&&!placeStatus(q)&&dist(p,q)<5000).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,2);
 return '<section class="panel"><div class="row between"><strong>Around '+h(p.name)+'</strong>'+b('pickBase','Change','textbtn')+'</div>'+segment19(['Flexible','Day','Night'],state.period,'period')+'<small>Within 5 km in a straight line · time based on guide notes</small>'+options.map(({r})=>summaryLink(r.id,fullBearing(p,sessionPoint(r))+' · '+r.clock)).join('')+(options.length?'':'<p>No matching stops nearby.</p>')+shops.map(q=>summaryLink(q.id,'Clothing · '+fullBearing(p,q))).join('')+'<div class="row">'+b('sessionFrom:'+p.id,'Plan from here','secondary')+b('unsetBase','Clear location','textbtn')+'</div></section>'
}
function segment19(values,current,cmd){return '<div class="segment">'+values.map(x=>b(cmd+':'+x,h(x),current===x?'active':'','aria-pressed="'+(current===x)+'"')).join('')+'</div>'}
function toolsFor(id){return '<div class="row quick-tools">'+b('toList:'+id,'＋ Collection','textbtn')+b('shareItem:'+id,'Share link','textbtn')+'</div>'}
function collections19(){
 return '<details><summary>Recently viewed · '+state.recent.length+'</summary>'+state.recent.map(id=>summaryLink(id)).join('')+'</details><details><summary>My collections · '+state.lists.length+'</summary>'+b('createList','New collection','secondary')+state.lists.map((l,i)=>'<details><summary>'+h(l.name)+' · '+l.ids.length+'</summary>'+l.ids.map(id=>summaryLink(id)).join('')+b('removeList:'+i,'Delete collection','textbtn')+'</details>').join('')+'</details>'
}
function editLists(id){drawer('My collections',state.lists.map((l,i)=>b('inList:'+i+':'+id,h(l.name)+(l.ids.includes(id)?' ✓':''),'tool-link')).join('')+b('createList:'+id,'New collection','secondary full'))}
async function shareItem(id){
 const u=new URL(location.href);u.search='';u.hash='item='+encodeURIComponent(id);
 if(u.protocol==='file:')return toast('Open the hosted app to share links.');
 try{if(navigator.share)return await navigator.share({url:u.href,title:'Backseat'});await navigator.clipboard.writeText(u.href);toast('Link copied')}catch(e){if(e.name!=='AbortError')drawer('Copy this link','<input readonly value="'+attr(u.href)+'">')}
}
function followLink(){
 const id=new URLSearchParams(location.hash.slice(1)).get('item');if(!id||!Object.hasOwn(byId,id))return false;
 if(indexPlaces.has(id)){center=id;remember(id);setTab('Atlas')}else openId(id);return true
}
const shelves=D.collections.shelves;
function readingRoom(){drawer('Field collections',b('catalog:Flamingos','Vice City Flamingos · '+flamingosProgress()+' →','tool-link')+b('catalog:Photography','Photo stops · 6 compositions →','tool-link')+shelves.map(s=>'<details><summary>'+h(s.name)+'</summary><p>'+h(s.why)+'</p>'+s.ids.map(id=>summaryLink(id)).join('')+'</details>').join('')+section('Browse by interest')+[...new Set(D.routes.map(r=>r.category).filter(c=>c&&c!=='Flamingos'))].map(cat=>b('catalog:'+cat,h(cat)+' · '+collectionRoutes(cat).length,'tool-link')).join(''))}
function rabbit(x){
 if(x.category==='Flamingos'){
  const origin=sessionPoint(x);
  const next=collectionRoutes('Flamingos').filter(r=>r.id!==x.id&&mappedDiscovery(r)).sort((a,z)=>dist(origin,sessionPoint(a))-dist(origin,sessionPoint(z))).slice(0,2);
  return next.length?section('Next cards nearby','<span>Straight-line distance</span>')+next.map(r=>summaryLink(r.id,r.region+' · '+(dist(origin,sessionPoint(r))/1000).toFixed(1)+' km')).join(''):'';
 }
 const linked=D.collections.related;
 const t=shelves.find(s=>s.ids.includes(x.id)),direct=linked[x.id];
 const ids=(t?t.ids:D.routes.filter(r=>r.theme===x.theme&&mappedDiscovery(r)&&!r.conditional&&r.category!=='Flamingos').sort((a,b)=>rank(b)-rank(a)).map(r=>r.id)).filter(id=>id!==x.id&&id!==direct?.[0]&&!has('hidden',id)&&!has('done',id)).slice(0,2);
 return '<details><summary>Rabbit hole · '+h(t?.name||x.theme)+'</summary>'+(direct?summaryLink(...direct):'')+'<p>'+h(t?.why||'Related by theme. These are independent visits.')+'</p>'+ids.map(id=>summaryLink(id,'Thematic connection · '+byId[id].region)).join('')+b('reading','All collections','textbtn')+'</details>'
}
function reliability(m){
 if(!m)return '';
 const text=m.conflict?'Conflicting source positions. Check the area in game.':m.cross!=null?'Two map listings agree within '+Math.max(1,m.cross)+' m. Open GTA 6 Map and GTA6Help':m.offset!=null?'Position checked against the listed dataset.':'Single listed map reference.';
 return '<p class="small-note">'+h(text)+' Access and spawn conditions may vary.</p>'
}
function makePlans(){
 plans=[];let excluded=[];
 for(let i=0;i<3;i++){
  const stops=buildSession(sessionConfig,excluded,null,sessionConfig.minutes,3,i);
  if(!stops.length)break;plans.push(stops);excluded.push(...stops.map(st=>st.id))
 }
 sessionDraft=plans[0]||[]
}
const PLAN_NAMES=['Best match','Shortest drive','Mostly new'];
function planPicker(){
 return '<div class="plan-options">'+plans.map((list,i)=>b('pickPlan:'+i,'<small class="plan-name">'+PLAN_NAMES[i]+'</small><strong>'+h(byId[list[0].id].title)+'</strong><small>'+sessionTotal(list)+' min · '+list.reduce((s,r)=>s+r.travel,0)+' min travel</small>','choice','aria-pressed="'+(sessionDraft===list)+'"')).join('')+'</div>'
}
function ownedPieces(){return new Set(state.bought.map(k=>{const [id,i]=k.split('-');return norm(byId[id]?.items?.[i]?.[0])}).filter(Boolean))}
function priceOf(item){return /^\$[\d,]+$/.test(item[1])?Number(item[1].slice(1).replaceAll(',','')):null}
function fitStats(f,owned=ownedPieces()){
 const need=f.items.filter(i=>!owned.has(norm(i[0])));
 return {count:f.items.length-need.length,need,cost:need.reduce((n,i)=>n+(priceOf(i)||0),0),unknown:need.filter(i=>priceOf(i)==null).length}
}
function studio(f){
 const owned=ownedPieces(),st=fitStats(f,owned);
 const matches=D.fits.filter(x=>x.id!==f.id&&x.style===f.style&&x.who!==f.who&&x.who!=='Duo');
 const scene=D.scenes.find(x=>x.fit===f.id)||D.scenes.find(x=>byId[x.fit]?.style===f.style);
 const alternatives=st.need.map(item=>{
  const base=norm(item[0].split('(')[0]);if(!base)return '';
  const alt=D.fits.filter(x=>x.who===f.who&&x.id!==f.id).flatMap(x=>x.items.map(i=>({i,x}))).filter(({i})=>norm(i[0].split('(')[0])===base&&norm(i[0])!==norm(item[0])&&(owned.has(norm(i[0]))||priceOf(i)!=null&&(priceOf(item)==null||priceOf(i)<priceOf(item)))).sort((a,b)=>Number(owned.has(norm(b.i[0])))-Number(owned.has(norm(a.i[0])))||priceOf(a.i)-priceOf(b.i))[0];
  return alt?summaryLink(alt.x.id,item[0]+' → '+alt.i[0]+' · '+(owned.has(norm(alt.i[0]))?'Owned':alt.i[1])):''
 }).filter(Boolean).join('');
 return '<details><summary>Wardrobe Studio · '+st.count+' pieces owned</summary><p>Missing '+st.need.length+' · '+currency(st.cost)+' known'+(st.unknown?' · '+st.unknown+' unpriced':'')+'</p>'+b('compare:'+f.id,compare.includes(f.id)?'Remove from comparison':'Compare this look','secondary')+(compare.length?b('showCompare','View comparison ('+compare.length+'/2)','textbtn'):'')+(alternatives?section('Other colours & prices')+alternatives:'')+(matches.length&&f.who!=='Duo'?section('Coordinate with '+matches[0].who)+matches.slice(0,2).map(x=>summaryLink(x.id,x.style)).join(''):'')+(scene?section('Pair with a scene')+summaryLink(scene.id,scene.ride+' · '+scene.clock):'')+'</details>'
}
function compareLooks(){
 drawer('Compare looks','<div class="look-pair">'+compare.map(id=>{const f=byId[id],st=fitStats(f);return '<section>'+photograph(f,true)+summaryLink(id,f.who+' · '+f.style)+'<p>'+st.count+' owned · '+currency(st.cost)+' known remaining · '+st.unknown+' unpriced</p>'+st.need.map(i=>'<p>'+h(i[0])+'</p>').join('')+b('compare:'+id,'Remove','textbtn')+'</section>'}).join('')+'</div>'+(compare.length<2?'<p>Open another look and choose Compare this look in Wardrobe Studio.</p>':''))
}
function options19(){
 return '<section class="panel"><h3>Guide detail</h3>'+segment19(guideLevels,state.level,'level')+'<p class="sub">Discover gives the area. Guide adds directions. Reveal opens available answers. Titles and community sources can contain clues.</p>'+[['large','Larger text'],['quiet','Reduce motion'],['contrast','High contrast']].map(([k,l])=>b('access:'+k,l+(state[k]?' ✓':''),'choice','aria-pressed="'+state[k]+'"')).join('')+'</section><section class="panel"><h3>Offline photos · '+Object.keys(persistedPhotos).length+'</h3><p>Your own screenshots stay on this device. Third-party previews require a connection. Progress exports exclude photos.</p>'+Object.keys(persistedPhotos).filter(id=>byId[id]?.items).map(id=>summaryLink(id,'Open to replace or remove')).join('')+b('updates','Check for updates','secondary full')+'<p id="update-state" role="status"></p></section>'
}
async function checkUpdate(){
 const info=$('#update-state');if(!info)return;info.textContent='Checking…';
 try{const reg=await navigator.serviceWorker?.getRegistration();if(!reg){info.textContent='Offline installation unavailable here.';return}
 await reg.update();if(reg.waiting){$('#refresh19').hidden=false;info.textContent='A new version is ready. Tap Update.'}else info.textContent=reg.installing?'Downloading a new version. The Update button appears when it is ready.':'You have the latest version.'}
 catch{info.textContent='Could not check. Try again online.'}
}
let undoTimer;
function snapshot19(){
 undoState=structuredClone(state);clearTimeout(undoTimer);
 const area=$('#undo19');area.hidden=false;undoTimer=setTimeout(()=>{area.hidden=true;undoState=null},6500)
}
function interests(values){
 const selected=[sessionConfig.mood,sessionConfig.second];
 return '<details><summary>Interests · '+h(selected.filter(v=>v&&v!=='All').join(' + ')||'Surprise me')+'</summary><p>Choose up to two. Either can match.</p><div class="interests">'+values.map(([key,label])=>b('interest:'+key,h(label),'chip'+(selected.includes(key)&&!(key==='All'&&sessionConfig.mood!=='All')?' active':''))).join('')+'</div></details>'
}
function setInterest(id){
 let list=[sessionConfig.mood,sessionConfig.second].filter(v=>v&&v!=='All');
 if(id==='All')list=[];else if(list.includes(id))list=list.filter(x=>x!==id);else if(list.length===2)return toast('Deselect one interest first.');else list.push(id);
 sessionConfig={...sessionConfig,mood:list[0]||'All',second:list[1]||''};sessionDraft=null;render(true);const el=MAIN.querySelector('.interests');if(el)el.closest('details').open=true
}
function setWide(btn){
 const panel=btn.closest('.cartography');panel.classList.toggle('wide-map');const wide=panel.classList.contains('wide-map');
 btn.textContent=wide?'Exit full screen':'Full screen';btn.setAttribute('aria-pressed',String(wide));document.body.classList.toggle('locked',wide);
 requestAnimationFrame(()=>mapDrawers.forEach(fn=>fn()))
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.wide-map [data-act="wideMap"]')?.click()});
window.addEventListener('hashchange',followLink);

if(!followLink()){render();initializeFirstRide()}
installBackNavigation();

// History contains only navigation state, never saved items, screenshots or itinerary mutations.
function installBackNavigation(){
 if(!window.history?.pushState||location.protocol==='file:')return;
 const history=window.history;
 let idx=history.state?.idx??0; // position in this app's own history stack
 const snapshot=()=>({backseat:true,idx,tab,view,detail,modeRide,center,district,placeQuery,atlasPage,localOnly,explorePage,catalogScope,showFilters,planMode,sessionPicking,guideOverride,query:{...query},pages:{...pages},scroll:window.scrollY});
 const routes=new Set(['hub','scoreOpen','scoreTarget','place','open','resume','catalog','tab','settings','guide','sessionOpen','sessionChooseMap','plan','atlasHome','pickBase']);
 // Every "back" control pops the real browser history, so the in-app button and the system
 // back gesture are the same thing. At the first entry there is nothing to pop: fall through
 // to the legacy handler, which returns to the list.
 const backCmds=new Set(['scoreClose','back','guideBack','sessionClose','sessionPickCancel','returnPlace','clearPlace','previousPin']);
 history.replaceState(snapshot(),'');
 document.addEventListener('click',e=>{
  const cmd=e.target.closest('[data-act]')?.dataset.act.split(':')[0];
  if(backCmds.has(cmd)&&idx>0){e.stopPropagation();e.preventDefault();history.replaceState(snapshot(),'');history.back();return}
  if(!routes.has(cmd))return;
  const prior=snapshot();history.replaceState(prior,'');
  setTimeout(()=>{const before=JSON.stringify({...prior,scroll:0}),next=snapshot();if(JSON.stringify({...next,scroll:0,idx:prior.idx})!==before){idx=prior.idx+1;history.pushState(snapshot(),'',location.pathname+location.search)}},0)
 },true);
 window.addEventListener('popstate',e=>{
  const v=e.state;if(!v?.backseat)return;
  idx=v.idx??0;
  ({tab,view,detail,modeRide,center,district,placeQuery,atlasPage,localOnly,explorePage,catalogScope,showFilters,planMode,sessionPicking,guideOverride,query}=v);
  Object.assign(pages,v.pages);historyStack=[];mapReturn=null;placeTrail=[];sessionDetailReturn=false;
  render();window.scrollTo(0,v.scroll)
 })
}
