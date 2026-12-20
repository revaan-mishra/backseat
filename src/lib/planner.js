// Play Session planning. Deterministic and local: no console or live traffic access.
import {dist} from './geo.js';
export function createPlanner({D,byId,indexPlaces,placeStatus,state:S}){
 const has=(k,id)=>S()[k].includes(id);
 function rank(x){let s=0;const first=D.collections.featured;s+=first.includes(x.id)?(first.length-first.indexOf(x.id))*1.5:0;s+=x.sources?.length>1?1:0;s-=x.reference?12:x.poi?3:0;s+=x.verification?.status==='verified'?4:x.verification?.status==='agreed'?2:x.verification?.status==='unconfirmed'?-3:0;s+=D.questMaps[x.id]?.[0]?.kind==='point'?18:D.questMaps[x.id]?.[0]?.kind==='landmark'?8:-18;s+=has('saved',x.id)?5:0;s+=S().liked.filter(id=>byId[id]?.theme===x.theme).length*3;s-=has('seen',x.id)?5:0;s+= x.id.charCodeAt(0)%5/10;return s;}
 function sanitizeSessionConfig(v={}){
  const allowed=['All',...new Set([...D.routes,...D.pois].map(r=>r.region))];
  return {second:typeof v.second==='string'?v.second:'',start:D.places.some(p=>p[0]===v.start)?v.start:'',region:allowed.includes(v.region)?v.region:'All',minutes:[15,30,45,60,90].includes(Number(v.minutes))?Number(v.minutes):30,mood:['All','Side stories','Supernatural','Hidden places','Slow living','Cinema & cars','Music','Odd jobs','Quick stops','Easter eggs','Activities','Sightseeing','Underwater','Flamingos','Wildlife','Together','Locals','Chance encounters','Interiors','Gear','Rare rides','Photography'].includes(v.mood)?v.mood:'All',clock:['Flexible','Day','Night'].includes(v.clock)?v.clock:'Flexible',party:['Either','Solo','Jason','Lucia','Duo'].includes(v.party)?v.party:'Either'};
 }
 function cleanSession(v){
  if(!v||!Array.isArray(v.stops))return null;
  const config=sanitizeSessionConfig(v.config),seen=new Set(),stops=[];
  for(const stop of v.stops.slice(0,3)){if((!byId[stop?.id]?.steps&&!byId[stop?.id]?.poi)||byId[stop.id].reference||!D.questMaps[stop.id]?.length||seen.has(stop.id))continue;seen.add(stop.id);stops.push({id:stop.id,travel:Math.min(90,Math.max(0,Number(stop.travel)||0)),status:['done','skipped'].includes(stop.status)?stop.status:'pending'});}
  const startedAt=Number.isFinite(v.startedAt)&&v.startedAt>0&&v.startedAt<=Date.now()+60000?Math.floor(v.startedAt):0;
  return stops.length?{config,stops,...(startedAt?{startedAt}:{})}:null;
 }
 function sessionClockMatches(r,c){
  if(c.clock==='Flexible')return true;
  const t=r.clock.toLowerCase(),required=!/suggested|recommended|useful/.test(t)&&!/^any\b/.test(t);
  if(/dawn\/dusk|final ritual|reactor/.test(t))return false;
  const night=/night|midnight|after 02|01:|00:|22:|21:|19:|club|dive/.test(t),day=/day|sunset|12:00/.test(t);
  return !required||(c.clock==='Day'?!night:!day||night);
 }
 function sessionEligible(r,c){
  if(r.conditional)return false;
  if(c.second)return sessionEligible(r,{...c,second:''})||sessionEligible(r,{...c,mood:c.second,second:''});
  const first=D.questMaps[r.id]?.[0],p=first&&indexPlaces.get(first.id);
  if(!p||first.conflict||!['point','landmark'].includes(first.kind)||placeStatus(p)||has('done',r.id)||has('hidden',r.id)||r.reference)return false;
  if(/return days later|final ritual|several days|multi.day/i.test(r.clock)||r.sessionExcluded)return false;
  if(c.region!=='All'&&!c.start&&r.region!==c.region)return false;
  if(r.category==='Flamingos'&&c.mood!=='Flamingos')return false;
  if(r.category==='Underwater'&&c.mood!=='Underwater')return false;
  if(c.mood!=='All'&&(c.mood==='Side stories'?r.mode!=='Side stories':c.mood==='Quick stops'?!r.poi:['Easter eggs','Activities','Sightseeing','Underwater','Flamingos','Wildlife','Together','Locals','Chance encounters','Interiors','Gear','Rare rides','Photography'].includes(c.mood)?(c.mood==='Photography'?!r.photoTip:r.category!==c.mood):r.theme!==c.mood))return false;
  const allowed={Either:['Either','Solo','Jason','Lucia','Duo'],Solo:['Either','Solo','Jason','Lucia'],Jason:['Either','Solo','Jason'],Lucia:['Either','Solo','Lucia'],Duo:['Either','Duo']};
  return allowed[c.party].includes(r.party)&&sessionClockMatches(r,c);
 }
 function sessionPoint(r){return indexPlaces.get(D.questMaps[r.id]?.[0]?.id)}
 function sessionTravel(a,b){if(!a)return 5;return Math.max(3,Math.ceil(2+dist(a,b)/1000*2.5));}
 function buildSession(c,exclude=[],startOverride=null,budget=c.minutes,maxStops=3,strategy=0){
  const pool=[...D.routes,...D.pois].filter(r=>sessionEligible(r,c)&&!exclude.includes(r.id));
  const stops=[];let previous=startOverride||indexPlaces.get(c.start),region=c.region,left=budget;
  while(stops.length<maxStops){
   const candidates=pool.filter(r=>!stops.some(s=>s.id===r.id)).map(r=>({r,travel:sessionTravel(previous,sessionPoint(r))})).filter(({r,travel})=>r.minutes+travel<=left&&(!previous||dist(previous,sessionPoint(r))<=8000)&&(!stops.length||previous||r.region===region));
   // Real guides always win; quick stops only fill a gap no guide can (short budgets, sparse areas).
   const possible=candidates.some(x=>!x.r.poi)?candidates.filter(x=>!x.r.poi):candidates;
   possible.sort((a,b)=>strategy===1?(a.travel-b.travel||a.r.minutes-b.r.minutes||rank(b.r)-rank(a.r)):strategy===2?(Number(has('seen',a.r.id))-Number(has('seen',b.r.id))||b.r.minutes-a.r.minutes||a.travel-b.travel):(rank(b.r)-rank(a.r))*.55+(a.travel-b.travel)*2+(a.r.minutes-b.r.minutes)*.05);
   if(!possible.length)break;
   const {r,travel}=possible[0];stops.push({id:r.id,travel,status:'pending'});left-=r.minutes+travel;previous=sessionPoint(r);region=r.region;
  }
  return stops;
 }
 function sessionTotal(stops){return stops.filter(t=>t.status!=='skipped').reduce((n,s)=>n+(byId[s.id]?.minutes||0)+s.travel,0)}
 function replan(s){
  const i=s.stops.findIndex(t=>t.status==='pending');if(i<0)return;
  const before=s.stops.slice(0,i),prior=before.filter(t=>t.status==='done'),point=prior.length?sessionPoint(byId[prior.at(-1).id]):indexPlaces.get(s.config.start);
  const budget=s.config.minutes-sessionTotal(prior),remaining=buildSession(s.config,before.map(t=>t.id),point,budget,3-i);
  s.stops=[...before,...remaining]
 }
 return {rank,sanitizeSessionConfig,cleanSession,sessionClockMatches,sessionEligible,sessionPoint,sessionTravel,buildSession,sessionTotal,replan};
}
