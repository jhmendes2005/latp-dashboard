import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get("tenant_id")

    console.log("📋 GET /api/prompt-components - tenant_id:", tenantId)

    if (!tenantId) {
      return NextResponse.json({ error: "tenant_id é obrigatório" }, { status: 400 })
    }

    // Buscar componentes do prompt para o tenant
    const { data: components, error } = await supabase
      .from("prompt_components")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("component_type", { ascending: true })
      .order("component_key", { ascending: true })

    if (error) {
      console.error("❌ Erro ao buscar componentes:", error)
      return NextResponse.json({ error: "Erro ao buscar componentes" }, { status: 500 })
    }

    console.log("✅ Componentes encontrados:", components?.length || 0)

    return NextResponse.json({
      success: true,
      components: components || [],
      count: components?.length || 0,
    })
  } catch (error) {
    console.error("❌ Erro geral em GET /api/prompt-components:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { tenant_id, component_type, component_key, component_value, is_active = true } = body

    console.log("📋 POST /api/prompt-components - dados recebidos:", {
      tenant_id,
      component_type,
      component_key,
      component_value,
      is_active,
    })

    if (!tenant_id || !component_type || !component_key || !component_value) {
      return NextResponse.json(
        { error: "tenant_id, component_type, component_key e component_value são obrigatórios" },
        { status: 400 },
      )
    }

    // Verificar se já existe um componente com a mesma chave
    const { data: existingComponent, error: checkError } = await supabase
      .from("prompt_components")
      .select("*")
      .eq("tenant_id", tenant_id)
      .eq("component_type", component_type)
      .eq("component_key", component_key)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("❌ Erro ao verificar componente existente:", checkError)
      return NextResponse.json({ error: "Erro ao verificar componente" }, { status: 500 })
    }

    let result
    if (existingComponent) {
      // Atualizar componente existente
      console.log("🔄 Atualizando componente existente:", existingComponent.id)
      const { data, error } = await supabase
        .from("prompt_components")
        .update({
          component_value,
          is_active,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingComponent.id)
        .select()
        .single()

      if (error) {
        console.error("❌ Erro ao atualizar componente:", error)
        return NextResponse.json({ error: "Erro ao atualizar componente" }, { status: 500 })
      }

      result = data
    } else {
      // Criar novo componente
      console.log("➕ Criando novo componente")
      const { data, error } = await supabase
        .from("prompt_components")
        .insert({
          tenant_id,
          component_type,
          component_key,
          component_value,
          is_active,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) {
        console.error("❌ Erro ao criar componente:", error)
        return NextResponse.json({ error: "Erro ao criar componente" }, { status: 500 })
      }

      result = data
    }

    console.log("✅ Componente salvo com sucesso:", result)

    return NextResponse.json({
      success: true,
      message: "Componente salvo com sucesso",
      component: result,
    })
  } catch (error) {
    console.error("❌ Erro geral em POST /api/prompt-components:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
