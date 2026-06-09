# Documento de Design de Software (SDD) — ObraFlow

**Projeto:** ObraFlow — Gerenciador Inteligente de Obras  
**Autor:** Antigravity AI  
**Data:** 08 de Junho de 2026  
**Versão:** 1.0.0  
**Status:** Aprovado  

---

## 1. Visão Geral e Objetivos

O **ObraFlow** é uma solução SaaS projetada para engenheiros, arquitetos e mestres de obras que enfrentam dificuldades na gestão de insumos, orçamentos e compras. O maior gargalo em canteiros de obras reside na transição entre o planejamento no papel (ou PDFs de projetos/tabelas) e o processo real de compras.

### Problemas Resolvidos:
1. **Digitação Manual Ineficiente:** Erros e perda de tempo ao transcrever listas de materiais de projetos arquitetônicos ou complementares.
2. **Falta de Associação Cronológica:** Dificuldade de saber *quando* comprar cada material devido à falta de vínculo claro com as etapas da obra.
3. **Listas de Compras Desorganizadas:** Compras excessivas ou insuficientes por falta de consolidação de dados por etapa e fornecedor.

### Solução Proposta:
Uma plataforma web intuitiva que permite:
* Importar documentos (PDF, planilhas) e extrair materiais usando inteligência artificial.
* Vincular insumos extraídos diretamente a etapas cronológicas da obra (ex: Fundação, Alvenaria, Acabamento).
* Consolidar e exportar listas de compras otimizadas para cotação e aquisição.

---

## 2. Requisitos do Sistema

### 2.1 Requisitos Funcionais (RF)
* **RF-01:** O sistema deve permitir a importação de arquivos de documentos (PDFs, planilhas Excel ou imagens) contendo especificações de materiais.
* **RF-02:** O sistema deve processar o documento importado e extrair os itens com nome, quantidade e unidade de medida.
* **RF-03:** O usuário deve ser capaz de criar, renomear e excluir etapas da obra (ex: Fundação, Estrutura, Instalações, Acabamento).
* **RF-04:** O sistema deve permitir a vinculação rápida de materiais extraídos a uma ou mais etapas da obra.
* **RF-05:** O usuário deve conseguir visualizar o progresso financeiro e de insumos por etapa.
* **RF-06:** O sistema deve gerar e exportar uma Lista de Compras consolidada contendo materiais, quantidades e etapas associadas em formato CSV/Excel.

### 2.2 Requisitos Não Funcionais (RNF)
* **RNF-01 (Usabilidade):** Interface extremamente limpa, rápida e responsiva (mobile-first), ideal para uso no canteiro de obras.
* **RNF-02 (Performance):** Processamento inicial e feedback visual do upload de documentos devem ocorrer em menos de 3 segundos (simulado na landing page).
* **RNF-03 (Compatibilidade):** Suporte completo para navegadores modernos (Chrome, Safari, Edge, Firefox).

---

## 3. Arquitetura do Sistema e Stack Recomendada

O diagrama abaixo ilustra o fluxo de dados do sistema completo proposto na arquitetura de produção:

```mermaid
graph TD
    A[Usuário/Navegador] -->|Upload de Documento| B[API Gateway / BFF]
    B -->|Envio de Documento| C[Serviço de Extração - Document Parsing]
    C -->|Processamento OCR / IA| D[Modelo LLM / Gemini Vision API]
    D -->|JSON com Materiais Extraídos| C
    C -->|Retorno de JSON estruturado| B
    B -->|Persistência| E[(Banco de Dados PostgreSQL)]
    B -->|Renderização de Tela| A
    
    subgraph Frontend (React / Next.js)
      A
    end
    subgraph Backend (Node.js / Python Fast API)
      B
      C
    end
```

### Stack Tecnológica Recomendada para Produção:
* **Frontend:** Next.js (React), TailwindCSS, Lucide Icons, Shadcn/ui.
* **Backend:** Node.js (TypeScript) ou Python (FastAPI).
* **Processamento de Documentos:** Gemini 1.5 Flash API (para análise visual e estruturação JSON com Structured Outputs).
* **Banco de Dados:** PostgreSQL com Prisma ORM ou Supabase.

---

## 4. Modelo de Dados (Schema Conceitual)

Abaixo, descrevemos as entidades principais para o gerenciamento de dados de obras e insumos:

