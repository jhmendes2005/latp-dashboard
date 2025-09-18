import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const tenantId = searchParams.get("tenantId")

  if (!tenantId) {
    return NextResponse.json({ error: "tenantId é obrigatório" }, { status: 400 })
  }

  const cookieStore = cookies()
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
    },
  })

  try {
    const { data, error } = await supabase
      .from("tenantsconfigs")
      .select("working_hours_enabled, working_days, working_start_time, working_end_time, timezone")
      .eq("tenantid", tenantId)
      .single()

    if (error) {
      console.error("Erro ao buscar configurações de horário:", error)
      return NextResponse.json({ error: "Erro ao buscar configurações" }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Erro interno:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const tenantId = searchParams.get("tenantId")

  if (!tenantId) {
    return NextResponse.json({ error: "tenantId é obrigatório" }, { status: 400 })
  }

  const cookieStore = cookies()
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
    },
  })

  try {
    const body = await request.json()
    const { working_hours_enabled, working_days, working_start_time, working_end_time, timezone } = body

    const { data, error } = await supabase
      .from("tenantsconfigs")
      .update({
        working_hours_enabled,
        working_days,
        working_start_time,
        working_end_time,
        timezone,
      })
      .eq("tenantid", tenantId)
      .select()
      .single()

    if (error) {
      console.error("Erro ao atualizar configurações de horário:", error)
      return NextResponse.json({ error: "Erro ao atualizar configurações" }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Erro interno:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
