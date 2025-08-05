import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantid = searchParams.get("tenantid")

    let query = supabaseAdmin.from("vendedores").select("*")

    if (tenantid) {
      query = query.eq("tenantid", tenantid)
    }

    const { data, error } = await query.order("id", { ascending: false })

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error("Erro ao buscar vendedores:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Verificar se o email já existe
    const { data: existingSeller } = await supabaseAdmin
      .from("vendedores")
      .select("id")
      .eq("email", body.email)
      .single()

    if (existingSeller) {
      return NextResponse.json({ error: "Este email já está cadastrado para um vendedor" }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin.from("vendedores").insert([body]).select()

    if (error) {
      if (error.code === "23505") {
        // Unique constraint violation
        return NextResponse.json({ error: "Este email já está cadastrado para um vendedor" }, { status: 400 })
      }
      throw error
    }

    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao criar vendedor:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    const { data, error } = await supabaseAdmin.from("vendedores").update(updateData).eq("id", id).select()

    if (error) throw error

    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao atualizar vendedor:", error)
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

    const { error } = await supabaseAdmin.from("vendedores").update({ active: false }).eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Erro ao desativar vendedor:", error)
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
