import {officialMap,polygons,projection,insideMunicipality,communityPoint} from './painel-mapa.mjs?rev=20261219municipios';
const tidy = x => typeof x === 'string' ? x.trim().replace(/\s+/g, ' ') : '';
const key = x => tidy(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const UFS = new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '));
const TYPES = new Set(['agricultor', 'tecnico', 'representante']);
const municipality = value => ({'nossa senora do livramento':'nossa senhora do livramento'})[key(value)] || key(value);
export function readBase(value, confirmMissingUF=false) {
  if (value && typeof value === 'object' && !Array.isArray(value) && value.series && !value.entrevistas) {
    throw new Error('Este arquivo é um resumo de gráficos, não o backup da coleta. Use Exportar → Backup JSON no AquaCampo.');
  }
  const original = Array.isArray(value) ? value : value?.entrevistas;
  const communities = Array.isArray(value?.comunidades) ? value.comunidades : [];
  if (!Array.isArray(original) || !original.length) throw new Error('O arquivo não contém entrevistas do AquaCampo.');
  const lookups = new Map(communities.filter(c => c && c.id != null).map(c => [String(c.id), c]));
  const knownStates = new Map();
  for (const row of [...communities,...original]) {
    if (!row) continue;
    const city=municipality(row.municipio), state=tidy(row.uf).toUpperCase();
    if(!city||!UFS.has(state))continue;
    if(!knownStates.has(city))knownStates.set(city,new Set());
    knownStates.get(city).add(state);
  }
  const groups = new Map();
  const seen = new Set();
  const omitted = {semRegiao:0, duplicadas:0, tipo:0, semAutorizacao:0, ufConfirmada:0};
  for (const r of original) {
    if (!r || !TYPES.has(r.tipo)) { omitted.tipo++; continue; }
    if (r.tcle_assinado !== true || (r.pseudonimizacao_confirmada ?? r.anonimato_garantido) !== true) { omitted.semAutorizacao++; continue; }
    const place = lookups.get(String(r.comunidade_id));
    const name = tidy(r.municipio) || tidy(place?.municipio);
    let uf = (tidy(r.uf) || tidy(place?.uf)).toUpperCase();
    const conflict = (tidy(r.uf) && tidy(place?.uf) && key(r.uf) !== key(place.uf)) ||
      (tidy(r.municipio) && tidy(place?.municipio) && municipality(r.municipio) !== municipality(place.municipio));
    const possibleStates=knownStates.get(municipality(name));
    const missing = !uf && confirmMissingUF && possibleStates?.size===1;
    if(missing)uf=[...possibleStates][0];
    if (!name || /^\d+$/.test(name) || !UFS.has(uf) || conflict) { omitted.semRegiao++; continue; }
    const id = uf + ':' + municipality(name);
    const record = r.id != null && String(r.id).trim() ? id + ':' + String(r.id) : null;
    if (record && seen.has(record)) { omitted.duplicadas++; continue; }
    if (record) seen.add(record);
    if (missing)omitted.ufConfirmada++;
    if (!groups.has(id)) groups.set(id, {id, name:municipality(name)==='nossa senhora do livramento'?'Nossa Senhora do Livramento':name,uf,rows:[]});
    groups.get(id).rows.push({r, place:tidy(place?.nome)||tidy(r.comunidade_nome)||tidy(r.localidade), communityGPS:communityPoint(place?.gps)});
  }
  return {groups:[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')||a.uf.localeCompare(b.uf)), omitted};
}
const canonical = x => key(x).replace(/[\s_-]+/g,'');
export function summarize(group) {
  const a = group.rows.filter(x => x.r.tipo === 'agricultor');
  const rows = a.map(x => x.r);
  const flag = (field, yes = ['Sim'], no = ['Nao']) => {
    const good = new Set(yes.map(canonical)), bad = new Set(no.map(canonical));
    let n=0, k=0;
    for(const r of rows){const v=canonical(r[field]);if(good.has(v)){k++;n++}else if(bad.has(v))n++}
    return {k,n};
  };
  const joint = rows.filter(r=>['sim','nao'].includes(canonical(r.reducao_agua))&&['sim','nao'].includes(canonical(r.agua_suficiente)));
  const cross = [['sim','sim','Relatou redução · água suficiente'],['sim','nao','Relatou redução · água insuficiente'],['nao','sim','Não relatou redução · água suficiente'],['nao','nao','Não relatou redução · água insuficiente']]
    .map(([x,y,label])=>[label,{k:joint.filter(r=>canonical(r.reducao_agua)===x&&canonical(r.agua_suficiente)===y).length,n:joint.length}]);
  return {cross,agricultores: a.length, tecnicos: group.rows.filter(x=>x.r.tipo==='tecnico').length,
    representantes:group.rows.filter(x=>x.r.tipo==='representante').length,
    localidades: new Set(a.map(x=>key(x.place)).filter(Boolean)).size,
    cards: [
      ['Redução percebida da água',flag('reducao_agua')],
      ['Água suficiente na situação relatada',flag('agua_suficiente')],
      ['Perdas produtivas relatadas',flag('perdas',['Sim_Cultura','Sim_Animais','Sim_Animal','Sim_Ambos'])],
      ['Redução de renda relatada',flag('reducao_renda')],
      ['Apoio relatado',flag('apoio_tecnico')],
    ]};
}
function localArray(name,storage=localStorage){
  try{const d=JSON.parse(storage.getItem(name)||'[]');return Array.isArray(d)?d:[]}catch{return []}
}
function readDB(){
  return new Promise(resolve=>{
    if(!globalThis.indexedDB){resolve([]);return}
    const req=indexedDB.open('aquacampo_db');
    req.onupgradeneeded=()=>{req.transaction.abort();resolve([])};
    req.onerror=req.onblocked=()=>resolve([]);
    req.onsuccess=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains('entrevistas')){db.close();resolve([]);return}
      const tx=db.transaction('entrevistas','readonly'), all=tx.objectStore('entrevistas').getAll();
      all.onsuccess=()=>resolve(all.result||[]);
      all.onerror=()=>resolve([]);
      tx.oncomplete=tx.onabort=tx.onerror=()=>db.close();
    };
  });
}
export const newestLocal=(stored,backup)=>backup.length>=stored.length&&backup.length>0?backup:stored;
if (typeof document !== 'undefined') {
  const $ = id=>document.getElementById(id);
  const el = (tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
  const savedQuotes = new Map();
  let base = null;
  const frame = $('painel-unico');
  let frameData=null, mapRequest=0;
  const sendFrame = () => frame.contentWindow?.postMessage({type:'aquacampo-local-v1', data:frameData}, location.origin);
  frame.addEventListener('load',sendFrame);
  window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='aquacampo-local-ready')sendFrame()});
  function reset(){base=null;mapRequest++;frameData=null;sendFrame();savedQuotes.clear();$('territorio').replaceChildren();$('territorio').disabled=true;for(const id of ['resumo','lista-falas'])$(id).replaceChildren();$('controles').hidden=true;$('vazio').hidden=false;$('frase').value='';$('frase-aut').checked=false;$('arquivo').value='';}
  function renderQuotes(){
    $('lista-falas').replaceChildren();
    const rows=savedQuotes.get($('territorio').value)||[];
    if(!rows.length)$('lista-falas').append(el('p','Nenhuma fala revisada adicionada para este município nesta sessão.'));
    rows.forEach((row,i)=>{
      const box=el('article',null,'card');box.append(el('strong',row.theme),el('blockquote','“'+row.text+'”'));
      const b=el('button','Retirar fala','secondary');b.type='button';b.onclick=()=>{rows.splice(i,1);renderQuotes()};box.append(b);$('lista-falas').append(box);
    });
  }
  async function showMunicipality(group,stats){
    const id=++mapRequest;
    const model=window.AquaPainel;
    if(!model?.privateSeries){$('estado').textContent='Modelo do painel indisponível. Recarregue a página.';return}
    const places=new Map();
    for(const {r,place,communityGPS} of group.rows)if(r.tipo==='agricultor'&&place){
      const k=key(place), ref=places.get(k)||{name:place,gps:null,rows:[]};
      if(!ref.gps&&communityGPS)ref.gps=communityGPS;
      ref.rows.push(r);places.set(k,ref);
    }
    const all=[...places.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
    frameData={name:group.name,uf:group.uf,people:{agricultores:stats.agricultores,tecnicos:stats.tecnicos,representantes:stats.representantes},
      series:model.privateSeries(group.rows.map(x=>x.r)),
      communities:all.map(p=>({name:p.name,count:p.rows.length,series:model.privateSeries(p.rows)})),
      polygons:[],mapStatus:'Carregando o limite oficial do município…'};
    sendFrame();
    try{
      const official=await officialMap(group);
      const rings=polygons(official);
      if(id!==mapRequest||!frameData)return;
      if(!rings.length||!projection(rings))throw Error('Limite indisponível');
      for(let i=0;i<all.length;i++)if(insideMunicipality(all[i].gps,rings))frameData.communities[i].gps=all[i].gps;
      frameData.polygons=rings;
      frameData.mapStatus=(official?.properties?.fonte||'Limite municipal IBGE')+' · pontos apenas do cadastro de comunidades';
    }catch(e){if(id!==mapRequest||!frameData)return;frameData.mapStatus='Mapa indisponível. Confira o nome do município, a UF ou a conexão. Os gráficos continuam disponíveis.'}
    sendFrame();
  }
  function render(){
    const g=base?.groups.find(x=>x.id===$('territorio').value);
    if(!g)return;
    const s=summarize(g);
    $('titulo-escopo').textContent=g.name+' / '+g.uf;
    $('resumo').textContent=s.agricultores+' agricultores · '+s.tecnicos+' técnicos · '+s.representantes+' representantes · '+s.localidades+' localidades informadas entre os agricultores';
    showMunicipality(g,s);
    $('frase').value='';$('frase-aut').checked=false;renderQuotes();
  }
  function activate(payload,source){
    const next=readBase(payload,$('uf-ausente').checked);reset();base=next;
    const o=next.omitted;const summary=(o.ufConfirmada?o.ufConfirmada+' registro(s) vinculado(s) à única UF de seu município na base, conforme confirmação. ':'')+'Excluídos: '+o.semRegiao+' sem município/UF confiáveis, '+o.semAutorizacao+' sem as marcações de consentimento e pseudonimização, '+o.duplicadas+' duplicados e '+o.tipo+' de tipo não reconhecido.';
    $('estado').textContent=next.groups.length?(source||'Base local')+' · '+next.groups.length+' município(s). '+summary:'Nenhum município com registros elegíveis. '+summary;
    for(const g of next.groups){const e=el('option',g.name+' / '+g.uf);e.value=g.id;$('territorio').append(e)}
    $('territorio').disabled=!next.groups.length;$('controles').hidden=!next.groups.length;$('vazio').hidden=!!next.groups.length;render();
  }
  let revision=0;
  $('autorizacao').onchange=()=>{revision++;const on=$('autorizacao').checked;$('arquivo').disabled=!on;$('dispositivo').disabled=!on;if(!on){reset();$('uf-ausente').checked=false;$('estado').textContent='Base fechada.'}};
  $('arquivo').onchange=async()=>{const f=$('arquivo').files[0];if(!f||!$('autorizacao').checked)return;const current=++revision;try {if(f.size>25*1024*1024)throw new Error('Arquivo acima de 25 MB. Abra um backup menor sem fotos.');const data=JSON.parse(await f.text());if(current===revision&&$('autorizacao').checked)activate(data,'Backup JSON aberto nesta aba');}catch(e){if(current===revision)$('estado').textContent=e instanceof SyntaxError?'JSON inválido. Confira se escolheu o backup original.':e.message;}finally{$('arquivo').value=''}};
  $('dispositivo').onclick=async()=>{
    if(!$('autorizacao').checked)return;
    const current=++revision;
    $('estado').textContent='Procurando a coleta neste navegador…';
    try{
      const rows=newestLocal(localArray('aquacampo_entrevistas'),await readDB());
      if(current!==revision||!$('autorizacao').checked)return;
      if(!rows.length){$('estado').textContent='Não encontrei entrevistas salvas neste navegador. Se você coletou em outro aparelho ou perfil do Chrome, exporte o Backup completo (JSON) nele e abra aqui.';return}
      activate({entrevistas:rows,comunidades:localArray('aquacampo_comunidades')},'Coleta salva neste navegador');
    }catch(e){if(current===revision)$('estado').textContent=e.message}
  };
  $('fechar').onclick=()=>{$('autorizacao').checked=false;$('autorizacao').onchange()};
  $('territorio').onchange=render;
  $('aba-dados').onclick=()=>showTab('dados');
  $('aba-falas').onclick=()=>showTab('falas');
  function showTab(which){
    for(const id of ['dados','falas']){$('sec-'+id).hidden=which!==id;$('aba-'+id).setAttribute('aria-pressed',String(which===id))}
  }
  $('nova-fala').onsubmit=e=>{e.preventDefault();const city=$('territorio').value;
    if(!city||!$('frase-aut').checked||!$('autorizacao').checked)return;
    const text=$('frase').value.trim();if(!text)return;
    if(!savedQuotes.has(city))savedQuotes.set(city,[]);
    savedQuotes.get(city).push({theme:$('tema').value,text});$('frase').value='';$('frase-aut').checked=false;renderQuotes();
  };
}
