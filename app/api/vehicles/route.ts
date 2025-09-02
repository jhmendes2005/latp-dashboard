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
      valor,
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

    // Log dos dados brutos do banco
    console.log("🔍 Dados brutos do banco (primeiro veículo):", data?.[0])

    // Processar dados garantindo tipos corretos
    const processedData =
      data?.map((vehicle) => {
        // Log individual para debug
        console.log(`🚗 Processando veículo ${vehicle.id}:`, {
          valor_original: vehicle.valor,
          valor_tipo: typeof vehicle.valor,
          valor_eh_null: vehicle.valor === null,
          valor_eh_undefined: vehicle.valor === undefined,
          combustivel_original: vehicle.combustivel,
        })

        // Processar valor - tratar null explicitamente
        let valor = 0
        if (vehicle.valor !== null && vehicle.valor !== undefined) {
          // Se já é um número, usar diretamente
          if (typeof vehicle.valor === "number") {
            valor = vehicle.valor
          } else {
            // Se é string, tentar converter
            const valorStr = String(vehicle.valor).trim()
            if (valorStr !== "" && valorStr !== "null" && valorStr !== "undefined") {
              const valorNum = Number.parseFloat(valorStr)
              if (!isNaN(valorNum)) {
                valor = valorNum
              }
            }
          }
        }

        // Processar ano
        let ano = new Date().getFullYear()
        if (vehicle.ano !== null && vehicle.ano !== undefined) {
          const anoNum = Number.parseInt(String(vehicle.ano))
          if (!isNaN(anoNum) && anoNum > 1900) {
            ano = anoNum
          }
        }

        // Processar km
        let km = 0
        if (vehicle.km !== null && vehicle.km !== undefined) {
          const kmNum = Number.parseInt(String(vehicle.km))
          if (!isNaN(kmNum)) {
            km = kmNum
          }
        }

        const processedVehicle = {
          ...vehicle,
          preco: valor, // Mapear valor para preco para compatibilidade com o frontend
          valor,
          ano,
          km,
          ativo: vehicle.ativo !== false,
          cor: vehicle.cor || "",
          combustivel: vehicle.combustivel || "",
          cambio: vehicle.cambio || "",
          descricao: vehicle.descricao || "",
          imagens: Array.isArray(vehicle.imagens) ? vehicle.imagens : [],
        }

        console.log(`✅ Veículo ${vehicle.id} processado:`, {
          valor_final: processedVehicle.valor,
          preco_final: processedVehicle.preco,
          valor_final_tipo: typeof processedVehicle.valor,
          combustivel_final: processedVehicle.combustivel,
        })

        return processedVehicle
      }) || []

    console.log("🚗 Total de veículos processados:", processedData.length)
    console.log("🚗 Exemplo de dados finais:", processedData.slice(0, 1))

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

    // Preparar dados com conversão de tipos
    const vehicleData = {
      id: body.id,
      tenantid: body.tenantid,
      marca: body.marca || "",
      modelo: body.modelo || "",
      ano: body.ano && !isNaN(Number(body.ano)) ? Number(body.ano) : new Date().getFullYear(),
      valor: body.preco && !isNaN(Number(body.preco)) ? Number(body.preco) : 0, // Mapear preco para valor
      cor: body.cor || null,
      combustivel: body.combustivel || null,
      cambio: body.cambio || null,
      km: body.km && !isNaN(Number(body.km)) ? Number(body.km) : 0,
      descricao: body.descricao || null,
      imagens: Array.isArray(body.imagens) ? body.imagens : [],
      ativo: body.ativo !== undefined ? body.ativo : true,
      createdat: new Date().toISOString(),
      updatedat: new Date().toISOString(),
    }

    console.log("📝 Inserindo veículo:", vehicleData)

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

    // Preparar dados de atualização com conversão de tipos
    const cleanUpdateData: any = {
      updatedat: new Date().toISOString(),
    }

    // Adicionar campos com conversão de tipos
    if (updateData.marca !== undefined) cleanUpdateData.marca = updateData.marca
    if (updateData.modelo !== undefined) cleanUpdateData.modelo = updateData.modelo
    if (updateData.ano !== undefined) {
      const anoNum = Number(updateData.ano)
      cleanUpdateData.ano = !isNaN(anoNum) && anoNum > 1900 ? anoNum : null
    }
    if (updateData.preco !== undefined) {
      const valorNum = Number(updateData.preco)
      cleanUpdateData.valor = !isNaN(valorNum) ? valorNum : 0 // Mapear preco para valor
    }
    if (updateData.cor !== undefined) cleanUpdateData.cor = updateData.cor
    if (updateData.combustivel !== undefined) cleanUpdateData.combustivel = updateData.combustivel
    if (updateData.cambio !== undefined) cleanUpdateData.cambio = updateData.cambio
    if (updateData.km !== undefined) {
      const kmNum = Number(updateData.km)
      cleanUpdateData.km = !isNaN(kmNum) ? kmNum : 0
    }
    if (updateData.descricao !== undefined) cleanUpdateData.descricao = updateData.descricao
    if (updateData.imagens !== undefined) {
      cleanUpdateData.imagens = Array.isArray(updateData.imagens) ? updateData.imagens : []
    }
    if (updateData.ativo !== undefined) cleanUpdateData.ativo = updateData.ativo

    console.log("📝 Atualizando veículo:", id, cleanUpdateData)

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
