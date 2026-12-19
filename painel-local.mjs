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
    groups.get(id).rows.push({r, place:tidy(place?.nome)||tidy(r.comunidade_nome)||tidy(r.localidade)});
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
  const mult = (field, items) => {
    const options = new Set(items.map(([code])=>canonical(code)));
    const valid = rows.map(r=>r[field]).filter(r=>Array.isArray(r)&&r.some(v=>options.has(canonical(v)))).map(v=>new Set(v.map(canonical)));
    return items.map(([code,label])=>({label,k:valid.filter(v=>v.has(canonical(code))).length,n:valid.length}));
  };
  return {agricultores: a.length, tecnicos: group.rows.filter(x=>x.r.tipo==='tecnico').length,
    representantes:group.rows.filter(x=>x.r.tipo==='representante').length,
    localidades: new Set(a.map(x=>key(x.place)).filter(Boolean)).size,
    cards: [
      ['Redução percebida da água',flag('reducao_agua')],
      ['Água suficiente na situação relatada',flag('agua_suficiente')],
      ['Perdas produtivas relatadas',flag('perdas',['Sim_Cultura','Sim_Animais','Sim_Animal','Sim_Ambos'])],
      ['Redução de renda relatada',flag('reducao_renda')],
      ['Apoio relatado',flag('apoio_tecnico')],
      ['Análise da água relatada',flag('coleta_analise')],
      ['Contaminação percebida',flag('contaminacao')]
    ],
    charts:[
      ['Fontes de água',mult('fontes_agua',[['Poco_artesiano','Poço artesiano'],['Poco_caipira','Poço caipira'],['Corrego','Córrego'],['Nascentes','Nascentes'],['Acude','Açude'],['Rio','Rio'],['Cisterna','Cisterna'],['Caminhao-pipa','Caminhão-pipa'],['Vizinho','Vizinho'],['Outro_fonte','Outra fonte']])],
      ['Finalidade de uso',mult('usos_agua',[['Uso_beber','Beber'],['Uso_banho','Banho'],['Uso_cozinha','Cozinha'],['Uso_animal','Animais'],['Uso_irrig_manual','Irrigação manual'],['Uso_gotejamento','Gotejamento'],['Uso_aspersao','Aspersão']])],
      ['Tratamento declarado',mult('tratamento_agua',[['Trat_nao','Sem tratamento'],['Trat_decantacao','Decantação'],['Trat_filtracao','Filtração'],['Trat_cloracao','Cloração'],['Trat_outro','Outro tratamento']])]
    ]};
}
if (typeof document !== 'undefined') {
  const $ = id=>document.getElementById(id);
  const el = (tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
  const savedQuotes = new Map();
  let base = null;
  const labels= new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
  const metric = ({k,n})=>n ? labels.format(k/n*100)+'% · '+k+'/'+n : 'Sem resposta válida';
  function reset(){base=null;savedQuotes.clear();$('territorio').replaceChildren();$('territorio').disabled=true;for(const id of ['resumo','indicadores','graficos','lista-falas'])$(id).replaceChildren();$('controles').hidden=true;$('frase').value='';$('frase-aut').checked=false;$('arquivo').value='';}
  function renderQuotes(){
    $('lista-falas').replaceChildren();
    const rows=savedQuotes.get($('territorio').value)||[];
    if(!rows.length)$('lista-falas').append(el('p','Nenhuma fala revisada adicionada para este município nesta sessão.'));
    rows.forEach((row,i)=>{
      const box=el('article',null,'card');box.append(el('strong',row.theme),el('blockquote','“'+row.text+'”'));
      const b=el('button','Retirar fala','secondary');b.type='button';b.onclick=()=>{rows.splice(i,1);renderQuotes()};box.append(b);$('lista-falas').append(box);
    });
  }
  function render(){
    const g=base?.groups.find(x=>x.id===$('territorio').value);
    if(!g)return;
    const s=summarize(g);
    $('titulo-escopo').textContent=g.name+' / '+g.uf;
    $('resumo').textContent=s.agricultores+' agricultores · '+s.tecnicos+' técnicos · '+s.representantes+' representantes · '+s.localidades+' localidades informadas entre os agricultores';
    $('indicadores').replaceChildren();
    for(const [label,stat] of s.cards){const c=el('article',null,'card');c.append(el('h3',label),el('strong',metric(stat)));$('indicadores').append(c)}
    $('graficos').replaceChildren();
    for(const [title,stats] of s.charts){const c=el('section',null,'card');c.append(el('h3',title));if(!stats[0]?.n)c.append(el('p','Sem resposta válida.'));else for(const t of stats){const l=el('div',t.label+' · '+metric(t),'barlabel');const m=el('meter');m.min=0;m.max=t.n;m.value=t.k;m.setAttribute('aria-label',t.label);c.append(l,m)}$('graficos').append(c)}
    $('frase').value='';$('frase-aut').checked=false;renderQuotes();
  }
  function activate(payload){
    const next=readBase(payload,$('uf-ausente').checked);reset();base=next;
    const o=next.omitted;const summary=(o.ufConfirmada?o.ufConfirmada+' registro(s) vinculado(s) à única UF de seu município na base, conforme confirmação. ':'')+'Excluídos: '+o.semRegiao+' sem município/UF confiáveis, '+o.semAutorizacao+' sem as marcações de consentimento e pseudonimização, '+o.duplicadas+' duplicados e '+o.tipo+' de tipo não reconhecido.';
    $('estado').textContent=next.groups.length?'Base local carregada. '+summary:'Nenhum município com registros elegíveis. '+summary;
    for(const g of next.groups){const e=el('option',g.name+' / '+g.uf);e.value=g.id;$('territorio').append(e)}
    $('territorio').disabled=!next.groups.length;$('controles').hidden=!next.groups.length;render();
  }
  let revision=0;
  $('autorizacao').onchange=()=>{revision++;const on=$('autorizacao').checked;$('arquivo').disabled=!on;$('dispositivo').disabled=!on;if(!on){reset();$('uf-ausente').checked=false;$('estado').textContent='Base fechada.'}};
  $('arquivo').onchange=async()=>{const f=$('arquivo').files[0];if(!f||!$('autorizacao').checked)return;const current=++revision;try {if(f.size>25*1024*1024)throw new Error('Arquivo acima de 25 MB. Abra um backup menor sem fotos.');const data=JSON.parse(await f.text());if(current===revision&&$('autorizacao').checked)activate(data);}catch(e){if(current===revision)$('estado').textContent=e instanceof SyntaxError?'JSON inválido. Confira se escolheu o backup original.':e.message;}finally{$('arquivo').value=''}};
  $('dispositivo').onclick=()=>{if(!$('autorizacao').checked)return;revision++;try{activate({entrevistas:JSON.parse(localStorage.getItem('aquacampo_entrevistas')||'[]'),comunidades:JSON.parse(localStorage.getItem('aquacampo_comunidades')||'[]')})}catch(e){$('estado').textContent=e.message+' Se coletou em outro celular ou navegador, importe o backup.'}};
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
