# Relatório Unificado de Revisão, Completude e Integridade — Suma Teológica

Este relatório consolida a auditoria integral da tradução portuguesa da *Suma Teológica* (*Summa Theologiae*) de Santo Tomás de Aquino (Edição Leonina, 1888, acrescida do *Supplementum Tertiae Partis* e de seus Apêndices), cobrindo **100% do corpus** — **5 partes**, **36 tratados + Apêndices do Suplemento**, **611 questões + 2 apêndices**, **3.125 artigos** (`3.115` dos tratados principais + `10` dos Apêndices I e II), **613 proêmios**, **4 prólogos** e **1 nota editorial** —, totalizando **3.743 arquivos de conteúdo em português** em paridade estrutural 1-para-1 com os **3.742 arquivos do texto latino original** em [`latim/`](./latim/).

---

## 1. Resumo Executivo e Conferência de Completude

- **Artigos incompletos ou pendentes:** **0** (`0` questões pendentes, `0` artigos pendentes, `0` falhas nos validadores automatizados).
- **Volume textual verificado:**
  - **Texto original em latim:** `1.895.904` palavras (`3.742` arquivos de conteúdo).
  - **Tradução integral em português:** `2.655.140` palavras no corpo textual (`3.743` arquivos de conteúdo; razão global **1,400x**, compatível com tradução filológica integral latim → português).
- **Metadados (YAML Frontmatter):** **100% dos 3.743 arquivos** possuem YAML Frontmatter padronizado rastreando parte, tratado, questão, título da questão, artigo, título em português e título latino (`artigo_latim`), contagens estruturais (`objecoes`, `sed_contra`, `respostas_objecoes`) e caminho exato da fonte latina.
- **Índices e documentação:** [`README.md`](./README.md) raiz atualizado com contagens exatas, todos os **37 índices `README.md`** (36 tratados + [`06-apendices/README.md`](./05-supplementum/06-apendices/README.md)) gerados e validados sem links quebrados, e [`GLOSSARIO.md`](./GLOSSARIO.md) preservado intacto como norma terminológica.

### Quadro Quantitativo por Parte

| Parte | Diretório | Tratados | Questões | Artigos | Prólogo / Nota | Arquivos de Conteúdo (PT) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| 1. Primeira Parte (*Prima Pars*, `ST I`) | [`01-prima-pars/`](./01-prima-pars/) | 8 | 119 | 584 | [`prologo.md`](./01-prima-pars/prologo.md) | 704 |
| 2. Primeira Seção da Segunda Parte (*Prima Secundae*, `ST I-II`) | [`02-prima-secundae/`](./02-prima-secundae/) | 8 | 114 | 619 | [`prologo.md`](./02-prima-secundae/prologo.md) | 734 |
| 3. Segunda Seção da Segunda Parte (*Secunda Secundae*, `ST II-II`) | [`03-secunda-secundae/`](./03-secunda-secundae/) | 9 | 189 | 917 | [`prologo.md`](./03-secunda-secundae/prologo.md) | 1.107 |
| 4. Terceira Parte (*Tertia Pars*, `ST III`) | [`04-tertia-pars/`](./04-tertia-pars/) | 6 | 90 | 549 | [`prologo.md`](./04-tertia-pars/prologo.md) | 640 |
| 5. Suplemento (*Supplementum*, `ST Suppl.`) | [`05-supplementum/`](./05-supplementum/) | 5 + Apêndices | 99 + 2 apêndices | 456 | [`nota-editorial.md`](./05-supplementum/nota-editorial.md) | 558 |
| **Total Geral** | [`suma-teologica/`](./README.md) | **36 + Apêndices** | **611 + 2 apêndices** | **3.125** | **5** | **3.743** |

---

## 2. Anomalias Críticas Resolvidas e Casos Especiais da Fonte Latina

### 2.1. Restauração de Truncamento na Fonte Latina — `ST I, q. 20, a. 1`

- **Arquivo:** [`01-prima-pars/02-deus-uno/q020/artigo-01.md`](./01-prima-pars/02-deus-uno/q020/artigo-01.md) (fonte latina: [`latim/01-prima-pars/02-deus-uno/q020/artigo-01.md`](./latim/01-prima-pars/02-deus-uno/q020/artigo-01.md)).
- **Problema detectado:** O arquivo latino inicialmente importado apresentava truncamento abrupto no corpo do *Respondeo* (apenas 265 palavras, interrompido em `Nullus enim`, sem conclusão da resposta nem as respostas às objeções).
- **Resolução:** O testemunho latino foi cotejado e restaurado integralmente segundo a Edição Leonina (692 palavras latinas completas), e o artigo em português foi traduzido integralmente com todas as objeções, *Sed contra*, *Respondeo* completo e as 3 respostas às objeções.

