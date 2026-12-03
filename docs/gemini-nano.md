# Integração com Gemini Nano (Prompt API)

Documentação oficial: [Prompt API](https://developer.chrome.com/docs/ai/prompt-api).

## API real utilizada

| Recurso | Uso |
| --- | --- |
| `LanguageModel.availability()` | `unavailable`, `downloadable`, `downloading`, `available` |
| `LanguageModel.create({ monitor, signal, initialPrompts, expectedInputs, expectedOutputs })` | sessão + progresso de download |
| `session.clone()` | um clone por currículo, para isolar o contexto |
| `session.prompt(input, { responseConstraint, signal })` | JSON Schema estruturado |
| `session.destroy()` | libera recursos |
| evento `downloadprogress` | `event.loaded` de 0 a 1 |
| evento `contextoverflow` | janela de contexto cheia |
| `Translator.availability({ sourceLanguage, targetLanguage })` | pacotes `pt→en` e `en→pt` |
| `Translator.create()` / `translate()` | ponte de idioma on-device |
| `LanguageDetector.create()` / `detect()` | identifica se o currículo já está em inglês |

Não há chave de API. O modelo é baixado pelo Chrome na primeira utilização da origem.

## Camada `AIProvider`

`frontend/src/shared/lib/ai/GeminiNanoProvider.ts` implementa `AIProvider`.

Fluxo:

1. Verificar `LanguageModel.availability()`, `Translator.availability()` e `LanguageDetector.availability()`.
2. No clique do usuário, baixar detector, pacotes `pt→en` / `en→pt` e o Gemini Nano.
3. Traduzir vaga e currículo para inglês.
4. Analisar com a Prompt API em `en`.
5. Validar o JSON com Zod e traduzir campos descritivos de volta para português.
6. IDs, enums, e-mails e nomes de requisitos originais não são traduzidos.

## Contratos

O JSON Schema enviado em `responseConstraint` é gerado a partir do Zod (`zod-to-json-schema`). A mesma forma é validada no frontend e no backend.

## Limitações

- Chrome desktop; hardware e espaço em disco conforme a documentação do Chrome.
- Idiomas oficiais da Prompt API: `en`, `ja`, `es`, `de`, `fr`. Português entra e sai pela Translator API (`pt` é suportado nela).
- Currículos acima de ~14 mil caracteres são truncados.
- PDFs sem texto não são enviados ao modelo.
