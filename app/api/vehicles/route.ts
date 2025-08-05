import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantid = searchParams.get("tenantid")

    let query = supabaseAdmin.from("veiculos").select(`
      id,
      tenantid,
      marca,
      modelo,
      ano,
      preco,
      cor,
      combustivel,
      cambio,
      km,
      descricao,
      imagens,
      ativo,
      createdat,
      updatedat
    `)

    if (tenantid) {
      query = query.eq("tenantid", tenantid)
    }

    const { data, error } = await query.order("createdat", { ascending: false })

    if (error) {
      console.error("Erro ao buscar veículos:", error)
      throw error
    }

    // Garantir que todos os campos tenham valores padrão
    const processedData =
      data?.map((vehicle) => ({
        ...vehicle,
        preco: vehicle.preco || 0,
        ano: vehicle.ano || new Date().getFullYear(),
        ativo: vehicle.ativo !== false,
        cor: vehicle.cor || "",
        combustivel: vehicle.combustivel || "",
        cambio: vehicle.cambio || "",
        km: vehicle.km || 0,
        descricao: vehicle.descricao || "",
        imagens: vehicle.imagens || [],
      })) || []

    return NextResponse.json(processedData)
  } catch (error) {
    console.error("Erro ao buscar veículos:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Gerar ID único se não fornecido
    if (!body.id) {
      body.id = `veiculo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }

    // Verificar se o ID do veículo já existe
    const { data: existingVehicle } = await supabaseAdmin.from("veiculos").select("id").eq("id", body.id).single()

    if (existingVehicle) {
      return NextResponse.json({ error: "Este ID de veículo já está cadastrado" }, { status: 400 })
    }

    // Preparar dados com valores padrão
    const vehicleData = {
      id: body.id,
      tenantid: body.tenantid,
      marca: body.marca || "",
      modelo: body.modelo || "",
      ano: body.ano ? Number.parseInt(body.ano.toString()) : new Date().getFullYear(),
      preco: body.preco ? Number.parseFloat(body.preco.toString()) : 0,
      cor: body.cor || null,
      combustivel: body.combustivel || null,
      cambio: body.cambio || null,
      km: body.km ? Number.parseInt(body.km.toString()) : 0,
      descricao: body.descricao || null,
      imagens: body.imagens || [],
      ativo: body.ativo !== undefined ? body.ativo : true,
      createdat: new Date().toISOString(),
      updatedat: new Date().toISOString(),
    }

    const { data, error } = await supabaseAdmin.from("veiculos").insert([vehicleData]).select()

    if (error) {
      console.error("Erro ao inserir veículo:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Este ID de veículo já está cadastrado" }, { status: 400 })
      }
      throw error
    }

    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao criar veículo:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    // Preparar dados de atualização
    const cleanUpdateData: any = {
      updatedat: new Date().toISOString(),
    }

    // Adicionar apenas campos que não são undefined
    if (updateData.marca !== undefined) cleanUpdateData.marca = updateData.marca
    if (updateData.modelo !== undefined) cleanUpdateData.modelo = updateData.modelo
    if (updateData.ano !== undefined)
      cleanUpdateData.ano = updateData.ano ? Number.parseInt(updateData.ano.toString()) : null
    if (updateData.preco !== undefined)
      cleanUpdateData.preco = updateData.preco ? Number.parseFloat(updateData.preco.toString()) : 0
    if (updateData.cor !== undefined) cleanUpdateData.cor = updateData.cor
    if (updateData.combustivel !== undefined) cleanUpdateData.combustivel = updateData.combustivel
    if (updateData.cambio !== undefined) cleanUpdateData.cambio = updateData.cambio
    if (updateData.km !== undefined) cleanUpdateData.km = updateData.km ? Number.parseInt(updateData.km.toString()) : 0
    if (updateData.descricao !== undefined) cleanUpdateData.descricao = updateData.descricao
    if (updateData.imagens !== undefined) cleanUpdateData.imagens = updateData.imagens
    if (updateData.ativo !== undefined) cleanUpdateData.ativo = updateData.ativo

    const { data, error } = await supabaseAdmin.from("veiculos").update(cleanUpdateData).eq("id", id).select()

    if (error) {
      console.error("Erro ao atualizar veículo:", error)
      throw error
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ error: "Veículo não encontrado" }, { status: 404 })
    }

    return NextResponse.json(data[0])
  } catch (error: any) {
    console.error("Erro ao atualizar veículo:", error)
    return NextResponse.json({ error: error.message || "Erro interno do servidor" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    const { error } = await supabaseAdmin.from("veiculos").delete().eq("id", id)

    if (error) {
      console.error("Erro ao excluir veículo:", error)
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Erro ao excluir veículo:", error)
    return NextResponse.json({ error: error.message || "Erro interno do servidor" }, { status: 500 })
  }
}
