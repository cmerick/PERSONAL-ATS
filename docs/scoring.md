# Estratégia de pontuação

Versão dos critérios: `1.0.0`.

A IA **não** atribui a nota final. Ela devolve o status de cada requisito. O backend calcula um número reproduzível de 0 a 100.

## Conversão de status

| Status | Fator |
| --- | --- |
| MATCH | 100% do peso |
| PARTIAL_MATCH | 50% do peso |
| NO_MATCH | 0% |
| NOT_EVALUABLE | excluído do denominador |

## Normalização

1. Os pesos da vaga são normalizados para somar 100%.
2. Requisitos `NOT_EVALUABLE` saem do cálculo e os demais são renormalizados. Ausência de evidência **não** vira incompatibilidade automática.
3. Pontuação-base = soma(fator × peso de scoring).

## Multiplicador de obrigatórios

Se houver requisitos obrigatórios avaliáveis com `NO_MATCH`:

`multiplicador = max(0.70, 1 - 0.08 × (obrigatórios ausentes / obrigatórios avaliáveis))`

## Ajuste de senioridade

| Relação com o esperado | Ajuste |
| --- | --- |
| Igual | +3 |
| Um nível acima | +1 |
| Dois ou mais acima | 0 |
| Um nível abaixo | −2 |
| Dois ou mais abaixo | −5 |
| Não estimada | 0 |

`nota final = clamp(base × multiplicador + ajuste, 0, 100)`

## Ranking

1. Pontuação final
2. Quantidade de obrigatórios MATCH
3. Anos de experiência estimados

Atributos pessoais protegidos (idade, gênero, raça, religião, estado civil, fotografia, deficiência) **não** entram no cálculo. Alterar o status humano (aprovado, reprovado, banco de talentos) também **não** altera a nota.

Ao mudar pesos, `PUT /api/jobs/:id/requirements/weights` recalcula as análises já concluídas sem nova inferência.
