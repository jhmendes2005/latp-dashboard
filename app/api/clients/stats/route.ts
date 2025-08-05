import { type NextRequest, NextResponse } from "next/server"
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore })

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get("tenantId")

    if (!tenantId) {
      return NextResponse.json({ error: "Tenant ID é obrigatório" }, { status: 400 })
    }

    console.log("🔄 Buscando estatísticas para tenant:", tenantId)

    // Data atual
    const now = new Date()
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)

    // Total de clientes
    const { count: totalClients, error: totalError } = await supabase
      .from("clients")
      .select("*", { count: "exact", head: true })
      .eq("tenantid", tenantId)

    if (totalError) {
      console.error("Erro ao buscar total de clientes:", totalError)
      return NextResponse.json({ error: "Erro ao buscar dados" }, { status: 500 })
    }

    // Clientes dos últimos 7 dias
    const { count: last7Days, error: last7Error } = await supabase
      .from("clients")
      .select("*", { count: "exact", head: true })
      .eq("tenantid", tenantId)
      .gte("createdat", sevenDaysAgo.toISOString())

    if (last7Error) {
      console.error("Erro ao buscar clientes dos últimos 7 dias:", last7Error)
    }

    // Clientes dos últimos 30 dias
    const { count: last30Days, error: last30Error } = await supabase
      .from("clients")
      .select("*", { count: "exact", head: true })
      .eq("tenantid", tenantId)
      .gte("createdat", thirtyDaysAgo.toISOString())

    if (last30Error) {
      console.error("Erro ao buscar clientes dos últimos 30 dias:", last30Error)
    }

    // Clientes dos 7 dias anteriores (para comparação)
    const { count: previous7Days, error: prev7Error } = await supabase
      .from("clients")
      .select("*", { count: "exact", head: true })
      .eq("tenantid", tenantId)
      .gte("createdat", fourteenDaysAgo.toISOString())
      .lt("createdat", sevenDaysAgo.toISOString())

    if (prev7Error) {
      console.error("Erro ao buscar clientes dos 7 dias anteriores:", prev7Error)
    }

    // Clientes dos 30 dias anteriores (para comparação)
    const { count: previous30Days, error: prev30Error } = await supabase
      .from("clients")
      .select("*", { count: "exact", head: true })
      .eq("tenantid", tenantId)
      .gte("createdat", sixtyDaysAgo.toISOString())
      .lt("createdat", thirtyDaysAgo.toISOString())

    if (prev30Error) {
      console.error("Erro ao buscar clientes dos 30 dias anteriores:", prev30Error)
    }

    // Calcular crescimento percentual
    const growth7Days =
      previous7Days && previous7Days > 0 ? (((last7Days || 0) - previous7Days) / previous7Days) * 100 : 0

    const growth30Days =
      previous30Days && previous30Days > 0 ? (((last30Days || 0) - previous30Days) / previous30Days) * 100 : 0

    const stats = {
      total: totalClients || 0,
      last7Days: last7Days || 0,
      last30Days: last30Days || 0,
      growth7Days: Number(growth7Days.toFixed(1)),
      growth30Days: Number(growth30Days.toFixed(1)),
    }

    console.log("📊 Estatísticas calculadas:", stats)

    return NextResponse.json(stats)
  } catch (error) {
    console.error("Erro interno:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
