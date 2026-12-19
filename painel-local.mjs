import {officialMap,polygons,projection,insideMunicipality,communityPoint} from './painel-mapa.mjs?rev=20261219painel';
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
  let base = null, mapRevision=0;
  const labels= new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
  const metric = ({k,n})=>n ? labels.format(k/n*100)+'% · '+k+'/'+n : 'Sem resposta válida';
  function reset(){base=null;mapRevision++;savedQuotes.clear();$('territorio').replaceChildren();$('territorio').disabled=true;for(const id of ['resumo','indicadores','grafico-principal','grafico-cruza','mapa','localidades','lista-falas'])$(id).replaceChildren();$('controles').hidden=true;$('vazio').hidden=false;$('frase').value='';$('frase-aut').checked=false;$('arquivo').value='';}
  function renderQuotes(){
    $('lista-falas').replaceChildren();
    const rows=savedQuotes.get($('territorio').value)||[];
    if(!rows.length)$('lista-falas').append(el('p','Nenhuma fala revisada adicionada para este município nesta sessão.'));
    rows.forEach((row,i)=>{
      const box=el('article',null,'card');box.append(el('strong',row.theme),el('blockquote','“'+row.text+'”'));
      const b=el('button','Retirar fala','secondary');b.type='button';b.onclick=()=>{rows.splice(i,1);renderQuotes()};box.append(b);$('lista-falas').append(box);
    });
  }
  function bars(target, rows){
    target.replaceChildren();
    for(const [label,stat] of rows){
      const item=el('div',null,'bar-item');
      item.append(el('span',label,'bar-label'),el('b',metric(stat),'bar-value'));
      if(stat.n){const b=el('progress');b.max=stat.n;b.value=stat.k;b.setAttribute('aria-label',label+' · '+metric(stat));item.append(b)}
      target.append(item);
    }
  }
  const svg=(tag,attrs)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));return node;
  };
  async function drawMap(group){
    const version=++mapRevision;
    const box=$('mapa');box.replaceChildren();
    const places=new Map();
    for(const {r,place,communityGPS} of group.rows)if(r.tipo==='agricultor'&&place){
      const id=key(place), ref=places.get(id)||{name:place,gps:null};
      if(!ref.gps&&communityGPS)ref.gps=communityGPS;
      places.set(id,ref);
    }
    const listed=[...places.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
    $('localidades').replaceChildren();
    if(!listed.length)$('localidades').append(el('span','Nenhuma localidade informada no cadastro.'));
    for(const place of listed)$('localidades').append(el('span',place.name));
    $('mapa-estado').textContent='Buscando o limite oficial do município…';
    $('repetir-mapa').hidden=true;
    try{
      const data=await officialMap(group);
      if(version!==mapRevision)return;
      const rings=polygons(data), p=projection(rings);
      if(!p)throw Error('A fonte não retornou um limite municipal utilizável.');
      const drawing=svg('svg',{viewBox:'0 0 600 320',role:'img','aria-label':'Mapa de '+group.name+'; limite municipal do IBGE'});
      drawing.append(svg('path',{d:p.d,fill:'#c7e8dd','fill-rule':'evenodd',stroke:'#157b80','stroke-width':2.4,'stroke-linejoin':'round'}));
      let count=0;
      for(const place of listed){
        if(!insideMunicipality(place.gps,rings))continue;
        const [cx,cy]=p.f(place.gps);
        const dot=svg('circle',{cx,cy,r:5.5,fill:'#c4592d',stroke:'#fff','stroke-width':1.8,tabindex:0,'aria-label':place.name});
        const title=svg('title',{});title.textContent=place.name;dot.append(title);drawing.append(dot);count++;
      }
      const north=svg('text',{x:566,y:30,fill:'#1c4e57','font-size':14,'font-weight':700});north.textContent='↑ N';drawing.append(north);
      const approx=[1,2,5,10,20,50,100,200,500].filter(k=>k/p.scaleKmPerPixel<=100).at(-1);
      if(approx){const len=approx/p.scaleKmPerPixel;drawing.append(svg('path',{d:'M 30 291 h '+len,stroke:'#1c4e57','stroke-width':2}));const scale=svg('text',{x:30,y:309,fill:'#1c4e57','font-size':11});scale.textContent='≈ '+approx+' km';drawing.append(scale)}
      box.append(drawing);
      $('mapa-estado').textContent=count?'Limite IBGE. '+count+' de '+listed.length+' localidades com coordenada comunitária válida no cadastro.':'Limite IBGE. Sem coordenadas comunitárias válidas no cadastro; nenhuma propriedade foi marcada.';
    }catch(e){
      if(version!==mapRevision)return;
      $('mapa-estado').textContent=e.message.includes('IBGE')?e.message:'Não consegui carregar o limite oficial agora. Os gráficos e as localidades da base continuam disponíveis.';
      $('repetir-mapa').hidden=false;
    }
  }
  function render(){
    const g=base?.groups.find(x=>x.id===$('territorio').value);
    if(!g)return;
    const s=summarize(g);
    $('titulo-escopo').textContent=g.name+' / '+g.uf;
    $('resumo').textContent=s.agricultores+' agricultores · '+s.tecnicos+' técnicos · '+s.representantes+' representantes · '+s.localidades+' localidades informadas entre os agricultores';
    $('indicadores').replaceChildren();
    for(const [label,stat] of s.cards){const c=el('article',null,'card');c.append(el('h3',label),el('strong',metric(stat)));$('indicadores').append(c)}
    bars($('grafico-principal'),s.cards);bars($('grafico-cruza'),s.cross);
    drawMap(g);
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
  $('repetir-mapa').onclick=()=>{const g=base?.groups.find(x=>x.id===$('territorio').value);if(g)drawMap(g)};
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
