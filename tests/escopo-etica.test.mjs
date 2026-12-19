import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const content = name => fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const banned=['fontes','usos','armazenamento','profundidade','vazao','tratamento','analise','contaminacao','te_qualidade','fossa'];
test('o modelo exclui séries removidas e a implantação não inclui os resumos do estudo',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(content('painel-modelo-v2.js'),ctx);
  const m=ctx.AquaPainel;
  for(const k of banned) assert.ok(!(k in m.Q));
  for(const p of Object.values(m.presets)) assert.ok(p.every(q=>q in m.Q));
  for(const p of ['painel-dados-v2.json','painel-dados.json']) assert.ok(!fs.existsSync(new URL('../'+p,import.meta.url)));
});
test('campos antigos não aparecem no formulário nem nas análises; edição conserva originais',()=>{
  const app=content('index.html');
  assert.doesNotMatch(app,/id="(f_trat_outro|f_contaminacao_desc|f_poco_profundidade|f_memo_iii|f_memo_iv)"/);
  assert.doesNotMatch(content('analise.html'),/id="ch-(fontes|arm|trat|usos)"/);
  assert.match(app,/\.\.\.anterior, \.\.\.base, \.\.\.especifico/);
  assert.match(app,/17\. A quantidade de agua/);
});

test('entrevistas técnicas não alteram o resumo municipal nem reaparecem nos arquivos públicos',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(content('painel-modelo-v2.js'),ctx);
  const m=ctx.AquaPainel;
  const fake=Array.from({length:5},(_,i)=>({id:'test-'+i,tipo:'agricultor',municipio:'Nossa Senhora do Livramento',uf:'MT',tcle_assinado:true,anonimato_garantido:true,comunidade_nome:'Cachoeirinha',reducao_agua:'Sim'}));
  const tech={...fake[0],tipo:'tecnico',id:'test-technical',agravamento:'Sim',tecnologias:'Cisternas'};
  assert.equal(JSON.stringify(m.build([...fake,tech],[],'2026-12-19')),JSON.stringify(m.build(fake,[],'2026-12-19')));
  const d=m.build(fake,[],'2026-12-19').snapshot;
  assert.equal(m.valid(d),true);
  assert.ok(Object.keys(d.series).every(k=>!k.startsWith('te_')));
  const old={...d,series:{...d.series,te_agrav:[1,0,0]}};
  assert.equal(m.valid(old),false);
  assert.throws(()=>m.clean(old),/Resumo inválido/);
  assert.doesNotMatch(content('painel.html'),/q\.technical|Tema registrado/);
});

test('painel único mantém dados privados e remove o antigo estudo público e os blocos solicitados',()=>{
  const ctx=vm.createContext({});
  vm.runInContext(content('painel-modelo-v2.js'),ctx);
  const m=ctx.AquaPainel;
  const metrics=m.privateSeries([{tipo:'agricultor',reducao_agua:'Sim',codigo:'ID-DEMO',memo:'TEXTO-DEMO'},{tipo:'tecnico',reducao_agua:'Nao'}]);
  assert.equal(metrics.reducao[0],100);
  assert.doesNotMatch(JSON.stringify(metrics),/ID-DEMO|TEXTO-DEMO|te_/);
  assert.match(content('painel-local.html'),/src="painel\.html\?modo=local/);
  assert.match(content('painel.html'),/e\.source!==window\.parent/);
  for(const p of ['index.html','painel-local.html','painel.html']){
    assert.doesNotMatch(content(p),/Painel público de Livramento|Nossa Senhora do Livramento|FOFA|População municipal|População rural municipal|Área municipal|8\.254\.180/);
  }
  assert.match(content('painel.html'),/location.replace\("painel-local.html"\)/);
  assert.doesNotMatch(content('publicar.html'),/api.github.com/);
  assert.doesNotMatch(content('painel.html'),/fetch\(/);

});
