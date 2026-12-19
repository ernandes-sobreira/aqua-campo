import test from 'node:test';
import assert from 'node:assert/strict';
import {readBase,summarize} from '../painel-local.mjs';
const row = (add={})=>({id:'1',tipo:'agricultor',tcle_assinado:true,anonimato_garantido:true,municipio:'Cidade Teste',uf:'MT',...add});
test('backup e exportação antigos abrem, sem confundir com agregado',()=>{
  assert.equal(readBase([row()]).groups.length,1);
  assert.equal(readBase({entrevistas:[row()]}).groups.length,1);
  assert.throws(()=>readBase({schema:2,series:{}}),/resumo de gráficos/);
  assert.throws(()=>readBase({entrevistas:[]}),/não contém entrevistas/);
});
test('separa municípios por UF e nunca presume uma UF ambígua',()=>{
  const v={entrevistas:[row(),row({uf:'GO'}),row({id:'2',uf:'',tipo:'tecnico'})]};
  const d=readBase(v,true);
  assert.equal(d.groups.length,2);
  assert.equal(d.omitted.semRegiao,1);
  const v2={entrevistas:[row(),row({id:'2',uf:'',tipo:'tecnico'})]};
  assert.equal(readBase(v2).omitted.semRegiao,1);
  assert.equal(readBase(v2,true).omitted.ufConfirmada,1);
  assert.equal(summarize(readBase(v2,true).groups[0]).tecnicos,1);
});
test('só registros elegíveis, com cidade e UF consistentes; mantém casas decimais dos indicadores fora da lógica',()=>{
  const v={entrevistas:[row({localidade:'Alfa',reducao_agua:'Sim',perdas:'Sim_Animal',fontes_agua:['Corrego','Rio']}),row(),row({id:'2',reducao_agua:'Não',perdas:'Nao'}),row({id:'3',tcle_assinado:false}),row({id:'4',municipio:'',comunidade_id:'c'}),row({id:'5',uf:'GO',comunidade_id:'c'})],comunidades:[{id:'c',nome:'Beta',municipio:'Cidade Teste',uf:'MT'}]};
  const d=readBase(v);
  assert.deepEqual(d.omitted,{semRegiao:1,duplicadas:1,tipo:0,semAutorizacao:1,ufConfirmada:0});
  const s=summarize(d.groups[0]);
  assert.equal(s.agricultores,3);assert.equal(s.localidades,2);
  assert.deepEqual(s.cards[0][1],{k:1,n:2});
  assert.deepEqual(s.cards[2][1],{k:1,n:2});
  assert.deepEqual(s.charts[0][1].find(x=>x.label==='Rio'),{label:'Rio',k:1,n:1});
});
test('corrige grafia histórica sem unir cidades em estados diferentes',()=>{
  const t=readBase({comunidades:[{id:'c',municipio:'Nossa Senora do Livramento',uf:'MT'}],entrevistas:[row({municipio:'Nossa Senhora do Livramento',comunidade_id:'c'}),row({municipio:'NOSSA SENORA DO LIVRAMENTO',id:'2'})]});
  assert.equal(t.groups[0].name,'Nossa Senhora do Livramento');
  assert.equal(t.groups[0].rows.length,2);
});