```mermaid
erDiagram
    OBRA {
        uuid id PK
        string nome
        string localizacao
        timestamp data_criacao
    }
    ETAPA {
        uuid id PK
        uuid obra_id FK
        string nome
        int ordem
        string status "Pendente | Em Andamento | Concluída"
    }
    DOCUMENTO {
        uuid id PK
        uuid obra_id FK
        string nome_arquivo
        string url_arquivo
        timestamp data_upload
    }
    MATERIAL {
        uuid id PK
        uuid documento_id FK
        string descricao
        float quantidade
        string unidade "m³, kg, un, m, etc"
        float valor_estimado
    }
    VINCULO_ETAPA_MATERIAL {
        uuid id PK
        uuid etapa_id FK
        uuid material_id FK
        float quantidade_alocada
    }

    OBRA ||--o{ ETAPA : "contém"
    OBRA ||--o{ DOCUMENTO : "possui"
    DOCUMENTO ||--o{ MATERIAL : "extrai"
    MATERIAL ||--o{ VINCULO_ETAPA_MATERIAL : "vincula"
    ETAPA ||--o{ VINCULO_ETAPA_MATERIAL : "recebe"
```

### Descrição dos Campos:
* **OBRA:** Entidade raiz do projeto.
* **ETAPA:** Segmento cronológico da obra (ex: Fundação).
* **DOCUMENTO:** Arquivos que originaram a lista de materiais.
* **MATERIAL:** Insumo bruto extraído dos documentos com quantidades originais.
* **VINCULO_ETAPA_MATERIAL:** Tabela de junção que permite alocar frações de um material para diferentes etapas (ex: 50 sacos de cimento na Fundação e 30 sacos no Acabamento).

---

## 5. Fluxo de Usuário e Demonstrativo Interativo

O protótipo interativo construído na Landing Page simula os 3 passos principais do fluxo operacional do usuário real:

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário (Mestre de Obra/Engenheiro)
    participant LP as Landing Page (ObraFlow)
    participant JS as Motor da Demo (app.js)
    
    U->>LP: Acessa a Landing Page
    LP->>U: Apresenta proposta de valor e seção "Testar Demo"
    U->>LP: Arrasta ou seleciona um documento (ex: Memorial.pdf)
    LP->>JS: Dispara simulação de upload e análise
    Note over JS: Executa animação de leitura AI (1.5s)
    JS->>LP: Mostra lista de materiais extraídos com quantidades
    U->>LP: Seleciona material e define a Etapa associada
    LP->>JS: Atualiza estado da alocação de materiais
    U->>LP: Clica em "Exportar Lista de Compras"
    JS->>U: Dispara download automático do arquivo CSV estruturado
```

---

## 6. Layout e Design System da Landing Page

Para transmitir uma imagem tecnológica, robusta e profissional, o design foi elaborado com os seguintes princípios:

* **Paleta de Cores (Premium Slate & Emerald):**
  * **Fundo Escuro:** `hsl(222.2, 84%, 4.9%)` (Slate profundo para contraste e modernidade).
  * **Cor de Destaque:** `hsl(142.1, 76.2%, 36.3%)` (Verde Esmeralda, associado a progresso e sucesso na obra).
  * **Cor Secundária:** `hsl(37.9, 97.2%, 53.9%)` (Âmbar/Amarelo Canteiro, remetendo a maquinários e segurança).
  * **Texto:** `hsl(210, 40%, 98%)` (Branco azulado extremamente legível).
* **Tipografia:** Fonte **Outfit** para títulos marcantes e arrojados, combinada com **Inter** para textos de leitura fluida.
* **Componentes Chave:**
  * **Glassmorphism:** Efeito fosco com bordas semitransparentes nos painéis interativos.
  * **Cards Interativos:** Feedback visual no hover (escala, brilho de bordas).
  * **Simulador de Processamento:** Barra de progresso circular e pulsante.

---

## 7. Cronograma de Desenvolvimento (Fases)

### Fase 1: Especificação e Protótipo (Atual)
* Criação do SDD e validação de fluxos.
* Desenvolvimento do protótipo visual interativo em HTML/CSS/JS.

### Fase 2: Configuração do Backend e OCR/Parser (Est. 3 semanas)
* Configuração do banco de dados relacional (PostgreSQL).
* Integração com a API do Gemini Vision para extração e classificação de texto estruturado.

### Fase 3: Desenvolvimento do Portal Web (Est. 4 semanas)
* Implementação do painel do cliente em React.
* Criação do editor drag-and-drop de etapas e alocação de materiais.
* Sistema de autenticação (OAuth e Magic Link).

### Fase 4: Integração de Exportações e Compras (Est. 2 semanas)
* Geração de relatórios PDF com cronogramas financeiros.
* Envio de ordens de compra automáticas por e-mail para fornecedores homologados.