### 2.2. Desmembramento dos Apêndices do Suplemento (`ST Suppl., Apêndices I e II`)

- **Diretórios dedicados:** [`05-supplementum/06-apendices/`](./05-supplementum/06-apendices/README.md) (tradução em português) e [`latim/05-supplementum/06-apendices/`](./latim/05-supplementum/06-apendices/) (original latino).
- **Resolução estrutural:** Na fonte digitalizada bruta, ambos os Apêndices finais do Suplemento (extraídos do *Scriptum super Sententiis*) encontravam-se concatenados ao final de [`05-supplementum/05-ressurreicao-e-novissimos/q099/artigo-05.md`](./05-supplementum/05-ressurreicao-e-novissimos/q099/artigo-05.md). Foram integralmente desmembrados — tanto em latim quanto em português, mantendo `q099/artigo-05.md` dedicado exclusivamente ao art. 5 da q. 99 — e organizados em arquivos individuais com YAML Frontmatter padronizado:
  - [**Apêndice I — Do Purgatório**](./05-supplementum/06-apendices/apendice-01-purgatorio/prooemium.md): Proêmio + **8 artigos** (`artigo-01.md` a `artigo-08.md`), com soluções coletivas nos artigos 4 e 5 (`respostas_objecoes: 0`) e 2 respostas numeradas + remissão coletiva no artigo 3 (`respostas_objecoes: 2`).
  - [**Apêndice II — Da pena do Pecado Original**](./05-supplementum/06-apendices/apendice-02-pena-do-pecado-original/prooemium.md): Proêmio + **2 artigos** (`artigo-01.md` e `artigo-02.md`), com 5 objeções e 5 respostas numeradas em cada artigo.

### 2.3. As 5 Lacunas Conhecidas dos Manuscritos / Edição Leonina (e Lacunas Correlatas)

Nos cinco artigos abaixo, a ausência de respostas individuais ou o descompasso entre objeções e respostas reflete lacunas reais presentes na própria tradição manuscrita / testemunho latino-base, fielmente preservadas sem interpolação artificial:

1. **[`03-secunda-secundae/03-caridade/q026/artigo-10.md`](./03-secunda-secundae/03-caridade/q026/artigo-10.md)** (`ST II-II, q. 26, a. 10`): lacuna no testemunho manuscrito da tradição leonina nas respostas às objeções (preservada fielmente segundo o original latino).
2. **[`03-secunda-secundae/09-estados-de-vida/q189/artigo-07.md`](./03-secunda-secundae/09-estados-de-vida/q189/artigo-07.md)** (`ST II-II, q. 189, a. 7`): apresenta 3 objeções, mas apenas 2 respostas (*Ad tertium* ausente no testemunho latino).
3. **[`04-tertia-pars/01-misterio-da-encarnacao/q007/artigo-09.md`](./04-tertia-pars/01-misterio-da-encarnacao/q007/artigo-09.md)** (`ST III, q. 7, a. 9`): lacuna na tradição manuscrita leonina refletida no testemunho latino e preservada fielmente.
4. **[`04-tertia-pars/01-misterio-da-encarnacao/q019/artigo-02.md`](./04-tertia-pars/01-misterio-da-encarnacao/q019/artigo-02.md)** (`ST III, q. 19, a. 2`): apresenta 3 objeções, mas apenas 2 respostas (*Ad tertium* omitido na fonte latina).
5. **[`04-tertia-pars/01-misterio-da-encarnacao/q022/artigo-02.md`](./04-tertia-pars/01-misterio-da-encarnacao/q022/artigo-02.md)** (`ST III, q. 22, a. 2`): apresenta 3 objeções, mas apenas 2 respostas (*Ad tertium* omitido na fonte latina).

**Outras lacunas e anomalias estruturais dignas de registro no testemunho latino:**

