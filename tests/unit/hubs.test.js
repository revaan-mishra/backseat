import {describe,it,expect} from 'vitest';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {HUBS,hubItems,hubOf,hubOverview,isCar,splitTitle,carKind,sortAZ,letterOf,hubProgress,ringDash} from '../../src/lib/hubs.js';

if(!fs.existsSync('src/generated/catalogue.json'))execFileSync('node',['scripts/build-content.mjs'],{stdio:'ignore'});
const D=createRequire(import.meta.url)('../../src/generated/catalogue.json');
const all=[...D.routes,...D.references];

describe('library hubs',()=>{
 it('puts every car-hunt guide in Cars and keeps outfits, weapons and cards out',()=>{
  const cars=hubItems(HUBS[0],all);
  for(const x of all.filter(x=>x.kind==='Car hunt'&&x.category!=='Flamingos'))expect(cars).toContain(x);
  expect(cars.some(x=>x.category==='Flamingos'||x.kind==='Outfit unlock'||x.kind==='Weapon find')).toBe(false);
  expect(cars.length).toBeGreaterThan(40);
 });
 it('assigns every item to exactly one hub, so hub counts add up to the catalogue',()=>{
  const total=HUBS.reduce((n,h)=>n+hubItems(h,all).length,0);
  expect(total).toBe(all.length);
  for(const h of HUBS.filter(h=>h.id!=='Cars'))expect(hubItems(h,all).some(isCar)).toBe(false);
  expect(hubOf({title:'x'}).id).toBe('More');
 });
 it('overview matches the hubs and counts done items once',()=>{
  const o=hubOverview(all,[all[0].id,all[0].id,'ghost']);
  expect(o.all.total).toBe(all.length);expect(o.all.done).toBe(1);
  expect(o.rows.reduce((n,r)=>n+r.total,0)).toBe(all.length);
 });
 it('has explicit names for odd car entries',()=>{
  expect(splitTitle('Brian’s Penumbra FF')).toEqual({livery:'Brian’s',model:'Penumbra FF'});
  expect(carKind({title:'Jurassic tour car'})).toBe('Movie & TV');
 });
 it('splits livery from model and falls back to the whole title',()=>{
  expect(splitTitle('Gold Rope Infernus')).toEqual({livery:'Gold Rope',model:'Infernus'});
  expect(splitTitle('Oubliette Coquette in a La Perle container')).toEqual({livery:'Oubliette',model:'Coquette'});
  expect(splitTitle('The Volatus inside the airport hangar')).toEqual({livery:'',model:'Volatus'});
  expect(splitTitle('Trainyard hot rod')).toEqual({livery:'',model:'Trainyard hot rod'});
  expect(splitTitle('')).toEqual({livery:'',model:''});
 });
 it('sorts A to Z by model and gives each item a letter',()=>{
  const sorted=sortAZ([{title:'Gold Rope Infernus'},{title:'Drifter Elegy'},{title:'Pixel Elegy'}]);
  expect(sorted.map(x=>x.title)).toEqual(['Drifter Elegy','Pixel Elegy','Gold Rope Infernus']);
  expect(letterOf({title:'Gold Rope Infernus'})).toBe('I');
  expect(letterOf({title:'123'})).toBe('#');
 });
 it('classifies kinds',()=>{
  expect(carKind({title:'Naughty Boy Airboat'})).toBe('Air & sea');
  expect(carKind({title:'Gold Rush Tempesta',hook:'x'})).toBe('Exotic');
  expect(carKind({title:'Bourbon Windsor'})).toBe('Street');
 });
 it('computes progress and ring geometry',()=>{
  expect(hubProgress([{id:'a'},{id:'b'},{id:'c'},{id:'d'}],['a','b','zzz'])).toEqual({found:2,total:4,pct:50});
  expect(hubProgress([],[])).toEqual({found:0,total:0,pct:0});
  const full=ringDash(100),empty=ringDash(0);
  expect(full.offset).toBe(0);expect(empty.offset).toBe(empty.circumference);
 });
});

describe('card titles with a separator', () => {
  it('splits "Player · Colour" without leaving a stray dot', () => {
    expect(splitTitle('Julian Cruz · Bronze')).toEqual({ livery: 'Julian Cruz', model: 'Bronze' });
    expect(splitTitle('Jude Flores · Standard')).toEqual({ livery: 'Jude Flores', model: 'Standard' });
  });
});
