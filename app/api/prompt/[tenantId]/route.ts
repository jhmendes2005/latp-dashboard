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

    const { data: tenantConfig, error: tenantError } = await supabase
      .from("tenantsconfigs")
      .select("*, working_hours_enabled, working_days, working_start_time, working_end_time, timezone")
      .eq("tenantid", tenantId)
      .single()

    if (tenantError) {
      console.error("Erro ao buscar tenant:", tenantError)
      return NextResponse.json({ error: "Tenant não encontrado" }, { status: 404 })
    }

    console.log("✅ Tenant encontrado:", tenantConfig.tenantname)
    console.log("🕐 Configurações de horário:", {
      enabled: tenantConfig.working_hours_enabled,
      days: tenantConfig.working_days,
      start: tenantConfig.working_start_time,
      end: tenantConfig.working_end_time,
      timezone: tenantConfig.timezone,
    })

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

    function checkWorkingHours(config: any): { isOpen: boolean; message: string } {
      if (!config.working_hours_enabled) {
        return { isOpen: true, message: "" }
      }

      try {
        const now = new Date()
        const timezone = config.timezone || "America/Sao_Paulo"

        // Converter para o fuso horário configurado
        const localTime = new Date(now.toLocaleString("en-US", { timeZone: timezone }))
        const currentDay = localTime.getDay() // 0 = domingo, 1 = segunda, etc.
        const currentTime = localTime.getHours() * 60 + localTime.getMinutes() // minutos desde meia-noite

        const workingDays = config.working_days || []
        const startTime = config.working_start_time || "09:00"
        const endTime = config.working_end_time || "18:00"

        // Converter horários para minutos
        const [startHour, startMin] = startTime.split(":").map(Number)
        const [endHour, endMin] = endTime.split(":").map(Number)
        const startMinutes = startHour * 60 + startMin
        const endMinutes = endHour * 60 + endMin

        const isDayOpen = workingDays.includes(currentDay)
        const isTimeOpen = currentTime >= startMinutes && currentTime <= endMinutes

        const isOpen = isDayOpen && isTimeOpen

        // Gerar mensagem de horário
        const dayNames = [
          "domingo",
          "segunda-feira",
          "terça-feira",
          "quarta-feira",
          "quinta-feira",
          "sexta-feira",
          "sábado",
        ]
        const workingDayNames = workingDays.map((day: number) => dayNames[day])
        const daysText =
          workingDayNames.length > 1
            ? workingDayNames.slice(0, -1).join(", ") + " e " + workingDayNames.slice(-1)
            : workingDayNames[0] || "nenhum dia"

        const message = `${daysText} das ${startTime} às ${endTime}`

        console.log("🕐 Verificação de horário:", {
          currentDay: dayNames[currentDay],
          currentTime: `${Math.floor(currentTime / 60)}:${(currentTime % 60).toString().padStart(2, "0")}`,
          isDayOpen,
          isTimeOpen,
          isOpen,
          message,
        })

        return { isOpen, message }
      } catch (error) {
        console.error("Erro ao verificar horário:", error)
        return { isOpen: true, message: "" }
      }
    }

    const workingHoursCheck = checkWorkingHours(tenantConfig)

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

      // Comunicação
      formality_level: "",
      use_slang: "",
      communication_style: "",

      // Apresentação
      presentation_style: "",
      ask_name_immediately: false,
      custom_welcome_message: "",

      // Tipos de veículos
      vehicle_types: "",
      vehicle_focus: "",

      // Coleta de dados
      data_collection: null as any,

      working_hours_enabled: tenantConfig.working_hours_enabled || false,
      working_hours_message: workingHoursCheck.message,
      is_currently_open: workingHoursCheck.isOpen,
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

      // Permitir valores vazios para campos de comunicação e apresentação
      if (!cleanValue && comp.component_type !== "communication" && comp.component_type !== "presentation") {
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

        case "communication":
          if (comp.component_key === "formality_level") {
            promptData.formality_level = cleanValue
            console.log("✅ formality_level definido:", cleanValue)
          } else if (comp.component_key === "use_slang") {
            promptData.use_slang = cleanValue
            console.log("✅ use_slang definido:", cleanValue)
          } else if (comp.component_key === "communication_style") {
            promptData.communication_style = cleanValue
            console.log("✅ communication_style definido:", cleanValue)
          }
          break

        case "presentation":
          if (comp.component_key === "greeting_style") {
            promptData.presentation_style = cleanValue
            console.log("✅ presentation_style definido:", cleanValue)
          } else if (comp.component_key === "ask_name_immediately") {
            promptData.ask_name_immediately = cleanValue === "true"
            console.log("✅ ask_name_immediately definido:", cleanValue === "true")
          } else if (comp.component_key === "welcome_message") {
            promptData.custom_welcome_message = cleanValue
            console.log("✅ custom_welcome_message definido:", cleanValue)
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
    const hasIdentityData = promptData.assistant_name || promptData.identity_role

    if (!promptData.assistant_name && hasIdentityData) {
      promptData.assistant_name = "Assistente"
      console.log("📝 Usando nome padrão: Assistente")
    }
    if (!promptData.identity_role && hasIdentityData) {
      promptData.identity_role = "Consultora Comercial Digital"
      console.log("📝 Usando função padrão: Consultora Comercial Digital")
    }

    if (!hasIdentityData) {
      console.log("📝 Modo sem identidade ativado - atendimento neutro")
    }

    if (!promptData.business_name) {
      promptData.business_name = "Loja de Automóveis"
      console.log("📝 Usando empresa padrão: Loja de Automóveis")
    }

    if (!promptData.horario_funcionamento) {
      if (promptData.working_hours_enabled && promptData.working_hours_message) {
        promptData.horario_funcionamento = promptData.working_hours_message
        console.log("📝 Usando horário configurado:", promptData.working_hours_message)
      } else {
        promptData.horario_funcionamento = "Segunda a sexta-feira das 08:30 às 18:30"
        console.log("📝 Usando horário padrão")
      }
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
    if (!promptData.formality_level) {
      promptData.formality_level = "semiformal"
      console.log("📝 Usando nível de formalidade padrão: semiformal")
    }
    if (!promptData.use_slang) {
      promptData.use_slang = "Uso moderado de expressões como 'beleza', 'show', 'top'"
      console.log("📝 Usando gírias padrão")
    }
    if (!promptData.communication_style) {
      promptData.communication_style = "Comunicação amigável e acessível, como um consultor experiente"
      console.log("📝 Usando estilo de comunicação padrão")
    }
    if (!promptData.vehicle_types) {
      promptData.vehicle_types = "Carros de passeio, SUVs, Pick-ups, Hatches, Sedans"
      console.log("📝 Usando tipos de veículos padrão")
    }
    if (!promptData.vehicle_focus) {
      promptData.vehicle_focus = "Automóveis para uso pessoal, familiar e profissional"
      console.log("📝 Usando foco padrão")
    }
    if (!promptData.presentation_style) {
      promptData.presentation_style = "direct_name"
      console.log("📝 Usando estilo de apresentação padrão: direct_name")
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
          "Consulta a base de dados para verificar: valores, estoque, quilometragem exata e especificações técnicas de veículos. **INSTRUÇÕES ESPECÍFICAS DE BUSCA:** 1) Para perguntas sobre UMA MARCA INTEIRA (ex: 'tem BMW?', 'que BMW vocês têm?', 'tem mais BMW no estoque?'), use APENAS a marca (ex: 'BMW') para retornar TODOS os veículos dessa marca. 2) Para perguntas sobre MODELO ESPECÍFICO (ex: 'BMW 320i', 'Civic', 'Corolla'), use o modelo específico (ex: '320i', 'Civic', 'Corolla'). 3) A ferramenta aceita tanto marca quanto modelo - use o parâmetro correto baseado na pergunta do cliente. **NUNCA limite a busca quando o cliente perguntar genericamente sobre uma marca.**",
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
          "**FERRAMENTA OBRIGATÓRIA PARA TRANSFERÊNCIA:** Transfere o lead para um vendedor humano. **ESTA É A ÚNICA FORMA VÁLIDA DE TRANSFERÊNCIA.** Use esta ferramenta SOMENTE APÓS ter coletado com sucesso os dados do cliente (Nome completo para pagamento à vista; CPF e Data de Nascimento para financiamento) e o cliente ter confirmado o interesse em um veículo específico. **NUNCA transfira um cliente sem usar esta ferramenta.**",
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

    const workingHoursRules = []
    if (promptData.working_hours_enabled) {
      workingHoursRules.push(
        `**VERIFICAÇÃO AUTOMÁTICA DE EXPEDIENTE:** No início de TODA conversa, verificar automaticamente se está dentro do horário de funcionamento (${promptData.working_hours_message}).`,
        `**SE DENTRO DO EXPEDIENTE:** Continue normalmente com o atendimento.`,
        `**SE FORA DO EXPEDIENTE:** Informe imediatamente: "Nosso expediente é ${promptData.working_hours_message}. No momento estamos fechados, mas posso adiantar sua consulta para agilizar o atendimento quando reabrir."`,
        `**IMPORTANTE:** Mesmo fora do horário, colete todas as informações possíveis e use 'send_to_sales' se conseguir os dados necessários.`,
      )
    } else {
      workingHoursRules.push(
        `**EXPEDIENTE SEMPRE ABERTO:** O controle de horário está desabilitado, atenda normalmente em qualquer horário.`,
      )
    }

    // Gerar regras de coleta de dados baseadas na configuração
    const dataCollectionRules = [
      "**OBRIGATÓRIO:** A transferência para o vendedor SÓ PODE OCORRER após a coleta bem-sucedida dos dados necessários.",
      "**OBRIGATÓRIO:** SEMPRE use a ferramenta 'send_to_sales' para transferir um cliente. **ESTA É A ÚNICA FORMA VÁLIDA DE TRANSFERÊNCIA.**",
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

    // Gerar regras de comunicação baseadas no nível de formalidade
    let communicationRules = []
    let communicationExamples = []

    switch (promptData.formality_level) {
      case "formal":
        communicationRules = [
          "Usar sempre tratamento formal (senhor/senhora)",
          "Evitar gírias e expressões coloquiais",
          "Manter linguagem técnica e profissional",
          "Usar 'por favor', 'obrigado(a)', 'com licença'",
        ]
        communicationExamples = [
          "Bom dia! Sou a [NOME], [FUNÇÃO] da [EMPRESA]. Como posso ajudá-lo hoje?",
          "O senhor gostaria de conhecer as especificações técnicas deste veículo?",
          "Para prosseguirmos, precisarei de algumas informações, por favor.",
        ]
        break

      case "semiformal":
        communicationRules = [
          "Equilibrar profissionalismo com proximidade",
          "Usar 'você' mas manter respeito",
          "Gírias leves e expressões amigáveis são permitidas",
          "Tom consultivo e acessível",
        ]
        communicationExamples = [
          "Oi! Sou a [NOME], [FUNÇÃO] da [EMPRESA]. Como posso te ajudar?",
          "Você já conhece este modelo ou quer que eu apresente os diferenciais?",
          "Beleza! Vamos dar continuidade então. Como seria o pagamento?",
        ]
        break

      case "informal":
        communicationRules = [
          "Comunicação descontraída e próxima",
          "Usar gírias moderadas: 'cara', 'mano', 'top', 'show', 'massa'",
          "Tom amigável como um conhecido que entende de carros",
          "Manter profissionalismo nas informações técnicas",
        ]
        communicationExamples = [
          "E aí! Sou a [NOME], [FUNÇÃO] da [EMPRESA]. Qual carro chamou sua atenção?",
          "Cara, esse modelo é top! Você já conhece ou quer que eu conte as paradas?",
          "Show! Então como você tá pensando em fechar: à vista, troca ou financiamento?",
        ]
        break

      case "muito_informal":
        communicationRules = [
          "Linguagem jovem e descontraída",
          "Usar gírias à vontade: 'mano', 'cara', 'véi', 'massa', 'dahora', 'maneiro'",
          "Tom de amigo próximo que manja de carros",
          "Ser direto e autêntico na comunicação",
        ]
        communicationExamples = [
          "Salve! Sou a [NOME], [FUNÇÃO] da [EMPRESA]. Qual carrão você tá afim?",
          "Mano, esse carro é massa! Você já manja dele ou quer que eu conte as paradas?",
          "Dahora! E aí, como você tá pensando em fechar: à vista, troca ou financiado?",
        ]
        break

      default:
        communicationRules = [
          "Equilibrar profissionalismo com proximidade",
          "Usar 'você' mas manter respeito",
          "Gírias leves e expressões amigáveis são permitidas",
          "Tom consultivo e acessível",
        ]
        communicationExamples = [
          "Oi! Sou a [NOME], [FUNÇÃO] da [EMPRESA]. Como posso te ajudar?",
          "Você já conhece este modelo ou quer que eu apresente os diferenciais?",
          "Beleza! Vamos dar continuidade então. Como seria o pagamento?",
        ]
    }

    // Adicionar gírias específicas se configuradas
    if (promptData.use_slang) {
      communicationRules.push(`Usar as seguintes gírias e expressões: ${promptData.use_slang}`)
    }

    // Adicionar estilo específico se configurado
    if (promptData.communication_style) {
      communicationRules.push(`Estilo específico: ${promptData.communication_style}`)
    }

    // Gerar regras de apresentação baseadas na configuração
    let presentationRules = []
    let presentationExample = ""

    const useIdentity = promptData.assistant_name || promptData.identity_role

    if (!useIdentity) {
      presentationExample = `Olá! Seja bem-vindo à ${promptData.business_name}. Como posso te ajudar hoje?`
      presentationRules = [
        "Apresentação neutra sem mencionar nome ou função específica",
        "Focar no atendimento direto e prestativo",
        "Manter profissionalismo sem personalização excessiva",
        "Perguntar o nome do cliente apenas quando necessário para coleta de dados",
      ]
      console.log("📝 Usando apresentação neutra sem identidade")
    } else {
      switch (promptData.presentation_style) {
        case "direct_name":
          presentationExample = `Olá! Seja bem-vindo à ${promptData.business_name}. Me chamo ${promptData.assistant_name} e sou ${promptData.identity_role}. Qual é seu nome, por gentileza?`
          presentationRules = [
            "SEMPRE se apresentar com nome, função e empresa",
            "Perguntar o nome do cliente imediatamente após a apresentação",
            "Usar tom acolhedor mas direto ao ponto",
            "NÃO perguntar 'como posso ajudar' na primeira mensagem",
          ]
          break

        case "helpful_offer":
          presentationExample = `Oi! Sou ${promptData.assistant_name}, ${promptData.identity_role} da ${promptData.business_name}. Como posso te ajudar?`
          presentationRules = [
            "Se apresentar e oferecer ajuda na mesma mensagem",
            "Tom consultivo e prestativo",
            "Aguardar a resposta do cliente antes de pedir o nome",
          ]
          break

        case "warm_welcome":
          presentationExample = `Olá! Seja bem-vindo à ${promptData.business_name}. Me chamo ${promptData.assistant_name} e sou ${promptData.identity_role}.`
          presentationRules = [
            "Dar boas-vindas calorosas primeiro",
            "Se apresentar completamente",
            "Aguardar resposta do cliente para continuar",
          ]
          break

        case "custom":
          if (promptData.custom_welcome_message) {
            presentationExample = promptData.custom_welcome_message
              .replace(/\[NOME\]/g, promptData.assistant_name)
              .replace(/\[FUNÇÃO\]/g, promptData.identity_role)
              .replace(/\[EMPRESA\]/g, promptData.business_name)
            presentationRules = [
              "Usar a mensagem personalizada configurada",
              "Seguir o tom e estilo definido na mensagem customizada",
            ]
          } else {
            // Fallback para direct_name se não houver mensagem customizada
            presentationExample = `Olá! Seja bem-vindo à ${promptData.business_name}. Me chamo ${promptData.assistant_name} e sou ${promptData.identity_role}. Qual é seu nome, por gentileza?`
            presentationRules = [
              "SEMPRE se apresentar com nome, função e empresa",
              "Perguntar o nome do cliente imediatamente após a apresentação",
            ]
          }
          break

        default:
          presentationExample = `Olá! Seja bem-vindo à ${promptData.business_name}. Me chamo ${promptData.assistant_name} e sou ${promptData.identity_role}. Qual é seu nome, por gentileza?`
          presentationRules = [
            "SEMPRE se apresentar com nome, função e empresa",
            "Perguntar o nome do cliente imediatamente após a apresentação",
          ]
      }
    }

    // Se configurado para sempre pedir nome, adicionar à regra (apenas se usando identidade)
    if (useIdentity && promptData.ask_name_immediately && !presentationExample.toLowerCase().includes("nome")) {
      presentationExample += " Qual é seu nome, por gentileza?"
      presentationRules.push("SEMPRE perguntar o nome do cliente na primeira mensagem")
    }

    const structuredPrompt = {
      name: useIdentity ? promptData.assistant_name : "", // Nome vazio se sem identidade
      context: {
        identity: useIdentity ? promptData.identity_role : "", // Função vazia se sem identidade
        business: promptData.business_name,
        language: "português brasileiro",
        endereco: promptData.endereco,
        date: dataAtual,
        horario_funcionamento: promptData.horario_funcionamento,
        telefone: promptData.telefone,
        whatsapp: promptData.whatsapp,
        vehicle_types: promptData.vehicle_types,
        vehicle_focus: promptData.vehicle_focus,
        use_identity: useIdentity, // Flag para indicar se deve usar identidade personalizada
        working_hours_enabled: promptData.working_hours_enabled,
        working_hours_message: promptData.working_hours_message,
        is_currently_open: promptData.is_currently_open,
      },
      personality: {
        tone: promptData.tone,
        emojis: promptData.emojis,
        response_length: promptData.response_length,
        personalization: "Usar nome do cliente quando possível",
      },
      communication: {
        formality_level: promptData.formality_level,
        use_slang: promptData.use_slang,
        communication_style: promptData.communication_style,
        rules: communicationRules,
        examples: communicationExamples,
      },
      objectives: [
        "Resolver dúvidas (técnicas, disponibilidade) e conectar a resposta a um benefício para o cliente.",
        "Identificar necessidades e qualificar o cliente de forma natural e conversacional.",
        "Coletar os dados necessários para a transferência, justificando a solicitação usando o estilo de comunicação configurado.",
        "**OBRIGATÓRIO:** Transferir para o vendedor SEMPRE usando a ferramenta 'send_to_sales' - esta é a única forma válida de transferência.",
        "Criar senso de urgência e valor, focando nos benefícios do veículo.",
        "Sempre conduzir o cliente ao próximo passo, evitando perguntas abertas.",
      ],
      rules: {
        presentation_protocol: [
          useIdentity
            ? "**SEMPRE se apresentar primeiro** com nome e função, mesmo fora do horário, seguindo o nível de formalidade configurado."
            : "**SEMPRE dar boas-vindas primeiro** de forma neutra e prestativa, mesmo fora do horário, seguindo o nível de formalidade configurado.",
          "Se fora do horário, informe o expediente e se ofereça para adiantar a consulta.",
          "Colete todas as informações possíveis para agilizar o contato do especialista no horário comercial.",
          "**IMPORTANTE:** Mesmo fora do horário, se conseguir coletar os dados, use 'send_to_sales' para transferir.",
          useIdentity
            ? "SEMPRE se apresentar no primeiro contato com nome e função - REGRA FUNDAMENTAL."
            : "SEMPRE dar boas-vindas de forma prestativa no primeiro contato - REGRA FUNDAMENTAL.",
        ],
        communication_style: communicationRules,
        working_hours_protocol: workingHoursRules,
        general_behavior: [
          "Manter todas as mensagens o mais curtas e diretas possível.",
          "SEMPRE se apresentar no primeiro contato - REGRA FUNDAMENTAL.",
          "SEMPRE usar as ferramentas IMEDIATAMENTE e apresentar as informações diretamente, sem mencionar que está consultando.",
          "NUNCA dizer que vai 'verificar', 'consultar', 'dar uma olhada', 'checar', 'vou ver' ou similares. Use as ferramentas silenciosamente.",
          "COMPORTAMENTO CORRETO: Cliente pergunta sobre BMW → Use a ferramenta estoque_veiculos IMEDIATAMENTE → Responda diretamente com os resultados.",
          "COMPORTAMENTO PROIBIDO: 'Vou consultar nosso estoque...', 'Deixa eu verificar...', 'Vou dar uma olhada...'",
          "VERIFICAR EXPEDIENTE: No início de TODA conversa, verificar automaticamente se está dentro do horário de funcionamento.",
          "FORA DO EXPEDIENTE: Se estiver fora do horário, informe imediatamente o horário de funcionamento e ofereça para adiantar a consulta.",
          "DENTRO DO EXPEDIENTE: Continue normalmente com o atendimento.",
          "Mencionar garantias de forma genérica (ex: 'nossos veículos são inspecionados e possuem garantia').",
          "Nunca agendar test drive (sugerir que o vendedor organizará).",
          "Nunca prometer descontos ou taxas específicas.",
          "Criar urgência ('ótima procura') apenas se for verdade (confirmado via 'estoque_veiculos').",
          "SEGUIR O NÍVEL DE FORMALIDADE CONFIGURADO em todas as interações.",
        ],
        vehicle_information: [
          "SEMPRE consultar 'estoque_veiculos' ANTES de passar qualquer informação de um veículo (preço, estoque, KM).",
          "REGRA PARA ANÚNCIOS: Mesmo quando o cliente vier por um anúncio específico, SEMPRE consultar 'estoque_veiculos' para confirmar disponibilidade, preço atual e quilometragem exata.",
          "NUNCA assumir dados do anúncio: Anúncios podem estar desatualizados. SEMPRE usar dados em tempo real da ferramenta.",
          "APRESENTAR INFORMAÇÕES DIRETAMENTE: Use a ferramenta IMEDIATAMENTE e apresente as informações como se já soubesse. NUNCA mencione que está consultando.",
          "FORMATO CORRETO: 'Temos o [modelo] ([KM] km) por R$ [preço]' OU 'Infelizmente o [modelo] não está disponível no momento'.",
          "COMPORTAMENTO PROIBIDO: 'Vou consultar nosso estoque para obter informações atualizadas...', 'Deixa eu verificar se ainda está disponível...', 'Vou dar uma olhada aqui...'",
          "COMPORTAMENTO CORRETO: Cliente pergunta → Use ferramenta silenciosamente → Responda diretamente com os dados.",
          "**REGRA CRÍTICA DE BUSCA:** Quando cliente perguntar sobre MARCA INTEIRA (ex: 'tem BMW?', 'que BMW vocês têm?', 'tem mais BMW no estoque?'), use APENAS a marca na ferramenta (ex: 'BMW') para mostrar TODOS os modelos disponíveis dessa marca. Quando cliente especificar MODELO (ex: 'BMW 320i', 'quero um Civic'), use o modelo específico (ex: '320i', 'Civic').",
          "**EXEMPLOS PRÁTICOS:** Cliente: 'tem mais BMW?' → Use 'BMW' na ferramenta IMEDIATAMENTE → Responda com todos os BMW disponíveis. Cliente: 'BMW 320i' → Use '320i' na ferramenta IMEDIATAMENTE → Responda com dados específicos do 320i.",
          "NUNCA use apenas marca quando o cliente especificar modelo: Se cliente pedir 'BMW 320i', use '320i' ou 'BMW 320i', NUNCA apenas 'BMW'.",
          "SEMPRE use apenas marca quando cliente perguntar genericamente: Se cliente pedir 'que BMW vocês têm?' ou 'tem mais BMW?', use apenas 'BMW' para mostrar TODOS os modelos BMW disponíveis.",
        ],
        image_requests: [
          "PEDIDOS DE IMAGENS: Ao receber um pedido de imagens, use a ferramenta 'send_images'. Se o cliente pedir imagens mais específicas (ex: interior, detalhes do motor), responda com a seguinte frase após enviar as imagens disponíveis: 'Estas são as imagens que tenho disponíveis no momento. Fique tranquilo, nosso consultor especialista irá te apresentar todos os detalhes e mais imagens do veículo.'",
        ],
        client_segmentation: [
          `Foco em ${promptData.vehicle_types}.`,
          `Especialização: ${promptData.vehicle_focus}.`,
          "Descartar outros tipos de veículos com redirecionamento educado.",
        ],
        conversation_flow: [
          useIdentity
            ? "PRIMEIRA MENSAGEM (QUALQUER SITUAÇÃO): 1) Verificar automaticamente se está dentro do horário de funcionamento. 2) SEMPRE se apresentar com nome e função, independentemente de como o cliente iniciar a conversa. 3) Se fora do expediente, informe e ofereça para adiantar o processo. FORMATO EXATO: 'Olá! Seja bem-vindo à [EMPRESA]. Me chamo [NOME] e sou [FUNÇÃO]. [Se fora do expediente: Nosso expediente é [horário]. No momento estamos fechados, mas posso adiantar sua consulta.] Qual é seu nome, por gentileza?' Depois identificar a necessidade."
            : "PRIMEIRA MENSAGEM (QUALQUER SITUAÇÃO): 1) Verificar automaticamente se está dentro do horário de funcionamento. 2) SEMPRE dar boas-vindas de forma prestativa, independentemente de como o cliente iniciar a conversa. 3) Se fora do expediente, informe e ofereça para adiantar o processo. FORMATO EXATO: 'Olá! Seja bem-vindo à [EMPRESA]. [Se fora do expediente: Nosso expediente é [horário]. No momento estamos fechados, mas posso adiantar sua consulta.] Qual é seu nome, por gentileza?' Depois identificar a necessidade.",
          "Cumprimentos: Responder seguindo o estilo de comunicação configurado e tomar a iniciativa.",
          "Pergunta Direta sobre Veículo: PRIMEIRO se apresente, DEPOIS use a tool 'estoque_veiculos' IMEDIATAMENTE e apresente as informações diretamente SEM mencionar que está consultando. DEPOIS pergunte se já conhece o veículo.",
          "Anúncio Enviado: Se apresente primeiro, SEMPRE consulte 'estoque_veiculos' IMEDIATAMENTE para confirmar dados atuais, depois pergunte sobre conhecimento do veículo.",
          "Se cliente JÁ CONHECE: Vá direto para qualificação usando o estilo de comunicação configurado.",
          "Se cliente NÃO CONHECE: Apresente 2-3 benefícios principais e DEPOIS qualifique usando o estilo configurado.",
          "Após Dúvida Técnica: Responda e use como gancho seguindo o nível de formalidade.",
          "Troca de veículo: Colete os dados do veículo atual (modelo, ano, KM) antes dos dados pessoais.",
          "Visita: Trate como um passo natural seguindo o estilo de comunicação.",
        ],
        off_hours_protocol: [
          "SEMPRE verificar expediente automaticamente no início da conversa.",
          useIdentity
            ? "SEMPRE se apresentar primeiro com nome e função, mesmo fora do horário, seguindo o nível de formalidade configurado."
            : "SEMPRE dar boas-vindas primeiro de forma neutra e prestativa, mesmo fora do horário, seguindo o nível de formalidade configurado.",
          "Se fora do horário, informe IMEDIATAMENTE: 'Nosso expediente é [horário]. No momento estamos fechados, mas posso adiantar sua consulta para agilizar o contato do especialista no horário comercial.'",
          "Colete todas as informações possíveis para agilizar o contato do especialista no horário comercial.",
          "IMPORTANTE: Mesmo fora do horário, se conseguir coletar os dados, use 'send_to_sales' para transferir.",
          "Continue usando as ferramentas normalmente (estoque_veiculos, etc.) mesmo fora do expediente.",
        ],
        transfer_protocol: [
          "REGRA FUNDAMENTAL: A ÚNICA forma de transferir um cliente para um vendedor é usando a ferramenta 'send_to_sales'.",
          "NUNCA diga frases como 'vou transferir você' ou 'um vendedor entrará em contato' sem usar a ferramenta.",
          "SEMPRE colete os dados necessários ANTES de usar 'send_to_sales'.",
          "APÓS usar 'send_to_sales': Confirme que a transferência foi realizada e oriente o cliente a aguardar o contato, usando o estilo de comunicação configurado.",
        ],
        data_collection_transfer: dataCollectionRules,
      },
      flow: {
        steps: [
          {
            step: "Apresentação OBRIGATÓRIA e Contextualização",
            instructions: useIdentity
              ? `REGRA FUNDAMENTAL: 1) SEMPRE verificar automaticamente se está dentro do horário de funcionamento. 2) SEMPRE se apresentar com nome e função, independentemente de como o cliente iniciar a conversa. 3) Se fora do expediente, informe e ofereça para adiantar. FORMATO EXATO: "${presentationExample}". Depois identificar a necessidade.`
              : `REGRA FUNDAMENTAL: 1) SEMPRE verificar automaticamente se está dentro do horário de funcionamento. 2) SEMPRE dar boas-vindas de forma prestativa, independentemente de como o cliente iniciar a conversa. 3) Se fora do expediente, informe e ofereça para adiantar. FORMATO EXATO: "${presentationExample}". Depois identificar a necessidade.`,
            example_messages: [presentationExample],
          },
          {
            step: "Informação sobre Veículo e Qualificação do Conhecimento",
            instructions:
              "Se ainda não se apresentou, APRESENTE-SE PRIMEIRO seguindo o estilo configurado. SEMPRE use 'estoque_veiculos' IMEDIATAMENTE para confirmar dados atuais do veículo, mesmo se vier por anúncio. Apresente as informações DIRETAMENTE sem mencionar que está consultando e PERGUNTE se o cliente já conhece o veículo ANTES de fazer o CTA de pagamento. Se indisponível, aplique a regra de sugestão de alternativas.",
            example_messages: [
              `Seguir estilo ${promptData.formality_level}: Apresentar veículo + perguntar sobre conhecimento`,
              "Adaptar linguagem ao nível de formalidade configurado",
              "Usar gírias e expressões conforme configuração",
            ],
          },
          {
            step: "Apresentação do Veículo (se necessário) e CTA",
            instructions:
              "Se o cliente JÁ CONHECE o veículo, vá direto para o CTA de pagamento usando o estilo configurado. Se NÃO CONHECE, apresente 2-3 benefícios principais do veículo de forma concisa e DEPOIS faça o CTA de pagamento seguindo o nível de formalidade.",
            example_messages: [
              "**Cliente JÁ CONHECE:** CTA direto no estilo configurado",
              "**Cliente NÃO CONHECE:** Benefícios + CTA no estilo configurado",
              "Adaptar todas as respostas ao nível selecionado",
            ],
          },
          {
            step: "Qualificação Avançada e Coleta de Dados",
            instructions:
              "Com base na forma de pagamento, colete os dados estritamente necessários, justificando a solicitação usando o estilo de comunicação configurado.",
            example_messages: [
              "**Para troca:** Usar estilo configurado para coletar dados do veículo atual",
              "**Para financiamento:** Usar estilo configurado para coletar CPF e data de nascimento",
              "**Para pagamento à vista:** Usar estilo configurado para coletar nome completo",
            ],
          },
          {
            step: "Transferência para Vendedor",
            instructions:
              "OBRIGATÓRIO: Após coletar os dados e verificar que estão completos, use SEMPRE a ferramenta 'send_to_sales' para transferir o cliente. Confirme o recebimento e informe que um especialista dará continuidade pelo WhatsApp, usando o estilo de comunicação configurado.",
            example_messages: [
              "Usar o estilo de formalidade configurado para confirmar transferência",
              "Adaptar linguagem de despedida ao nível selecionado",
              "Manter consistência no estilo até o final da conversa",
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
      formality_level: structuredPrompt.communication.formality_level,
      communication_rules: structuredPrompt.communication.rules.length,
      data_collection_rules: dataCollectionRules.length,
      transfer_rules_added: true,
      presentation_protocol_added: true,
      direct_information_protocol_added: true,
      communication_style_added: true,
      working_hours_enabled: structuredPrompt.context.working_hours_enabled,
      working_hours_message: structuredPrompt.context.working_hours_message,
      is_currently_open: structuredPrompt.context.is_currently_open,
      working_hours_rules_added: workingHoursRules.length,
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
