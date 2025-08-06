import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get("tenant_id")

    if (!tenantId) {
      return NextResponse.json({ error: "tenant_id é obrigatório" }, { status: 400 })
    }

    console.log("🔧 Buscando componentes para tenant:", tenantId)

    // Buscar componentes do prompt específicos do tenant
    const { data: components, error: componentsError } = await supabase
      .from("prompt_components")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("is_active", true)

    if (componentsError) {
      console.error("Erro ao buscar componentes:", componentsError)
      return NextResponse.json({ error: "Erro ao buscar componentes" }, { status: 500 })
    }

    console.log("📋 Componentes encontrados para tenant", tenantId, ":", components?.length || 0)
    components?.forEach(comp => {
      console.log(`  - ${comp.component_type}.${comp.component_key} = "${comp.component_value}"`)
    })

    // Buscar ferramentas disponíveis
    const { data: availableTools, error: toolsError } = await supabase
      .from("available_tools")
      .select("*")
      .eq("is_active", true)

    if (toolsError) {
      console.error("Erro ao buscar ferramentas:", toolsError)
    }

    // Buscar ferramentas do tenant
    const { data: tenantTools, error: tenantToolsError } = await supabase
      .from("tenant_tools")
      .select(`
        *,
        available_tools (
          id,
          tool_name,
          tool_description,
          tool_category,
          is_active
        )
      `)
      .eq("tenant_id", tenantId)

    if (tenantToolsError) {
      console.error("Erro ao buscar ferramentas do tenant:", tenantToolsError)
    }

    return NextResponse.json({
      components: components || [],
      availableTools: availableTools || [],
      tenantTools: tenantTools || [],
    })
  } catch (error) {
    console.error("Erro na API de componentes:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { tenant_id, component_type, component_key, component_value } = body

    if (!tenant_id || !component_type || !component_key || component_value === undefined) {
      return NextResponse.json({ error: "Dados obrigatórios não fornecidos" }, { status: 400 })
    }

    console.log("💾 Recebendo dados para salvar:", { tenant_id, component_type, component_key, component_value })

    // GARANTIR QUE APENAS STRINGS SIMPLES SEJAM SALVAS
    let cleanValue = component_value

    // Se é um objeto, converter para JSON string (apenas para data_collection)
    if (typeof component_value === 'object' && component_value !== null) {
      if (component_type === 'data_collection') {
        console.log("📋 Salvando objeto data_collection como JSON:", component_value)
        cleanValue = JSON.stringify(component_value)
      } else {
        console.warn("⚠️ Objeto detectado em tipo não permitido, convertendo para string:", component_value)
        cleanValue = String(component_value)
      }
    }

    // Se é uma string que contém JSON aninhado (não permitido)
    if (typeof cleanValue === 'string' && component_type !== 'data_collection') {
      if (cleanValue.includes('{"name":') || cleanValue.includes('"role":{')) {
        console.error("❌ Valor contém estrutura JSON complexa:", cleanValue)
        return NextResponse.json({ 
          error: "Valor inválido: estruturas JSON complexas não são permitidas" 
        }, { status: 400 })
      }
    }

    // Garantir que é uma string
    cleanValue = String(cleanValue).trim()

    console.log("💾 Salvando componente limpo:", { 
      tenant_id, 
      component_type, 
      component_key, 
      component_value: cleanValue 
    })

    // Verificar se já existe
    const { data: existing, error: searchError } = await supabase
      .from("prompt_components")
      .select("*")
      .eq("tenant_id", tenant_id)
      .eq("component_type", component_type)
      .eq("component_key", component_key)
      .single()

    if (searchError && searchError.code !== "PGRST116") {
      console.error("Erro ao buscar componente existente:", searchError)
      return NextResponse.json({ error: "Erro ao verificar componente existente" }, { status: 500 })
    }

    let result
    if (existing) {
      // Atualizar existente
      const { data, error } = await supabase
        .from("prompt_components")
        .update({
          component_value: cleanValue,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .select()
        .single()

      result = data
      if (error) {
        console.error("Erro ao atualizar componente:", error)
        return NextResponse.json({ error: "Erro ao atualizar componente" }, { status: 500 })
      }
      console.log("✅ Componente atualizado:", result.id, "=", result.component_value)
    } else {
      // Criar novo
      const { data, error } = await supabase
        .from("prompt_components")
        .insert({
          tenant_id,
          component_type,
          component_key,
          component_value: cleanValue,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      result = data
      if (error) {
        console.error("Erro ao criar componente:", error)
        return NextResponse.json({ error: "Erro ao criar componente" }, { status: 500 })
      }
      console.log("✅ Componente criado:", result.id, "=", result.component_value)
    }

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error("Erro na API de componentes (POST):", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