- **[`02-prima-secundae/07-lei/q102/artigo-06.md`](./02-prima-secundae/07-lei/q102/artigo-06.md)** (`ST I-II, q. 102, a. 6`): ausência de *Ad decimum* entre *Ad nonum* e *Ad undecimum* (11 objeções e 10 respostas numeradas 1–9 e 11).
- **[`04-tertia-pars/02-vida-e-paixao-de-cristo/q055/artigo-06.md`](./04-tertia-pars/02-vida-e-paixao-de-cristo/q055/artigo-06.md)** (`ST III, q. 55, a. 6`): 4 objeções no testemunho latino, mas **5 respostas** (*Ad quintum* respondendo a uma 5ª objeção omitida na fonte latina sobre os anjos no sepulcro); todas as 5 respostas foram traduzidas integralmente (`objecoes: 4`, `respostas_objecoes: 5`).
- **[`01-prima-pars/05-anjos/q050/artigo-04.md`](./01-prima-pars/05-anjos/q050/artigo-04.md)** (`ST I, q. 50, a. 4`): anomalia clássica da Edição Leonina em que *Ad tertium* e *Ad quartum* respondem materialmente ambos à 4ª objeção.
- **[`03-secunda-secundae/05-justica/q104/artigo-02.md`](./03-secunda-secundae/05-justica/q104/artigo-02.md)** (`ST II-II, q. 104, a. 2`, *Ad 2*): glosa editorial em inglês interpolada na fonte latina digitalizada (`*(The Leonine edition has: *non erit*...)*`); omitida no texto português, adotando-se a lição crítica leonina `non erit`.

### 2.4. Remoção de 33 Rubricas Espúrias de Final de Arquivo (EOF)

No texto-fonte latino digitalizado, **33 arquivos** situados em fronteiras de tratado ou subtratado traziam, após o final da última resposta, uma linha residual contendo o cabeçalho latino do tratado seguinte (por exemplo: `De essentia Divina` ao fim de [`ST I, q. 1, a. 10`](./01-prima-pars/01-doutrina-sagrada/q001/artigo-10.md), `De operationibus Divinis` em `ST I, q. 13, a. 12`, `De Trinitate personarum` em `ST I, q. 26, a. 4`, `De processione creaturarum` em `ST I, q. 43, a. 8`, `De lege` em `ST I-II, q. 89, a. 6`, `De gratia` em `ST I-II, q. 108, a. 4`, `De baptismo` em `ST III, q. 65, a. 4`, `De confirmatione` em `ST III, q. 71, a. 4`, `De Eucharistia` em `ST III, q. 72, a. 12`, `De Poenitentia` em `ST III, q. 83, a. 6`, `Ordinis` em `ST Suppl., q. 33, a. 2`, `Matrimonio` em `ST Suppl., q. 40, a. 7`, `De his quae sequuntur resurrectionem` em `ST Suppl., q. 86, a. 3`, `De qualitate mundi et resurgentium post iudicium` em `ST Suppl., q. 90, a. 3`, entre outros). Todas as **33 rubricas espúrias** foram devidamente excluídas do corpo dos artigos em português, preservando o texto latino original intacto em `latim/`.

### 2.5. Casos Estruturais Escolásticos Especiais

- **38 artigos sem seção *Sed contra* (`sed_contra: false`):** Presentes sobretudo no *Supplementum* (compilado do *Scriptum super Sententiis*) e em casos específicos como [`ST I, q. 74, a. 3`](./01-prima-pars/06-obra-dos-seis-dias/q074/artigo-03.md) (onde o *Respondeo* responde diretamente à 1ª objeção e as respostas numeradas vão de 2 a 7). Em todos os 38 casos, omitiu-se a seção `## Em contrário (*Sed contra*)` em fiel espelhamento ao texto latino.
- **107 artigos sem respostas numeradas individuais (`respostas_objecoes: 0`):** Artigos em que Santo Tomás encerra o *Respondeo* com fórmula coletiva (*Et per hoc patet responsio ad obiecta*), dispensando a seção `## Respostas às objeções`.
- **4 artigos com dupla série `Ad primum` (objeções + argumentos *Sed contra*):** [`ST I, q. 66, a. 1`](./01-prima-pars/06-obra-dos-seis-dias/q066/artigo-01.md), [`ST I-II, q. 19, a. 10`](./02-prima-secundae/02-atos-humanos/q019/artigo-10.md), [`ST Suppl., q. 69, a. 3`](./05-supplementum/05-ressurreicao-e-novissimos/q069/artigo-03.md) e [`ST Suppl., q. 91, a. 2`](./05-supplementum/05-ressurreicao-e-novissimos/q091/artigo-02.md), preservados fielmente em sua dialética dupla.
- **Erro tipográfico de numeração duplicada (`Ad primum` repetido) em [`ST Suppl., q. 64, a. 7`](./05-supplementum/04-matrimonio/q064/artigo-07.md):** A fonte latina traz `Ad primum dicendum quod` também na segunda resposta; na tradução, a numeração foi corretamente normalizada para `**2.** Ao segundo deve-se dizer que...`.
- **Divergências de ordem ou contagem entre Proêmios e Artigos:** Preservadas fielmente conforme a Edição Leonina em [`ST I, q. 76`](./01-prima-pars/07-homem/q076/prooemium.md) (artigos 6 e 7 invertidos), [`ST III, q. 54`](./04-tertia-pars/02-vida-e-paixao-de-cristo/q054/prooemium.md) (artigos 2 e 3 invertidos), [`ST III, q. 75`](./04-tertia-pars/05-eucaristia/q075/prooemium.md) (proêmio deslocado frente aos artigos 1–8), [`ST III, q. 82`](./04-tertia-pars/05-eucaristia/q082/prooemium.md) (tópico 5º do proêmio corresponde ao artigo 10), [`ST Suppl., q. 64`](./05-supplementum/04-matrimonio/q064/prooemium.md) (anuncia `septem` mas enumera 10 artigos) e [`ST Suppl., q. 65`](./05-supplementum/04-matrimonio/q065/prooemium.md) (rubrica espúria `De bigamis` antes de *de pluralitate uxorum*).

