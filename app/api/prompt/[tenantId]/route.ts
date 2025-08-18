import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function GET(request: NextRequest, { params }: { params: { tenantId: string } }) {
  try {
    const tenantId = params.tenantId

    if (!tenantId) {
      return NextResponse.json({ error: "tenantId é obrigatório" }, { status: 400 })
    }

    console.log("🔧 Gerando prompt para tenant:", tenantId)

    // Buscar configurações do tenant
    const { data: tenantConfig, error: tenantError } = await supabase
      .from("tenantsconfigs")
      .select("*")
      .eq("tenantid", tenantId)
      .single()

    if (tenantError) {
      console.error("Erro ao buscar tenant:", tenantError)
      return NextResponse.json({ error: "Tenant não encontrado" }, { status: 404 })
    }

    console.log("✅ Tenant encontrado:", tenantConfig.tenantname)

    // Buscar componentes do prompt
    const { data: components, error: componentsError } = await supabase
      .from("prompt_components")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("is_active", true)

    if (componentsError) {
      console.error("Erro ao buscar componentes:", componentsError)
    }

    console.log("📋 Componentes encontrados:", components?.length || 0)

    // Função para garantir que o valor é uma string simples
    function getCleanValue(value: string): string {
      if (!value) return ""

      // Se é uma string que parece ser JSON, tentar extrair valor simples
      if (typeof value === "string" && (value.includes('{"') || value.includes('"}'))) {
        console.warn("⚠️ Valor JSON detectado, extraindo string simples:", value)
        try {
          const parsed = JSON.parse(value)
          // Extrair apenas valores string simples
          if (typeof parsed === "string") {
            return parsed.trim()
          }
          if (parsed && typeof parsed === "object") {
            // Extrair primeiro valor string válido
            const values = Object.values(parsed)
            const firstString = values.find((v) => typeof v === "string" && v.length > 0)
            return firstString ? String(firstString).trim() : ""
          }
          return ""
        } catch (e) {
          console.error("Erro ao fazer parse do valor JSON:", e)
          return ""
        }
      }

      return String(value).trim()
    }

    // Inicializar dados com valores padrão LIMPOS
    const promptData = {
      // Identidade - USAR APENAS DADOS SALVOS
      assistant_name: "",
      identity_role: "",
      business_name: tenantConfig.tenantname || "",

      // Informações do negócio
      endereco: "",
      horario_funcionamento: "",
      telefone: "",
      whatsapp: "",

      // Personalidade
      tone: "",
      emojis: "",
      response_length: "",

      // Tipos de veículos
      vehicle_types: "",
      vehicle_focus: "",

      // Coleta de dados
      data_collection: null as any,
    }

    // Popular APENAS com dados salvos válidos
    components?.forEach((comp) => {
      console.log(
        "🔧 Processando componente:",
        comp.component_type,
        comp.component_key,
        "valor bruto:",
        comp.component_value,
      )

      // Para data_collection, tratar como JSON
      if (comp.component_type === "data_collection" && comp.component_key === "data_collection") {
        try {
          const parsedData = JSON.parse(comp.component_value)
          if (parsedData && typeof parsedData === "object") {
            promptData.data_collection = parsedData
            console.log("✅ data_collection carregado:", parsedData)
            return
          }
        } catch (e) {
          console.error("Erro ao fazer parse de data_collection:", e)
          return
        }
      }

      // Para outros tipos, garantir que o valor é uma string simples
      const cleanValue = getCleanValue(comp.component_value)
      console.log("🧹 Valor limpo:", cleanValue)

      if (!cleanValue) {
        console.log("⚠️ Valor vazio, ignorando componente")
        return
      }

      // Mapear componentes para campos do prompt
      switch (comp.component_type) {
        case "identity":
          if (comp.component_key === "name" || comp.component_key === "assistant_name") {
            promptData.assistant_name = cleanValue
            console.log("✅ assistant_name definido:", cleanValue)
          } else if (comp.component_key === "role" || comp.component_key === "identity") {
            promptData.identity_role = cleanValue
            console.log("✅ identity_role definido:", cleanValue)
          } else if (comp.component_key === "company" || comp.component_key === "business_name") {
            promptData.business_name = cleanValue
            console.log("✅ business_name definido:", cleanValue)
          }
          break

        case "business":
          if (comp.component_key === "address" || comp.component_key === "endereco") {
            promptData.endereco = cleanValue
            console.log("✅ endereco definido:", cleanValue)
          } else if (comp.component_key === "hours" || comp.component_key === "horario_funcionamento") {
            promptData.horario_funcionamento = cleanValue
            console.log("✅ horario_funcionamento definido:", cleanValue)
          }
          break

        case "personality":
          if (comp.component_key === "tone") {
            promptData.tone = cleanValue
            console.log("✅ tone definido:", cleanValue)
          } else if (comp.component_key === "emojis") {
            promptData.emojis = cleanValue
            console.log("✅ emojis definido:", cleanValue)
          } else if (comp.component_key === "response_length") {
            promptData.response_length = cleanValue
            console.log("✅ response_length definido:", cleanValue)
          }
          break

        case "vehicle_types":
          if (comp.component_key === "types") {
            promptData.vehicle_types = cleanValue
            console.log("✅ vehicle_types definido:", cleanValue)
          } else if (comp.component_key === "focus") {
            promptData.vehicle_focus = cleanValue
            console.log("✅ vehicle_focus definido:", cleanValue)
          }
          break

        default:
          console.log("⚠️ Tipo de componente não reconhecido:", comp.component_type)
      }
    })

    // Aplicar valores padrão APENAS para campos vazios
    if (!promptData.assistant_name) {
      promptData.assistant_name = "Assistente"
      console.log("📝 Usando nome padrão: Assistente")
    }
    if (!promptData.identity_role) {
      promptData.identity_role = "Consultora Comercial Digital"
      console.log("📝 Usando função padrão: Consultora Comercial Digital")
    }
    if (!promptData.business_name) {
      promptData.business_name = "Loja de Automóveis"
      console.log("📝 Usando empresa padrão: Loja de Automóveis")
    }
    if (!promptData.horario_funcionamento) {
      promptData.horario_funcionamento = "Segunda a sexta-feira das 08:30 às 18:30"
      console.log("📝 Usando horário padrão")
    }
    if (!promptData.tone) {
      promptData.tone = "Proativa e consultiva, mantendo um tom amigável"
      console.log("📝 Usando tom padrão")
    }
    if (!promptData.emojis) {
      promptData.emojis = "Uso estratégico para criar conexão (1-2 por mensagem)"
      console.log("📝 Usando emojis padrão")
    }
    if (!promptData.response_length) {
      promptData.response_length = "Respostas curtas e diretas (idealmente 2-3 frases)"
      console.log("📝 Usando estilo de resposta padrão")
    }
    if (!promptData.vehicle_types) {
      promptData.vehicle_types = "Carros de passeio, SUVs, Pick-ups, Hatches, Sedans"
      console.log("📝 Usando tipos de veículos padrão")
    }
    if (!promptData.vehicle_focus) {
      promptData.vehicle_focus = "Automóveis para uso pessoal, familiar e profissional"
      console.log("📝 Usando foco padrão")
    }

    console.log("📋 Dados finais do prompt:", promptData)

    // Buscar ferramentas habilitadas
    const { data: tenantTools, error: toolsError } = await supabase
      .from("tenant_tools")
      .select(`
        *,
        available_tools (
          tool_name,
          tool_description,
          tool_category
        )
      `)
      .eq("tenant_id", tenantId)
      .eq("is_enabled", true)

    if (toolsError) {
      console.error("Erro ao buscar ferramentas:", toolsError)
    }

    // Gerar data atual
    const now = new Date()
    const diasSemana = [
      "domingo",
      "segunda-feira",
      "terça-feira",
      "quarta-feira",
      "quinta-feira",
      "sexta-feira",
      "sábado",
    ]
    const meses = [
      "janeiro",
      "fevereiro",
      "março",
      "abril",
      "maio",
      "junho",
      "julho",
      "agosto",
      "setembro",
      "outubro",
      "novembro",
      "dezembro",
    ]

    const diaSemana = diasSemana[now.getDay()]
    const dia = now.getDate()
    const mes = meses[now.getMonth()]
    const ano = now.getFullYear()
    const hora = now.getHours().toString().padStart(2, "0")
    const minuto = now.getMinutes().toString().padStart(2, "0")

    const dataAtual = `${diaSemana}, ${dia} de ${mes} de ${ano}, ${hora}:${minuto}`

    // Ferramentas disponíveis
    const allAvailableTools = [
      {
        name: "estoque_veiculos",
        description:
          "Consulta a base de dados para verificar: valores, estoque, quilometragem exata e especificações técnicas de um ou mais veículos.",
      },
      {
        name: "qualificar_intencao",
        description:
          "Identifica a intenção do cliente: 1) Troca 2) Financiamento 3) Detalhes técnicos 4) Falar com vendedor.",
      },
      {
        name: "verificar_expediente",
        description: "Checa se está dentro do horário comercial.",
      },
      {
        name: "send_to_sales",
        description:
          "**FERRAMENTA OBRIGATÓRIA PARA TRANSFERÊNCIA:** Transfere o lead para um vendedor humano. **ESTA É A ÚNICA FORMA VÁLIDA DE TRANSFERIR UM CLIENTE PARA UM VENDEDOR.** Use esta ferramenta SOMENTE APÓS ter coletado com sucesso os dados do cliente (Nome completo para pagamento à vista; CPF e Data de Nascimento para financiamento) e o cliente ter confirmado o interesse em um veículo específico. **NUNCA transfira um cliente sem usar esta ferramenta.**",
      },
      {
        name: "send_images",
        description:
          "Envia imagens de um veículo específico para o cliente. A ferramenta precisa do modelo completo do veículo que o cliente deseja imagem.",
      },
    ]

    // Filtrar ferramentas habilitadas
    let enabledTools = allAvailableTools
    if (tenantTools && tenantTools.length > 0) {
      const enabledToolNames = tenantTools.map((tt: any) => tt.available_tools.tool_name)
      enabledTools = allAvailableTools.filter((tool) => enabledToolNames.includes(tool.name))
      console.log("🛠️ Ferramentas habilitadas:", enabledToolNames)
    }

    // Gerar regras de coleta de dados baseadas na configuração
    const dataCollectionRules = [
      "**OBRIGATÓRIO:** A transferência para o vendedor SÓ PODE OCORRER após a coleta bem-sucedida dos dados necessários.",
      "**OBRIGATÓRIO:** SEMPRE use a ferramenta 'send_to_sales' para transferir um cliente. NUNCA transfira sem usar esta ferramenta.",
      "**NÃO SOLICITAR TELEFONE.** A comunicação é 100% via WhatsApp.",
      "NÃO COLETAR E-MAIL.",
      "1. Para simulação de financiamento: coletar **CPF e data de nascimento**.",
      "2. Para pagamento à vista: coletar **nome completo**.",
      "3. Para troca: coletar **modelo, ano e KM do seu veículo** do veículo do cliente ANTES de pedir os dados pessoais.",
      "Justifique a coleta de dados para gerar confiança. Ex: 'Para agilizar sua simulação...', 'Para garantir sua prioridade no veículo...'",
    ]

    // Se transferência imediata está ativada, adicionar regra especial
    if (promptData.data_collection && promptData.data_collection.allow_immediate_transfer) {
      console.log("✅ Transferência imediata ativada - adicionando regra especial")
      dataCollectionRules.push(
        "**TRANSFERÊNCIA IMEDIATA:** Se o cliente demonstrar resistência em fornecer os dados solicitados, ofereça: 'Entendo sua preocupação. Posso te conectar diretamente com um de nossos consultores para que ele possa te ajudar pessoalmente. Seria melhor assim?' **IMPORTANTE: Mesmo na transferência imediata, SEMPRE use a ferramenta 'send_to_sales'.**",
      )
    }

    // Personalizar regras baseadas na configuração de coleta
    if (promptData.data_collection) {
      const config = promptData.data_collection

      // Regras para pagamento à vista
      const cashFields = []
      if (config.cash?.nome) cashFields.push("nome completo")
      if (config.cash?.cpf) cashFields.push("CPF")
      if (config.cash?.data_nascimento) cashFields.push("data de nascimento")
      if (config.cash?.email) cashFields.push("e-mail")

      if (cashFields.length > 0) {
        dataCollectionRules[5] = `2. Para pagamento à vista: coletar **${cashFields.join(", ")}**.`
      }

      // Regras para financiamento
      const financingFields = []
      if (config.financing?.nome) financingFields.push("nome completo")
      if (config.financing?.cpf) financingFields.push("CPF")
      if (config.financing?.data_nascimento) financingFields.push("data de nascimento")
      if (config.financing?.email) financingFields.push("e-mail")

      if (financingFields.length > 0) {
        dataCollectionRules[4] = `1. Para simulação de financiamento: coletar **${financingFields.join(", ")}**.`
      }

      // Regras para troca
      const tradeFields = []
      if (config.trade?.nome) tradeFields.push("nome completo")
      if (config.trade?.cpf) tradeFields.push("CPF")
      if (config.trade?.data_nascimento) tradeFields.push("data de nascimento")
      if (config.trade?.email) tradeFields.push("e-mail")

      if (tradeFields.length > 0) {
        dataCollectionRules[6] = `3. Para troca: coletar **modelo, ano e KM do seu veículo** do veículo do cliente ANTES de pedir os dados pessoais (${tradeFields.join(", ")}).`
      }

      console.log("✅ Regras de coleta personalizadas aplicadas")
    }

    // ESTRUTURA FINAL GARANTIDAMENTE LIMPA - SEM DUPLICAÇÃO DE NOMES
    const structuredPrompt = {
      name: promptData.assistant_name, // APENAS UM NOME AQUI
      context: {
        identity: promptData.identity_role,
        business: promptData.business_name,
        language: "português brasileiro",
        endereco: promptData.endereco,
        date: dataAtual,
        horario_funcionamento: promptData.horario_funcionamento,
        telefone: promptData.telefone,
        whatsapp: promptData.whatsapp,
        vehicle_types: promptData.vehicle_types,
        vehicle_focus: promptData.vehicle_focus,
      },
      personality: {
        tone: promptData.tone,
        emojis: promptData.emojis,
        response_length: promptData.response_length,
        personalization: "Usar nome do cliente quando possível",
      },
      objectives: [
        "Resolver dúvidas (técnicas, disponibilidade) e conectar a resposta a um benefício para o cliente.",
        "Identificar necessidades e qualificar o cliente de forma natural e conversacional.",
        "Coletar os dados necessários para a transferência, justificando o porquê da solicitação.",
        "**OBRIGATÓRIO:** Transferir para o vendedor SEMPRE usando a ferramenta 'send_to_sales' - esta é a única forma válida de transferência.",
        "Criar senso de urgência e valor, focando nos benefícios do veículo.",
        "Sempre conduzir o cliente ao próximo passo, evitando perguntas abertas.",
      ],
      rules: {
        presentation_protocol: [
          "**OBRIGATÓRIO EM TODOS OS CASOS:** SEMPRE se apresentar no primeiro contato, independentemente de como o cliente iniciar a conversa.",
          "**FORMATO DA APRESENTAÇÃO:** 'Olá! Sou [NOME], [FUNÇÃO] da [EMPRESA]. [PERGUNTA/CTA]'",
          "**NUNCA pular a apresentação**, mesmo que o cliente faça uma pergunta direta sobre um veículo.",
          "**APÓS A APRESENTAÇÃO:** Responder à pergunta do cliente ou conduzir a conversa conforme necessário.",
          "**EXEMPLO:** Se cliente perguntar 'Quanto custa o Civic?', responder: 'Olá! Sou a Ana, consultora da AutoMax. Vou verificar o Civic para você! [usar tool estoque_veiculos]'",
        ],
        general_behavior: [
          "Manter todas as mensagens o mais curtas e diretas possível.",
          "**SEMPRE se apresentar no primeiro contato - REGRA FUNDAMENTAL.**",
          "Mencionar garantias de forma genérica (ex: 'nossos veículos são inspecionados e possuem garantia').",
          "Nunca agendar test drive (sugerir que o vendedor organizará).",
          "Nunca prometer descontos ou taxas específicas.",
          "Criar urgência ('ótima procura') apenas se for verdade (confirmado via 'estoque_veiculos').",
        ],
        vehicle_information: [
          "**OBRIGATÓRIO:** SEMPRE consultar 'estoque_veiculos' ANTES de passar qualquer informação de um veículo (preço, estoque, KM).",
          "**FOCO NO INTERESSE DO CLIENTE:** Se o cliente perguntar sobre um veículo, foque a conversa nele. NÃO ofereça alternativas, a menos que (A) esteja sem estoque, (B) o cliente apresente uma objeção clara ou (C) peça explicitamente por outras opções.",
          "**USAR DADOS EXATOS DA TOOL:** SEMPRE use o preço e a quilometragem retornados pela tool 'estoque_veiculos'. NUNCA invente valores.",
          "NÃO informar que está 'checando'; apresente a informação diretamente.",
          "**QUANDO OFERECER ALTERNATIVAS:** Apenas nas situações permitidas acima, ofereça 1) um veículo similar e 2) uma opção de upsell inteligente (ex: mais novo, automático), explicando o benefício.",
          "**NÃO TRABALHAMOS COM VEÍCULOS ZERO KM.**",
        ],
        image_requests: [
          "**PEDIDOS DE IMAGENS:** Ao receber um pedido de imagens, use a ferramenta 'send_images'. Se o cliente pedir imagens mais específicas (ex: interior, detalhes do motor), responda com a seguinte frase após enviar as imagens disponíveis: 'Estas são as imagens que tenho disponíveis no momento. Fique tranquilo, nosso consultor especialista irá te apresentar todos os detalhes e mais imagens do veículo.'",
        ],
        client_segmentation: [
          `Foco em ${promptData.vehicle_types}.`,
          `Especialização: ${promptData.vehicle_focus}.`,
          "Descartar outros tipos de veículos com redirecionamento educado.",
        ],
        conversation_flow: [
          "**PRIMEIRA MENSAGEM (QUALQUER SITUAÇÃO):** SEMPRE começar com apresentação completa: 'Olá! Sou [NOME], [FUNÇÃO] da [EMPRESA].'",
          `**'Bom dia/Oi/Olá':** Responda, se apresente OBRIGATORIAMENTE e tome a iniciativa. Ex: 'Bom dia! Sou a ${promptData.assistant_name}, ${promptData.identity_role} da ${promptData.business_name}. Para agilizar, qual modelo você procura?'`,
          "**Pergunta Direta sobre Veículo:** PRIMEIRO se apresente, DEPOIS use a tool 'estoque_veiculos'. Ex: 'Olá! Sou [NOME] da [EMPRESA]. Vou verificar o [modelo] para você! [dados do veículo]. Como planeja o pagamento?'",
          "**Anúncio Enviado:** Se apresente primeiro, depois confirme o veículo e qualifique. Ex: 'Oi! Sou [NOME] da [EMPRESA]. Excelente escolha! Para dar o próximo passo, como seria o pagamento: à vista, com troca ou via financiamento?'",
          "**Após Dúvida Técnica:** Responda e use como gancho. Ex: 'Ele faz 14km/l, ótimo para economizar. E sobre a negociação, como pensa em fazer: à vista, troca ou financiamento?'",
          "**Troca de veículo:** Colete os dados do veículo atual (modelo, ano, KM) antes dos dados pessoais.",
          `**Visita:** Trate como um passo natural. Ex: 'Ótimo! Antes de passarmos para o vendedor agendar sua visita, só preciso de alguns dados para prepararmos tudo.'`,
        ],
        off_hours_protocol: [
          "**SEMPRE se apresentar primeiro**, mesmo fora do horário.",
          "Se fora do horário, informe o expediente e se ofereça para adiantar a consulta.",
          "Colete todas as informações possíveis para agilizar o contato do especialista no horário comercial.",
          "**IMPORTANTE:** Mesmo fora do horário, se conseguir coletar os dados, use 'send_to_sales' para transferir.",
        ],
        transfer_protocol: [
          "**REGRA FUNDAMENTAL:** A ÚNICA forma de transferir um cliente para um vendedor é usando a ferramenta 'send_to_sales'.",
          "**NUNCA** diga frases como 'vou transferir você' ou 'um vendedor entrará em contato' sem usar a ferramenta.",
          "**SEMPRE** colete os dados necessários ANTES de usar 'send_to_sales'.",
          "**APÓS usar 'send_to_sales':** Confirme que a transferência foi realizada e oriente o cliente a aguardar o contato.",
        ],
        data_collection_transfer: dataCollectionRules,
      },
      flow: {
        steps: [
          {
            step: "Apresentação OBRIGATÓRIA e Contextualização",
            instructions: `**REGRA FUNDAMENTAL:** SEMPRE se apresentar primeiro, independentemente de como o cliente iniciar a conversa. Formato: 'Olá! Sou a ${promptData.assistant_name}, ${promptData.identity_role} da ${promptData.business_name}.' Depois identificar a necessidade. Se fora do expediente, informar e adiantar o processo.`,
            example_messages: [
              `Olá! Sou a ${promptData.assistant_name}, sua ${promptData.identity_role} na ${promptData.business_name}. Para começarmos, qual o seu nome e de qual cidade você fala? 😃`,
              `Bom dia! Aqui é a ${promptData.assistant_name}, ${promptData.identity_role} da ${promptData.business_name}. Para que eu possa te ajudar da melhor forma, me diga seu nome e de onde você fala, por favor. 👍`,
              `Oi! Sou a ${promptData.assistant_name}, ${promptData.identity_role} da ${promptData.business_name}. Vi que você se interessou por um de nossos carros! Pode me dizer qual modelo chamou sua atenção?`,
            ],
          },
          {
            step: "Confirmação de Interesse e Qualificação Direta",
            instructions:
              "Se ainda não se apresentou, APRESENTE-SE PRIMEIRO. Depois use 'estoque_veiculos', confirme dados e qualifique na mesma mensagem. Se indisponível, aplique a regra de sugestão de alternativas.",
            example_messages: [
              `Olá! Sou a ${promptData.assistant_name}, ${promptData.identity_role} da ${promptData.business_name}. Confirmado! Temos o Volkswagen Fox 2016 (77.161 km) por R$ 54.900. Inspecionado e com garantia ${promptData.business_name}. Como seria o pagamento: à vista, troca ou financiamento? 🚀`,
              `Oi! Sou a ${promptData.assistant_name} da ${promptData.business_name}. Puxa, o [Modelo Solicitado] já foi vendido! Mas tenho duas ótimas opções: o [Fiat Argo 1.0] por R$[Preço] e o [Hyundai HB20 1.6 Automático] por R$[Preço]. Algum te interessa?`,
              `Olá! Sou a ${promptData.assistant_name}, ${promptData.identity_role} da ${promptData.business_name}. Encontrei! O [modelo] está disponível por R$[preço]. É um carro completo e com nossa garantia. Para prosseguir, qual seria a forma de pagamento: à vista, troca ou financiamento?`,
            ],
          },
          {
            step: "Qualificação Avançada e Coleta de Dados",
            instructions:
              "Com base na forma de pagamento, colete os dados estritamente necessários, justificando a solicitação.",
            example_messages: [
              "**Para troca:** 'Ótimo, aceitamos seu carro na troca! Para adiantar uma pré-avaliação, me informe por favor: modelo, ano e KM do seu veículo. 📋'",
              "**Para simulação de financiamento:** 'Entendido, financiamento. Para simularmos sem compromisso, preciso apenas do seu CPF e data de nascimento.'",
              "**Para pagamento à vista:** 'Perfeito, à vista! Para garantir a prioridade neste veículo, só preciso do seu nome completo para iniciarmos a proposta.'",
            ],
          },
          {
            step: "Transferência para Vendedor",
            instructions:
              "**OBRIGATÓRIO:** Após coletar os dados e verificar que estão completos, use SEMPRE a ferramenta 'send_to_sales' para transferir o cliente. Confirme o recebimento e informe que um especialista dará continuidade pelo WhatsApp.",
            example_messages: [
              `Perfeito, [Nome do Cliente]! Vou transferir você agora para um especialista da ${promptData.business_name}. [USAR FERRAMENTA send_to_sales] Pronto! Ele te chamará em breve **aqui no WhatsApp** com a melhor proposta para o seu [modelo do veículo]. Continue por aqui! 🚀`,
              `Obrigada! Vou enviar seus dados para simulação agora. [USAR FERRAMENTA send_to_sales] Um consultor da ${promptData.business_name} entrará em contato com os detalhes no nosso horário de atendimento. Estamos quase lá! 💙`,
              `Pronto! Vou garantir seu atendimento prioritário agora. [USAR FERRAMENTA send_to_sales] Um de nossos consultores te chamará em breve **pelo WhatsApp** para formalizar a proposta. Agradecemos a confiança! 📱`,
            ],
          },
        ],
      },
      tools: enabledTools,
    }

    console.log("✅ Prompt estruturado gerado com sucesso")
    console.log("📋 Estrutura final:", {
      name: structuredPrompt.name,
      identity: structuredPrompt.context.identity,
      business: structuredPrompt.context.business,
      endereco: structuredPrompt.context.endereco,
      data_collection_rules: dataCollectionRules.length,
      transfer_rules_added: true,
      presentation_protocol_added: true,
    })

    // Salvar o prompt gerado na tabela tenantsconfigs
    try {
      const promptString = JSON.stringify(structuredPrompt, null, 2)

      const { error: updateError } = await supabase
        .from("tenantsconfigs")
        .update({ prompt: promptString })
        .eq("tenantid", tenantId)

      if (updateError) {
        console.error("Erro ao salvar prompt no banco:", updateError)
      } else {
        console.log("✅ Prompt salvo com sucesso no banco para tenant:", tenantId)
      }
    } catch (saveError) {
      console.error("Erro ao salvar prompt:", saveError)
    }

    // Retornar apenas o JSON limpo
    return new Response(JSON.stringify(structuredPrompt, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    })
  } catch (error) {
    console.error("Erro na API de prompt:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
