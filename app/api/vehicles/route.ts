import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get("tenant_id")

    console.log("🚗 Buscando veículos para tenant:", tenantId)

    let query = supabase
      .from("vehicles")
      .select(
        "id, tenantid, marca, modelo, ano, valor, cor, combustivel, cambio, km, descricao, imagens, ativo, createdat, updatedat",
      )

    if (tenantId) {
      query = query.eq("tenantid", tenantId)
    }

    const { data: vehicles, error } = await query.order("createdat", { ascending: false })

    if (error) {
      console.error("Erro ao buscar veículos:", error)
      return NextResponse.json({ error: "Erro ao buscar veículos" }, { status: 500 })
    }

    console.log("🚗 Dados brutos do banco:", vehicles?.slice(0, 1))

    // Processar dados para garantir tipos corretos
    const processedVehicles =
      vehicles?.map((vehicle) => {
        console.log(`🔧 Processando veículo ${vehicle.id}:`)
        console.log(`  - valor bruto:`, vehicle.valor, typeof vehicle.valor)

        let processedValor = null

        // Processar o campo valor
        if (vehicle.valor !== null && vehicle.valor !== undefined) {
          if (typeof vehicle.valor === "number") {
            processedValor = vehicle.valor
            console.log(`  - valor como número:`, processedValor)
          } else if (typeof vehicle.valor === "string") {
            const parsed = Number.parseFloat(vehicle.valor.replace(/[^\d.,]/g, "").replace(",", "."))
            processedValor = isNaN(parsed) ? null : parsed
            console.log(`  - valor convertido de string:`, processedValor)
          }
        }

        const processed = {
          ...vehicle,
          valor: processedValor,
          preco: processedValor, // Manter compatibilidade
          km: vehicle.km ? Number.parseInt(vehicle.km.toString()) : 0,
          ano: vehicle.ano ? Number.parseInt(vehicle.ano.toString()) : new Date().getFullYear(),
          imagens: Array.isArray(vehicle.imagens) ? vehicle.imagens : [],
        }

        console.log(`  - valor final:`, processed.valor)
        return processed
      }) || []

    console.log("🚗 Exemplo de dados processados:", processedVehicles.slice(0, 1))
    console.log("🚗 Veículos recebidos:", vehicles?.length || 0)

    if (tenantId) {
      const filteredVehicles = processedVehicles.filter((v) => v.tenantid === tenantId)
      console.log("🚗 Veículos filtrados para o tenant:", filteredVehicles.length)
      return NextResponse.json(filteredVehicles)
    }

    return NextResponse.json(processedVehicles)
  } catch (error) {
    console.error("Erro na API de veículos:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log("🚗 Criando veículo:", body)

    const vehicleData = {
      tenantid: body.tenantid,
      marca: body.marca,
      modelo: body.modelo,
      ano: Number.parseInt(body.ano),
      valor: body.valor ? Number.parseFloat(body.valor.toString()) : null,
      cor: body.cor,
      combustivel: body.combustivel,
      cambio: body.cambio,
      km: body.km ? Number.parseInt(body.km.toString()) : 0,
      descricao: body.descricao || "",
      imagens: body.imagens || [],
      ativo: body.ativo !== undefined ? body.ativo : true,
    }

    const { data, error } = await supabase.from("vehicles").insert([vehicleData]).select().single()

    if (error) {
      console.error("Erro ao criar veículo:", error)
      return NextResponse.json({ error: "Erro ao criar veículo" }, { status: 500 })
    }

    console.log("✅ Veículo criado:", data)
    return NextResponse.json(data)
  } catch (error) {
    console.error("Erro na criação de veículo:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    console.log("🚗 Atualizando veículo:", id, updateData)

    // Processar dados de atualização
    const processedData = {
      ...updateData,
      ano: updateData.ano ? Number.parseInt(updateData.ano.toString()) : undefined,
      valor: updateData.valor ? Number.parseFloat(updateData.valor.toString()) : null,
      km: updateData.km ? Number.parseInt(updateData.km.toString()) : undefined,
    }

    const { data, error } = await supabase.from("vehicles").update(processedData).eq("id", id).select().single()

    if (error) {
      console.error("Erro ao atualizar veículo:", error)
      return NextResponse.json({ error: "Erro ao atualizar veículo" }, { status: 500 })
    }

    console.log("✅ Veículo atualizado:", data)
    return NextResponse.json(data)
  } catch (error) {
    console.error("Erro na atualização de veículo:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    console.log("🚗 Deletando veículo:", id)

    const { error } = await supabase.from("vehicles").delete().eq("id", id)

    if (error) {
      console.error("Erro ao deletar veículo:", error)
      return NextResponse.json({ error: "Erro ao deletar veículo" }, { status: 500 })
    }

    console.log("✅ Veículo deletado:", id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Erro na deleção de veículo:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
