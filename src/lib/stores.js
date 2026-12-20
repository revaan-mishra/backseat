// Resolves outfit-recipe store names to mapped places. Never invents a branch.
import {norm} from './text.js';
export function createStoreResolver({gaz,placeStatus}){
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
 return {STORE_ALIASES,resolveStore,storeLocations};
}
