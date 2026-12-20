// Persisted-state schema: defaults, preference sanitising and migration of saved progress.
import {cleanLoot,cleanHot,emptyLoot} from './score.js';
export function createStateModel({D,byId,cleanSession}){
 function prefs19(s){
  const ids=a=>Array.isArray(a)?[...new Set(a.filter(id=>typeof id==='string'&&Object.hasOwn(byId,id)))]:[];
  return {recent:ids(s?.recent).slice(0,16),lists:(Array.isArray(s?.lists)?s.lists:[]).filter(l=>typeof l?.name==='string').map(l=>({name:l.name.slice(0,48),ids:ids(l.ids)})),base:D.places.some(p=>p[0]===s?.base)?s.base:'',period:['Day','Night'].includes(s?.period)?s.period:'Flexible',level:['Discover','Guide','Reveal'].includes(s?.level)?s.level:'Guide',large:!!s?.large,quiet:!!s?.quiet,contrast:!!s?.contrast}
 }
 const defaults={...prefs19(null),saved:[],done:[],hidden:[],notes:{},loot:emptyLoot(),hot:{looks:[],rides:[]},bought:[],liked:[],seen:[],steps:{},active:null,session:null,remote:true,prefs:{mode:'All',theme:'All',minutes:'All',clock:'All',party:'All',region:'All',who:'All',style:'All',budget:'All',photos:'All recipes',exclude:true}};
 function cleanState(s){
  const result={...structuredClone(defaults),...prefs19(s)};
  for(const k of ['saved','done','hidden','liked','seen']) if(Array.isArray(s?.[k])) result[k]=[...new Set(s[k].filter(id=>byId[id]))];
  if(Array.isArray(s?.bought)) result.bought=[...new Set(s.bought.filter(v=>typeof v==='string'&&/^f\d+-\d+$/.test(v)))];
  if(s?.steps&&typeof s.steps==='object') for(const [id,val] of Object.entries(s.steps)){if(byId[id]?.steps&&Array.isArray(val))result.steps[id]=[...new Set(val.filter(n=>Number.isInteger(n)&&n>=0&&n<byId[id].steps.length))];}
  if(s?.notes&&typeof s.notes==='object'&&!Array.isArray(s.notes)){
   const placeIds=new Set(D.places.map(p=>p[0]));let n=0;
   for(const [id,text] of Object.entries(s.notes)){if(n>=300)break;const clean=typeof text==='string'?text.replace(/\s+/g,' ').trim().slice(0,280):'';if(clean&&(byId[id]||placeIds.has(id))){result.notes[id]=clean;n++}}
  }
  result.loot=cleanLoot(s?.loot);result.hot=cleanHot(s?.hot,new Set(D.fits.map(f=>f.id)));
  result.session=cleanSession(s?.session);
  if(byId[s?.active]?.steps)result.active=s.active;
  if(typeof s?.remote==='boolean')result.remote=s.remote;
  if(s?.prefs&&typeof s.prefs==='object')for(const k of Object.keys(defaults.prefs)){if(typeof s.prefs[k]===typeof defaults.prefs[k])result.prefs[k]=s.prefs[k]}
  return result;
 }
 return {defaults,cleanState,prefs19};
}
