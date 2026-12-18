'use strict';
const D=BACKSEAT_DATA;
const $=s=>document.querySelector(s);
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr=h;
const sourceURL=u=>{try{return new URL(u).protocol==='https:'?u:''}catch{return ''}};
const currency=n=>'$'+Number(n).toLocaleString('en-US');
const allRoutes=[...D.routes,...D.references];
const all=[...allRoutes,...D.fits,...D.scenes,...D.places.map(([id])=>({id}))];
const byId=Object.fromEntries(all.map(x=>[x.id,x]));
const defaults={saved:[],done:[],hidden:[],bought:[],liked:[],seen:[],steps:{},active:null,session:null,remote:true,prefs:{mode:'All',theme:'All',minutes:'All',clock:'All',party:'All',region:'All',who:'All',style:'All',budget:'All',photos:'Screenshots',exclude:true}};
let state=structuredClone(defaults),storageOK=true,persistedPhotos={},hasPriorProgress=false;
function cleanState(s){
 const result=structuredClone(defaults);
 for(const k of ['saved','done','hidden','liked','seen']) if(Array.isArray(s?.[k])) result[k]=[...new Set(s[k].filter(id=>byId[id]))];
 if(Array.isArray(s?.bought)) result.bought=[...new Set(s.bought.filter(v=>typeof v==='string'&&/^f\d+-\d+$/.test(v)))];
 if(s?.steps&&typeof s.steps==='object') for(const [id,val] of Object.entries(s.steps)){if(byId[id]?.steps&&Array.isArray(val))result.steps[id]=[...new Set(val.filter(n=>Number.isInteger(n)&&n>=0&&n<byId[id].steps.length))];}
 result.session=cleanSession(s?.session);
 if(byId[s?.active]?.steps)result.active=s.active;
 if(typeof s?.remote==='boolean')result.remote=s.remote;
 if(s?.prefs&&typeof s.prefs==='object')for(const k of Object.keys(defaults.prefs)){if(typeof s.prefs[k]===typeof defaults.prefs[k])result.prefs[k]=s.prefs[k]}
 return result;
}
try{const raw=localStorage.getItem('backseat3')||localStorage.getItem('backseat1'),photos=localStorage.getItem('backseat3-personal-photos');hasPriorProgress=Boolean(raw||photos);if(raw)state=cleanState(JSON.parse(raw));persistedPhotos=JSON.parse(photos||'{}')}catch(e){storageOK=false}
function save(){try{localStorage.setItem('backseat3',JSON.stringify(state));storageOK=true}catch{storageOK=false;toast('Storage unavailable. Export before closing.');}}
function has(k,id){return state[k].includes(id)}
function toggle(k,id){state[k]=has(k,id)?state[k].filter(x=>x!==id):[...state[k],id];save()}
function markSteps(id,i){let s=state.steps[id]||[];state.steps[id]=s.includes(i)?s.filter(x=>x!==i):[...s,i];save()}
let tab='Explore',view='list',detail=null,priorTab='Explore',query={Explore:'',Wardrobe:''},listLimit=24,photoFilter='Screenshots',shelf='Saved',rotation=0,showFilters=false,refs=false,catalogScope='All',modeRide=false,uploadTarget=null,restoreScroll=0,sortFits='Curated';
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
const themes=['All','Supernatural','Hidden places','Odd jobs','Cinema & cars','Slow living','Music'];
const colors={'Supernatural':['#44363e','#ffc3ad'],'Hidden places':['#234644','#b5e2d4'],'Odd jobs':['#493b32','#f7bd87'],'Cinema & cars':['#3c414e','#c9c9f9'],'Slow living':['#394a39','#dbe8aa'],Music:['#493644','#fbc0e0']};
function svg(name){return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+((name==='Atlas'?icons.map:icons[name])||icons['Hidden places'])+'</svg>'}
const b=(act,text,cls='secondary',extra='')=>'<button type="button" class="'+cls+'" data-act="'+attr(act)+'" '+extra+'>'+text+'</button>';
const bookmark=(id,cls='icon-button')=>b('save:'+id,svg('Saved'),cls+(has('saved',id)?' on':''),'aria-label="'+(has('saved',id)?'Remove from saved':'Save')+'" aria-pressed="'+has('saved',id)+'"');
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2400)}
function chips(values,key,current){return '<div class="chipbar">'+values.map(x=>b('pref:'+key+':'+x,h(key==='photos'?({'Screenshots':'In-game photos','All recipes':'All outfits'}[x]||x):x),'chip'+(x===current?' active':''),'aria-pressed="'+(x===current)+'"')).join('')+'</div>'}
function segment(values,key,current){return '<div class="segment">'+values.map(x=>b('pref:'+key+':'+x,h(x),x===current?'active':'','aria-pressed="'+(x===current)+'"')).join('')+'</div>'}
function select(key,values,label){return '<select aria-label="'+attr(label)+'" data-pref="'+key+'">'+values.map(([v,n])=>'<option value="'+attr(v)+'"'+(state.prefs[key]===v?' selected':'')+'>'+h(n)+'</option>').join('')+'</select>'}
function section(title,detail=''){return '<div class="section-head"><h2>'+h(title)+'</h2>'+detail+'</div>'}
function anchor(x){const m=D.questMaps[x.id]?.[0];return '<div class="anchor"><span class="pin">'+svg('map')+'</span><div><strong>'+h(m?(m.kind==='area'?'Area only':m.kind==='landmark'?'Mapped landmark':'Mapped encounter'):'Location not pinned')+'</strong>'+h(m?m.label:x.region)+'</div></div>'}
function meta(x){return '<div class="meta"><span>'+h(x.region)+'</span><span>~'+x.minutes+' min</span><span>'+h(x.clock)+'</span></div>'}
function tone(x){const c=colors[x.theme]||colors['Hidden places'];return '<span class="glyph-tile" style="--tile:'+c[0]+';--tiletext:'+c[1]+'">'+svg(x.theme)+'</span>'}
function routeCard(x){return '<article class="route-card"><button type="button" class="open" data-act="open:'+x.id+'">'+tone(x)+'<div class="open-text"><div class="theme-label">'+h(x.reference?'Reference lead':x.kind)+(has('done',x.id)?' · Done':'')+'</div><h3>'+h(x.title)+'</h3><p>'+h(x.hook)+'</p>'+meta(x)+'<span class="card-map-quality">'+h(D.questMaps[x.id]?.[0]?mapQuality(D.questMaps[x.id][0]):'No map pin')+'</span></div></button><div class="save-area">'+bookmark(x.id,'icon-button')+'</div></article>'}
function searchBox(value,placeholder){return '<div class="search"><input type="search" id="search" aria-label="'+attr(placeholder)+'" placeholder="'+attr(placeholder)+'" value="'+attr(value)+'" autocomplete="off">'+b('filters',showFilters?'Hide filters':'Filters','secondary','aria-expanded="'+showFilters+'"')+'</div>'}
function matchRoute(x,p){
 if(p.exclude&&(has('done',x.id)||has('hidden',x.id)))return false;
 if(p.mode==='Cars'?(x.kind!=='Car hunt'&&x.theme!=='Cars'):p.mode!=='All'&&x.mode!==p.mode&&!x.crossover)return false;
 if(p.theme!=='All'&&x.theme!==p.theme)return false;
 if(p.minutes!=='All'&&x.minutes>Number(p.minutes))return false;
 if(p.region!=='All'&&x.region!==p.region)return false;
 if(p.party!=='All'){const allowed={Solo:['Solo','Either','Jason','Lucia','Open'],Jason:['Jason','Solo','Either','Open'],Lucia:['Lucia','Solo','Either','Open'],Duo:['Duo']};if(!allowed[p.party]?.includes(x.party))return false;}
 const clock=x.clock.toLowerCase(),night=/night|midnight|after 02|01:|00:|22:|21:|19:|club|dive/.test(clock),day=/day|sunset|12:00/.test(clock),flex=/any|suggested|recommended/.test(clock);
 if(p.clock==='Day'&&night&&!flex)return false;
 if(p.clock==='Night'&&day&&!night&&!flex)return false;
 const q=query.Explore.trim().toLowerCase();
 return !q||[x.title,x.hook,x.anchor,x.theme,x.region,x.kind,x.prep,...x.steps].join(' ').toLowerCase().includes(q);
}
function rank(x){let s=0;const first=['r1','r101','r50','r54','r87','r56','x02','r49','m83','r67','m25','x04'];s+=first.includes(x.id)?(first.length-first.indexOf(x.id))*1.5:0;s+=x.sources?.length>1?1:0;s-=x.reference?12:x.kind==='Quick discovery'?3:0;s+=D.questMaps[x.id]?.[0]?.kind==='point'?18:D.questMaps[x.id]?.[0]?.kind==='landmark'?8:-18;s+=has('saved',x.id)?5:0;s+=state.liked.filter(id=>byId[id]?.theme===x.theme).length*3;s-=has('seen',x.id)?5:0;s+= x.id.charCodeAt(0)%5/10;return s;}
// Play Session: deterministic local planning. No console or live traffic access.
function sanitizeSessionConfig(v={}){
 const allowed=['All',...new Set(D.routes.map(r=>r.region))];
 return {start:D.places.some(p=>p[0]===v.start)?v.start:'',region:allowed.includes(v.region)?v.region:'All',minutes:[15,30,45,60,90].includes(Number(v.minutes))?Number(v.minutes):30,mood:['All','Side stories','Supernatural','Hidden places','Slow living','Cinema & cars','Music','Odd jobs','Quick discovery'].includes(v.mood)?v.mood:'All',clock:['Flexible','Day','Night'].includes(v.clock)?v.clock:'Flexible',party:['Either','Solo','Jason','Lucia','Duo'].includes(v.party)?v.party:'Either'};
}
function cleanSession(v){
 if(!v||!Array.isArray(v.stops))return null;
 const config=sanitizeSessionConfig(v.config),seen=new Set(),stops=[];
 for(const stop of v.stops.slice(0,3)){if(!byId[stop?.id]?.steps||byId[stop.id].reference||!D.questMaps[stop.id]?.length||seen.has(stop.id))continue;seen.add(stop.id);stops.push({id:stop.id,travel:Math.min(90,Math.max(0,Number(stop.travel)||0)),status:['done','skipped'].includes(stop.status)?stop.status:'pending'});}
 return stops.length?{config,stops}:null;
}
let sessionConfig=sanitizeSessionConfig(),sessionDraft=null,sessionNotice='';
function activeSessionStop(){return state.session?.stops.find(s=>s.status==='pending')}
function sessionEntry(){
 const s=state.session,active=activeSessionStop();
 return '<section class="session-entry"><div><div class="session-overline">'+(active?'SESSION IN PROGRESS':'PLAY SESSION')+'</div><h2>'+ (active?h(byId[active.id].title):'Make time for Leonida.')+'</h2><p>'+(active?s.stops.filter(x=>x.status==='done').length+' of '+s.stops.length+' stops discovered · '+s.config.minutes+' min planned':'Pick your time, starting area and what you feel like doing. Get a mapped mini-itinerary.')+'</p></div>'+b('sessionOpen',active?'Resume session →':'Plan a session →','primary')+'</section>';
}
function sessionClockMatches(r,c){
 if(c.clock==='Flexible')return true;
 const t=r.clock.toLowerCase(),required=!/suggested|recommended|useful/.test(t)&&!/^any\b/.test(t);
 if(/dawn\/dusk|final ritual|reactor/.test(t))return false;
 const night=/night|midnight|after 02|01:|00:|22:|21:|19:|club|dive/.test(t),day=/day|sunset|12:00/.test(t);
 return !required||(c.clock==='Day'?!night:!day||night);
}
function sessionEligible(r,c){
 const first=D.questMaps[r.id]?.[0],p=first&&indexPlaces.get(first.id);
 if(!p||!['point','landmark'].includes(first.kind)||placeStatus(p)||has('done',r.id)||has('hidden',r.id)||r.reference)return false;
 if(/return days later|final ritual|several days|multi.day/i.test(r.clock)||r.id==='r67')return false;
 if(c.region!=='All'&&!c.start&&r.region!==c.region)return false;
 if(c.mood!=='All'&&(c.mood==='Side stories'?r.mode!=='Side stories':c.mood==='Quick discovery'?r.kind!=='Quick discovery':r.theme!==c.mood))return false;
 const allowed={Either:['Either','Solo','Jason','Lucia','Duo'],Solo:['Either','Solo','Jason','Lucia'],Jason:['Either','Solo','Jason'],Lucia:['Either','Solo','Lucia'],Duo:['Either','Duo']};
 return allowed[c.party].includes(r.party)&&sessionClockMatches(r,c);
}
function sessionPoint(r){return indexPlaces.get(D.questMaps[r.id]?.[0]?.id)}
function sessionTravel(a,b){if(!a)return 5;return Math.max(3,Math.ceil(2+dist(a,b)/1000*2.5));}
function buildSession(c,exclude=[],startOverride=null,budget=c.minutes,maxStops=3){
 const pool=D.routes.filter(r=>sessionEligible(r,c)&&!exclude.includes(r.id));
 const stops=[];let previous=startOverride||indexPlaces.get(c.start),region=c.region,left=budget;
 while(stops.length<maxStops){
  const possible=pool.filter(r=>!stops.some(s=>s.id===r.id)).map(r=>({r,travel:sessionTravel(previous,sessionPoint(r))})).filter(({r,travel})=>r.minutes+travel<=left&&(!previous||dist(previous,sessionPoint(r))<=8000)&&(!stops.length||previous||r.region===region));
  possible.sort((a,b)=>(rank(b.r)-rank(a.r))*.55+(a.travel-b.travel)*2+(a.r.minutes-b.r.minutes)*.05);
  if(!possible.length)break;
  const {r,travel}=possible[0];stops.push({id:r.id,travel,status:'pending'});left-=r.minutes+travel;previous=sessionPoint(r);region=r.region;
 }
 return stops;
}
function sessionSelect(key,label,values){
 return '<label class="session-field"><span>'+h(label)+'</span><select data-session-pref="'+key+'">'+values.map(([v,t])=>'<option value="'+attr(v)+'"'+(String(sessionConfig[key])===String(v)?' selected':'')+'>'+h(t)+'</option>').join('')+'</select></label>';
}
function sessionTotal(stops){return stops.reduce((n,s)=>n+(byId[s.id]?.minutes||0)+s.travel,0)}
function sessionSummaryMap(stops){
 const entries=stops.map(st=>({st,r:byId[st.id],m:D.questMaps[st.id]?.[0],p:sessionPoint(byId[st.id])})).filter(e=>e.p);
 if(!entries.length)return '';
 // All activity markers remain visible, no line pretending to be a road route.
 return '<div class="session-map">'+routeMapCanvas(entries,null,'fit','sessionPin')+'</div>';
}
function sessionStopList(stops,active=false){
 const current=active?activeSessionStop():null;
 return '<div class="session-stops">'+stops.map((st,i)=>{const r=byId[st.id],m=D.questMaps[r.id][0],now=current===st;return '<article class="session-stop '+(now?'current':'')+'"><div class="session-number">'+(st.status==='done'?'✓':i+1)+'</div><div><div class="theme-label">'+h(st.status==='skipped'?'Skipped':st.status==='done'?'Discovered':now?'Next stop':r.kind)+' · '+h(r.region)+'</div><h3>'+h(r.title)+'</h3><p>'+h(r.hook)+'</p><small>'+h(m.label)+' · '+h(mapQuality(m))+'</small><small>~'+r.minutes+' min activity + '+st.travel+' min travel allowance · '+h(r.clock)+' · '+h(r.party)+'</small>'+(now?'<div class="row">'+b('sessionRide','Start / resume ride →','primary')+b('sessionSwap','Swap','secondary')+b('sessionSkip','Skip','textbtn')+'</div>':'')+'</div></article>'}).join('')+'</div>';
}
function sessionScreen(){
 const s=state.session,active=activeSessionStop();
 let out=b('sessionClose','← Explore','back')+'<div class="eyebrow">PLAY SESSION</div><h1 class="title">'+(s?'Your itinerary':'Make time for Leonida.')+'</h1>';
 if(s){
  out+='<p class="lead">'+(active?'Take one stop at a time. If something isn’t available, swap or skip.':'Your session is finished. Discoveries stay saved; skipped stops remain available for another day.')+'</p><div class="session-stat"><strong>'+s.stops.filter(x=>x.status==='done').length+' / '+s.stops.length+'</strong><span>discovered</span><strong>~'+sessionTotal(s.stops)+' / '+s.config.minutes+' min</strong><span>planned, not elapsed</span></div>'+sessionSummaryMap(s.stops)+sessionStopList(s.stops,true);
  return out+(sessionNotice?'<p class="notice" role="status">'+h(sessionNotice)+'</p>':'')+'<div class="row">'+b('sessionNew',active?'End session & plan another':'Plan another session','secondary')+'</div>';
 }
 const regions=['All',...new Set(D.routes.map(r=>r.region))].sort((a,b)=>a==='All'?-1:b==='All'?1:a.localeCompare(b));
 const start=indexPlaces.get(sessionConfig.start);
 out+='<p class="lead">Choose a starting place and an amount of real-world play time. We’ll suggest discoveries with mapped starts.</p><div class="session-form"><div class="session-field"><span>Starting point</span>'+(start?'<div class="starting-pin"><strong>'+h(start.address)+'</strong>'+b('sessionClearPin','Clear','textbtn')+'</div>':sessionSelect('region','Region (approximate)',regions.map(x=>[x,x==='All'?'Anywhere in Leonida':x])))+b('sessionChooseMap','Choose an exact Atlas pin →','secondary full')+'</div><div class="session-field"><span>Time available</span><div class="session-time">'+[15,30,45,60,90].map(n=>b('sessionTime:'+n,n+'m','chip'+(sessionConfig.minutes===n?' active':''),'aria-pressed="'+(sessionConfig.minutes===n)+'"')).join('')+'</div></div>'+sessionSelect('mood','What sounds good?',[['All','Surprise me'],['Side stories','Side stories'],['Supernatural','Mysteries & strange encounters'],['Hidden places','Hidden places'],['Slow living','Slow living'],['Cinema & cars','Cinema & cars'],['Music','Music & nightlife'],['Odd jobs','Odd jobs'],['Quick discovery','Quick discoveries']])+ '<div class="session-pair">'+sessionSelect('clock','Game time',[['Flexible','Flexible / willing to wait'],['Day','Daylight'],['Night','Night']])+sessionSelect('party','Playing as',[['Either','Flexible'],['Solo','Solo'],['Jason','Jason'],['Lucia','Lucia'],['Duo','Together']])+'</div>'+b('sessionGenerate','Build my session →','primary full')+'</div><p class="sub">No GPS or live PS5 access. We use straight-line distance, not road routing; story unlocks, waiting and travel can change the time. A broad start assumes a five-minute initial journey.</p>';
 if(sessionDraft)out+=sessionDraft.length?'<section class="session-preview"><h2>Your suggested stops</h2><p>~'+sessionTotal(sessionDraft)+' min of '+sessionConfig.minutes+' min · '+sessionDraft.length+' mapped '+(sessionDraft.length===1?'stop':'stops')+'</p>'+sessionSummaryMap(sessionDraft)+sessionStopList(sessionDraft)+b('sessionStart','Start this session →','primary full')+'</section>':'<div class="empty" role="status">No suitable mapped stops match these settings and time. Try more time, another region, a flexible character/time or another interest.</div>';
 return out;
}
function openSession(){sessionDetailReturn=false;tab='Explore';view='session';detail=null;modeRide=false;historyStack=[];sessionNotice='';render();}
function updateSessionPref(k,v){sessionConfig=sanitizeSessionConfig({...sessionConfig,[k]:v});sessionDraft=null;render(true);}
function sessionRide(){const st=activeSessionStop();if(!st)return;state.active=st.id;save();openId(st.id,true);}
function finishSessionStop(status){
 const st=activeSessionStop();if(!st)return;st.status=status;
 if(status==='done'&&!has('done',st.id))state.done.push(st.id);
 if(state.active===st.id)state.active=null;
 save();openSession();
}
function swapSessionStop(){
 const s=state.session,st=activeSessionStop();if(!st)return;
 const i=s.stops.indexOf(st),spent=sessionTotal(s.stops.slice(0,i)),old=sessionTotal(s.stops.slice(i)),remaining=Math.max(0,s.config.minutes-spent);
 const prior=s.stops.slice(0,i).reverse().find(x=>x.status==='done'),point=prior?sessionPoint(byId[prior.id]):indexPlaces.get(s.config.start);
 const replacement=buildSession(s.config,s.stops.map(x=>x.id),point,Math.min(remaining,old),Math.min(3-i,s.stops.length-i));
 if(!replacement.length){sessionNotice='No alternative fits your remaining estimate and choices. You can skip, or end and plan another session.';render(true);return}
 s.stops.splice(i,s.stops.length-i,...replacement);if(state.active===st.id)state.active=null;save();sessionNotice='Remaining stops updated; completed discoveries were preserved.';render(true);
}
document.addEventListener('change',e=>{if(e.target.dataset?.sessionPref)updateSessionPref(e.target.dataset.sessionPref,e.target.value)});

