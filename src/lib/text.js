import {SYNONYMS} from './synonyms.js';
// Text normalisation shared by every search in the app.
export const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function searchText(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
export function searchTerms(value){return searchText(value).split(/\s+/).filter(Boolean)}

// True when two words differ by at most one insertion, deletion, substitution or adjacent swap.
export function withinOneEdit(a,b){
 if(a===b)return true;const la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return false;
 let i=0;while(i<la&&i<lb&&a[i]===b[i])i++;
 if(la===lb){if(a.slice(i+1)===b.slice(i+1))return true;return a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)}
 return la>lb?a.slice(i+1)===b.slice(i):b.slice(i+1)===a.slice(i);
}
// A term matches if it is in the text, a nickname for it is, or (only when asked, for words of 5+ letters) a word is one typo away.
export function termHit(hay,t,fuzzy=false){
 if(hay.includes(t))return true;
 for(const s of SYNONYMS[t]||[])if(hay.includes(s))return true;
 if(fuzzy&&t.length>=5){for(const w of hay.split(' '))if(Math.abs(w.length-t.length)<=1&&withinOneEdit(w,t))return true}
 return false;
}
export const matchAll=(hay,terms,fuzzy=false)=>terms.every(t=>termHit(hay,t,fuzzy));
