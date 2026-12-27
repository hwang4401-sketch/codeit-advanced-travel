// WGS84 coordinate validation. Korean coverage is a conservative sanity envelope,
// not proof a point is located at an actual attraction.
export function validateTourPoint(point) {
  if(!point || typeof point.latitude!=='number' || typeof point.longitude!=='number')return null;
  const {latitude,longitude}=point;
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude<32||latitude>39||longitude<124||longitude>132)return null;
  return {latitude,longitude};
}
function decimal(value){
  if(typeof value==='number')return value;
  if(typeof value==='string' && /^[+-]?\d+(?:\.\d+)?$/.test(value.trim()))return Number(value);
  return NaN;
}
export function parseTourPoint(mapx,mapy){
  return validateTourPoint({longitude:decimal(mapx),latitude:decimal(mapy)});
}
export function haversineKm(a,b){
  const radians=value=>value*Math.PI/180;
  const dLat=radians(b.latitude-a.latitude),dLon=radians(b.longitude-a.longitude);
  const h=Math.sin(dLat/2)**2+Math.cos(radians(a.latitude))*Math.cos(radians(b.latitude))*Math.sin(dLon/2)**2;
  return 6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
