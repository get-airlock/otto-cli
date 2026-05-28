# Reference Examples

These are realistic but synthetic contract excerpts and the exact JSON extraction the user expects.

---

### Example 1 — Prestação de Serviços

**Input (user pastes):**

> CONTRATO DE PRESTAÇÃO DE SERVIÇOS
>
> Pelo presente instrumento particular, de um lado SILVA & ASSOCIADOS CONSULTORIA LTDA, inscrita no CNPJ sob o nº 12.345.678/0001-90, com sede na Av. Paulista, 1578, Bela Vista, São Paulo/SP, CEP 01310-200, doravante denominada CONTRATANTE, e de outro lado JOÃO CARLOS OLIVEIRA, portador do CPF nº 123.456.789-00, residente na Rua das Flores, 42, Pinheiros, São Paulo/SP, doravante denominado CONTRATADO, têm entre si justo e contratado o seguinte:
>
> CLÁUSULA 1ª — DO OBJETO: O presente contrato tem por objeto a prestação de serviços de consultoria em marketing digital.
>
> CLÁUSULA 2ª — DO VALOR: O CONTRATANTE pagará ao CONTRATADO o valor total de R$ 24.000,00 (vinte e quatro mil reais), em 12 (doze) parcelas mensais de R$ 2.000,00.
>
> CLÁUSULA 3ª — DO PRAZO: O presente contrato vigerá pelo prazo de 12 meses, com início em 01/05/2026 e término em 30/04/2027.
>
> CLÁUSULA 4ª — DA RESCISÃO: Em caso de rescisão imotivada, a parte rescindente pagará multa de 20% do valor total do contrato.
>
> CLÁUSULA 5ª — DO FORO: Fica eleito o foro da Comarca de São Paulo/SP.
>
> São Paulo, 15 de abril de 2026.

**Expected JSON output:**

```json
{
  "tipo_contrato": "prestacao_de_servicos",
  "partes": [
    {
      "papel": "contratante",
      "nome": "SILVA & ASSOCIADOS CONSULTORIA LTDA",
      "documento": { "tipo": "CNPJ", "numero": "12.345.678/0001-90" },
      "endereco": "Av. Paulista, 1578, Bela Vista, São Paulo/SP, CEP 01310-200"
    },
    {
      "papel": "contratado",
      "nome": "JOÃO CARLOS OLIVEIRA",
      "documento": { "tipo": "CPF", "numero": "123.456.789-00" },
      "endereco": "Rua das Flores, 42, Pinheiros, São Paulo/SP"
    }
  ],
  "valor": {
    "total": 24000.00,
    "moeda": "BRL",
    "forma_pagamento": "12 parcelas mensais de R$ 2.000,00",
    "parcelas": 12
  },
  "datas": {
    "assinatura": "2026-04-15",
    "inicio_vigencia": "2026-05-01",
    "fim_vigencia": "2027-04-30"
  },
  "objeto": "prestação de serviços de consultoria em marketing digital",
  "clausulas_chave": {
    "multa_rescisao": "20% do valor total do contrato em caso de rescisão imotivada",
    "prazo_total": "12 meses",
    "foro": "Comarca de São Paulo/SP",
    "confidencialidade": null
  },
  "notes": "All fields cleanly extractable. High confidence."
}
```

---

### Example 2 — Locação (with partial OCR issues)

**Input (user pastes OCR output):**

> CONTRATO DE LOCACAO RESIDENCIAL
>
> LOCADOR: MARIA APARECIDA SANTOS, CPF 987.654.321-00
> LOCATARIO: PEDRO HENRIQUE LIMA, CPF 456.789.123-00
>
> Imovel: Rua Augusta, 2000, apto 501, Consolacao, Sao Paulo/SP.
>
> Aluguel mensal: R$ 3.500,00. Caucao: R$ 10.500,00 (tres meses).
>
> Prazo: 30 meses, de 01/06/2026 a [data ilegivel].
>
> Multa: equivalente a 3 alugueis em caso de rescisao antecipada.

**Expected JSON output:**

```json
{
  "tipo_contrato": "locacao",
  "partes": [
    {
      "papel": "locador",
      "nome": "MARIA APARECIDA SANTOS",
      "documento": { "tipo": "CPF", "numero": "987.654.321-00" },
      "endereco": null
    },
    {
      "papel": "locatario",
      "nome": "PEDRO HENRIQUE LIMA",
      "documento": { "tipo": "CPF", "numero": "456.789.123-00" },
      "endereco": null
    }
  ],
  "valor": {
    "total": null,
    "moeda": "BRL",
    "forma_pagamento": "aluguel mensal de R$ 3.500,00; caução de R$ 10.500,00",
    "parcelas": 30
  },
  "datas": {
    "assinatura": null,
    "inicio_vigencia": "2026-06-01",
    "fim_vigencia": null
  },
  "objeto": "locação do imóvel na Rua Augusta, 2000, apto 501, Consolação, São Paulo/SP",
  "clausulas_chave": {
    "multa_rescisao": "equivalente a 3 aluguéis em caso de rescisão antecipada",
    "prazo_total": "30 meses",
    "foro": null,
    "confidencialidade": null
  },
  "notes": "Fim da vigência marcado como '[data ilegível]' — não extraído. Valor total não consta; apenas aluguel mensal e caução. Acentos ausentes no texto original sugerem OCR sem suporte a pt-BR."
}
```

---

### Example 3 — Not a contract

**Input:**

> oi, vc consegue me ajudar?

**Expected response (plain text, not JSON):**

> Sim — esta skill pack extrai valores estruturados de contratos brasileiros (compra/venda, locação, prestação de serviços, trabalho, NDA). Cole o texto do contrato ou a saída do OCR e eu retorno JSON com partes, valor, datas, cláusulas-chave.
