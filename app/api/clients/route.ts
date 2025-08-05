import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantid = searchParams.get("tenantid")

    let query = supabaseAdmin.from("clients").select("*")

    if (tenantid) {
      query = query.eq("tenantid", tenantid)
    }

    const { data, error } = await query.order("createdat", { ascending: false })

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error("Erro ao buscar clientes:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Verificar se o telefone já existe para este tenant
    const { data: existingClient } = await supabaseAdmin
      .from("clients")
      .select("id")
      .eq("userphone", body.userphone)
      .eq("tenantid", body.tenantid)
      .single()

    if (existingClient) {
      return NextResponse.json({ error: "Este telefone já está cadastrado para este lojista" }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin.from("clients").insert([body]).select()

    if (error) {
      if (error.code === "23505") {
        // Unique constraint violation
        return NextResponse.json({ error: "Este telefone já está cadastrado" }, { status: 400 })
      }
      throw error
    }

    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao criar cliente:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    const { data, error } = await supabaseAdmin.from("clients").update(updateData).eq("id", id).select()

    if (error) throw error

    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao atualizar cliente:", error)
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

    const { error } = await supabaseAdmin.from("clients").delete().eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Erro ao excluir cliente:", error)
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
