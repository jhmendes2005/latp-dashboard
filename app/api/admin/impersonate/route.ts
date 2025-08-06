import { NextRequest, NextResponse } from "next/server"
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies })
    const { userId } = await request.json()

    // Verificar se o usuário atual é admin
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser()

    if (!currentUser) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { data: adminUser } = await supabase
      .from("admin_users")
      .select("*")
      .eq("email", currentUser.email)
      .single()

    if (!adminUser) {
      return NextResponse.json({ error: "Acesso negado - apenas admins" }, { status: 403 })
    }

    // Buscar dados do usuário a ser impersonado
    const { data: targetUser } = await supabase
      .from("users")
      .select("*")
      .eq("id", userId)
      .single()

    if (!targetUser) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 })
    }

    // Verificar se o usuário alvo é admin (não permitir impersonar outros admins)
    const { data: targetAdminUser } = await supabase
      .from("admin_users")
      .select("*")
      .eq("email", targetUser.email)
      .single()

    if (targetAdminUser) {
      return NextResponse.json({ error: "Não é possível impersonar outros administradores" }, { status: 403 })
    }

    // Verificar se é vendedor
    const { data: sellerUser } = await supabase
      .from("vendedores")
      .select("*")
      .eq("email", targetUser.email)
      .eq("active", true)
      .single()

    // Verificar se tem configuração de tenant (é lojista)
    const { data: tenantConfig } = await supabase
      .from("tenantsconfigs")
      .select("*")
      .eq("owner_user_id", targetUser.id)
      .single()

    // Determinar o role e dados específicos
    let userRole = "user"
    let specificData = null

    if (tenantConfig) {
      userRole = "tenant"
      specificData = tenantConfig
    } else if (sellerUser) {
      userRole = "seller"
      specificData = sellerUser
    }

    const impersonationData = {
      isImpersonating: true,
      adminUser: {
        id: adminUser.id,
        email: adminUser.email,
        name: adminUser.name,
      },
      impersonatedUser: {
        id: targetUser.id,
        email: targetUser.email,
        name: targetUser.name,
        role: userRole,
      },
      tenantConfig: tenantConfig || null,
      sellerData: sellerUser || null,
    }

    return NextResponse.json({
      success: true,
      data: impersonationData,
    })
  } catch (error) {
    console.error("Erro na impersonation:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    // Limpar dados de impersonation se necessário
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Erro ao sair da impersonation:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
