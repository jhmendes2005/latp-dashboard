import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenantId')
    const date = searchParams.get('date')

    if (!tenantId) {
      return NextResponse.json({ error: 'Tenant ID é obrigatório' }, { status: 400 })
    }

    // Data padrão é hoje
    const targetDate = date ? new Date(date) : new Date()
    const startDate = new Date(targetDate)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(targetDate)
    endDate.setHours(23, 59, 59, 999)

    console.log('📊 Buscando estatísticas de transferências:', {
      tenantId,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString()
    })

    // Buscar todas as transferências do dia
    const { data: transfers, error } = await supabase
      .from('sended_to_sales')
      .select('*')
      .eq('tenantid', tenantId)
      .gte('createdat', startDate.toISOString())
      .lte('createdat', endDate.toISOString())

    if (error) {
      console.error('Erro ao buscar transferências:', error)
      return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
    }

    const transfersData = transfers || []

    // Calcular estatísticas
    const totalTransfers = transfersData.length
    const uniqueSellers = new Set(transfersData.map(t => t.send_to)).size
    
    // Contar leads problemáticos (transfer_count > 1)
    const problematicLeads = transfersData.filter(t => t.transfer_count > 1).length
    
    // Encontrar o máximo de transferências
    const maxTransfers = transfersData.length > 0 
      ? Math.max(...transfersData.map(t => t.transfer_count || 1))
      : 0

    // Estatísticas por vendedor
    const sellerStats = transfersData.reduce((acc, transfer) => {
      const seller = transfer.send_to
      if (!acc[seller]) {
        acc[seller] = {
          name: seller,
          totalLeads: 0,
          problematicLeads: 0,
          maxTransfers: 0
        }
      }
      
      acc[seller].totalLeads++
      if (transfer.transfer_count > 1) {
        acc[seller].problematicLeads++
      }
      acc[seller].maxTransfers = Math.max(acc[seller].maxTransfers, transfer.transfer_count || 1)
      
      return acc
    }, {})

    const stats = {
      totalTransfers,
      uniqueSellers,
      problematicLeads,
      maxTransfers,
      sellerStats: Object.values(sellerStats),
      date: targetDate.toISOString().split('T')[0]
    }

    console.log('📊 Estatísticas calculadas:', stats)

    return NextResponse.json(stats)
  } catch (error) {
    console.error('Erro na API de estatísticas de transferências:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