function explore(){
 const p=state.prefs;
 const base=catalogScope==='Guided outings'?D.routes.filter(r=>r.kind!=='Quick discovery'):catalogScope==='Quick discoveries'?D.routes.filter(r=>r.kind==='Quick discovery'):catalogScope==='Reference leads'?D.references:allRoutes;const pool=base.filter(x=>matchRoute(x,p)).sort((a,z)=>rank(z)-rank(a));
 const hasQuery=query.Explore.trim().length>0;
 const recommended=pool.filter(x=>!x.reference&&['point','landmark'].includes(D.questMaps[x.id]?.[0]?.kind));const pick=recommended.length?recommended[rotation%recommended.length]:null;
 const active=byId[state.active],activeCount=active?(state.steps[active.id]||[]).length:0;
 let s='<div class="eyebrow">LEONIDA • FIELD GUIDE</div><h1 class="title">Where to next?</h1><p class="lead">Pick a mood, find something worth the detour.</p><div class="row between"><button class="textbtn" data-act="tab:Atlas">Browse maps →</button><button class="textbtn" data-act="tab:Scenes">Cinematic outings →</button></div>';
 s+=sessionEntry();
 if(active&&!has('done',active.id)&&active.id!==activeSessionStop()?.id)s+=b('resume:'+active.id,'<div><span>On your route · '+activeCount+'/'+active.steps.length+' steps</span><strong>'+h(active.title)+'</strong></div><strong>Resume →</strong>','resume');
 s+=section('Browse discoveries')+'<div class="catalog-picker">'+[['All','All',allRoutes.length],['Guided outings','Guided',D.routes.filter(r=>r.kind!=='Quick discovery').length],['Quick discoveries','Quick',D.routes.filter(r=>r.kind==='Quick discovery').length],['Reference leads','Leads',D.references.length]].map(([v,l,n])=>b('catalog:'+v,'<strong>'+l+'</strong><small>'+n+'</small>','catalog-option'+(catalogScope===v?' selected':''),'aria-pressed="'+(catalogScope===v)+'"')).join('')+'</div><p class="sub">'+(catalogScope==='Quick discoveries'?'Short map-based stops, not full quest walkthroughs. Access may vary.':catalogScope==='Reference leads'?'Research leads with incomplete directions or map coverage.':catalogScope==='Guided outings'?'Step-by-step outings with source-attributed locations.':'Guided outings, quick map-based stops and research leads. Search or choose a collection.')+'</p>'+searchBox(query.Explore,'Search places, encounters, themes')+segment(['All','Free roam','Side stories','Cars'],'mode',p.mode)+chips(['All',...new Set(base.map(x=>x.theme))],'theme',p.theme);
 if(showFilters)s+='<div class="filters">'+select('minutes',[['All','Any duration'],['15','≤15 min'],['30','≤30 min'],['45','≤45 min'],['60','≤60 min'],['90','≤90 min']],'Session duration')+select('clock',[['All','Any game time'],['Day','Daylight'],['Night','After dark']],'Game time')+select('party',[['All','Anyone'],['Solo','Solo'],['Jason','Jason'],['Lucia','Lucia'],['Duo','Together']],'Playing as')+select('region',[['All','All regions'],...Array.from(new Set(allRoutes.map(x=>x.region))).sort().map(x=>[x,x])],'Region')+b('exclude',p.exclude?'Hide completed ✓':'Show completed','smallbtn')+b('resetExplore','Reset','smallbtn')+'</div>';
 if(catalogScope==='All'&&!hasQuery&&pick)s+='<section class="hero"><div class="accentline"></div><div class="eyebrow">Recommended · '+h(pick.theme)+'</div><h2 class="headline">'+h(pick.title)+'</h2><p class="lead">'+h(pick.hook)+'</p>'+meta(pick)+anchor(pick)+'<div class="row">'+b('open:'+pick.id,'See the route →','primary')+b('shuffle','Next suggestion','secondary')+bookmark(pick.id)+'</div></section>';
 s+=section(catalogScope==='Reference leads'?'Research leads':'Results','<span>'+pool.length+' match'+(pool.length===1?'':'es')+'</span>');
 
 const other=pool.filter(x=>catalogScope!=='All'||hasQuery||x.id!==pick?.id);
 s+=other.length?'<div class="cards">'+other.slice(0,listLimit).map(routeCard).join('')+'</div>':'<div class="empty">No matches with these filters. '+b('resetExplore','Reset filters','secondary')+'</div>';
 if(!other.length&&pick&&!hasQuery&&catalogScope==='All')s=s.replace(/<div class="empty">No matches with these filters.*?<\/div>/,'');if(other.length>listLimit)s+=b('more','Show '+Math.min(24,other.length-listLimit)+' more','secondary more-btn');
 
 return s;
}
function sources(x){return '<details><summary>Sources & reliability</summary><p>'+h(x.certainty||'Community guide')+'. '+(x.sources?.length>1?'Multiple listed guide links; not necessarily independent.':'One listed source; check reported conditions.')+' Durations are estimates, not in-game verification.</p><ul class="source-list">'+(x.sources||[]).map(u=>'<li><a href="'+attr(sourceURL(u))+'" target="_blank" rel="noopener noreferrer">'+h(new URL(u).hostname.replace(/^www\./,''))+' ↗</a></li>').join('')+'</ul></details>'}
const questMapState=new Map();
const MAP_TIPS_KEY='backseat-hints-v1';
let seenHints={};
try{seenHints=JSON.parse(localStorage.getItem(MAP_TIPS_KEY)||'{}')||{}}catch{}
function contextHint(id,copy){return seenHints[id]?'':'<div class="context-hint"><span>'+h(copy)+'</span>'+b('hint:'+id,'×','hint-close','aria-label="Dismiss tip"')+'</div>'}
function dismissHint(id){seenHints[id]=true;try{localStorage.setItem(MAP_TIPS_KEY,JSON.stringify(seenHints))}catch{}}
function mapQuality(m){return m.kind==='point'?'Community destination':m.kind==='landmark'?'Named landmark':'Area only'}
function routeMapCanvas(entries,focused,z,action='routeStop'){
 const overview=z==='fit'||!focused,n=overview?1:z;
 const position=overview?'':'width:'+ATLAS_WIDTH*n+'px;height:'+ATLAS_HEIGHT*n+'px;transform:translate('+(-focused.p.x*n)+'px,'+(-focused.p.y*n)+'px)';
 return '<div class="citymap route-citymap'+(overview?' overview':'')+'" role="group" aria-label="'+(focused?'Map of '+attr(focused.m.label):'Leonida map overview')+'"><div class="atlas-world" style="'+position+'">'+entries.map((e,i)=>{
  const active=focused===e;return b(action+':'+i,String(i+1),'route-map-pin '+(e.m.kind==='area'?'area-pin ':'')+(active?'current':''),'style="left:'+atlasPoint(e.p)+';top:'+atlasTop(e.p)+'" aria-label="'+attr(e.m.label)+'" aria-pressed="'+active+'"')
 }).join('')+'</div><span class="atlas-north">N ↑</span><small class="atlas-scale'+(overview?'':' local')+'">'+(overview?'Leonida overview':'~'+Math.round(64*ATLAS_M_PER_UNIT/n)+' m')+'</small></div>';
}
function routeMap(x){
 const entries=(D.questMaps[x.id]||[]).map(m=>({m,p:indexPlaces.get(m.id)})).filter(e=>e.p);
 const zstate=questMapState.get(x.id)||{stop:0,z:1};const focus=entries[Math.min(zstate.stop,entries.length-1)];
 let out='<section class="quest-map" id="routeMap"><div class="quest-map-header"><div><h2>Map & waypoints</h2><p>'+(!entries.length?'Location not confirmed':entries.length===1?'One mapped stop':entries.length+' mapped stops')+'</p></div><span class="map-quality '+(focus?.m.kind||'area')+'">'+(focus?mapQuality(focus.m):'No pin')+'</span></div>';
 if(!focus){return out+routeMapCanvas([],null,'fit')+'<p class="notice">No reliable position found for this lead. This is the full map, not a destination. Check the in-game mission marker if available.</p>'+b('tab:Atlas','Browse Atlas','secondary full')+'</section>'}
 const {m,p}=focus,near=indexPlaces.get(m.near),distance=near&&near.id!==p.id?relative(near,p):null;
 out+=routeMapCanvas(entries,focus,zstate.z)+'<div class="atlas-controls quest-controls">'+b('routeZoom:out','−','smallbtn','aria-label="Zoom route map out"')+b('routeZoom:fit',zstate.z==='fit'?'Center stop':'Full map','textbtn')+b('routeZoom:in','+','smallbtn','aria-label="Zoom route map in"')+'</div>';
 if(entries.length>1)out+='<label class="route-stop-label" for="routeStopSelect">Choose a waypoint</label><select id="routeStopSelect" aria-label="Choose route waypoint">'+entries.map((e,i)=>'<option value="'+i+'"'+(i===zstate.stop?' selected':'')+'>'+String(i+1)+'. '+h(e.m.label)+' · '+h(mapQuality(e.m))+'</option>').join('')+'</select>';
 out+='<div class="quest-location"><b>'+h(m.label)+'</b><p>'+h(p.area||x.region)+'</p>'+(distance&&m.kind!=='area'?'<p class="map-near">Near '+h(near.name)+' · '+h(distance)+' from that landmark</p>':'')+'</div>';
 out+='<p class="sub">'+(m.kind==='point'?'Set a waypoint on the numbered pin using the in-game map. Reported location; the encounter may not always spawn.':m.kind==='landmark'?'Set your waypoint at this named place. The final entrance or objective may be nearby.':'Area orientation only. The exact objective has not been confirmed; use the game’s own marker when available.')+'</p>'+b('place:'+p.id,'Open in Atlas →','secondary full');
 out+='<details class="map-source"><summary>Map accuracy & source</summary><p>'+h(m.verification)+(m.sourceName?' · Source label: '+h(m.sourceName):'')+' · <a href="'+attr(sourceURL(m.url))+'" target="_blank" rel="noopener noreferrer">'+h(m.provider)+'</a>. Positions are reprojected onto the embedded GTADB map. Backseat has not independently visited this location in game.</p>'+mapCredit+'</details>';
 if(x.mapPhoto)out+='<details class="map-source"><summary>Original guide image (may contain spoilers)</summary>'+(state.remote?'<img class="reference-map-photo" loading="lazy" referrerpolicy="no-referrer" src="'+attr(sourceURL(x.mapPhoto))+'" alt="Original guide location reference">':'<p class="sub">Online images are disabled.</p>')+'</details>';
 return out+'</section>';
}
function setRouteStop(id){const x=byId[detail],q=D.questMaps[x?.id]||[],i=Number(id);if(!Number.isInteger(i)||i<0||i>=q.length)return;questMapState.set(x.id,{stop:i,z:1});render(true)}
function routeZoom(dir){const x=byId[detail];if(!x?.steps)return;const q=questMapState.get(x.id)||{stop:0,z:1};q.z=dir==='fit'?(q.z==='fit'?1:'fit'):dir==='in'?(q.z==='fit'?1:Math.min(4,q.z*2)):(q.z==='fit'?'fit':q.z<=.25?'fit':q.z/2);questMapState.set(x.id,q);render(true)}
function sceneRouteMap(stops){
 const entries=stops.map((x,i)=>({x,i,m:D.questMaps[x.id]?.[0]})).filter(x=>x.m).map(x=>({...x,p:indexPlaces.get(x.m.id)})).filter(x=>x.p);
 if(!entries.length)return '<p class="notice">No mapped stops for this outing.</p>';
 return '<section class="quest-map"><div class="quest-map-header"><div><h2>Outing map</h2><p>Tap a numbered stop to open the route.</p></div></div>'+routeMapCanvas(entries,null,'fit','sceneStop')+'<div class="scene-map-stops">'+entries.map((e,i)=>b('open:'+e.x.id,'<span>'+String(i+1)+'</span><div><b>'+h(e.x.title)+'</b><small>'+h(e.m.label)+' · '+h(mapQuality(e.m))+'</small></div>','scene-map-stop')).join('')+'</div></section>';
}
document.addEventListener('change',e=>{if(e.target.id==='routeStopSelect')setRouteStop(e.target.value)});

