import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get("tenant_id")

    console.log("🔧 GET /api/tenant-tools - tenant_id:", tenantId)

    if (!tenantId) {
      return NextResponse.json({ error: "tenant_id é obrigatório" }, { status: 400 })
    }

    // Primeiro, buscar todas as ferramentas disponíveis
    const { data: availableTools, error: availableError } = await supabase
      .from("available_tools")
      .select("*")
      .eq("is_active", true)
      .order("tool_category", { ascending: true })
      .order("tool_name", { ascending: true })

    if (availableError) {
      console.error("❌ Erro ao buscar ferramentas disponíveis:", availableError)
      return NextResponse.json({ error: "Erro ao buscar ferramentas disponíveis" }, { status: 500 })
    }

    console.log("🔧 Ferramentas disponíveis encontradas:", availableTools?.length || 0)

    // Buscar configurações do tenant para essas ferramentas
    const { data: tenantToolsConfig, error: tenantError } = await supabase
      .from("tenant_tools")
      .select("*")
      .eq("tenant_id", tenantId)

    if (tenantError) {
      console.error("❌ Erro ao buscar configurações do tenant:", tenantError)
      return NextResponse.json({ error: "Erro ao buscar configurações do tenant" }, { status: 500 })
    }

    console.log("🔧 Configurações do tenant encontradas:", tenantToolsConfig?.length || 0)

    // Combinar dados: todas as ferramentas disponíveis com suas configurações do tenant
    const combinedTools = availableTools.map((tool) => {
      const tenantConfig = tenantToolsConfig?.find((tt) => tt.tool_id === tool.id)
      return {
        id: tenantConfig?.id || null,
        tenant_id: tenantId,
        tool_id: tool.id,
        is_enabled: tenantConfig?.is_enabled || false,
        custom_config: tenantConfig?.custom_config || null,
        available_tools: {
          id: tool.id,
          tool_name: tool.tool_name,
          tool_description: tool.tool_description,
          tool_category: tool.tool_category,
        },
      }
    })

    console.log("✅ Ferramentas combinadas:", combinedTools.length)

    return NextResponse.json({
      success: true,
      tenantTools: combinedTools,
      availableCount: availableTools.length,
      enabledCount: combinedTools.filter((t) => t.is_enabled).length,
    })
  } catch (error) {
    console.error("❌ Erro geral em GET /api/tenant-tools:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { tenant_id, tool_id, is_enabled, custom_config } = body

    console.log("🔧 POST /api/tenant-tools - dados recebidos:", { tenant_id, tool_id, is_enabled, custom_config })

    if (!tenant_id || !tool_id || typeof is_enabled !== "boolean") {
      return NextResponse.json({ error: "tenant_id, tool_id e is_enabled são obrigatórios" }, { status: 400 })
    }

    // Verificar se já existe uma configuração para esta ferramenta
    const { data: existingTool, error: checkError } = await supabase
      .from("tenant_tools")
      .select("*")
      .eq("tenant_id", tenant_id)
      .eq("tool_id", tool_id)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("❌ Erro ao verificar ferramenta existente:", checkError)
      return NextResponse.json({ error: "Erro ao verificar ferramenta" }, { status: 500 })
    }

    let result
    if (existingTool) {
      // Atualizar ferramenta existente - verificar se as colunas existem
      console.log("🔄 Atualizando ferramenta existente:", existingTool.id)

      // Preparar dados para atualização
      const updateData: any = {
        is_enabled,
        custom_config: custom_config || null,
      }

      // Verificar se a coluna updated_at existe antes de tentar usá-la
      const { data: columns } = await supabase
        .from("information_schema.columns")
        .select("column_name")
        .eq("table_name", "tenant_tools")
        .eq("column_name", "updated_at")

      if (columns && columns.length > 0) {
        updateData.updated_at = new Date().toISOString()
      }

      const { data, error } = await supabase
        .from("tenant_tools")
        .update(updateData)
        .eq("id", existingTool.id)
        .select()
        .single()

      if (error) {
        console.error("❌ Erro ao atualizar ferramenta:", error)
        return NextResponse.json({ error: "Erro ao atualizar ferramenta" }, { status: 500 })
      }

      result = data
    } else {
      // Criar nova configuração de ferramenta
      console.log("➕ Criando nova configuração de ferramenta")

      // Preparar dados para inserção
      const insertData: any = {
        tenant_id,
        tool_id,
        is_enabled,
        custom_config: custom_config || null,
      }

      // Verificar se as colunas de timestamp existem antes de tentar usá-las
      const { data: columns } = await supabase
        .from("information_schema.columns")
        .select("column_name")
        .eq("table_name", "tenant_tools")
        .in("column_name", ["created_at", "updated_at"])

      const columnNames = columns?.map((c) => c.column_name) || []

      if (columnNames.includes("created_at")) {
        insertData.created_at = new Date().toISOString()
      }

      if (columnNames.includes("updated_at")) {
        insertData.updated_at = new Date().toISOString()
      }

      const { data, error } = await supabase.from("tenant_tools").insert(insertData).select().single()

      if (error) {
        console.error("❌ Erro ao criar ferramenta:", error)
        return NextResponse.json({ error: "Erro ao criar ferramenta" }, { status: 500 })
      }

      result = data
    }

    console.log("✅ Ferramenta configurada com sucesso:", result)

    return NextResponse.json({
      success: true,
      message: "Ferramenta configurada com sucesso",
      tenantTool: result,
    })
  } catch (error) {
    console.error("❌ Erro geral em POST /api/tenant-tools:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
