# 💧 AQUA-CAMPO

**App PWA para coleta offline de entrevistas qualitativas**

Projeto: *Impactos da Escassez Hídrica na Agricultura Familiar da Região do Vale do Rio Cuiabá*

**Pesquisadora:** Maria Silvina da Cruz Gonçalves
**Orientador:** Prof. Dr. Ernandes Sobreira Oliveira Junior
**Instituição:** UNEMAT / ProfAgua — Cáceres-MT

---

## Arquivos do projeto

```
aqua-campo/
├── index.html      ← app principal
├── manifest.json   ← identidade do PWA
├── sw.js           ← service worker (offline)
├── icon-192.png    ← ícone do app
├── icon-512.png    ← ícone do app (alta resolução)
└── README.md
```

---

## Como publicar no GitHub Pages

### 1. Criar repositório no GitHub

- Acesse https://github.com → **New repository**
- Nome sugerido: `aqua-campo`
- Visibilidade: **Public**
- Clique em **Create repository**

### 2. Fazer upload dos arquivos

No repositório criado, clique em **"uploading an existing file"** e faça upload de todos os 5 arquivos:
- `index.html`
- `manifest.json`
- `sw.js`
- `icon-192.png`
- `icon-512.png`

Clique em **Commit changes**.

### 3. Ativar GitHub Pages

- No repositório → **Settings** → **Pages** (menu lateral)
- Em "Source": selecione **Deploy from a branch**
- Branch: **main** / pasta: **/ (root)**
- Clique em **Save**

Aguarde ~2 minutos. A URL do app será:
```
https://SEU-USUARIO.github.io/aqua-campo/
```

---

## Como a pesquisadora instala no celular

1. Abrir o link no **Chrome** (Android) ou **Safari** (iPhone)
2. Chrome: menu **⋮** → **"Adicionar à tela inicial"**
3. Safari: botão compartilhar **□↑** → **"Adicionar à Tela de Início"**
4. Confirmar → ícone aparece na tela inicial como app

**Pronto.** O app funciona 100% offline após o primeiro acesso.

---

## Como os dados são salvos offline

| Camada | Tecnologia | O que faz |
|--------|-----------|-----------|
| 1 | localStorage | Salva instantaneamente a cada entrevista |
| 2 | IndexedDB | Banco robusto do navegador |  
| 3 | sessionStorage | Cópia da sessão atual |
| 4 | Service Worker | Cache do app completo offline |

Os dados ficam gravados no Chrome do celular da pesquisadora. Ela pode fazer N entrevistas, fechar o app, reabrir — tudo acumula.

**Quando tiver internet:** abre o app → aba Exportar → baixa JSON ou CSV com todas as entrevistas.

---

## Atualizar o app

Para atualizar após mudanças:
1. Edite os arquivos localmente
2. No GitHub, clique no arquivo → **Edit** (lápis) → salve
3. O service worker atualiza automaticamente no próximo acesso com internet

## Painel por município: dados locais, sem publicação

Abra o **Painel por município** pelo app ou por **Abrir JSON / outra cidade** no
painel público. Confirme a autorização e escolha o backup de entrevistas criado
em **Exportar → Backup JSON**, ou **Usar dados deste aparelho**. Depois, selecione
o município e a UF. Este painel não substitui nem republica o diagnóstico
público de Livramento. Um arquivo de resumo de gráficos não contém entrevistas
e não pode ser importado nesse painel.

As entrevistas sem autorização/pseudonimização registrada, localização
incompatível ou município/UF ausentes não entram nos indicadores. A opção para
registros antigos sem UF requer confirmação expressa e só se aplica quando o
próprio backup identifica uma única UF para aquele nome de município. Técnicos
e representantes são contados à parte. Valores usam apenas respostas válidas;
zero respostas positivas não é o mesmo que nenhum dado válido.

**Vozes do campo** aceita trechos literais conferidos, com autorização e sem
dados identificáveis, separados por município. Os recortes adicionados no
painel ficam apenas na sessão atual, sem sincronização nem publicação.

## Escopo das perguntas e uso responsável

O roteiro em uso não coleta os antigos blocos III e IV (fontes/poços,
armazenamento, usos, tratamento, coleta para análise e contaminação da água),
nem informação sobre existência de fossa. As análises e resumos públicos não
usam esses campos. Guardar um backup histórico autorizado não o transforma
em uma base pública; o backup completo anterior não é apagado pela atualização.

O CEP/UNEMAT, CAAE 94477825.5.0000.5166 e parecer 8.254.180 identificam
apenas o estudo original de Livramento, conforme a qualificação. O aplicativo
não possui aprovação ética genérica. Projetos de pesquisa e ações de extensão
devem avaliar suas próprias obrigações e a permissão para divulgação.

O painel municipal consulta o armazenamento da coleta no mesmo navegador
(inclusive a cópia de segurança do IndexedDB). Um arquivo selecionado é lido
somente nessa aba: para reaproveitá-lo em outro momento, mantenha o backup e
abra-o novamente, ou faça a importação na própria coleta e use a base do
navegador. O painel não cria uma cópia persistente do backup.

O mapa usa o limite oficial do IBGE (em Livramento, o arquivo já fornecido no
projeto). Ele só marca coordenadas do cadastro de comunidades, se estiverem
dentro do município, e ignora coordenadas individuais. Para outras cidades,
a requisição ao IBGE utiliza exclusivamente a UF e o código oficial público;
a indisponibilidade do mapa não interrompe os gráficos.
