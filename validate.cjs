// Run with Node 20+ before publishing. No network or dependencies needed.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const data=JSON.parse(read('catalogue.js').split('const BACKSEAT_DATA=')[1].trim().replace(/;$/,''));
const routes=[...data.routes,...data.references],ids=new Set(),points=new Set();
function unique(id){assert(id&&!ids.has(id),'Invalid or duplicate ID '+id);ids.add(id)}
for(const [id,name,x,y] of data.places){
 unique(id);points.add(id);assert(name&&Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=2304&&y>=0&&y<=2816,'Invalid position '+id)
}
for(const item of [...routes,...data.fits,...data.scenes])unique(item.id);
const url=u=>assert(new URL(u).protocol==='https:','Invalid source '+u);
for(const r of routes){
 assert(r.steps.length&&r.title&&r.minutes>0,r.id);
 if(!r.reference)assert(data.questMaps[r.id]?.length,'No map '+r.id);
 for(const link of r.sources||[])url(link)
}
for(const [id,ms] of Object.entries(data.questMaps)){
 assert(routes.some(x=>x.id===id),id);
 for(const m of ms){
  assert(points.has(m.id)&&(!m.near||points.has(m.near)),id+' broken map');
  assert(['area','point','landmark'].includes(m.kind),id+' precision');
  assert(!m.conflict&&(m.cross??0)<=100&&(m.offset??0)<=100,id+' source conflict');url(m.url)
 }
}
for(const f of data.fits){url(f.url);if(f.photo)url(f.photo);assert(f.items.length,f.id)}
for(const sc of data.scenes){assert(data.fits.some(f=>f.id===sc.fit)&&sc.stops.every(id=>data.routes.some(r=>r.id===id)),sc.id)}
for(const f of ['catalogue.js','app.js','sw.js'])new vm.Script(read(f));
const files=JSON.parse(read('sw.js').match(/const shell=(\[.*?\])/)[1].replaceAll("'",'"'));
const hash=require('node:crypto').createHash('sha256');
for(const f of files)hash.update(fs.readFileSync(f));
assert(read('sw.js').includes(hash.digest('hex').slice(0,12)),'Offline cache fingerprint stale');
console.log('Validated',routes.length,'discoveries,',points.size,'positions,',data.fits.length,'outfits,',data.scenes.length,'scenes and',files.length,'cached assets.')
const set=data.routes.filter(r=>r.category==='Flamingos');
assert.equal(set.length,24);
assert.equal(new Set(set.map(r=>r.title)).size,24);
const matched=new Set();
for(const card of set){
 const [m]=data.questMaps[card.id];
 assert(m.sourceKey.startsWith('card-vice-city-flamingos-')&&m.other.startsWith('game:cards-flamingos-'),card.id);
 assert(!matched.has(m.other)&&m.cross>=0&&m.cross<=32,card.id);
 matched.add(m.other);
 assert(card.steps.length>=2&&card.prep&&card.retry&&card.spoiler,card.id);
}
console.log('Verified 24 distinct Flamingos variants and matching secondary map records.');
