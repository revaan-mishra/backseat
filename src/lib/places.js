// Gazetteer + place helpers derived from the catalogue.
export function createPlaceIndex(D){
 const gaz=D.places.map(([id,address,x,y,cats,tags])=>({id,address,x,y,cats,tags,name:address.split(',')[0],area:address.split(', ').slice(1).join(', ')}));
 const indexPlaces=new Map(gaz.map(p=>[p.id,p]));
 function placeStatus(p){return p.tags.filter(t=>['unconfirmed','closed','demolished'].includes(t)).map(t=>t==='unconfirmed'?'Position unconfirmed':t==='closed'?'Marked closed':'Marked demolished').join(' · ')}
 const waypointKinds=new Map();
 for(const list of Object.values(D.questMaps))for(const m of list){if(!waypointKinds.has(m.id)||m.kind==='area')waypointKinds.set(m.id,m.kind)}
 function mapPrecision(p){return waypointKinds.get(p.id)==='area'?'area':placeStatus(p)?'uncertain':waypointKinds.get(p.id)==='landmark'?'landmark':'point'}
 return {gaz,indexPlaces,placeStatus,mapPrecision,waypointKinds};
}
