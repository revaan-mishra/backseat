// Atlas coordinate space and straight-line geometry.
export const ATLAS_WIDTH=2304, ATLAS_HEIGHT=2816, ATLAS_M_PER_UNIT=8;
export function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)*ATLAS_M_PER_UNIT}
export function relative(a,b){
 const m=dist(a,b),dir=['E','SE','S','SW','W','NW','N','NE'][(Math.round(Math.atan2(b.y-a.y,b.x-a.x)*4/Math.PI)+8)%8];
 return m<20?'Same block':(m>=1000?(m/1000).toFixed(1)+' km':Math.round(m/10)*10+' m')+' '+dir
}
export function fullBearing(a,b){
 const names=['east','southeast','south','southwest','west','northwest','north','northeast'];
 const m=dist(a,b),direction=names[(Math.round(Math.atan2(b.y-a.y,b.x-a.x)*4/Math.PI)+8)%8];
 return m<20?'at essentially the same mapped point':(m>=1000?(m/1000).toFixed(1)+' km':Math.max(10,Math.round(m/10)*10)+' m')+' '+direction;
}
