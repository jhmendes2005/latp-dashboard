import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin.from("users").select("*").order("created_at", { ascending: false })

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error("Erro ao buscar usuários:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, email, name, phone, password } = body

    console.log("Criando usuário:", { email, name, hasPassword: !!password, hasId: !!id })

    // Verificar se o email já existe na tabela users
    const { data: existingUser } = await supabaseAdmin.from("users").select("id, email").eq("email", email).single()

    if (existingUser && existingUser.id !== id) {
      return NextResponse.json({ error: "Este email já está cadastrado no sistema" }, { status: 400 })
    }

    let userId = id

    // Se não tem ID (criação pelo admin) e tem senha, criar usuário no Auth primeiro
    if (!id && password) {
      console.log("Criando usuário no Supabase Auth...")

      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        user_metadata: {
          name,
          phone,
        },
        email_confirm: true, // Auto-confirma o email quando criado pelo admin
      })

      if (authError) {
        console.error("Erro ao criar usuário no Auth:", authError)
        return NextResponse.json({ error: "Erro ao criar usuário: " + authError.message }, { status: 400 })
      }

      userId = authData.user?.id
      console.log("Usuário criado no Auth com ID:", userId)
    }

    // Criar/atualizar registro na tabela users
    const userData = { id: userId, email, name, phone }

    const { data, error } = await supabaseAdmin.from("users").upsert([userData], { onConflict: "id" }).select()

    if (error) {
      console.error("Erro ao inserir na tabela users:", error)
      if (error.code === "23505") {
        // Unique constraint violation
        return NextResponse.json({ error: "Este email já está cadastrado no sistema" }, { status: 400 })
      }
      throw error
    }

    console.log("Usuário criado/atualizado na tabela users:", data[0])
    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao criar usuário:", error)
    return NextResponse.json({ error: "Erro interno do servidor: " + error.message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, phone, password } = body

    console.log("Atualizando usuário:", { id, name, phone, hasPassword: !!password })

    // Preparar dados de atualização
    const updateData: any = { name, phone, updated_at: new Date().toISOString() }

    // Se uma nova senha foi fornecida, incluir no update
    if (password && password.trim()) {
      updateData.password = password
    }

    // Atualizar na tabela users
    const { data, error } = await supabaseAdmin
      .from("users")
      .update(updateData)
      .eq("id", id)
      .select()

    if (error) {
      console.error("Erro ao atualizar tabela users:", error)
      throw error
    }

    // Tentar atualizar metadados no Auth (pode falhar se usuário não existir no Auth)
    try {
      const authUpdateData: any = {
        user_metadata: { name, phone },
      }

      // Se senha foi fornecida, incluir no update do Auth
      if (password && password.trim()) {
        authUpdateData.password = password
      }

      await supabaseAdmin.auth.admin.updateUserById(id, authUpdateData)
      console.log("Metadados atualizados no Auth")
    } catch (authError) {
      console.log("Usuário não existe no Auth, apenas tabela users foi atualizada:", authError)
    }

    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao atualizar usuário:", error)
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

    console.log("Desativando usuário:", id)

    const { error } = await supabaseAdmin.from("users").update({ active: false }).eq("id", id)

    if (error) {
      console.error("Erro ao desativar usuário:", error)
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Erro ao desativar usuário:", error)
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
