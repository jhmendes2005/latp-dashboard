import { type NextRequest, NextResponse } from "next/server"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerComponentClient({ cookies })
    const body = await request.json()
    const { userId } = body

    // Verificar se o usuário atual é admin
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser()

    if (!currentUser) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { data: adminUser } = await supabase.from("admin_users").select("*").eq("email", currentUser.email).single()

    if (!adminUser) {
      return NextResponse.json({ error: "Acesso negado - apenas admins podem impersonar usuários" }, { status: 403 })
    }

    // Buscar dados do usuário a ser impersonado
    const { data: targetUser } = await supabase.from("users").select("*").eq("id", userId).single()

    if (!targetUser) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 })
    }

    // Verificar se tem configuração de tenant (é lojista)
    const { data: tenantConfig } = await supabase
      .from("tenantsconfigs")
      .select("*")
      .eq("owner_user_id", targetUser.id)
      .single()

    return NextResponse.json({
      success: true,
      impersonatedUser: targetUser,
      tenantConfig: tenantConfig || null,
      adminUser: {
        id: currentUser.id,
        email: currentUser.email,
        name: adminUser.name,
      },
    })
  } catch (error: any) {
    console.error("Erro ao impersonar usuário:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Endpoint para sair do modo impersonation
    return NextResponse.json({ success: true, message: "Impersonation finalizada" })
  } catch (error: any) {
    console.error("Erro ao finalizar impersonation:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
