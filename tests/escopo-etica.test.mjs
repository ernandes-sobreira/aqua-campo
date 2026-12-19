import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const content = name => fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const banned=['fontes','usos','armazenamento','profundidade','vazao','tratamento','analise','contaminacao','te_qualidade','fossa'];
test('modelos e arquivos públicos excluem séries removidas e as visualizações continuam válidas',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(content('painel-modelo-v2.js'),ctx);
  const m=ctx.AquaPainel;
  const d=JSON.parse(content('painel-dados-v2.json'));
  assert.equal(m.valid(d),true);
  assert.ok(m.clean(d).series.reducao[0]>0);
  for(const k of banned) assert.ok(!(k in m.Q) && !(k in d.series));
  for(const p of Object.values(m.presets)) assert.ok(p.every(q=>q in m.Q));
  const old=JSON.parse(content('painel-dados.json'));
  assert.ok(['pocos','corregos','nascentes','armazenamento','semtrat','semanalise','fossa'].every(k=>!(k in old.indicadores)));
});
test('campos antigos não aparecem no formulário nem nas análises; edição conserva originais',()=>{
  const app=content('index.html'), publicPage=content('painel.html');
  assert.doesNotMatch(app,/id="(f_trat_outro|f_contaminacao_desc|f_poco_profundidade|f_memo_iii|f_memo_iv)"/);
  assert.doesNotMatch(content('analise.html'),/id="ch-(fontes|arm|trat|usos)"/);
  assert.match(app,/\.\.\.anterior, \.\.\.base, \.\.\.especifico/);
  assert.match(app,/17\. A quantidade de agua/);
  assert.match(publicPage,/94477825\.5\.0000\.5166/);
  assert.match(publicPage,/8\.254\.180/);
  assert.match(publicPage,/aprovação é do estudo, não do app/);
});

test('entrevistas técnicas não alteram o resumo municipal nem reaparecem nos arquivos públicos',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(content('painel-modelo-v2.js'),ctx);
  const m=ctx.AquaPainel;
  const d=JSON.parse(content('painel-dados-v2.json'));
  assert.equal(m.valid(d),true);
  assert.ok(Object.keys(d.series).every(k=>!k.startsWith('te_')));
  const fake=Array.from({length:5},(_,i)=>({id:'test-'+i,tipo:'agricultor',municipio:'Nossa Senhora do Livramento',uf:'MT',tcle_assinado:true,anonimato_garantido:true,comunidade_nome:'Cachoeirinha',reducao_agua:'Sim'}));
  const tech={...fake[0],tipo:'tecnico',id:'test-technical',agravamento:'Sim',tecnologias:'Cisternas'};
  assert.equal(JSON.stringify(m.build([...fake,tech],[],'2026-12-19')),JSON.stringify(m.build(fake,[],'2026-12-19')));
  const old={...d,series:{...d.series,te_agrav:[1,0,0]}};
  assert.equal(m.valid(old),false);
  assert.throws(()=>m.clean(old),/Resumo inválido/);
  assert.doesNotMatch(content('painel.html'),/q\.technical|Tema registrado/);
});

test('private and public dashboards use the same templates without exposing local interviews',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(content('painel-modelo-v2.js'),ctx);
  const m=ctx.AquaPainel;
  const metrics=m.privateSeries([{tipo:'agricultor',reducao_agua:'Sim',codigo:'ID-DEMO',memo:'TEXTO-DEMO'},{tipo:'tecnico',reducao_agua:'Nao'}]);
  assert.equal(metrics.reducao[0],100);
  assert.doesNotMatch(JSON.stringify(metrics),/ID-DEMO|TEXTO-DEMO|te_/);
  assert.match(content('painel-local.html'),/src="painel\.html\?modo=local/);
  assert.match(content('painel.html'),/e\.source!==window\.parent/);
  assert.match(content('painel.html'),/if\(embedded\|\|!data\)return/);
});
