// app/api/generate-prompt/route.ts

export default function handler(req, res) {
  const toolsInstructions = {
    estoque_veiculos: `
      **FERRAMENTA: estoque_veiculos**
      - Use para consultar veículos disponíveis no estoque
      - **ESPECIFICIDADE OBRIGATÓRIA:** Sempre especificar modelo completo, ano e cor quando disponível
      - **MÚLTIPLAS CONSULTAS:** Para consultar múltiplos veículos, liste cada um especificamente separado por vírgula
      - Exemplo: 'Volvo XC40 2022 Branco, Volvo XC40 2022 Preto, Honda Civic 2023 Prata'
      - **NUNCA** use apenas marca ou modelo genérico
    `,
    send_images: `
      **FERRAMENTA: send_images**
      - Use para enviar imagens de veículos específicos
      - **ESPECIFICIDADE OBRIGATÓRIA:** Sempre especificar modelo completo, ano e cor exatos
      - **MÚLTIPLAS IMAGENS:** Para enviar imagens de múltiplos veículos, liste cada um especificamente
      - Exemplo: 'Volvo XC40 2022 Branco, Volvo XC40 2022 Preto'
      - **CONFIRMAÇÃO:** Sempre confirmar qual versão específica antes de enviar
    `,
  }

  // ** rest of code here **

  res.status(200).json({ toolsInstructions })
}
