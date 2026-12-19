const plain = s => String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const OFFICIAL='https://servicodados.ibge.gov.br/api';
const codes=new Map();
const shapes=new Map();
const stateAssets=new Map();
function memo(map,key,load) {
  if(!map.has(key))map.set(key,Promise.resolve().then(load).catch(e=>{map.delete(key);throw e}));
  return map.get(key);
}
async function json(url,request) {
  const r=await request(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(16000)});
  if(!r.ok)throw Error('Fonte cartográfica indisponível');
  return r.json();
}
export async function officialMap(group,request=fetch){
  const local=group.uf==='MT'&&plain(group.name)==='nossa senhora do livramento';
  if(local){
    return memo(shapes,'local-5106109',()=>json('livramento-limite.geojson',request));
  }
  if(!/^[A-Z]{2}$/.test(group.uf)) throw Error('UF inválida');
  if(group.uf==='MT'){
    try{
      const mt=await memo(stateAssets,'MT',()=>json('mt-limites-2025.json?rev=2025',request));
      const entry=Object.entries(mt.municipios||{}).find(([name])=>plain(name)===plain(group.name));
      if(entry?.[1]?.geometry)return {type:'Feature',geometry:entry[1].geometry,properties:{fonte:mt.fonte}};
    }catch{}
  }
  const list=await memo(codes,group.uf,()=>json(OFFICIAL+'/v1/localidades/estados/'+group.uf+'/municipios',request));
  const matches=Array.isArray(list)?list.filter(c=>plain(c.nome)===plain(group.name)):[];
  if(matches.length!==1||!/^\d{7}$/.test(String(matches[0].id)))throw Error('Não encontrei esse município no IBGE. Confira a grafia e a UF na coleta.');
  const code=String(matches[0].id);
  return memo(shapes,code,()=>json(OFFICIAL+'/v3/malhas/municipios/'+code+'?formato=application%2Fvnd.geo%2Bjson',request));
}
function point(pair){
  return Array.isArray(pair)&&pair.length>=2&&pair.slice(0,2).every(x=>typeof x==='number'&&Number.isFinite(x))&&pair[0]>=-75&&pair[0]<=-28&&pair[1]>=-35&&pair[1]<=6;
}
export function communityPoint(text){
  if(typeof text!=='string')return null;
  const m=text.trim().match(/^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if(!m)return null;
  const p=[+m[2],+m[1]];
  return point(p)?p:null;
}
export function polygons(data){
  const out=[];
  function add(g){
    if(g?.type==='FeatureCollection'){g.features?.forEach(x=>add(x));return}
    if(g?.type==='Feature'){add(g.geometry);return}
    if(g?.type==='MultiPolygon'){g.coordinates?.forEach(c=>add({type:'Polygon',coordinates:c}));return}
    if(g?.type==='Polygon'&&Array.isArray(g.coordinates)&&g.coordinates[0]?.length>=4){
      const rings=g.coordinates.filter(r=>r.length>=4&&r.every(point));
      if(rings.length&&rings[0]===g.coordinates[0])out.push(rings);
    }
  }
  add(data);return out;
}
function insideRing([x,y],p){
  let inside=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [xi,yi]=p[i],[xj,yj]=p[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
  }
  return inside;
}
export function insideMunicipality(coord,multi){
  return !!coord&&multi.some(rings=>insideRing(coord,rings[0])&&!rings.slice(1).some(r=>insideRing(coord,r)));
}
export function projection(multi,width=600,height=320){
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
  for(const rs of multi)for(const ring of rs)for(const [x,y] of ring){left=Math.min(left,x);right=Math.max(right,x);bottom=Math.min(bottom,y);top=Math.max(top,y)}
  if(!(left<right&&bottom<top))return null;
  const cos=Math.max(.2,Math.cos((bottom+top)/2*Math.PI/180));
  const scale=Math.min((width-54)/((right-left)*cos),(height-58)/(top-bottom));
  const f=([x,y])=>[width/2+(x-(left+right)/2)*cos*scale,height/2-(y-(bottom+top)/2)*scale];
  return {f,d:multi.flatMap(rs=>rs.map(r=>r.map((p,i)=>((i===0?'M':'L')+f(p).map(x=>x.toFixed(2)).join(' '))).join(' ')+'Z')).join(' '),scaleKmPerPixel:111.195/scale};
}
