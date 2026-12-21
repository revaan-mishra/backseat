import {describe,it,expect} from 'vitest';
import {choose,weightOf,whyPicked,pushRecent,RECENT_LIMIT} from '../../src/lib/pick.js';

const mk=(id,theme,extra={})=>({id,theme,region:'R'+id,...extra});
const pool=[mk('a','Music'),mk('b','Hidden places'),mk('c','Odd jobs'),mk('d','Supernatural'),mk('e','Slow living')];

describe('pick for you',()=>{
 it('never returns a recent suggestion while others remain',()=>{
  for(let i=0;i<50;i++)expect(['d','e']).toContain(choose(pool,{recent:['a','b','c']}).id);
 });
 it('falls back when everything is recent',()=>{
  expect(choose(pool,{recent:pool.map(p=>p.id)})).toBeTruthy();
  expect(choose([],{})).toBeNull();
 });
 it('favours themes you have not done',()=>{
  const all=[mk('x','Music'),mk('y','Music'),mk('z','Odd jobs')];
  const ctx={done:['x','y'],allItems:all};
  expect(weightOf(all[2],ctx)).toBeGreaterThan(weightOf(all[0],ctx));
 });
 it('favours nearby, verified guides and downweights map stops and recently shown themes',()=>{
  const base=mk('n','Music');
  expect(weightOf(base,{near:()=>500})).toBeGreaterThan(weightOf(base,{near:()=>9000}));
  expect(weightOf({...base,verification:{status:'verified'}},{})).toBeGreaterThan(weightOf(base,{}));
  expect(weightOf({...base,poi:true},{})).toBeLessThan(weightOf(base,{}));
  expect(weightOf(base,{last:[mk('q','Music')]})).toBeLessThan(weightOf(base,{last:[mk('q','Odd jobs')]}));
 });
 it('gives variety over many picks, not the same few',()=>{
  const big=Array.from({length:40},(_,i)=>mk('i'+i,['Music','Hidden places','Odd jobs','Supernatural'][i%4]));
  const seen=new Set();let recent=[],last=[];
  for(let i=0;i<30;i++){const p=choose(big,{recent,last,allItems:big,done:[]});seen.add(p.id);recent=pushRecent(recent,p.id);last=[...last,p].slice(-3)}
  expect(seen.size).toBe(30);
 });
 it('explains the pick and caps history',()=>{
  expect(whyPicked(mk('a','Music'),{near:()=>800,allItems:[],done:[]})).toMatch(/800 m/);
  expect(whyPicked(mk('a','Music'),{allItems:[],done:[]})).toMatch(/yet/);
  let r=[];for(let i=0;i<RECENT_LIMIT+10;i++)r=pushRecent(r,'x'+i);
  expect(r.length).toBe(RECENT_LIMIT);
 });
});