function fact(label,val){return '<div class="fact"><label>'+h(label)+'</label><strong>'+h(val)+'</strong></div>'}
function detailRoute(x){
 const checks=state.steps[x.id]||[],current=x.steps.findIndex((_,i)=>!checks.includes(i));
 const count=checks.length,total=x.steps.length,done=has('done',x.id),inSession=activeSessionStop()?.id===x.id;
 let content='<div class="detail-wrap">'+b('back','← Back','back')+'<div class="eyebrow">'+h(x.kind)+' · '+h(x.theme)+'</div><div class="detail-top"><h1 class="title">'+h(x.title)+'</h1>'+bookmark(x.id)+'</div><p class="lead">'+h(x.hook)+'</p><div class="factgrid">'+fact('Session','~'+x.minutes+' min')+fact('In-game time',x.clock)+fact('Area',x.region)+fact('Play as',x.party)+'</div>';
 if(inSession)content+='<div class="session-route-actions"><b>Current Play Session stop</b><p>Finish only when you have actually reached the discovery.</p><div class="row">'+b('sessionOpen','← Itinerary','secondary')+b('sessionSkip','Skip stop','textbtn')+'</div></div>';
 if(x.kind==='Quick discovery')content+='<p class="ref-banner">Map-based quick discovery: the site is mapped, but Backseat has not confirmed access, interactions or a specific quest trigger.</p>';
 if(x.reference)content+='<p class="ref-banner">Reference only. Directions here are from the earlier catalogue and may not be sufficient for a reliable trip.</p>';
 if(!x.reference&&!modeRide)content+='<div class="row route-start">'+b('ride:'+x.id,count?'Resume ride →':'Start ride →','primary')+b('routeLocate','Locate on map ↓','secondary')+'</div>';
 content+=routeMap(x);
 if(!x.reference)content+=contextHint('ride','Ride mode shows one direction at a time. Map waypoints stay available; optional answers are tucked away.');
 if(x.prep)content+='<div class="panel"><h3>Before you head out</h3><div>'+h(x.prep)+'</div></div>';
 if(modeRide&&!x.reference){
  if(current<0){content+='<section class="ride-mode"><div class="eyebrow">Route complete</div><h2 class="headline">You reached the end.</h2><p>'+h(x.finish)+'</p>'+(inSession?b('sessionFinish','Discovered · next stop →','primary full'):b('complete:'+x.id,done?'Undo completed':'Mark as discovered','primary full'))+'</section>';}
  else{content+='<section class="ride-mode"><div class="eyebrow">Step '+(current+1)+' of '+total+'</div><div class="progress-track"><div style="width:'+count/total*100+'%"></div></div><p>'+h(x.steps[current])+'</p><div class="row stretch">'+b('rideOff','All steps','secondary')+b('step:'+x.id+':'+current,'Done · next →','primary')+'</div></section>';}
 }
 if(modeRide&&!x.reference)content+='<details><summary>See remaining directions and clues</summary>';content+=section('Directions','<span>'+count+'/'+total+' steps</span>');
 
 content+='<div class="route-steps">'+x.steps.map((step,i)=>'<button type="button" class="step '+(checks.includes(i)?'completed':i===current?'current':'')+'" data-act="step:'+x.id+':'+i+'" aria-pressed="'+checks.includes(i)+'"><span class="step-no">'+(checks.includes(i)?'✓':i+1)+'</span><span class="step-copy">'+h(step)+'</span></button>').join('')+'</div>';
 if(x.finish)content+='<div class="panel finish"><h3>When you know you’re done</h3>'+h(x.finish)+'</div>';
 if(x.retry)content+='<div class="notice"><b>Not showing up?</b><br>'+h(x.retry)+'</div>';
 if(x.spoiler)content+='<details><summary>Reveal payoff / puzzle answer</summary><p>'+h(x.spoiler)+'</p></details>';
 if(x.next&&byId[x.next])content+='<div class="panel"><h3>Keep the story going</h3>'+b('open:'+x.next,h(byId[x.next].title)+' →','secondary full')+'</div>';
 if(x.followups?.length)content+='<details><summary>Further leads · '+x.followups.length+'</summary>'+x.followups.map(([note,u])=>'<p>'+h(note)+' <a href="'+attr(sourceURL(u))+'" target="_blank" rel="noopener noreferrer">Guide ↗</a></p>').join('')+'</details>';
 if(modeRide&&!x.reference)content+='</details>';content+=sources(x);
 const nearby=D.routes.filter(r=>r.id!==x.id&&r.region===x.region&&!has('done',r.id)&&!has('hidden',r.id)).slice(0,3);
 if(nearby.length)content+=section('While you’re nearby')+'<div class="cards">'+nearby.map(routeCard).join('')+'</div>';
 content+='<div class="route-footer row">'+b('like:'+x.id,has('liked',x.id)?'Liked ✓':'More like this','secondary')+(inSession?b('sessionFinish','Mark discovered · next stop','secondary'):b('complete:'+x.id,done?'Undo discovered':'Mark discovered','secondary'))+'</div>'+b('hide:'+x.id,has('hidden',x.id)?'Show in recommendations':'Not interested','textbtn')+'</div>';
 return content;
}
function photograph(f,detail=false){
 const personal=persistedPhotos[f.id],url=personal||((state.remote&&f.photo)?(LOCAL_HOSTED?'media/'+f.id:f.photo):'');
 return '<div class="photo '+(f.photoType==='Source video preview'?'preview ':'')+(url?'':'empty-photo')+'">'+(url?'<img src="'+attr(url)+'" alt="'+attr(f.name+' — '+(personal?'your photo':f.photoType))+'" referrerpolicy="no-referrer" loading="'+(detail?'eager':'lazy')+'">':'')+'<div class="photo-fallback">'+svg('Wardrobe')+'<span>'+h(personal?'Photo unavailable':f.photo?(state.remote?'Image unavailable':'Online photos disabled'):'No verified still')+'</span></div></div>';
}
function fitCost(f){return f.completeCost?currency(f.knownCost):f.knownCost?currency(f.knownCost)+' known':'Price varies'}
function fitCard(f){return '<article class="fit-card"><button class="openfit" data-act="open:'+f.id+'">'+photograph(f)+'<div class="fit-copy"><div class="theme-label">'+h(f.who)+' · '+h(f.style)+'</div><h3>'+h(f.name)+'</h3><div class="fit-meta">'+f.items.length+' pieces · '+h(fitCost(f))+'</div><div class="creator">'+h(f.by)+(f.photoType==='Source video preview'?' · Video preview':'')+'</div></div></button>'+bookmark(f.id,'savefit')+'</article>'}
const styles=['All','Screen icons','Streetwear','Tailored','After dark','Coastal','Backroads','Sport','Racing'];
function wardrobe(){
 const p=state.prefs,q=query.Wardrobe.trim().toLowerCase();
 let pool=D.fits.filter(f=>(p.who==='All'||f.who===p.who)&&(p.style==='All'||f.style===p.style)&&(p.photos==='Screenshots'?((f.photo&&f.photoType==='Community screenshot')||persistedPhotos[f.id]):p.photos==='With images'?Boolean(f.photo||persistedPhotos[f.id]):true)&&(!q||[f.name,f.by,f.style,...f.items.flatMap(i=>i)].join(' ').toLowerCase().includes(q))&&(p.budget==='All'||(f.completeCost&&f.knownCost<=Number(p.budget))));
 if(sortFits==='Price low')pool.sort((a,z)=>(a.completeCost?a.knownCost:Infinity)-(z.completeCost?z.knownCost:Infinity));
 if(sortFits==='Saved first')pool.sort((a,z)=>Number(has('saved',z.id))-Number(has('saved',a.id)));
 let s='<div class="eyebrow">LEONIDA • STYLE</div><h1 class="title">Wardrobe</h1><p class="lead">Choose a look, save it, and use Store run to map the pieces you still need.</p>'+segment(['All','Jason','Lucia','Duo'],'who',p.who)+chips(styles,'style',p.style)+searchBox(query.Wardrobe,'Search looks, pieces, stores');
 s+=b('plan','Store run · combine saved looks →','secondary full')+contextHint('wardrobe-v2','Tap an outfit for its actual reference photo, item list and mapped stores. Save looks to combine their shopping lists.');s+=chips(['Screenshots','With images','All recipes'],'photos',p.photos);
 if(showFilters)s+='<div class="filters">'+select('budget',[['All','Any budget'],['250','≤ $250'],['500','≤ $500'],['1000','≤ $1,000'],['2500','≤ $2,500']],'Outfit budget')+'<select aria-label="Sort looks" id="sortFits">'+['Curated','Price low','Saved first'].map(v=>'<option'+(sortFits===v?' selected':'')+'>'+h(v)+'</option>').join('')+'</select>'+b('resetFits','Reset','smallbtn')+'</div>';
 s+=section('The collection','<span>'+pool.length+' looks</span>')+'<div class="wardrobe-grid">'+pool.slice(0,listLimit).map(fitCard).join('')+'</div>';
 if(!pool.length)s+='<div class="empty">No matching looks. '+b('resetFits','Reset filters','secondary')+' '+b('pref:photos:All recipes','See all outfits','textbtn')+'</div>';
 if(pool.length>listLimit)s+=b('more','Show '+Math.min(24,pool.length-listLimit)+' more looks','secondary more-btn');
 return s+'<p class="small-note">Images are sourced from GTA Fits and attributed community video previews. They load from the creator host when online. Looks without a matched still only appear in All outfits.</p>';
}
function shopPlan(f){
 const remaining=f.items.map((item,i)=>({item,i,stores:[...new Set(String(item[2]).split(', ').filter(Boolean))]})).filter(x=>!has('bought',f.id+'-'+x.i));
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
 let owned=f.items.filter((_,i)=>has('bought',f.id+'-'+i)).length;
 const cost=f.items.reduce((sum,i,n)=>sum+(!has('bought',f.id+'-'+n)&&/^\$[\d,]+$/.test(i[1])?Number(i[1].slice(1).replaceAll(',','')):0),0);
 let s='<div class="look-detail">'+b('back','← Back','back')+'<div class="eyebrow">'+h(f.who)+' · '+h(f.style)+'</div><div class="detail-top"><h1 class="title">'+h(f.name)+'</h1>'+bookmark(f.id)+'</div>'+photograph(f,true)+'<div class="credit"><span>'+h(persistedPhotos[f.id]?'Your photo (local)':f.photo?f.photoType+' · '+f.by:'No verified photo for this recipe')+'</span><a target="_blank" rel="noopener noreferrer" href="'+attr(f.url)+'">Creator ↗</a></div>'+b('personal:'+f.id,persistedPhotos[f.id]?'Replace personal screenshot':'Add my screenshot','textbtn')+(persistedPhotos[f.id]?b('removePhoto:'+f.id,'Remove local photo','textbtn'):'');
 s+='<div class="factgrid">'+fact('Tagged pieces',f.items.length)+fact('Estimated total',fitCost(f))+fact('Owned',owned+'/'+f.items.length)+fact('Remaining known cost',currency(cost))+'</div><div class="progress-track"><div style="width:'+owned/f.items.length*100+'%"></div></div>';
 if(!f.completeCost)s+='<p class="small-note">Total is incomplete: some prices vary, items are unlocks, or the creator did not list a price.</p>';
 if(f.who==='Duo')s+='<div class="notice">The source lists pieces across both protagonists. The photo is the reference for who wears each piece; Backseat does not invent assignments.</div>';
 s+=section('Shop the look','<span>'+owned+' owned</span>')+'<div class="panel">';
 f.items.forEach((item,i)=>{const key=f.id+'-'+i;s+='<div class="item-row">'+b('bought:'+key,has('bought',key)?'✓':'',''+(has('bought',key)?'on':''),'aria-label="'+(has('bought',key)?'Unmark ':'Mark owned ')+attr(item[0])+'" aria-pressed="'+has('bought',key)+'"')+'<div class="item-info"><h4>'+h(item[0])+'</h4><p>'+h([...new Set(item[2].split(', '))].join(' · '))+'</p>'+itemStoreMap(item[2])+'</div><span class="price">'+h(item[1])+'</span></div>'});
 s+='</div>'+section('Store run','<span>Unowned pieces only</span>');
 const shops=shopPlan(f);
 s+=shops.length?shops.map(x=>'<div class="store-plan"><b>'+h(x.shop)+'</b>'+storeMapLinks(x.shop)+'<ul>'+x.items.map(i=>'<li>'+h(i.item[0])+'</li>').join('')+'</ul></div>').join(''):'<div class="empty">All tagged items owned.</div>';
 s+='<p class="small-note">Grouped by available branch to reduce visits. No travel-time optimisation or live stock data. Substitute labels are retained from the guide.</p>';
 if(f.id==='f78')s+=b('open:x03','Open the shirt-unlock route →','primary full');
 s+='<div class="panel"><h3>Wear it somewhere</h3>'+D.scenes.filter(sc=>sc.fit===f.id).map(sc=>b('open:'+sc.id,h(sc.title)+' →','secondary full')).join('')+(D.scenes.some(sc=>sc.fit===f.id)?'':b(' tab:Scenes'.trim(),'Browse cinematic scenes →','secondary full'))+'</div></div>';
 return s;
}
function sceneCard(sc){const f=byId[sc.fit];return '<button class="scene-card" data-act="open:'+sc.id+'"><div class="scene-top">'+photograph(f)+'<div class="scene-copy"><div class="theme-label">'+h(sc.clock)+'</div><h3 class="headline">'+h(sc.title)+'</h3><p>'+h(sc.hook)+'</p></div></div><div class="scene-foot"><span>'+sc.stops.length+' stops · '+h(f.name)+'</span><span>→</span></div></button>'}
function scenes(){return '<div class="eyebrow">LEONIDA • NIGHT DRIVE</div><h1 class="title">Set the scene.</h1><p class="lead">Choose a cinematic outing for a look, a suggested ride and a mapped set of stops. Open any stop to get its directions.</p><div class="spacer"></div><div class="scene-grid">'+D.scenes.map(sceneCard).join('')+'</div><p class="small-note">Music is a listening suggestion for your own soundtrack. These are not claimed to be on the in-game radio.</p>'}
function sceneDetail(sc){const f=byId[sc.fit],stops=sc.stops.map(id=>byId[id]).filter(Boolean);return '<div class="detail-wrap">'+b('back','← Back','back')+'<div class="eyebrow">Cinematic outing · '+h(sc.clock)+'</div><div class="detail-top"><h1 class="title">'+h(sc.title)+'</h1>'+bookmark(sc.id)+'</div><p class="lead">'+h(sc.hook)+'</p><div class="panel"><div class="scene-top">'+photograph(f)+'<div class="scene-copy"><div class="theme-label">Wear this</div><h2 class="headline">'+h(f.name)+'</h2><p>'+h(f.who)+' · '+h(f.by)+'</p>'+b('open:'+f.id,'Shop the look →','textbtn')+'</div></div></div><div class="factgrid">'+fact('Ride',sc.ride)+fact('Soundtrack suggestion',sc.song)+'</div>'+sceneRouteMap(stops)+section('The route','<span>~'+stops.reduce((n,x)=>n+x.minutes,0)+' min + travel</span>')+'<div class="cards">'+stops.map(routeCard).join('')+'</div><div class="panel"><h3>Make it your own</h3><p class="sub">Use Photo Studio for a wide shot at the first stop. Leave time to drive between the locations; change the plan if the in-game clock makes a stop impractical.</p></div></div>'}
function saved(){let list=(shelf==='Saved'?state.saved:shelf==='Discovered'?state.done:state.hidden).map(id=>byId[id]).filter(Boolean);return '<div class="eyebrow">YOUR BACKSEAT</div><h1 class="title">Saved & discoveries</h1><p class="lead">Return to saved outfits and places, or review what you’ve already discovered.</p><div class="segment">'+['Saved','Discovered','Hidden'].map(v=>b('shelf:'+v,h(v),v===shelf?'active':'')).join('')+'</div>'+(list.length?'':'<div class="empty">'+({Saved:'Save a place, quest or outfit to find it again.',Discovered:'Mark an outing discovered after you visit it.',Hidden:'Items hidden from recommendations will appear here.'}[shelf])+' '+b('tab:Explore','Browse discoveries','secondary')+'</div>')+list.filter(x=>indexPlaces.has(x.id)).map(x=>placeLine(indexPlaces.get(x.id))).join('')+'<div class="cards">'+list.filter(x=>x.steps).map(routeCard).join('')+'</div><div class="wardrobe-grid">'+list.filter(x=>x.items).map(fitCard).join('')+'</div><div class="scene-grid">'+list.filter(x=>x.stops).map(sceneCard).join('')+'</div>'}
function settings(){return '<div class="detail-wrap">'+b('back','← Back','back')+'<h1 class="title">Settings</h1><div class="panel"><h3>Local & private</h3><div class="setting-row"><div><b>Online outfit and reference images</b><p class="sub">Loads images directly from the source host. Routes, outfits and the interactive Atlas are built in.</p></div><input type="checkbox" id="remote" '+(state.remote?'checked':'')+' aria-label="Load online images"></div><div class="setting-row"><div><b>Device storage</b><p class="sub">'+(storageOK?'Your progress is stored in this browser.':'Browser storage is unavailable.')+' No account or telemetry.</p></div></div>'+b('export','Export progress','secondary full')+'<div class="spacer"></div>'+b('import','Import progress','secondary full')+'</div><div class="panel"><h3>Catalogue</h3><p>'+D.routes.length+' guided routes · '+D.references.length+' earlier references · '+D.fits.length+' outfits · '+D.scenes.length+' scenes.</p><p class="small-note">Navigation data updated 18 December 2026. Community pins are distinguished from landmarks and area estimates. No live console state or automatic GPS. Community guides can disagree and chance encounters can fail. Open sources only if you want to inspect evidence; they may contain spoilers.</p></div><div class="panel"><h3>iPhone access</h3><p class="small-note">Open Backseat in Safari and choose Share → Add to Home Screen. The app caches its guide and atlas on HTTPS. Community images need a connection.</p></div><p class="small-note">Independent personal fan companion. GTA VI, its map and game footage belong to their owners. Outfit imagery is attributed at each look. No affiliation with Rockstar Games.</p></div>'}
const gaz=D.places.map(([id,address,x,y,cats,tags])=>({id,address,x,y,cats,tags,name:address.split(',')[0],area:address.split(', ').slice(1).join(', ')}));
const indexPlaces=new Map(gaz.map(p=>[p.id,p]));
let district='All',placeQuery='',center=null,scale=1,atlasPage=24,planMode=false,localOnly=false,mapReturn=null;
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)*ATLAS_M_PER_UNIT}
function relative(a,b){
 const m=dist(a,b),dir=['E','SE','S','SW','W','NW','N','NE'][(Math.round(Math.atan2(b.y-a.y,b.x-a.x)*4/Math.PI)+8)%8];
 return m<20?'Same block':(m>=1000?(m/1000).toFixed(1)+' km':Math.round(m/10)*10+' m')+' '+dir
}
const mapCredit='<div class="map-caption">GTA VI Landmarks Data and Map Tiles © <a href="https://map.gtadb.org" target="_blank" rel="noreferrer">GTADB.org and contributors</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · cropped, filtered and annotated. Approximate game positions.</div>';
// Draw the map in one logical coordinate space. The embedded bitmap is 4608 × 5632 (2x).
const ATLAS_WIDTH=2304, ATLAS_HEIGHT=2816, ATLAS_M_PER_UNIT=8;
document.documentElement.style.setProperty('--atlas-image','url("'+D.atlas+'")');
function atlasPoint(p){return 100*p.x/ATLAS_WIDTH+'%'}
function atlasTop(p){return 100*p.y/ATLAS_HEIGHT+'%'}
function placeStatus(p){return p.tags.filter(t=>['unconfirmed','closed','demolished'].includes(t)).map(t=>t==='unconfirmed'?'Position unconfirmed':t==='closed'?'Marked closed':'Marked demolished').join(' · ')}
function miniMap(p,z=1,nearby=[]){
 const overview=z==='fit',n=overview?1:z;
 const w=ATLAS_WIDTH*n,he=ATLAS_HEIGHT*n;
 const position=overview?'':'width:'+w+'px;height:'+he+'px;transform:translate('+(-p.x*n)+'px,'+(-p.y*n)+'px)';
 const dots=overview?[]:nearby.filter(a=>dist(a,p)<=4200/n).slice(0,8);
 return '<div class="citymap'+(overview?' overview':'')+'" role="group" aria-label="Map of '+attr(p.address)+'"><div class="atlas-world" style="'+position+'">'+
 dots.map((a,i)=>'<button type="button" class="atlas-pin nearby" style="left:'+atlasPoint(a)+';top:'+atlasTop(a)+'" data-act="place:'+attr(a.id)+'" aria-label="Nearby '+attr(a.address)+'">'+(i+1)+'</button>').join('')+
 '<i class="atlas-pin selected" aria-hidden="true" style="left:'+atlasPoint(p)+';top:'+atlasTop(p)+'"></i></div><span class="atlas-north">N ↑</span><small class="atlas-scale'+(overview?'':' local')+'">'+(overview?'Full map':'~'+Math.round(64*ATLAS_M_PER_UNIT/n)+' m')+'</small></div>'+
 '<div class="atlas-legend"><span><i></i>Selected place</span>'+(dots.length?'<span><i class="nearby-key"></i>Tap nearby pins to recenter</span>':'')+'</div>';
}
function placeLine(p,base=null,label=null){
 const status=placeStatus(p);
 return b('place:'+p.id,'<strong>'+h(p.name)+'</strong><small>'+h(p.area||p.cats[0]||'Leonida')+'</small>'+(status?'<small class="atlas-place-status">'+h(status)+'</small>':'')+'<em>'+h(label||(base?relative(base,p):p.cats[0]||'View map'))+' ›</em>','placeLine')
}
function mapLink(x){
 const p=indexPlaces.get(D.anchors[x.id]);if(!p)return '';
 return '<div class="panel"><div class="eyebrow">Nearby anchor · '+h(p.name)+'</div>'+b('place:'+p.id,'View '+h(p.name)+' on map →','secondary full')+'<p class="sub">Use this landmark to orient yourself. Follow the route for the final approach.</p></div>'
}
// Only explicit aliases and literal names are resolved. Never invent positions or
// silently identify a different branch as the one stated in an outfit recipe.
const STORE_ALIASES={
 'whs':['we have shoes'],
 'aucourant':['au courant unisex hair salon'],
 'delugeswimwear':["de'luge"],
 'bargainworld':['bargain world thrift store'],
 'bigshots':['big shots wholesale weapons and ammo'],
 'pearlhousehairsalon':["pearl house hair salon/asian fusion/dale's shopwell food store"],
 'gabrielwexler':['gabriel wexler salon']
};
const storeRefCache=new Map();
function resolveStore(s){
 if(storeRefCache.has(s))return storeRefCache.get(s);
 const [shop,...tail]=String(s??'').split(' - '),area=tail.join(' - '),key=norm(shop);
 const isUnlock=/^(special unlock|see creator|story|wardrobe|unknown|not known|unlock|—)/i.test(shop);
 const names=new Set([key,...(STORE_ALIASES[key]||[]).map(norm)]);
 const matches=isUnlock||!key?[]:gaz.filter(p=>names.has(norm(p.name))).sort((a,b)=>Number(Boolean(placeStatus(a)))-Number(Boolean(placeStatus(b)))||a.address.localeCompare(b.address));
 const exact=area?matches.filter(p=>norm(p.area).includes(norm(area))):matches;
 const result={exact,alternatives:area&&!exact.length?matches:[],isUnlock,area};
 storeRefCache.set(s,result);return result;
}
function storeLocations(s){return resolveStore(s).exact;}
function storeMapLinks(s){
 const r=resolveStore(s),lines=p=>p.map(x=>placeLine(x,null,'Map')).join('');
 if(r.exact.length)return '<div class="store-map-links">'+lines(r.exact)+'</div>';
 if(r.alternatives.length)return '<div class="store-map-links"><p class="store-map-note">The listed branch is not mapped. Other mapped branches of this store (item availability unverified):</p>'+lines(r.alternatives)+'</div>';
 return '<p class="store-map-note">'+(r.isUnlock?'Unlock or source-specific requirement; no store waypoint.':'No matching store coordinates in the Atlas yet. Check the source or in-game map.')+'</p>';
}
function itemStoreMap(refs){
 const stores=[...new Set(String(refs).split(', ').filter(Boolean))],exact=new Map(),alternatives=new Map(),unknown=[];
 for(const store of stores){const r=resolveStore(store);for(const p of r.exact)exact.set(p.id,p);for(const p of r.alternatives)alternatives.set(p.id,p);if(!r.exact.length)unknown.push({store,...r})}
 for(const id of exact.keys())alternatives.delete(id);
 const count=exact.size,label=count?'Map · '+count+' mapped '+(count===1?'branch':'branches')+(unknown.length?' + other references':''):(alternatives.size?'Map · other branches':'Location information');
 return '<details class="store-map"><summary>'+h(label)+'</summary><div class="store-map-links">'+[...exact.values()].map(p=>placeLine(p,null,'Map')).join('')+
 (alternatives.size?'<p class="store-map-note">Other mapped branches (listed branch missing; item availability unverified).</p>'+[...alternatives.values()].map(p=>placeLine(p,null,'Map')).join(''):'')+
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
 let remaining=[...unique.values()],out='',total=0,unknown=0;
 for(const r of remaining)if(/^\$[\d,]+$/.test(r.price))total+=Number(r.price.slice(1).replaceAll(',',''));else unknown++;
 while(remaining.length){
  const count=new Map();for(const r of remaining)for(const store of r.shops)count.set(store,(count.get(store)||0)+1);
  const best=[...count].sort((a,b)=>b[1]-a[1]||Number(storeLocations(b[0]).length>0)-Number(storeLocations(a[0]).length>0))[0]?.[0];if(!best)break;
  const batch=remaining.filter(r=>r.shops.has(best));remaining=remaining.filter(r=>!r.shops.has(best));
  out+='<section class="panel"><h3>'+h(best.replace('See creator for unlock','Unlock or store unknown'))+'</h3>'+storeMapLinks(best)+batch.map(r=>'<div class="item-row">'+b('buyset:'+r.ids.join(','),'✓','','aria-label="Mark owned"')+'<div class="item-info"><h4>'+h(r.name)+'</h4><p>'+h(r.looks.join(' · '))+'</p></div><span class="price">'+h(r.price)+'</span></div>').join('')+'</section>'
 }
 return b('plan','← Wardrobe','back')+'<h1 class="title">Store run</h1><p class="lead">'+selected.length+' saved looks · '+unique.size+' distinct pieces left</p><p>Known spend '+currency(total)+(unknown?' · '+unknown+' variable or unpriced':'')+'</p><p class="sub">Shared pieces count once. Tap a checkmark to mark the item owned across saved looks. Shops with the most matches come first.</p>'+(out?contextHint('store','Open a shop on the Atlas, then mark owned items as you collect them.')+out:'<div class="empty">'+(selected.length?'All saved pieces are marked owned.':'Save an outfit to build a shopping route.')+' '+b('plan','Browse wardrobe','secondary')+'</div>')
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
  rows+='<div class="eyebrow" style="margin-top:15px">'+h(type)+' · from '+h(prev.name)+'</div>'+placeLine(next,prev)
 }
 return '<details id="circuit"><summary>Plan a three-stop outing</summary><div class="chipbar">'+Object.keys(groups).map(k=>b('outing:'+k,k,'chip'+(k===outing?' active':''))).join('')+'</div><p class="sub">From '+h(p.name)+' · '+(total/1000).toFixed(1)+' km in straight lines. Road distances and access vary. Select a leg to see its map.</p>'+rows+b('saveTrip:'+stops.map(x=>x.id).join(','),'Save these stops','secondary full')+'</details>'
}

