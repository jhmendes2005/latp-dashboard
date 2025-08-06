import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Use service role key to bypass RLS
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantid = searchParams.get("tenantid")

    if (tenantid) {
      // Buscar um tenant específico
      const { data: tenant, error } = await supabaseAdmin
        .from("tenantsconfigs")
        .select(`
          *,
          users:owner_user_id (
            id,
            name,
            email
          )
        `)
        .eq("tenantid", tenantid)
        .single()

      if (error) {
        console.error("Erro ao buscar tenant:", error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json([tenant])
    } else {
      // Buscar todos os tenants
      const { data: tenants, error } = await supabaseAdmin
        .from("tenantsconfigs")
        .select(`
          *,
          users:owner_user_id (
            id,
            name,
            email
          )
        `)
        .order("tenantname")

      if (error) {
        console.error("Erro ao buscar tenants:", error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json(tenants || [])
    }
  } catch (error) {
    console.error("Erro interno:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      tenantid, 
      ownerid, 
      tenantname, 
      delaytime, 
      prompt, 
      estoque_tipo, 
      owner_user_id, 
      estoque_api_url, 
      apiurl, 
      bearertoken 
    } = body

    if (!tenantid || !tenantname || !ownerid) {
      return NextResponse.json({ error: "tenantid, ownerid e tenantname são obrigatórios" }, { status: 400 })
    }

    const { data: tenant, error } = await supabaseAdmin
      .from("tenantsconfigs")
      .insert([
        {
          tenantid,
          ownerid,
          tenantname,
          delaytime: delaytime || 40,
          prompt: prompt || "",
          estoque_tipo: estoque_tipo || null,
          owner_user_id: owner_user_id || null,
          estoque_api_url: estoque_api_url || null,
          apiurl: apiurl || null,
          bearertoken: bearertoken || null,
          active: true,
          createdat: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Erro ao criar tenant:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(tenant, { status: 201 })
  } catch (error) {
    console.error("Erro interno:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      tenantid, 
      ownerid, 
      tenantname, 
      delaytime, 
      prompt, 
      estoque_tipo, 
      owner_user_id, 
      active, 
      estoque_api_url, 
      apiurl, 
      bearertoken 
    } = body

    if (!tenantid) {
      return NextResponse.json({ error: "tenantid é obrigatório" }, { status: 400 })
    }

    const updateData: any = {}
    if (ownerid !== undefined) updateData.ownerid = ownerid
    if (tenantname !== undefined) updateData.tenantname = tenantname
    if (delaytime !== undefined) updateData.delaytime = delaytime
    if (prompt !== undefined) updateData.prompt = prompt
    if (estoque_tipo !== undefined) updateData.estoque_tipo = estoque_tipo
    if (owner_user_id !== undefined) updateData.owner_user_id = owner_user_id || null
    if (active !== undefined) updateData.active = active
    if (estoque_api_url !== undefined) updateData.estoque_api_url = estoque_api_url
    if (apiurl !== undefined) updateData.apiurl = apiurl
    if (bearertoken !== undefined) updateData.bearertoken = bearertoken

    const { data: tenant, error } = await supabaseAdmin
      .from("tenantsconfigs")
      .update(updateData)
      .eq("tenantid", tenantid)
      .select()
      .single()

    if (error) {
      console.error("Erro ao atualizar tenant:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(tenant)
  } catch (error) {
    console.error("Erro interno:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantid = searchParams.get("tenantid")

    if (!tenantid) {
      return NextResponse.json({ error: "tenantid é obrigatório" }, { status: 400 })
    }

    const { error } = await supabaseAdmin.from("tenantsconfigs").delete().eq("tenantid", tenantid)

    if (error) {
      console.error("Erro ao deletar tenant:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ message: "Tenant deletado com sucesso" })
  } catch (error) {
    console.error("Erro interno:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
