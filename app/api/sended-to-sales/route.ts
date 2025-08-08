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
    const search = searchParams.get('search')

    if (!tenantId) {
      return NextResponse.json({ error: 'Tenant ID é obrigatório' }, { status: 400 })
    }

    let query = supabase
      .from('sended_to_sales')
      .select('*')
      .eq('tenantid', tenantId)
      .order('createdat', { ascending: false })

    // Filtro por data
    if (date) {
      const startDate = new Date(date)
      const endDate = new Date(date)
      endDate.setDate(endDate.getDate() + 1)
      
      query = query
        .gte('createdat', startDate.toISOString())
        .lt('createdat', endDate.toISOString())
    }

    // Filtro por busca (telefone ou vendedor)
    if (search) {
      query = query.or(`phone.ilike.%${search}%,send_to.ilike.%${search}%`)
    }

    const { data, error } = await query

    if (error) {
      console.error('Erro ao buscar transferências:', error)
      return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
    }

    return NextResponse.json(data || [])
  } catch (error) {
    console.error('Erro na API de transferências:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