let atlasCamera=null,atlasCandidates=[];
function atlasBrowser(candidates){
 atlasCandidates=candidates;
 return '<section class="atlas-browser"><div class="atlas-browser-head"><strong>Interactive map</strong><span>'+candidates.length.toLocaleString()+' matching places</span></div><div class="atlas-pan" id="atlasPan" tabindex="0" role="region" aria-label="Interactive game map. Drag to pan; plus and minus zoom. Use arrow keys to move."><div class="atlas-plane"><div class="atlas-pin-layer"></div></div><span class="atlas-north">N ↑</span><div class="atlas-float"><button data-mapzoom="in" aria-label="Zoom in">+</button><button data-mapzoom="out" aria-label="Zoom out">−</button><button data-mapzoom="fit" aria-label="Show the entire map">Fit</button></div><span class="atlas-map-scale"></span></div><p class="sub">Drag or pinch to explore. Tap a numbered group to zoom, or a pin to see the place. Set waypoints manually in GTA VI.</p></section>';
}
function mountAtlasBrowser(){
 const box=$('#atlasPan');if(!box)return;
 const plane=box.querySelector('.atlas-plane'),layer=box.querySelector('.atlas-pin-layer'),scaleText=box.querySelector('.atlas-map-scale');
 const cover=()=>Math.max(box.clientWidth/ATLAS_WIDTH,box.clientHeight/ATLAS_HEIGHT),fit=()=>Math.min(box.clientWidth/ATLAS_WIDTH,box.clientHeight/ATLAS_HEIGHT);
 const first=atlasCandidates.length&&atlasCandidates.length<80?atlasCandidates[Math.floor(atlasCandidates.length/2)]:null;
 let cam=atlasCamera||{x:first?.x??ATLAS_WIDTH/2,y:first?.y??ATLAS_HEIGHT/2,z:first?Math.max(cover(),.65):cover()},dragged=false,pointers=new Map(),last=null;
 const clamp=()=>{const hw=box.clientWidth/(2*cam.z),hh=box.clientHeight/(2*cam.z);cam.x=hw*2>=ATLAS_WIDTH?ATLAS_WIDTH/2:Math.max(hw,Math.min(ATLAS_WIDTH-hw,cam.x));cam.y=hh*2>=ATLAS_HEIGHT?ATLAS_HEIGHT/2:Math.max(hh,Math.min(ATLAS_HEIGHT-hh,cam.y));};
 function draw(){
  if(!box.clientWidth||!box.clientHeight)return;clamp();atlasCamera={...cam};
  const left=box.clientWidth/2-cam.x*cam.z,top=box.clientHeight/2-cam.y*cam.z;
  plane.style.width=ATLAS_WIDTH*cam.z+'px';plane.style.height=ATLAS_HEIGHT*cam.z+'px';plane.style.transform='translate('+left+'px,'+top+'px)';
  const groups=new Map(),cell=cam.z>=1.3?38:52;
  for(const p of atlasCandidates){const x=p.x*cam.z+left,y=p.y*cam.z+top;if(x<-24||x>box.clientWidth+24||y<-24||y>box.clientHeight+24)continue;const key=Math.floor(x/cell)+','+Math.floor(y/cell);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);}
  layer.innerHTML=[...groups.values()].map(g=>{const x=g.reduce((n,p)=>n+p.x,0)/g.length,y=g.reduce((n,p)=>n+p.y,0)/g.length;const pos='style="left:'+100*x/ATLAS_WIDTH+'%;top:'+100*y/ATLAS_HEIGHT+'%"';return g.length>1?'<button class="atlas-cluster" '+pos+' data-cluster="'+x+','+y+'" aria-label="Zoom to '+g.length+' places">'+g.length+'</button>':b('place:'+g[0].id,'•','atlas-dot',pos+' aria-label="'+attr(g[0].address)+'" title="'+attr(g[0].address)+'"')}).join('');
  scaleText.textContent='≈ '+Math.round(80*ATLAS_M_PER_UNIT/cam.z).toLocaleString()+' m';
 }
 function zoom(z,ax=box.clientWidth/2,ay=box.clientHeight/2){const next=Math.max(fit(),Math.min(4,z));cam.x+=(ax-box.clientWidth/2)*(1/cam.z-1/next);cam.y+=(ay-box.clientHeight/2)*(1/cam.z-1/next);cam.z=next;draw();}
 box.addEventListener('click',e=>{if(dragged){e.stopPropagation();e.preventDefault();dragged=false;return}const c=e.target.closest('[data-cluster]'),z=e.target.closest('[data-mapzoom]');if(c){[cam.x,cam.y]=c.dataset.cluster.split(',').map(Number);zoom(cam.z*1.8)}else if(z){const k=z.dataset.mapzoom;if(k==='fit'){cam={x:ATLAS_WIDTH/2,y:ATLAS_HEIGHT/2,z:fit()};draw()}else zoom(cam.z*(k==='in'?1.6:1/1.6))}});
 box.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;dragged=false;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});box.setPointerCapture?.(e.pointerId);last=null;});
 box.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(last){const r=box.getBoundingClientRect();zoom(cam.z*d/last,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);dragged=true}last=d;}else if(Math.abs(e.clientX-prev.x)+Math.abs(e.clientY-prev.y)>0){cam.x-=(e.clientX-prev.x)/cam.z;cam.y-=(e.clientY-prev.y)/cam.z;dragged=true;draw();}});
 for(const ev of ['pointerup','pointercancel'])box.addEventListener(ev,e=>{pointers.delete(e.pointerId);last=null;if(!pointers.size)setTimeout(()=>{dragged=false},80)});
 box.addEventListener('keydown',e=>{const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(move){cam.x+=move[0]*70/cam.z;cam.y+=move[1]*70/cam.z;draw()}else if(e.key==='+'||e.key==='=')zoom(cam.z*1.5);else if(e.key==='-')zoom(cam.z/1.5);else return;e.preventDefault()});
 draw();
}

