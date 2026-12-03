# Modelo de dados

```mermaid
erDiagram
  Job ||--o{ JobRequirement : possui
  Job ||--o{ Resume : recebe
  Job ||--o{ ResumeAnalysis : gera
  Candidate ||--o{ Resume : tem
  Candidate ||--o{ ResumeAnalysis : participa
  Candidate ||--o{ CandidateNote : anota
  Resume ||--o{ ResumeAnalysis : analisado
  ResumeAnalysis ||--o{ RequirementEvaluation : avalia
  ResumeAnalysis ||--o{ AnalysisLog : registra
  JobRequirement ||--o{ RequirementEvaluation : comparado
```

## Entidades

- **Job** — vaga, senioridade, modelo de trabalho, status.
- **JobRequirement** — requisito obrigatório ou desejável, categoria e peso.
- **Candidate** — dados profissionais identificados. `identityKey` deriva de e-mail ou telefone; nomes iguais não unificam pessoas.
- **Resume** — arquivo, hash SHA-256, texto extraído, status de processamento.
- **ResumeAnalysis** — resultado, pontuação, payload da IA, status humano.
- **RequirementEvaluation** — MATCH / PARTIAL_MATCH / NO_MATCH / NOT_EVALUABLE.
- **CandidateNote** — observações manuais.
- **AnalysisLog** — etapas, erros e duração. O texto integral do currículo **não** é logado.

Hash duplicado na mesma vaga impede reimportação do mesmo PDF.
