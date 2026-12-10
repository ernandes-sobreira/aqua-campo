/* AQUA-CAMPO v2 — somente agregados territoriais; dados individuais ficam locais. */
(function(g){
"use strict";
const norm=x=>String(x??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const key=x=>{const n=norm(x).replace(/[^a-z0-9]+/g," ").trim();return ({"nossa senora do livramento":"nossa senhora do livramento","faval":"distrito faval","sao manuel do pari":"sao manoel do pari","sao manoel do par":"sao manoel do pari","coxos":"coxo","lagoinha de cima":"lajinha de cima","lagoinha de baixo":"lajinha de baixo","laginha de cima":"lajinha de cima","laginha de baixo":"lajinha de baixo"})[n]||n};
const names=["Brumado","Buriti do Atalho","Buriti Grande","Cachoeirinha","Carrapatinho","Chapadão","Coxo","Cumbarú","Distrito Faval","São Manoel do Pari","Pirizal","Ribeirão dos Cocais","Mata Cavalo","Rio dos Peixes","Quilombo","Lajinha de Cima","Lajinha de Baixo","Figueiral","Aguaçu Monjolo","Nossa Senhora da Guia","Tanque Fundo","Aterrado","Capão Redondo","Serragem","Mutuca","Mata Cavalo de Baixo"];
const catalogue=new Map(names.map(n=>[key(n),n]));
const Q={};
function q(id,group,title,field,codes,labels,mode="single",note=""){Q[id]={group,title,field,codes:codes.split("|"),labels:labels.split("|"),mode,note,technical:id.startsWith("te_")}}
q("fontes","Água","Fontes de água","fontes_agua","Poco_artesiano|Corrego|Nascentes|Acude|Poco_caipira|Rio|Outro_fonte","Poço artesiano|Córrego|Nascente|Açude|Poço caipira|Rio|Outra fonte","multi","Fontes assinaladas; presença ou uso informado, não vazão disponível.");
q("usos","Água","Finalidades de uso da água","usos_agua","Uso_beber|Uso_banho|Uso_cozinha|Uso_animal|Uso_irrig_manual|Uso_gotejamento|Uso_aspersao","Beber|Banho|Cozinha|Animais|Irrigação manual|Gotejamento|Aspersão","multi","Não representa volume consumido por finalidade.");
q("armazenamento","Água","Armazenamento de água","armazenamento","Cx_elevada|Cisterna|Outro_armazen|Sem_armazen","Caixa elevada|Cisterna|Outro|Sem armazenamento","multi");
q("suficiencia","Água","Suficiência atual da água","agua_suficiente","Sim|Nao","Suficiente|Insuficiente");
q("reducao","Água","Redução percebida da água","reducao_agua","Sim|Nao","Percebe redução|Não percebe redução");
q("cruzamento","Água","Redução × suficiência","", "SS|SN|NS|NN","Redução + suficiente|Redução + insuficiente|Sem redução + suficiente|Sem redução + insuficiente","cross","Disponibilidade atual não elimina a percepção de redução histórica.");
q("profundidade","Água","Profundidade dos poços informados","pa_profundidade","0|1|2","Abaixo de 60 m|60 a 99 m|100 m ou mais","depth","Distribuição das profundidades informadas por registro; não é inventário de poços únicos.");
q("vazao","Água","Vazão informada dos poços","pa_vazao","0|1","Até 2 m³/h|Acima de 2 m³/h","flow","Poucas informações válidas; não caracteriza o aquífero.");
q("tratamento","Saneamento","Tratamento da água","tratamento_agua","Trat_nao|Trat_decantacao|Trat_filtracao|Trat_cloracao|Trat_outro","Sem tratamento|Decantação|Filtração|Cloração|Outro tratamento","multi","Prática declarada, não resultado de análise de potabilidade.");
q("analise","Saneamento","Coleta e análise da água","coleta_analise","Sim|Nao","Coleta/análise informada|Não informada");
q("contaminacao","Saneamento","Contaminação percebida","contaminacao","Sim|Nao","Sim, relatada|Não relatada","single","A resposta negativa não prova ausência de contaminação. Exclui respostas ausentes.");
q("residuos","Saneamento","Resíduos gerados","tipos_residuos","Lixo_domestico|Residuos_organicos|Restos_cultura|Residuos_animais|Embalagens_agrotox|Outros_residuos","Lixo doméstico|Resíduos orgânicos|Restos de cultura|Resíduos animais|Embalagens de agrotóxicos|Outros","multi","Classificação literal dos campos do JSON.");
q("destino","Saneamento","Destinação dos resíduos","destinacao_residuos","Queima|Reaproveitamento|Enterra|Compostagem|Coleta_publica|Devolucao_posto|Outro_destino","Queima|Reaproveitamento|Enterramento|Compostagem|Coleta pública|Devolução a posto|Outro destino","multi");
q("dif_residuos","Saneamento","Dificuldades no manejo de resíduos","dif_residuos","Sim|Nao","Com dificuldades|Sem dificuldades informadas");
q("perdas","Produção e renda","Perdas associadas à escassez","perdas","Sim_Cultura|Sim_Animais|Sim_Ambos|Nao","Cultivos|Animais|Cultivos e animais|Sem perdas");
q("renda","Produção e renda","Redução da renda","reducao_renda","Sim|Nao","Redução relatada|Sem redução relatada");
q("atividades","Produção e renda","Atividades produtivas mencionadas","atividades","banana|mandioca|hortas|gado|aves|suinos|cana|extrativismo","Banana|Mandioca / farinha|Hortaliças|Bovinos|Aves|Suínos|Cana / rapadura|Extrativismo","text","Menções categorizadas por palavras-chave no campo de atividades.");
q("estrategias","Adaptação","Estratégias frente à escassez","estrategias","Irrigacao_economica|Aguas_cinzas|Reducao_area|Mudanca_culturas|Manejo_plantio|Reuso|Captacao_chuva|Outras_estrategias|NONE","Irrigação econômica|Águas cinzas|Redução da área|Mudança de culturas|Manejo do plantio|Reúso|Captação de chuva¹|Outras estratégias¹|Nenhuma marcada","strategies","¹ Opções históricas removidas em novembro de 2026; sua frequência usa apenas formulários antigos ou com marcação explícita. Não comprova eficácia.");
q("apoio","Adaptação","Apoio informado no formulário","apoio_tecnico","Sim|Nao","Apoio informado|Sem apoio informado","single","Inclui apoio financeiro ou técnico e atual ou anterior; difere da definição restrita adotada no texto da qualificação.");
q("instituicoes","Adaptação","Redes e programas mencionados","apoio_quem","maria|senar|fase|empaer|mun|soc","Maria Terra|SENAR / ATEG|FASE / ATER|EMPAER|Prefeitura / município|Associações / CPT / UNICAFES","text","Menções entre respostas válidas sobre quem prestou apoio; não comprova cobertura do programa.");
q("biogas","Adaptação","Conhecimento sobre biogás","conhece_biogas","Sim|Nao","Conhece|Não conhece");
q("interesse","Adaptação","Interesse em conhecer biogás","biogas_interesse","sim|nao","Tem interesse|Sem interesse","text","Respostas explícitas sim/não; não mede viabilidade técnica.");
q("causas","Percepções","Causas percebidas da escassez","causas_escassez","desmat|agro|demanda|clima|outros","Desmatamento / mata ciliar|Expansão agrícola / pasto|Captação / demanda de água|Clima / seca / calor|Agrotóxicos / resíduos / fogo","text","Codificação exploratória por palavras-chave em respostas abertas válidas; não é atribuição causal.");
q("melhorias","Percepções","Soluções sugeridas","melhorias_agua","protecao|infra|demanda|apoio","Proteção e restauração|Poços / armazenamento|Gestão da demanda|Apoio / orientação","text","Codificação exploratória por palavras-chave. As propostas não equivalem a obras aprovadas.");
q("genero","Perfil rural","Gênero declarado","genero","Feminino|Masculino|Outro","Feminino|Masculino|Outro","single","Perfil dos registros disponíveis, não composição demográfica municipal.");
q("idade","Perfil rural","Faixas etárias","idade","0|1|2|3","Até 39 anos|40–54 anos|55–64 anos|65 anos ou mais","age");
q("escolaridade","Perfil rural","Escolaridade","escolaridade","Sem escolaridade|Fundamental incompleto|Fundamental completo|Medio completo|Superior","Sem escolaridade|Fundamental incompleto|Fundamental completo|Médio completo|Superior");
q("posse","Perfil rural","Posse da terra","posse_terra","Propria|Arrendada|Parceria|Outro_posse","Própria|Arrendada|Parceria|Outras formas");
q("area","Perfil rural","Área das propriedades","tamanho_prop","0|1|2","Até 10 ha|Mais de 10 até 50 ha|Mais de 50 ha","area","Conversão de m² em hectares. Considera área total declarada, não área plantada.");
q("residencia","Perfil rural","Tempo de residência","tempo_res","0|1|2","Menos de 20 anos|20–39 anos|40 anos ou mais","residence");
q("te_disp","Governança","Disponibilidade: visão técnica","disponibilidade","Muito_adequada|Adequada|Regular|Critica|Muito_critica","Muito adequada|Adequada|Regular|Crítica|Muito crítica");
q("te_agrav","Governança","Agravamento percebido: visão técnica","agravamento","Sim|Nao|Nao_sei_avaliar","Agravamento percebido|Sem agravamento|Não sabe avaliar");
q("te_fatores","Governança","Pressões identificadas por técnicos","fatores_reducao","Mudancas_climaticas|Desmatamento|Mau_uso_solo|Falta_infra_hidrica|Aumento_demanda|Outros_fatores","Mudanças climáticas|Desmatamento|Mau uso do solo|Infraestrutura insuficiente|Aumento da demanda|Outras pressões","multi");
q("te_impactos","Governança","Impactos percebidos por técnicos","impactos_marcados","Red_produtividade|Perda_lavouras|Mortandade_animal|Aumento_custos|Exodo|Conflitos_agua|Outros_impactos","Menor produtividade|Perdas agrícolas|Mortandade animal|Custos maiores|Êxodo rural|Conflitos pela água|Outros impactos","multi");
q("te_segalim","Governança","Segurança alimentar: visão técnica","seguranca_alimentar","Sim|Nao|Parcialmente","Impacto percebido|Impacto não percebido|Impacto parcial");
q("te_manejo","Governança","Práticas de manejo: visão técnica","praticas_manejo","Pocos_cacimbas_te|Gotejamento_te|Aspersao_te|Barraginhas_te|Conservacao_solo_te|Sem_praticas_te|Cap_chuva_te|Reuso_te|Outros_praticas_te","Poços e cacimbas|Gotejamento|Aspersão|Barraginhas|Conservação do solo|Ausência de práticas|Captação de chuva|Reúso|Outras práticas","multi");
q("te_infra","Governança","Infraestrutura: visão técnica","infraestrutura","Suficiente|Parcialmente_suficiente|Insuficiente|Inexistente","Suficiente|Parcialmente suficiente|Insuficiente|Inexistente");
q("te_politicas","Governança","Políticas públicas: visão técnica","avaliacao_politicas","muito_ruim|ruim|regular|bom|muito_bom","Muito ruim|Ruim|Regular|Boa|Muito boa");
q("te_dificuldades","Governança","Barreiras identificadas por técnicos","dificuldades","Falta_recursos_te|Falta_info_te|Falta_AT_te|Falta_equip_te|Baixa_org_te|Outros_dif_te","Recursos|Informação|Assistência técnica|Equipamentos|Organização|Outras barreiras","multi");
q("te_qualidade","Governança","Qualidade da água: visão técnica","res_qualidade","Sim|Nao|Parcialmente","Percebe impactos|Não percebe impactos|Percepção parcial");
q("te_residuos","Governança","Resíduos mal geridos: visão técnica","residuos_mal_geridos","Emb_agrotox_te|Res_organicos_te|Esterco_dejetos_te|Res_domesticos_te|Outros_res_te","Embalagens de agrotóxicos|Orgânicos|Esterco e dejetos|Domésticos|Outros","multi");
q("te_tecnologias","Governança","Tecnologias propostas por técnicos","tecnologias","barrag|chuva|reuso|biogas|poco","Barraginhas|Cisternas / chuva|Reúso|Biodigestores|Poços","text");
q("te_programas","Governança","Programas mencionados por técnicos","programas","paa|pnae|pronaf|micro|anater|maria|edital","PAA|PNAE|PRONAF (menção)|Microcrédito|ANATER|Maria Terra|Editais / equipamentos","text");
q("te_acoes","Governança","Ações propostas por técnicos","acoes_resiliencia","agua|solo","Captação e armazenamento|Conservação e manejo do solo","text");
const patterns={
causas:[/desmat|mat(ar|aram) toda|matas ciliar/,/lavoura|soja|milho|plantio|pastagem/,/irrig|gastar agua|pocos|represa|tanque de peixe/,/falta de chuva|mudanc.*climat|estiagem|seca|mais quente/,/agrotoxic|veneno|entulho|barrenta|queimada/],
melhorias:[/nascente|matas ciliar|arvore|reflorest|replant|desmat/,/poco|tanque|cisterna|reservat/,/diminuir.*irrig|diminuir.*poco|economi|reduzir.*consumo/,/financeir|apoio|ajuda|orient/],
atividades:[/banana/,/mandioca|farinha/,/horta|hortalica|verdura|quiabo|jilo|pepino|maxixe/,/gado|vaca|bovin/,/galinha|frango/,/porco|suin/,/cana|rapadura/,/baru|cumbaru|bocaiuva|pequi|jatoba|extrativ/],
instituicoes:[/maria terra/,/senar|ateg/,/fase|ater/,/empaer/,/prefeitura|municip/,/cpt|unicafes|associa|cooperat/],
interesse:[/^(?!nao\b)(?:sim\b|.*interesse)/,/^nao\b/],
te_tecnologias:[/barrag/,/cisterna|chuva/,/reuso/,/biodigest/,/poco/],
te_programas:[/paa/,/pnae/,/pron[af]+/,/microcredito/,/anater/,/maria terra/,/edita|equipamento/],
te_acoes:[/captacao|armazenamento/,/conserva|manejo|regener/]
};
const bins={age:[[0,40],[40,55],[55,65],[65,150]],area:[[0,10.00001],[10.00001,50.00001],[50.00001,1e10]],residence:[[0,20],[20,40],[40,150]],depth:[[0,60],[60,100],[100,1e6]],flow:[[0,2.00001],[2.00001,1e6]]};
const pct=(k,n)=>n>=5?Math.round(k/n*1000)/10:null;
function num(x,area=false){const s=norm(x);const m=s.match(/\d+(?:[.,]\d+)?/);if(!m)return null;return area&&/m2|m²/.test(s)?Number(m[0].replace(/\./g,"").replace(",","."))/10000:Number(m[0].replace(",","."))}
function calc(id,rows,min=5){const pct=(k,n)=>n>=min?Math.round(k/n*1000)/10:null;const x=Q[id];const aliases={perdas:{Sim_Animal:"Sim_Animais"},disponibilidade:{Moderada:"Regular"},avaliacao_politicas:{boa:"bom",muito_boa:"muito_bom"}};const vals=rows.map(r=>aliases[x.field]?.[r[x.field]]??r[x.field]);let valid=[],count=[];
if(x.mode==="cross"){valid=rows.filter(r=>["Sim","Nao"].includes(r.reducao_agua)&&["Sim","Nao"].includes(r.agua_suficiente));count=[["Sim","Sim"],["Sim","Nao"],["Nao","Sim"],["Nao","Nao"]].map(([r,s])=>valid.filter(v=>v.reducao_agua===r&&v.agua_suficiente===s).length)}
else if(x.mode==="multi"||x.mode==="strategies"){valid=vals.filter(v=>Array.isArray(v)&&(v.length||x.mode==="strategies"));count=x.codes.map(c=>valid.filter(v=>c==="NONE"?v.length===0:v.includes(c)).length);if(x.mode==="strategies"){return x.codes.map((c,i)=>{if(["Captacao_chuva","Outras_estrategias"].includes(c)){let rr=rows.filter(r=>Array.isArray(r.estrategias)&&(!Object.hasOwn(r,"pseudonimizacao_confirmada")||r.estrategias.includes(c)));return pct(rr.filter(r=>r.estrategias.includes(c)).length,rr.length)}return pct(count[i],valid.length)})}}
else if(x.mode==="text"){valid=vals.map(norm).filter(v=>v&&!/^\s*(nao (soube|conseguiu|sabe)|\?+\s*$|nao respondeu)/.test(v));if(id==="interesse"){valid=valid.filter(v=>patterns[id].some(p=>p.test(v)))}count=patterns[id].map(p=>valid.filter(v=>p.test(v)).length)}
else if(bins[x.mode]){valid=vals.map(v=>num(v,x.mode==="area")).filter(v=>v!==null&&Number.isFinite(v)&&v>=0);count=bins[x.mode].map(([lo,hi])=>valid.filter(v=>v>=lo&&v<hi).length)}
else {valid=vals.filter(v=>x.codes.includes(v));count=x.codes.map(c=>valid.filter(v=>v===c).length)}
return count.map(c=>x.technical?(valid.length?Number(c>0):null):pct(c,valid.length))}
function build(rows,coms,date){const cm=new Map((coms||[]).map(c=>[String(c.id),c])),dedup=new Map();for(const r of rows||[]){if(!r||!["agricultor","tecnico","representante"].includes(r.tipo)||!r.id||r.tcle_assinado!==true||(r.pseudonimizacao_confirmada??r.anonimato_garantido)!==true)continue;const c=cm.get(String(r.comunidade_id));if(key(r.municipio||c?.municipio)!=="nossa senhora do livramento")continue;if(r.uf&&norm(r.uf)!=="mt")continue;dedup.set(String(r.id),r)}
const a=[...dedup.values()].filter(r=>r.tipo==="agricultor"),t=[...dedup.values()].filter(r=>r.tipo==="tecnico");let unknown=0;const covered=new Set();for(const r of a){const c=cm.get(String(r.comunidade_id)),n=catalogue.get(key(c?.nome||r.comunidade_nome||r.localidade));if(n)covered.add(n);else unknown++}
return {snapshot:{schema:2,municipio:"5106109",atualizado:date||new Date().toISOString().slice(0,10),cobertura:[...covered].sort((a,b)=>a.localeCompare(b,"pt-BR")),series:Object.fromEntries(Object.keys(Q).map(id=>[id,calc(id,Q[id].technical?t:a)]))},eligible:a.length>=5,unknown}}
function valid(s){return !!(s&&s.schema===2&&s.municipio==="5106109"&&/^\d{4}-\d{2}-\d{2}$/.test(s.atualizado)&&Array.isArray(s.cobertura)&&s.cobertura.every(n=>names.includes(n))&&new Set(s.cobertura).size===s.cobertura.length&&s.series&&Object.keys(s.series).length===Object.keys(Q).length&&Object.keys(Q).every(k=>Array.isArray(s.series[k])&&s.series[k].length===Q[k].labels.length&&s.series[k].every(v=>v===null||(typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=(Q[k].technical?1:100)&&(!Q[k].technical||Number.isInteger(v))))))}
function clean(s){if(!valid(s))throw Error("Resumo inválido");return {schema:2,municipio:"5106109",atualizado:s.atualizado,cobertura:[...s.cobertura],series:Object.fromEntries(Object.keys(Q).map(k=>[k,[...s.series[k]]]))}}
const signature=s=>JSON.stringify([s.cobertura.slice().sort(),Object.keys(Q).map(k=>s.series[k])]);
const presets={"Visão geral":["fontes","usos","reducao","perdas"],"Água":["fontes","usos","suficiencia","cruzamento"],"Saneamento":["tratamento","analise","residuos","destino"],"Produção e renda":["perdas","renda","atividades","area"],"Adaptação":["estrategias","apoio","instituicoes","interesse"],"Percepções":["causas","melhorias","reducao","contaminacao"],"Governança":["te_fatores","te_impactos","te_dificuldades","te_tecnologias"],"Perfil rural":["genero","idade","escolaridade","posse"]};
// Análise restrita ao dispositivo; não é uma versão publicável do snapshot.
function localCommunity(rows,coms,name){
 const cm=new Map((coms||[]).map(c=>[String(c.id),c])),dedup=new Map();
 for(const r of rows||[]){
  if(!r||r.tipo!=="agricultor"||!r.id||r.tcle_assinado!==true||(r.pseudonimizacao_confirmada??r.anonimato_garantido)!==true)continue;
  const c=cm.get(String(r.comunidade_id));
  if(key(r.municipio||c?.municipio)!=="nossa senhora do livramento"||(r.uf&&norm(r.uf)!=="mt"))continue;
  if(key(c?.nome||r.comunidade_nome||r.localidade)!==key(name))continue;
  dedup.set(String(r.id),r);
 }
 const a=[...dedup.values()];
 return {count:a.length,series:Object.fromEntries(Object.keys(Q).map(id=>[id,Q[id].technical?Q[id].labels.map(()=>null):calc(id,a,1)]))};
}
g.AquaPainel={names,Q,presets,key,build,valid,clean,signature,localCommunity};
})(typeof window!=="undefined"?window:globalThis);