function atlas(){
 const p=indexPlaces.get(center);
 let candidates=gaz.filter(a=>a!==p&&(district==='All'||a.cats.includes(district))&&(!localOnly||has('saved',a.id))&&placeQuery.toLowerCase().split(/\s+/).every(w=>(a.address+' '+a.tags.join(' ')+' '+a.cats.join(' ')+' '+(norm(a.name)==='wehaveshoes'?'WHS':'')+' '+Object.entries(STORE_ALIASES).filter(([_,names])=>names.some(n=>norm(n)===norm(a.name))).map(([alias])=>alias).join(' ')).toLowerCase().includes(w)));
 if(p)candidates.sort((a,b)=>dist(a,p)-dist(b,p));else candidates.sort((a,b)=>b.cats.length-a.cats.length||a.name.localeCompare(b.name));
 let out='<div class="eyebrow">Leonida atlas · '+gaz.length.toLocaleString()+' places</div>';
 if(p){
  const associated=allRoutes.filter(r=>D.questMaps[r.id]?.some(m=>m.id===p.id));
  const outfits=D.fits.filter(f=>f.items.some(i=>i[2].split(', ').some(s=>storeLocations(s).some(q=>q.id===p.id))));
  out+=(mapReturn?b('returnPlace','← '+h(mapReturn.label),'back'):'')+b('clearPlace','← All locations','back')+'<div class="detail-top"><h1 class="headline">'+h(p.name)+'</h1>'+bookmark(p.id)+'</div><p>'+h(p.area)+'</p>'+miniMap(p,scale,candidates)+'<div class="atlas-controls">'+b('zoomOut','−','smallbtn','aria-label="Zoom out" '+(scale==='fit'?'disabled':''))+b('wide',scale==='fit'?'Center pin':'Overview','textbtn','aria-pressed="'+(scale==='fit')+'"')+b('zoomIn','+','smallbtn','aria-label="Zoom in" '+(scale===4?'disabled':''))+'</div>'+mapCredit;
  if(placeStatus(p))out+='<p class="notice">'+h(placeStatus(p))+'. Community map status; in-game access may vary.</p>';
  out+=b('sessionFrom:'+p.id,'Plan a session from here →','primary full');out+=contextHint('atlas','Use + / − to zoom. Overview shows where this pin sits on the full game map. Tap nearby numbered pins to move around.');out+=circuit(p);if(associated.length)out+=section('Guides using this pin')+associated.map(routeCard).join('');
  if(outfits.length)out+=section('Looks listing this store')+'<div class="wardrobe-grid">'+outfits.slice(0,4).map(fitCard).join('')+'</div>';
  out+=section('Around this pin')+'<p class="sub">Straight-line estimates from '+h(p.name)+'. Select any place to recenter.</p>'
 }else out+=(mapReturn?b('returnPlace','← '+h(mapReturn.label),'back'):'')+'<h1 class="title">Find a place.</h1><p class="sub">Explore the map or search for a location. Tap a pin to see nearby activities and start a session from there.</p>';
 if(!p)out+=atlasBrowser(candidates);out+='<div class="search"><input id="placeSearch" type="search" placeholder="Street, town or venue" value="'+h(placeQuery)+'" aria-label="Search atlas">'+b('savedOnly',localOnly?'Saved ✓':'Saved','smallbtn')+'</div><div class="chipbar">'+['All','Activities','Interiors','Style','Motoring','Nightlife','Outdoors','Food','Shops','Sights'].map(t=>b('category:'+t,t,'chip'+(district===t?' active':''))).join('')+'</div><div class="sub">'+candidates.length+' locations</div>'+candidates.slice(0,atlasPage).map(a=>placeLine(a,p)).join('');
 if(!candidates.length)out+='<div class="empty">No map pins match. '+b('resetAtlas','Clear filters','secondary')+'</div>';return out+(candidates.length>atlasPage?b('morePlaces','Show more','secondary full'):'')+mapCredit
}
document.addEventListener('input',e=>{if(e.target.id!=='placeSearch')return;placeQuery=e.target.value;atlasCamera=null;atlasPage=24;const pos=e.target.selectionStart;render(true);const input=$('#placeSearch');input.focus({preventScroll:true});input.setSelectionRange(pos,pos)});


