import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { tenantid, client_reason, internal_reason } = body

    if (!tenantid) {
      return NextResponse.json({ error: "tenantid é obrigatório" }, { status: 400 })
    }

    if (!client_reason) {
      return NextResponse.json({ error: "Motivo da desativação é obrigatório" }, { status: 400 })
    }

    const { data: tenant, error } = await supabaseAdmin
      .from("tenantsconfigs")
      .update({
        active: false,
        deactivated_at: new Date().toISOString(),
        deactivation_client_reason: client_reason,
        deactivation_internal_reason: internal_reason || null,
      })
      .eq("tenantid", tenantid)
      .select()
      .single()

    if (error) {
      console.error("Erro ao desativar tenant:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(tenant)
  } catch (error) {
    console.error("Erro interno:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
