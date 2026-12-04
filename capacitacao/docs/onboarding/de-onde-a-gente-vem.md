# De onde a gente vem e que problema resolvemos?

> Tipo: **Explicação**

## Origem

O Gov Hub é um projeto do **Lab Livre**, o Laboratório de Competência em Software Livre da
Universidade de Brasília (UnB), que trabalha de forma interdisciplinar com inovação, participação e
transparência a partir de tecnologias abertas.

O projeto nasceu em **2024**, da parceria entre o Instituto de Pesquisa Econômica Aplicada (**Ipea**) e
o Lab Livre, juntando ciência, inovação, pesquisa e serviço público.

> **Ciência aplicada. Código compartilhado. Impacto multiplicado.**

<figure>
  <img src="../../assets/fotos/visita-ipea.jpg" width="1600" height="900" loading="lazy" alt="Cinco pessoas sorrindo diante de um painel com o logotipo de 60 anos do Ipea.">
</figure>

## O problema que a gente resolve

As informações do governo federal estão espalhadas em sistemas diferentes, e dados espalhados
dificultam decisões. A gente existe para fortalecer a capacidade do Estado de coordenar, gerir e
monitorar políticas públicas usando esses dados de forma integrada, com mais transparência e decisões
melhores.

O que a gente sonha é um país em que políticas e serviços públicos funcionem de forma mais justa,
efetiva e transparente, e em que as pessoas consigam compreender e influenciar as decisões do governo.

## Do dado espalhado à decisão

O Gov Hub é uma plataforma open source que funciona como uma camada de integração e qualificação de
dados. Informações que vivem em sistemas separados passam por quatro etapas nas nossas mãos:

1. **Integração**
2. **Padronização**
3. **Qualificação**
4. **Transformação**

No fim, viram insumos estratégicos para a gestão e para as políticas públicas.

<figure>
  <img src="../../assets/fotos/livro-govhub.jpg" width="1600" height="1066" loading="lazy" alt="Pessoa segurando no colo o livro Gov Hub, de capa roxa e laranja.">
</figure>

## Para quem a gente trabalha

- **Servidores públicos**, de quem trabalha com os dados a quem toma decisões.
- **Pesquisadores.**
- **Jornalistas.**
- **Organizações da sociedade civil.**

Uns trabalham diretamente com os dados e sentem o impacto no dia a dia; outros usam os dados e os traduzem
para a população.

## Com que sistemas a gente trabalha

A plataforma centraliza, organiza e compartilha dados de diferentes sistemas do governo federal, como o
**SIAFI**, o **Compras.gov**, o **TransfereGov** e o **SIAPE**. Os dados brutos viram informação útil e
pronta para uso, com coleta automatizada, tratamento técnico e organização em camadas.

## Nossa arquitetura de dados

Os dados saem das **fontes** (sistemas internos, APIs, bancos de dados, arquivos e eventos). Na
**ingestão**, o **Airflow** e jobs Python/SQL extraem esses dados e entregam no **lakehouse**, que usa o
**MinIO** como object storage e o **Apache Iceberg** como formato de tabela. Lá, os dados se organizam
na arquitetura medalhão: raw, bronze, silver e gold. O **Trino** faz o processamento e a consulta sobre as
tabelas Iceberg, e os dados chegam ao **consumo** em aplicações de IA (RAG) e em BI. O **OpenMetadata** e
o **Polaris + PostgreSQL** cuidam do catálogo e da governança. O Airflow e a governança estão em todas as
etapas. Clique na imagem para ver em tamanho cheio.

[![Arquitetura de dados do Gov Hub. Na linha de cima, da esquerda para a direita: origem (fontes: sistemas internos, APIs, bancos de dados, arquivos e eventos); ingestão (Airflow, com DAGs que orquestram ingestão, cargas, validações e transformações, e jobs Python/SQL, que extraem de APIs, bancos e arquivos e agendam e monitoram pipelines); lakehouse, com MinIO como object storage e Apache Iceberg como formato de tabela, e as camadas raw (dados originais em arquivos), bronze (dados ingeridos e padronização mínima), silver (limpeza, tipagem, conformidade e integração) e gold (métricas, visões de negócio e produtos analíticos); processamento e consulta (Trino: SQL interativo, consulta distribuída, exploração e federação sobre tabelas Iceberg); e consumo (RAG, para aplicações de IA, e BI, com dashboards, análises e exploração de dados). Embaixo, catálogo e governança: OpenMetadata (catálogo, descoberta, glossário, lineage, qualidade e owners) e Polaris + PostgreSQL (catálogo Iceberg, com o PostgreSQL via JDBC para persistência do catálogo). O catálogo se liga à ingestão (lineage dos pipelines), ao lakehouse (catálogo Iceberg e ponteiro do snapshot atual) e ao processamento (metadados técnicos e descoberta; resolução de tabelas, leitura e escrita). Em todas as etapas: Airflow, que orquestra ingestão e transformações, e governança, com acesso via catálogo, rastreabilidade e padronização.](../../assets/diagramas/arquitetura-de-dados.png?v=3)](../../assets/diagramas/arquitetura-de-dados.png?v=3)

## Nossas três frentes

- **Infraestrutura pública de dados:** bases e fluxos de dados integrados, documentados e padronizados.
- **Transparência:** dados públicos organizados e visualizações acessíveis publicadas.
- **Cultura de dados:** processos permanentes de troca, escuta e aprendizagem entre os atores envolvidos.

Quando terminar, clique em **Concluir e avançar**.