// First Ride state is intentionally independent of progress, backups, and app version.
const FIRST_RIDE_KEY='backseat-first-ride-v1';
const sectionIntroductions=[
 {tab:'Explore',text:'Plan a play session or browse guided outings and quick discoveries.',tone:'#264643',ink:'#b5e2d4'},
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
 {id:'explore',title:'Explore',icon:'Explore',teaser:'Find something worth doing',tone:'#264643',ink:'#b5e2d4',steps:['Start with Play Session for a time-budgeted itinerary, or browse Guided, Quick discoveries and Reference leads. Search across the catalogue.','Open Filters to narrow the catalogue. Play Session has its own time, place, character and interest choices, with estimated travel.','Open a guided route. Save it for later, mark it discovered when you finish, or hide recommendations you do not want.'],example:'Try Supernatural with a 30-minute limit and Night to browse encounters that fit those conditions.',target:'Explore',action:'Open Explore'},
 {id:'ride',title:'Ride Mode',icon:'Cinema & cars',teaser:'Follow an encounter while you play',tone:'#403e4c',ink:'#d2cef6',steps:['Open an experience and inspect Map & waypoints. Numbered stops can be selected; area-only pins are not exact targets. Place the waypoint yourself in GTA VI.','Select Start Ride for one instruction at a time. Tap Done · next when you complete it.','Open Reveal payoff / puzzle answer only if you want the result. The app cannot detect your game progress or location.'],example:'Use All steps to see the full set of directions or return to Ride Mode when you are ready to continue.',target:'Explore',action:'Find a guided route'},
 {id:'atlas',title:'Atlas',icon:'Atlas',teaser:'Find places, shops and nearby stops',tone:'#2b4652',ink:'#b8ddec',steps:['Search for a venue, town or street, or narrow the directory using a category. Select a location to open its map.','The orange pin identifies the selected place. Tap a pale numbered nearby pin or a location in the list to recenter. Use +, − and Overview to change the map view.','Open Plan a three-stop outing to find nearby stops by activity. Save the stops to keep them for later.'],example:'Choose a shop in Wardrobe or a route landmark to open Atlas at that location. Distances are straight-line game-world estimates. Unmapped stores and uncertain places are labelled.',target:'Atlas',action:'Open Atlas'},
 {id:'wardrobe',title:'Wardrobe',icon:'Wardrobe',teaser:'Recreate an outfit piece by piece',tone:'#473b3b',ink:'#f5b9b3',steps:['Filter looks by protagonist, style and image availability. Screenshots and video previews are identified separately.','Open an outfit to view its tagged pieces, known prices and source-listed shops. Expand the Map information to see mapped branches and any missing locations.','Mark pieces you own and save the look. You can add a personal screenshot, stored locally on this device.'],example:'Switch to All outfits to include outfits whose reference image is missing. Known prices and availability may differ in the game.',target:'Wardrobe',action:'Browse outfits'},
 {id:'store',title:'Store run',icon:'Odd jobs',teaser:'Combine outfits into one shopping list',tone:'#483d31',ink:'#f7bd87',steps:['Save the outfits you want from Wardrobe. Open Store run · combine saved looks.','Backseat groups distinct unowned pieces by the shops listed in the recipe, so shared pieces are counted once.','Use mapped shop links to find a branch and mark items owned as you buy them. Alternate branch stock is unverified.'],example:'Save two looks that both use the same shoes. Their shoes appear once in the combined list.',target:'Store run',action:'Open Store run'},
 {id:'scenes',title:'Scenes',icon:'Scenes',teaser:'Plan a more cinematic session',tone:'#403950',ink:'#d4c6f0',steps:['Choose an outing by time of day or mood. Open the scene to see its look and suggested vehicle.','Use Shop the look if you need the clothing pieces, then tap a numbered stop on the outing map to open its guide.','Follow the soundtrack suggestion if you like. Music playback and in-game actions remain under your control.'],example:'Choose a scene when you want a complete outing with a look and itinerary instead of browsing individual encounters.',target:'Scenes',action:'Open Scenes'},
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
 if(target==='Atlas'){center=null;placeQuery='';district='All';localOnly=false;atlasPage=24;scale=1}
 planMode=false;mapReturn=null;setTab(target);
}

