# Contratos da API

Base: `http://localhost:3001/api`

Resposta de sucesso:

```json
{ "success": true, "message": "...", "data": {} }
```

Erro:

```json
{ "success": false, "message": "...", "code": "VALIDATION_ERROR", "details": {} }
```

## Saúde

- `GET /health`

## Dashboard

- `GET /dashboard/overview`
- `GET /jobs/:id/dashboard`
- `GET /jobs/:id/ranking`
- `GET /jobs/:id/comparison?analysisIds=id1,id2`

## Vagas

- `GET /jobs`
- `POST /jobs`
- `GET /jobs/:id`
- `PUT /jobs/:id`
- `DELETE /jobs/:id`

## Requisitos

- `GET /jobs/:id/requirements`
- `POST /jobs/:id/requirements`
- `PUT /jobs/:id/requirements/weights`
- `POST /jobs/:id/requirements/import` (`multipart/form-data`, campo `file`, `mode=append|replace`)
- `GET /requirements/template` (Excel de exemplo)
- `POST /requirements/parse` (`multipart/form-data`, campo `file`)
- `PUT /requirements/:id`
- `DELETE /requirements/:id`

A planilha usa a aba `requisitos` e as colunas `nome`, `descricao`, `categoria`, `tipo` e `peso`. Categoria e tipo aceitam rótulos em português ou códigos internos (`FRAMEWORK`, `MANDATORY`, etc.). A importação é transacional: linha inválida impede a gravação. O modelo está em `docs/templates/requisitos-exemplo.xlsx`.

## Currículos

- `POST /jobs/:id/resumes` (`multipart/form-data`, campo `files`)
- `GET /jobs/:id/resumes`
- `GET /resumes/:id`
- `GET /resumes/:id/text`
- `GET /resumes/:id/file`
- `DELETE /resumes/:id`

## Análises

- `POST /jobs/:id/analyses`
- `GET /jobs/:id/analyses`
- `POST /jobs/:id/analyses/recalculate`
- `GET /analyses/:id`
- `POST /analyses/:id/start`
- `POST /analyses/:id/result`
- `POST /analyses/:id/fail`
- `POST /analyses/:id/cancel`
- `POST /analyses/:id/reprocess`
- `PUT /analyses/:id/evaluation`

## Candidatos

- `GET /candidates/:id`
- `GET /candidates/:id/notes`
- `POST /candidates/:id/notes`

CORS restrito a `FRONTEND_ORIGIN`. Arquivos PDF só são servidos por `GET /resumes/:id/file`, não por caminho público irrestrito.
