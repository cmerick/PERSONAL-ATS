# Arquitetura

O ATS é composto por duas aplicações independentes que se comunicam por HTTP JSON.

## Responsabilidades

| Camada | Responsabilidade |
| --- | --- |
| Frontend | UI, upload, Prompt API / Gemini Nano, validação Zod da resposta da IA, acompanhamento do progresso |
| Backend | Persistência, extração de PDF, cálculo de pontuação, ranking, dashboard, arquivos locais |
| PostgreSQL | Modelo relacional de vagas, currículos, análises e logs |
| Gemini Nano | Extração de evidências e status de requisitos. **Não** define a nota final |

## Estrutura de diretórios

```
backend/src/modules/
  jobs/ requirements/ resumes/ candidates/ analyses/ dashboard/ shared/

frontend/src/
  app/ layout + rotas
  features/ jobs, resumes, analyses, dashboard, candidates, ai-settings
  shared/ components, hooks, services, lib/ai
```

## Fluxo de processamento

1. O usuário cadastra a vaga e os requisitos.
2. O frontend envia PDFs para `POST /api/jobs/:id/resumes`.
3. O backend valida o arquivo, calcula SHA-256, extrai texto com `pdf-parse` e grava o original em disco.
4. O frontend consulta `LanguageModel.availability()`.
5. Para cada currículo extraído, o frontend cria uma análise, envia o texto ao Gemini Nano com `responseConstraint` (JSON Schema) e valida a resposta com Zod.
6. `POST /api/analyses/:id/result` persiste o payload. O backend calcula a aderência 0–100.
7. Ranking e gráficos são lidos da API.

## Substituição da IA

A interface `AIProvider` isola o Gemini Nano. Um novo provedor pode implementar `getStatus`, `initialize`, `analyzeResume` e `destroy` sem alterar as regras de pontuação.