function render(keep=false){
 const y=window.scrollY;let out;
 if(view==='session')out=sessionScreen();
 else if(view==='guide')out=glovebox();
 else if(view==='settings')out=settings();
 else if(view==='detail'){const x=byId[detail];out=x?.items?fitDetail(x):x?.stops?sceneDetail(x):x?detailRoute(x):explore()}
 else out=tab==='Atlas'?atlas():tab==='Wardrobe'&&planMode?shopping():tab==='Explore'?explore():tab==='Wardrobe'?wardrobe():tab==='Scenes'?scenes():saved();
 MAIN.innerHTML=firstRideInvite()+out;mountAtlasBrowser();
 $('.header-guide')?.setAttribute('aria-current',view==='guide'?'page':'false');
 $('#nav').innerHTML=['Explore','Atlas','Wardrobe','Scenes','Saved'].map(t=>b('tab:'+t,svg(t)+'<span>'+t+'</span>',t===tab&&view!=='guide'?'active':'','aria-current="'+(t===tab&&view!=='guide'?'page':'false')+'"')).join('');
 MAIN.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{const p=img.closest('.photo,.map-image');if(p){p.classList.add('failed');p.querySelector('.map-failure')?.classList.add('show');if(p.classList.contains('map-image'))img.style.display='none'}}));
 if(keep)window.scrollTo(0,y);else window.scrollTo(0,0);
}
function openId(id,ride=false){clearTimeout(searchTimer);if(!byId[id])return; if(view==='session')sessionDetailReturn=true;else if(view==='list')restoreScroll=window.scrollY; else if(view==='detail'&&detail!==id)historyStack.push({detail,modeRide});priorTab=tab;view='detail';detail=id;modeRide=ride;if(byId[id].steps&&!has('seen',id)){state.seen.push(id);save()}render();}
let historyStack=[],sessionDetailReturn=false;
function goBack(){if(view==='guide'){closeGuide();return}if(view==='settings'&&guideSettingsReturn){guideSettingsReturn=false;view='guide';render();$('#guideHeading')?.focus({preventScroll:true});return}if(view==='detail'&&historyStack.length){const old=historyStack.pop();detail=old.detail;modeRide=old.modeRide;render();return}if(view==='detail'&&(sessionDetailReturn||activeSessionStop()?.id===detail)){sessionDetailReturn=false;openSession();return}view='list';modeRide=false;detail=null;historyStack=[];render();window.scrollTo(0,restoreScroll)}
function setTab(t){sessionDetailReturn=false;clearTimeout(searchTimer);if(!['Explore','Atlas','Wardrobe','Scenes','Saved'].includes(t))return;guideOrigin=null;guideSettingsReturn=false;tab=t;view='list';detail=null;modeRide=false;historyStack=[];restoreScroll=0;listLimit=24;showFilters=false;render()}
function changePref(k,v){if(k==="mode"){state.prefs.theme="All"}state.prefs[k]=v;rotation=0;listLimit=24;save();render(true)}
function exportBackup(){const file=new Blob([JSON.stringify({version:3,...state},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='Backseat-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);toast('Progress exported')}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-act]');if(!btn)return;
 const [cmd,id,extra]=btn.dataset.act.split(':');
 switch(cmd){
 case 'sessionOpen':openSession();break;
 case 'sessionClose':setTab('Explore');break;
 case 'sessionTime':updateSessionPref('minutes',Number(id));break;
 case 'sessionGenerate':sessionDraft=buildSession(sessionConfig);render(true);requestAnimationFrame(()=>$('.session-preview')?.scrollIntoView({block:'start'}));break;
 case 'sessionStart':if(sessionDraft?.length){state.session={config:{...sessionConfig},stops:sessionDraft.map(x=>({...x}))};sessionDraft=null;save();openSession()}break;
 case 'sessionNew':if(!activeSessionStop()||confirm('End this itinerary? Completed discoveries and ride progress will stay saved.')){if(state.session&&state.active===activeSessionStop()?.id)state.active=null;sessionConfig=state.session?.config||sessionConfig;state.session=null;sessionDraft=null;save();openSession()}break;
 case 'sessionRide':sessionRide();break;
 case 'sessionFinish':finishSessionStop('done');break;
 case 'sessionSkip':finishSessionStop('skipped');break;
 case 'sessionSwap':swapSessionStop();break;
 case 'sessionChooseMap':setTab('Atlas');break;
 case 'sessionClearPin':updateSessionPref('start','');break;
 case 'sessionFrom':if(activeSessionStop()){toast('End or finish the current session before planning another.');openSession();break}state.session=null;save();sessionConfig=sanitizeSessionConfig({...sessionConfig,start:id,region:'All'});sessionDraft=null;openSession();break;
 case 'sessionPin':{const st=(state.session?.stops||sessionDraft||[])[Number(id)];if(st){const p=byId[st.id];if(p)openId(p.id)}break}
 case 'intro':if(id==='open'){openFirstRide();}else if(id==='next'){moveFirstRide(2)}else if(id==='previous'){moveFirstRide(1)}else if(id==='dismiss'||id==='skip'){finishFirstRide('skipped')}break;
 case 'introTab':if(sectionIntroductions.some(x=>x.tab===id))finishFirstRide('complete',id);break;
 case 'tab':mapReturn=null;planMode=false;setTab(id);break;
 case 'outing':outing=id;render(true);$('#circuit').open=true;break;
 case 'saveTrip':state.saved=[...new Set([...state.saved,...id.split(',')])];save();toast('Stops saved in order');break;
 case 'plan':planMode=!planMode;render();break;
 case 'buyset':state.bought=[...new Set([...state.bought,...id.split(',')])];save();render(true);toast('Added to wardrobe');break;
 case 'category':atlasCamera=null;district=id;atlasPage=24;render(true);break;
 case 'savedOnly':localOnly=!localOnly;render(true);break;
 case 'morePlaces':atlasPage+=24;render(true);break;
 case 'zoomIn':scale=scale==='fit'?1:Math.min(4,scale*2);render(true);break;
 case 'zoomOut':scale=scale==='fit'?'fit':scale<=.25?'fit':scale/2;render(true);break;
 case 'wide':scale=scale==='fit'?1:'fit';render(true);break;
 case 'returnPlace':{const origin=mapReturn;if(!origin)break;mapReturn=null;tab=origin.tab;view=origin.view;detail=origin.detail;modeRide=origin.modeRide;planMode=origin.planMode;restoreScroll=origin.restoreScroll;historyStack=origin.historyStack;sessionDetailReturn=origin.sessionDetailReturn||false;render();window.scrollTo(0,origin.scroll);break}
 case 'place':if(tab!=='Atlas'){mapReturn={tab,view,detail,modeRide,planMode,restoreScroll,historyStack:[...historyStack],sessionDetailReturn,scroll:window.scrollY,label:tab==='Wardrobe'?(planMode?'Store run':'Wardrobe'):view==='detail'?'Previous guide':tab};}
 // fall through: open a selected Atlas location or return to the location directory.
 case 'clearPlace':atlasCamera=null;center=id||null;scale=1;placeQuery='';district='All';atlasPage=24;localOnly=false;setTab('Atlas');break;
 case 'guide':openGuide();break;
 case 'guideBack':closeGuide();break;
 case 'guideJump':jumpFromGuide(id);break;
 case 'settings':if(view==='guide')guideSettingsReturn=true;view='settings';render();break;
 case 'back':goBack();break;
 case 'open':openId(id);break;
 case 'resume':openId(id,true);break;
 case 'ride':state.active=id;save();modeRide=true;render(true);requestAnimationFrame(()=>$('.ride-mode')?.scrollIntoView({block:'center'}));break;
 case 'rideOff':modeRide=false;render(true);break;
 case 'save':toggle('saved',id);btn.classList.toggle('on',has('saved',id));btn.setAttribute('aria-pressed',String(has('saved',id)));btn.setAttribute('aria-label',has('saved',id)?'Remove from saved':'Save');toast(has('saved',id)?'Saved':'Removed from saved');if(tab==='Saved'&&view==='list')render(true);break;
 case 'like':toggle('liked',id);render(true);toast(has('liked',id)?'Recommendations updated':'Preference removed');break;
 case 'hide':toggle('hidden',id);render(true);toast(has('hidden',id)?'Hidden from recommendations':'Restored');break;
 case 'complete':toggle('done',id);if(has('done',id)&&state.active===id){state.active=null;save()}modeRide=false;render(true);toast(has('done',id)?'Discovered · nice detour':'Discovery undone');break;
 case 'step':markSteps(id,Number(extra));render(true);if(modeRide)requestAnimationFrame(()=>$('.ride-mode')?.scrollIntoView({block:'center'}));break;
 case 'bought':toggle('bought',id);render(true);break;
 case 'pref':changePref(id,extra);break;
 case 'filters':showFilters=!showFilters;render(true);break;
 case 'shuffle':rotation++;render(true);break;
 case 'more':listLimit+=24;render(true);break;
 case 'catalog':catalogScope=id;Object.assign(state.prefs,{mode:'All',theme:'All',minutes:'All',clock:'All',party:'All',region:'All'});rotation=0;listLimit=24;save();render(true);break;
 case 'references':catalogScope=catalogScope==='Reference leads'?'All':'Reference leads';rotation=0;listLimit=24;render();break;
 case 'exclude':state.prefs.exclude=!state.prefs.exclude;save();render(true);break;
 case 'resetExplore':catalogScope='All';Object.assign(state.prefs,{mode:'All',theme:'All',minutes:'All',clock:'All',party:'All',region:'All',exclude:true});query.Explore='';rotation=0;save();render(true);break;
 case 'resetFits':Object.assign(state.prefs,{who:'All',style:'All',budget:'All',photos:'Screenshots'});query.Wardrobe='';sortFits='Curated';save();render(true);break;
 case 'shelf':shelf=id;render(true);break;
 case 'hint':dismissHint(id);render(true);break;
 case 'routeLocate':$('#routeMap')?.scrollIntoView({block:'start',behavior:'smooth'});break;
 case 'routeStop':setRouteStop(id);break;
 case 'routeZoom':routeZoom(id);break;
 case 'sceneStop':{const sc=byId[detail],stops=sc?.stops.map(id=>byId[id]).filter(x=>D.questMaps[x.id]?.length)||[];if(stops[Number(id)])openId(stops[Number(id)].id);break}
 case 'resetAtlas':district='All';placeQuery='';localOnly=false;atlasPage=24;render(true);break;
 case 'mapZoom':{let map=$('.map-image');if(map){map.classList.toggle('zoom');btn.textContent=map.classList.contains('zoom')?'Fit':'Zoom';if(map.classList.contains('zoom')){const m=byId[detail]?.map;if(m){map.scrollLeft=map.scrollWidth*m[0]/100-map.clientWidth/2;map.scrollTop=map.scrollHeight*m[1]/100-map.clientHeight/2}}}break}
 case 'export':exportBackup();break;
 case 'import':$('#backup').click();break;
 case 'personal':uploadTarget=id;$('#personalPhoto').click();break;
 case 'removePhoto':delete persistedPhotos[id];try{localStorage.setItem('backseat3-personal-photos',JSON.stringify(persistedPhotos))}catch{}render(true);break;
 }
});
document.addEventListener('change',e=>{let el=e.target;if(el.dataset.pref)changePref(el.dataset.pref,el.value);if(el.id==='remote'){state.remote=el.checked;save();render(true)}if(el.id==='sortFits'){sortFits=el.value;render(true)}});
let searchTimer;document.addEventListener('input',e=>{if(e.target.id!=='search')return;const input=e.target;query[tab]=input.value;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{const caret=input.selectionStart;rotation=0;listLimit=24;render(true);const next=$('#search');if(next){next.focus({preventScroll:true});try{next.setSelectionRange(caret,caret)}catch{}}},180)});
$('#backup').addEventListener('change',async e=>{try{const incoming=JSON.parse(await e.target.files[0].text());if(!incoming||!Array.isArray(incoming.saved)||!Array.isArray(incoming.done))throw Error('format');if(!confirm('Replace your current Backseat progress with this backup?'))return;state=cleanState(incoming);save();render(true);toast('Backup imported')}catch{toast('Invalid backup file')}finally{e.target.value=''}});
$('#personalPhoto').addEventListener('change',e=>{const file=e.target.files[0],id=uploadTarget;e.target.value='';if(!file||!byId[id]?.items)return;const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const can=document.createElement('canvas'),scale=Math.min(1,1000/Math.max(img.width,img.height));can.width=Math.max(1,Math.round(img.width*scale));can.height=Math.max(1,Math.round(img.height*scale));can.getContext('2d').drawImage(img,0,0,can.width,can.height);URL.revokeObjectURL(url);const prior=persistedPhotos[id];persistedPhotos[id]=can.toDataURL('image/jpeg',.78);try{localStorage.setItem('backseat3-personal-photos',JSON.stringify(persistedPhotos));toast('Screenshot stored locally')}catch{if(prior)persistedPhotos[id]=prior;else delete persistedPhotos[id];toast('Storage full; photo was not saved')}render(true)};img.onerror=()=>{URL.revokeObjectURL(url);toast('Could not read that image')};img.src=url});
render();
initializeFirstRide();
if('serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:'&&document.querySelector('link[rel="manifest"]')){
 const hadController=Boolean(navigator.serviceWorker.controller);
 if(hadController)navigator.serviceWorker.addEventListener('controllerchange',()=>toast('Update ready. Reopen or reload when convenient.'));
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
}

