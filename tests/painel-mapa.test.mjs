import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {officialMap,polygons,projection,insideMunicipality,communityPoint} from '../painel-mapa.mjs';
import {newestLocal, readBase,summarize} from '../painel-local.mjs';
const boundary=JSON.parse(fs.readFileSync(new URL('../mt-limites-2025.json',import.meta.url))).municipios.Poconé.geometry;
test('limite de Livramento é local, válido e recebe o ponto da sede',async()=>{
  const requested=[];
  const asset=JSON.parse(fs.readFileSync(new URL('../mt-limites-2025.json',import.meta.url)));
  const geo=await officialMap({name:'Nossa Senhora do Livramento',uf:'MT'},async (url)=>{requested.push(url);return {ok:true,json:()=>asset}});
  assert.deepEqual(requested,['mt-limites-2025.json?rev=2025']);
  const multi=polygons(geo);assert.ok(multi.length);
  assert.ok(insideMunicipality([-56.3435,-15.77244],multi));
  const p=projection(multi);assert.match(p.d,/^M/);assert.ok(p.scaleKmPerPixel>0);
});
test('consulta de outro município envia apenas UF e código ao IBGE',async()=>{
 const calls=[];
 const group={name:'Cajazeiras',uf:'PB',private:'NÃO ENVIAR'};
 await officialMap(group,async (url,opts)=>{calls.push(url);assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');return {ok:true,json:()=>url.includes('/localidades/')?[{nome:'Cajazeiras',id:2503704}]:boundary}});
 assert.deepEqual(calls,['https://servicodados.ibge.gov.br/api/v1/localidades/estados/PB/municipios','https://servicodados.ibge.gov.br/api/v3/malhas/municipios/2503704?formato=application%2Fvnd.geo%2Bjson']);
});
test('mapa não usa GPS individual e cruzamento exige duas respostas válidas',()=>{
 const base={comunidades:[{id:'a',nome:'Com GPS',municipio:'Nossa Senhora do Livramento',uf:'MT',gps:'-15.77244, -56.3435'}],entrevistas:[1,2,3].map(id=>({id,tipo:'agricultor',tcle_assinado:true,anonimato_garantido:true,municipio:'Nossa Senhora do Livramento',uf:'MT',comunidade_id:id===1?'a':'',localidade:'Outra',gps:'-15.77, -56.34',reducao_agua:'Sim',agua_suficiente:id===1?'Sim':id===2?'Não':''}))};
 const g=readBase(base).groups[0];assert.deepEqual(g.rows.map(x=>x.communityGPS),[[-56.3435,-15.77244],null,null]);assert.equal(communityPoint('0,0'),null);
 assert.deepEqual(summarize(g).cross.map(([,x])=>x),[{k:1,n:2},{k:1,n:2},{k:0,n:2},{k:0,n:2}]);
 assert.deepEqual(newestLocal([1],[2,3]),[2,3]);
});

test('Poconé usa a malha oficial incluída, sem depender da API do IBGE',async()=>{
 const asset=JSON.parse(fs.readFileSync(new URL('../mt-limites-2025.json',import.meta.url)));
 const urls=[];const data=await officialMap({name:'POCONE',uf:'MT'},async url=>{urls.push(url);return {ok:true,json:()=>asset}});
 assert.deepEqual(urls,[]);assert.equal(asset.municipios['Poconé'].codigo,'5106505');
 assert.ok(projection(polygons(data)));
});
