/* AQUA-CAMPO: publicacao municipal. Sem dados individuais. */
(function(g){
"use strict";
const norm=x=>String(x??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const aliases={"nossa senora do livramento":"nossa senhora do livramento","faval":"distrito faval","coxo":"coxo","coxos":"coxo","cumbaru":"cumbaru","carraratinho":"carrapatinho","sao manuel do pari":"sao manoel do pari","sao manoel do rari":"sao manoel do pari","sao manuel do rari":"sao manoel do pari","c quilombo":"quilombo","ag uacu monjolo":"aguacu monjolo","laginha de cima":"lajinha de cima","laginha de baixo":"lajinha de baixo","campo agre de baixo":"campo alegre de baixo"};
const key=x=>aliases[norm(x)]||norm(x);
const names=["Cachoeirinha","Buriti Grande","Cumbarú","Coxo","Brumado","Carrapatinho","Buriti do Atalho","Chapadão","Distrito Faval","São Manoel do Pari","Aguaçu Monjolo","Atoledo","Bela Grama","Quilombo","Cabeceira","Cabocla","Campina de Baixo","Campina de Cima","Campo Alegre de Cima","Cascavel","Chico Leite","Cristal","Espinhalzinho","Lagoa de Baixo","Lagoa de Cima","Limoeiro","Paratudal","Paratudo","Rio dos Peixes","São Gonçalo","Seco","Serragem","Pirizal","Ribeirão dos Cocais","Tatu","Volta do Bananal","Brejal","Campo Alegre de Baixo","Cedral de Baixo","Figueiral","Mangueiral","Mata Cavalo","Mata Cavalo de Cima","Mata Cavalo de Baixo","Capim Verde","Mutuca","Lajinha de Cima","Lajinha de Baixo","Tanque Fundo","Nossa Senhora da Guia","Aterrado","Capão Redondo","Barreiros","Jacaré dos Pretos","Pai André","Cabeceira do Santana","Valo Verde"];
const lookup=new Map(names.map(n=>[key(n),n]));
const fields={
pocos:["Poços artesianos","fontes_agua",["Poco_artesiano"],"array"],
corregos:["Córregos","fontes_agua",["Corrego","Rio"],"array"],
nascentes:["Nascentes","fontes_agua",["Nascentes"],"array"],
armazenamento:["Caixas elevadas","armazenamento",["Cx_elevada"],"array"],
economia:["Economia de água / irrigação econômica informada","estrategias",["Irrigacao_economica"],"array"],
cinzas:["Reúso e/ou águas cinzas informado","estrategias",["Aguas_cinzas","Reuso"],"array"],
chuva:["Captação de chuva indicada (registros com opção disponível)","estrategias",["Captacao_chuva"],"array"],
apoio:["Apoio técnico informado (atual ou anterior)","apoio_tecnico",["Sim"],"binary"],
renda:["Redução de renda relatada","reducao_renda",["Sim"],"binary"],
reducao:["Redução da disponibilidade de água relatada","reducao_agua",["Sim"],"binary"],
insuficiencia:["Água insuficiente no momento do diagnóstico","agua_suficiente",["Nao"],"binary"],
perdas:["Perdas de cultivos e/ou animais registradas","perdas",["Sim_Cultura","Sim_Animal","Sim_Animais","Sim_Ambos"],"loss"],
area:["Redução da área cultivada","estrategias",["Reducao_area"],"array"],
semtrat:["Ausência de tratamento informado","tratamento_agua",["Trat_nao"],"array"],
semanalise:["Ausência de coleta/análise informada","coleta_analise",["Nao"],"binary"],
mudanca:["Mudança de culturas","estrategias",["Mudanca_culturas"],"array"]
};
const band=(n,k)=>n<5?"indisponivel":k/n>=.75?"muito":k/n>=.5?"recorrente":k/n>=.25?"moderada":"baixa";
const order={muito:4,recorrente:3,moderada:2,baixa:1,indisponivel:0};
const labels={muito:"Muito recorrente",recorrente:"Recorrente",moderada:"Ocorrência moderada",baixa:"Baixa ocorrência",indisponivel:"Dados insuficientes"};
function build(rows,coms,date){
const m=new Map((coms||[]).map(c=>[String(c.id),c]));
const seen=new Map();
for(const r of rows||[]){
if(!r||r.tipo!=="agricultor"||r.tcle_assinado!==true||(r.pseudonimizacao_confirmada??r.anonimato_garantido)!==true||!r.id) continue;
const c=m.get(String(r.comunidade_id));
const mun=key(r.municipio||c?.municipio);
if(mun!=="nossa senhora do livramento"||norm(r.uf||c?.uf)!=="mt")continue;
seen.set(String(r.id),r);
}
const a=[...seen.values()];
const covered=new Set();let unknown=0;
for(const r of a){
const c=m.get(String(r.comunidade_id));
const n=lookup.get(key(c?.nome||r.comunidade_nome||r.localidade));
if(n) covered.add(n);else unknown++;
}
const metrics={};
for(const [id,[label,field,positives,type]] of Object.entries(fields)){
let n=0,k=0;
for(const r of a){
const v=r[field];
if(type==="array"){
if(!Array.isArray(v))continue;
// A opção de captação foi removida do formulário em novembro de 2026.
if(id==="chuva" && Object.hasOwn(r,"pseudonimizacao_confirmada") && !v.includes("Captacao_chuva"))continue;
if(!v.length&&field!=="estrategias")continue;
n++;if(v.some(x=>positives.includes(x)))k++;
}else{
const valid=type==="binary"?["Sim","Nao"]:["Sim_Cultura","Sim_Animal","Sim_Animais","Sim_Ambos","Nao"];
if(!valid.includes(v))continue;
n++;if(positives.includes(v))k++;
}}
metrics[id]=band(n,k);
}
return {snapshot:{schema:1,municipio:"5106109",atualizado:date||new Date().toISOString().slice(0,10),cobertura:[...covered].sort((a,b)=>a.localeCompare(b,"pt-BR")),indicadores:metrics},eligible:a.length>=5,unknown};
}
function valid(s){return s&&s.schema===1&&s.municipio==="5106109"&&/^\d{4}-\d{2}-\d{2}$/.test(s.atualizado)&&Array.isArray(s.cobertura)&&s.cobertura.every(n=>names.includes(n))&&new Set(s.cobertura).size===s.cobertura.length&&s.indicadores&&Object.keys(s.indicadores).length===Object.keys(fields).length&&Object.keys(fields).every(k=>Object.hasOwn(order,s.indicadores[k]));}
function clean(s){if(!valid(s))throw Error("Resumo inválido");return {schema:1,municipio:"5106109",atualizado:s.atualizado,cobertura:[...s.cobertura],indicadores:Object.fromEntries(Object.keys(fields).map(k=>[k,s.indicadores[k]]))};}
function signature(s){return JSON.stringify([s.cobertura.slice().sort(),s.indicadores]);}
g.AquaPainel={names,fields,labels,order,key,build,valid,clean,signature};
})(typeof window!=="undefined"?window:globalThis);
