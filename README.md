# ATS Pessoal — Análise e Classificação de Currículos

Aplicação local para cadastrar vagas, importar currículos em PDF, analisar candidatos com o Gemini Nano do Google Chrome e classificar a aderência de forma determinística.

A inteligência artificial roda **no navegador**. O backend persiste dados, extrai texto dos PDFs e calcula a pontuação. Nenhum currículo é enviado a serviços externos de IA.

## Arquitetura

```
ATS/
├── backend/     API REST (Node.js, Express, Prisma, PostgreSQL)
└── frontend/    SPA (React, Vite, TanStack Query, Recharts)
```

- **Backend:** vagas, requisitos, upload, extração de PDF, pontuação, ranking e dashboard.
- **Frontend:** interface, Prompt API (`LanguageModel`) e orquestração das análises.

Documentação detalhada em [`docs/`](docs/architecture.md).

## Pré-requisitos

- Node.js 20+
- PostgreSQL 16+ (18 testado)
- Google Chrome recente (Prompt API em desktop a partir do Chrome 148)

## Configuração do PostgreSQL

Crie o banco:

```sql
CREATE DATABASE ats;
```

No `backend/.env`:

```
DATABASE_URL="postgresql://USER:SENHA@localhost:5432/ats?schema=public"
PORT=3001
FRONTEND_ORIGIN=http://localhost:5173
UPLOAD_DIR=./storage/resumes
MAX_FILE_SIZE_MB=10
MAX_FILES_PER_UPLOAD=40
```

Copie `backend/.env.example` se ainda não existir um `.env`.

## Executar o backend

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

API em `http://localhost:3001`. Saúde: `GET /api/health`.

## Executar o frontend

```bash
cd frontend
npm install
npm run dev
```

Interface em `http://localhost:5173`. A origem precisa coincidir com `FRONTEND_ORIGIN`.

## Testes

```bash
cd backend && npm test
cd frontend && npm test
```

## Fluxo de uso

1. Cadastre uma vaga e os requisitos com pesos. Também é possível importar a planilha `docs/templates/requisitos-exemplo.xlsx` (colunas: nome, descricao, categoria, tipo, peso).
2. Importe um ou mais PDFs.
3. Abra **Inteligência artificial** e, se necessário, baixe o Gemini Nano (é preciso um clique).
4. Na vaga, inicie as análises. O Chrome interpreta cada currículo; o backend calcula a nota.
5. Consulte ranking, dashboard, comparação e o detalhe de cada candidato.

## Limitações conhecidas

- Apenas Google Chrome desktop.
- PDFs digitalizados sem camada de texto exigem OCR (não implementado).
- A Prompt API não inclui português. O ATS usa a Translator API do Chrome (`pt ↔ en`) como ponte, tudo on-device.
- O modelo on-device tem janela de contexto limitada; currículos muito longos são truncados.
- Sem autenticação: uso pessoal em localhost.
