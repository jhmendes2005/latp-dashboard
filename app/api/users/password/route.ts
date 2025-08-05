import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, newPassword } = body

    if (!userId || !newPassword) {
      return NextResponse.json({ error: "ID do usuário e nova senha são obrigatórios" }, { status: 400 })
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: "A senha deve ter pelo menos 6 caracteres" }, { status: 400 })
    }

    console.log("Tentando atualizar senha para usuário:", userId)

    // Primeiro, verificar se o usuário existe na tabela users
    const { data: userRecord, error: userError } = await supabaseAdmin
      .from("users")
      .select("id, email")
      .eq("id", userId)
      .single()

    if (userError || !userRecord) {
      console.error("Usuário não encontrado na tabela users:", userError)
      return NextResponse.json({ error: "Usuário não encontrado no sistema" }, { status: 404 })
    }

    console.log("Usuário encontrado na tabela:", userRecord)

    // Verificar se o usuário existe no Supabase Auth
    const { data: authUser, error: authUserError } = await supabaseAdmin.auth.admin.getUserById(userId)

    if (authUserError || !authUser.user) {
      console.log("Usuário não encontrado no Auth, tentando criar...")

      // Se o usuário não existe no Auth, criar ele
      const { data: newAuthUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email: userRecord.email,
        password: newPassword,
        user_metadata: {
          name: userRecord.name,
          phone: userRecord.phone,
        },
        email_confirm: true,
      })

      if (createError) {
        console.error("Erro ao criar usuário no Auth:", createError)
        return NextResponse.json(
          { error: "Erro ao criar usuário no sistema de autenticação: " + createError.message },
          { status: 400 },
        )
      }

      console.log("Usuário criado no Auth com sucesso:", newAuthUser.user?.id)
      return NextResponse.json({
        success: true,
        message: "Usuário criado no sistema de autenticação e senha definida com sucesso",
      })
    }

    console.log("Usuário encontrado no Auth, atualizando senha...")

    // Atualizar senha no Supabase Auth
    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: newPassword,
    })

    if (error) {
      console.error("Erro ao atualizar senha:", error)
      return NextResponse.json({ error: "Erro ao atualizar senha: " + error.message }, { status: 400 })
    }

    console.log("Senha atualizada com sucesso para:", userId)
    return NextResponse.json({ success: true, message: "Senha atualizada com sucesso" })
  } catch (error: any) {
    console.error("Erro ao alterar senha:", error)
    return NextResponse.json({ error: "Erro interno do servidor: " + error.message }, { status: 500 })
  }
}
