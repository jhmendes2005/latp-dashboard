import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("admin_users")
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false })

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error("Erro ao buscar admins:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, name, password } = body

    console.log("Criando admin:", { email, name, hasPassword: !!password })

    // Verificar se o email já existe na tabela admin_users
    const { data: existingAdmin } = await supabaseAdmin
      .from("admin_users")
      .select("id, email")
      .eq("email", email)
      .single()

    if (existingAdmin) {
      return NextResponse.json({ error: "Este email já está cadastrado como administrador" }, { status: 400 })
    }

    let authUserId = null

    // Criar usuário no Auth se senha foi fornecida
    if (password) {
      console.log("Criando admin no Supabase Auth...")

      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        user_metadata: {
          name,
          role: "admin",
        },
        email_confirm: true,
      })

      if (authError) {
        console.error("Erro ao criar admin no Auth:", authError)
        return NextResponse.json({ error: "Erro ao criar admin: " + authError.message }, { status: 400 })
      }

      authUserId = authData.user?.id
      console.log("Admin criado no Auth com ID:", authUserId)
    }

    // Criar registro na tabela admin_users
    const adminData = {
      id: authUserId, // Usar o ID do Auth se disponível, senão será gerado automaticamente
      email,
      name,
      role: "admin",
      active: true,
    }

    const { data, error } = await supabaseAdmin.from("admin_users").insert([adminData]).select()

    if (error) {
      console.error("Erro ao inserir admin na tabela admin_users:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Este email já está cadastrado no sistema" }, { status: 400 })
      }
      throw error
    }

    console.log("Admin criado na tabela admin_users:", data[0])
    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao criar admin:", error)
    return NextResponse.json({ error: "Erro interno do servidor: " + error.message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, password } = body

    console.log("Atualizando admin:", { id, name, hasPassword: !!password })

    // Preparar dados de atualização
    const updateData: any = { name, updated_at: new Date().toISOString() }

    // Se uma nova senha foi fornecida, incluir no update
    if (password && password.trim()) {
      updateData.password = password
    }

    // Atualizar na tabela admin_users
    const { data, error } = await supabaseAdmin
      .from("admin_users")
      .update(updateData)
      .eq("id", id)
      .select()

    if (error) {
      console.error("Erro ao atualizar admin:", error)
      throw error
    }

    // Tentar atualizar metadados no Auth se o usuário existir
    try {
      const authUpdateData: any = {
        user_metadata: { name, role: "admin" },
      }

      // Se senha foi fornecida, incluir no update do Auth
      if (password && password.trim()) {
        authUpdateData.password = password
      }

      await supabaseAdmin.auth.admin.updateUserById(id, authUpdateData)
      console.log("Metadados do admin atualizados no Auth")
    } catch (authError) {
      console.log("Admin não existe no Auth, apenas tabela admin_users foi atualizada:", authError)
    }

    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao atualizar admin:", error)
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    console.log("Desativando admin:", id)

    const { error } = await supabaseAdmin.from("admin_users").update({ active: false }).eq("id", id)

    if (error) {
      console.error("Erro ao desativar admin:", error)
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Erro ao desativar admin:", error)
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