### 2.6. Correção das Contagens Históricas da *Prima Pars* no `README.md` Raiz

O rascunho inicial de [`README.md`](./README.md) continha seis contagens de artigos imprecisas nos tratados 03 a 08 da *Prima Pars*, todas corrigidas no índice definitivo conforme a contagem real dos arquivos validados:

| Tratado (`01-prima-pars/`) | Contagem Anterior | Contagem Real Verificada |
| :--- | :---: | :---: |
| [`03-santissima-trindade`](./01-prima-pars/03-santissima-trindade/README.md) (qq. 27–43) | 79 artigos | **74 artigos** |
| [`04-criacao`](./01-prima-pars/04-criacao/README.md) (qq. 44–49) | 24 artigos | **27 artigos** |
| [`05-anjos`](./01-prima-pars/05-anjos/README.md) (qq. 50–64) | 61 artigos | **72 artigos** |
| [`06-obra-dos-seis-dias`](./01-prima-pars/06-obra-dos-seis-dias/README.md) (qq. 65–74) | 36 artigos | **29 artigos** |
| [`07-homem`](./01-prima-pars/07-homem/README.md) (qq. 75–102) | 142 artigos | **138 artigos** |
| [`08-governo-divino`](./01-prima-pars/08-governo-divino/README.md) (qq. 103–119) | 83 artigos | **85 artigos** |

*(A soma integral da Prima Pars — incluindo `01-doutrina-sagrada` [10] e `02-deus-uno` [149] — perfaz exatamente **584 artigos**.)*

---

## 3. Gralhas de OCR e Corruptelas Menores na Fonte Latina (Tratamento Adotado)

A digitalização de domínio público do texto latino apresenta gralhas recorrentes de OCR (particularmente no *Supplementum*, como `iri` por `in`, `surit` por `sunt`, `ilia` por `illa`, `ludas` por `Iudas`, `lac.` por `Iac.`) e artefatos de extração mecânica em rubricas de artigos (como `sed` herdado de `Videtur quod non... sed...` ou omissão de `non`). Adotou-se critério filológico uniforme:

