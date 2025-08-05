import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantid = searchParams.get("tenantid")
    const active = searchParams.get("active")

    console.log("API: Buscando follow-ups para tenantid:", tenantid)

    let query = supabaseAdmin.from("followups").select("*")

    if (tenantid) {
      query = query.eq("tenantid", tenantid)
    }

    if (active !== null) {
      query = query.eq("active", active === "true")
    }

    const { data, error } = await query.order("createdat", { ascending: false })

    if (error) {
      console.error("Erro na query:", error)
      throw error
    }

    console.log("API: Follow-ups encontrados:", data?.length || 0)
    return NextResponse.json(data || [])
  } catch (error) {
    console.error("Erro ao buscar follow-ups:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// Remover POST, PUT e DELETE já que não é possível criar/editar follow-ups
