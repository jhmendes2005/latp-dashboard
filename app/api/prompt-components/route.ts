import { type NextRequest, NextResponse } from "next/server"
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

    console.log("🔍 Buscando componentes para tenant:", tenantId)

    const { data: components, error } = await supabase
      .from("prompt_components")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Erro ao buscar componentes:", error)
      return NextResponse.json({ error: "Erro ao buscar componentes" }, { status: 500 })
    }

    console.log("✅ Componentes encontrados:", components?.length || 0)

    return NextResponse.json({
      components: components || [],
      total: components?.length || 0,
    })
  } catch (error) {
    console.error("Erro na API de componentes:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { tenant_id, component_type, component_key, component_value, is_active = true } = body

    console.log("💾 Salvando componente:", {
      tenant_id,
      component_type,
      component_key,
      component_value: typeof component_value === "object" ? "OBJECT" : component_value,
      is_active,
    })

    // Validações
    if (!tenant_id || !component_type || !component_key) {
      return NextResponse.json({ error: "tenant_id, component_type e component_key são obrigatórios" }, { status: 400 })
    }

    // Preparar valor para salvamento
    let valueToSave = component_value

    // Para data_collection, permitir objeto e converter para JSON
    if (component_type === "data_collection") {
      if (typeof component_value === "object") {
        valueToSave = JSON.stringify(component_value)
        console.log("📋 Convertendo data_collection para JSON:", valueToSave)
      }
    } else {
      // Para outros tipos, garantir que é string simples
      if (typeof component_value !== "string") {
        return NextResponse.json({ error: "Valor deve ser uma string para este tipo de componente" }, { status: 400 })
      }

      const cleanValue = String(component_value).trim()

      // Para campos de comunicação e apresentação, permitir valores vazios
      if ((component_type === "communication" || component_type === "presentation") && !cleanValue) {
        console.log("⚠️ Campo de comunicação/apresentação vazio, salvando como string vazia")
        valueToSave = ""
      } else if (!cleanValue && component_type !== "communication" && component_type !== "presentation") {
        return NextResponse.json({ error: "Valor não pode estar vazio" }, { status: 400 })
      } else {
        // Rejeitar JSON aninhado
        if (cleanValue.includes('{"') || cleanValue.includes('"}')) {
          return NextResponse.json({ error: "Valor não pode conter estruturas JSON aninhadas" }, { status: 400 })
        }
        valueToSave = cleanValue
      }
    }

    // Verificar se já existe um componente com a mesma chave
    const { data: existing } = await supabase
      .from("prompt_components")
      .select("id")
      .eq("tenant_id", tenant_id)
      .eq("component_type", component_type)
      .eq("component_key", component_key)
      .single()

    let result
    if (existing) {
      // Atualizar existente
      console.log("🔄 Atualizando componente existente:", existing.id)
      const { data, error } = await supabase
        .from("prompt_components")
        .update({
          component_value: valueToSave,
          is_active,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .select()
        .single()

      if (error) {
        console.error("Erro ao atualizar componente:", error)
        return NextResponse.json({ error: "Erro ao atualizar componente" }, { status: 500 })
      }
      result = data
    } else {
      // Criar novo
      console.log("➕ Criando novo componente")
      const { data, error } = await supabase
        .from("prompt_components")
        .insert({
          tenant_id,
          component_type,
          component_key,
          component_value: valueToSave,
          is_active,
        })
        .select()
        .single()

      if (error) {
        console.error("Erro ao criar componente:", error)
        return NextResponse.json({ error: "Erro ao criar componente" }, { status: 500 })
      }
      result = data
    }

    console.log("✅ Componente salvo com sucesso:", result.id)

    return NextResponse.json({
      success: true,
      component: result,
      message: "Componente salvo com sucesso",
    })
  } catch (error) {
    console.error("Erro na API de componentes:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