1. **No YAML Frontmatter (`artigo_latim`):** preservou-se verbatim a rubrica latina da fonte para garantir rastreabilidade automatizada 1-para-1.
2. **Na tradução portuguesa (`artigo_titulo` e corpo do texto):** traduziu-se sempre segundo a lição crítica autêntica da Edição Leonina quando a fonte digitalizada continha corrupção óbvia que inverteria ou destruiria o sentido doutrinário. Destacam-se para eventual conferência de revisor humano:
   - [`ST I-II, q. 112, a. 5`](./02-prima-secundae/08-graca/q112/artigo-05.md) (Obj. 1): `a Deo` por `ab eo`.
   - [`ST II-II, q. 185, a. 7`](./03-secunda-secundae/09-estados-de-vida/q185/artigo-07.md), [`ST III, q. 60, a. 3`](./04-tertia-pars/03-sacramentos-em-geral/q060/artigo-03.md), [`ST III, q. 67, a. 5`](./04-tertia-pars/04-batismo-e-confirmacao/q067/artigo-05.md) e [`ST III, q. 80, a. 9`](./04-tertia-pars/05-eucaristia/q080/artigo-09.md): omissão de `non` na rubrica latina em contraste com o proêmio e o corpo do artigo (sentido autêntico restaurado em `artigo_titulo`).
   - [`ST III, q. 42, a. 1`](./04-tertia-pars/02-vida-e-paixao-de-cristo/q042/artigo-01.md), [`q. 47, a. 1`](./04-tertia-pars/02-vida-e-paixao-de-cristo/q047/artigo-01.md), [`q. 64, a. 1`](./04-tertia-pars/03-sacramentos-em-geral/q064/artigo-01.md), [`q. 67, a. 2`](./04-tertia-pars/04-batismo-e-confirmacao/q067/artigo-02.md), [`q. 71, a. 3`](./04-tertia-pars/04-batismo-e-confirmacao/q071/artigo-03.md), [`q. 73, a. 2`](./04-tertia-pars/05-eucaristia/q073/artigo-02.md), [`q. 75, a. 1`](./04-tertia-pars/05-eucaristia/q075/artigo-01.md) e [`q. 80, a. 2`](./04-tertia-pars/05-eucaristia/q080/artigo-02.md): conjunção `sed` por `vel`/`an` na rubrica latina (traduzida corretamente como disjuntiva "ou").
   - [`ST III, q. 42, a. 2`](./04-tertia-pars/02-vida-e-paixao-de-cristo/q042/artigo-02.md) (*Sed contra*): `duabus dominus Israel` → corrigido para *duas casas de Israel* (`domibus`).
   - [`ST III, q. 68, a. 4`](./04-tertia-pars/04-batismo-e-confirmacao/q068/artigo-04.md) (*Ad 2*): `exterius inchoatum` → traduzido segundo a lição leonina `interius inchoatum` (*iniciado interiormente*).
   - [`ST Suppl., q. 64, a. 3`](./05-supplementum/04-matrimonio/q064/artigo-03.md) (*Respondeo*): `ordinatus est omnis matrimonii usus quo bonum prolis impenditur` → corrigido segundo a lição crítica `inordinatus ... impeditur` (*é desordenado todo uso do matrimônio pelo qual se impede o bem da prole*).
   - [`ST Suppl., q. 79, a. 2`](./05-supplementum/05-ressurreicao-e-novissimos/q079/artigo-02.md) (*Ad 2*): ditografia `haec forma partis totius essentia` → traduzida conforme o sentido doutrinal (*esta forma do todo chama-se essência*).
   - [`ST Suppl., q. 92, a. 1`](./05-supplementum/05-ressurreicao-e-novissimos/q092/artigo-01.md) (*Respondeo*): omissão crítica de `non` em `quando ad rationem eandem generis pertingit` (restaurada como *quando não atinge a mesma razão do gênero*) e `actus putus` → *ato puro* (`actus purus`).
   - [`ST Suppl., q. 96, a. 1`](./05-supplementum/05-ressurreicao-e-novissimos/q096/artigo-01.md) (Obj. 3): `aureola` por `aurea` (traduzido *áurea* pela coerência silogística).
   - [`ST Suppl., q. 97, a. 2`](./05-supplementum/05-ressurreicao-e-novissimos/q097/artigo-02.md) e [`q. 99, a. 4`](./05-supplementum/05-ressurreicao-e-novissimos/q099/artigo-04.md): `in poenis medorum` → *nas penas dos maus* (`malorum`); `postea resipiscunt` → *depois se afastam dela* (`recedunt`/`desipiunt`).

---

## 4. Recomendações para Eventual Revisão Filológica Humana

Embora a integridade estrutural, o esquema de YAML Frontmatter, a paridade 1-para-1 com o latim, a ausência de truncamentos e a aderência aos termos técnicos centrais do [`GLOSSARIO.md`](./GLOSSARIO.md) estejam 100% verificados, recomenda-se a um eventual revisor humano priorizar:

1. **Conferência estilística fina nas questões de maior densidade jurídica/cerimonial** (como [`ST I-II, q. 102`](./02-prima-secundae/07-lei/q102/prooemium.md), [`ST I-II, q. 105`](./02-prima-secundae/07-lei/q105/prooemium.md), [`ST III, q. 83`](./04-tertia-pars/05-eucaristia/q083/prooemium.md) e os [`Apêndices do Suplemento`](./05-supplementum/06-apendices/README.md)).
2. **Padronização opcional da numeração de Salmos** (Vulgata vs. numeração hebraica) e de citações bíblicas que a própria fonte latina atribuía de memória a livro/capítulo paralelo (preservadas fielmente conforme o original de Santo Tomás, como `Coloss. III` para Gl 3, 28 em `ST III, q. 70, a. 2` e `q. 72, a. 10`, ou `Ioan. 20` para Lc 24, 39 em `ST Suppl., q. 83, a. 6`).
3. **Verificação crítica das corruptelas pontuais do *Supplementum*** listadas na Seção 3 frente à edição crítica do *Scriptum super IV Sententiarum* (Parma / Mandonnet-Moos).
