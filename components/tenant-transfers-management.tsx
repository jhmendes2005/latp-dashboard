"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowRightLeft, Search, Calendar, Users, AlertTriangle, TrendingUp, Phone, User, Clock, Hash } from 'lucide-react'

interface Transfer {
  id: number
  tenantid: string
  phone: string
  createdat: string
  send_to: string
  transfer_count: number
}

interface TransferStats {
  totalTransfers: number
  uniqueSellers: number
  problematicLeads: number
  maxTransfers: number
  sellerStats: Array<{
    name: string
    totalLeads: number
    problematicLeads: number
    maxTransfers: number
  }>
  date: string
}

interface TenantTransfersManagementProps {
  tenantId: string
  isBlocked?: boolean
}

export default function TenantTransfersManagement({ tenantId, isBlocked = false }: TenantTransfersManagementProps) {
  const [transfers, setTransfers] = useState<Transfer[]>([])
  const [stats, setStats] = useState<TransferStats>({
    totalTransfers: 0,
    uniqueSellers: 0,
    problematicLeads: 0,
    maxTransfers: 0,
    sellerStats: [],
    date: new Date().toISOString().split('T')[0]
  })
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (tenantId) {
      fetchTransfers()
      fetchStats()
    }
  }, [tenantId, selectedDate, searchTerm])

  const fetchTransfers = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        tenantId,
        date: selectedDate,
        ...(searchTerm && { search: searchTerm })
      })

      const response = await fetch(`/api/sended-to-sales?${params}`)
      if (!response.ok) throw new Error('Erro ao buscar transferências')

      const data = await response.json()
      setTransfers(data)
    } catch (error) {
      console.error('Erro ao buscar transferências:', error)
      setTransfers([])
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      setStatsLoading(true)
      const params = new URLSearchParams({
        tenantId,
        date: selectedDate
      })

      const response = await fetch(`/api/sended-to-sales/stats?${params}`)
      if (!response.ok) throw new Error('Erro ao buscar estatísticas')

      const data = await response.json()
      setStats(data)
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error)
    } finally {
      setStatsLoading(false)
    }
  }

  const getTransferBadge = (count: number) => {
    if (count === 1) return <Badge variant="default" className="bg-green-100 text-green-800">Normal</Badge>
    if (count === 2) return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Atenção</Badge>
    if (count === 3) return <Badge variant="destructive" className="bg-orange-100 text-orange-800">Problemático</Badge>
    return <Badge variant="destructive" className="bg-red-100 text-red-800">Muito Problemático</Badge>
  }

  const getTransferColor = (count: number) => {
    if (count === 1) return "text-green-600"
    if (count === 2) return "text-yellow-600"
    if (count === 3) return "text-orange-600"
    return "text-red-600"
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('pt-BR')
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5" />
            Gerenciamento de Transferências
          </CardTitle>
          <CardDescription>
            Acompanhe as transferências de leads da IA para os vendedores
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Data</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="pl-10"
                  disabled={isBlocked}
                />
              </div>
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Telefone ou vendedor..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  disabled={isBlocked}
                />
              </div>
            </div>
            <Button onClick={() => { fetchTransfers(); fetchStats(); }} disabled={isBlocked}>
              Atualizar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Estatísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Transferências</CardTitle>
            <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats.totalTransfers}</div>
                <p className="text-xs text-muted-foreground">
                  {new Date(selectedDate).toLocaleDateString('pt-BR')}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vendedores Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">{stats.uniqueSellers}</div>
                <p className="text-xs text-muted-foreground">Receberam leads</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leads Problemáticos</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-orange-600">{stats.problematicLeads}</div>
                <p className="text-xs text-muted-foreground">Múltiplas transferências</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Máx. Transferências</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className={`text-2xl font-bold ${getTransferColor(stats.maxTransfers)}`}>
                  {stats.maxTransfers}
                </div>
                <p className="text-xs text-muted-foreground">Em um único lead</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Estatísticas por Vendedor */}
      {stats.sellerStats.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas por Vendedor</CardTitle>
            <CardDescription>Performance individual dos vendedores no dia selecionado</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendedor</TableHead>
                    <TableHead>Total de Leads</TableHead>
                    <TableHead>Leads Problemáticos</TableHead>
                    <TableHead>Máx. Transferências</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.sellerStats.map((seller, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{seller.name}</TableCell>
                      <TableCell>{seller.totalLeads}</TableCell>
                      <TableCell>
                        <span className={seller.problematicLeads > 0 ? "text-orange-600 font-medium" : ""}>
                          {seller.problematicLeads}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`font-medium ${getTransferColor(seller.maxTransfers)}`}>
                          {seller.maxTransfers}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lista de Transferências */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Transferências</CardTitle>
          <CardDescription>
            Todas as transferências do dia selecionado
            {searchTerm && ` (filtrado por: "${searchTerm}")`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : transfers.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ArrowRightLeft className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhuma transferência encontrada para os filtros selecionados.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Telefone</TableHead>
                    <TableHead>Vendedor</TableHead>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead>Transferências</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transfers.map((transfer) => (
                    <TableRow key={transfer.id}>
                      <TableCell className="font-mono">
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-gray-400" />
                          {transfer.phone}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          {transfer.send_to}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-gray-400" />
                          {formatDateTime(transfer.createdat)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Hash className="w-4 h-4 text-gray-400" />
                          <span className={`font-bold ${getTransferColor(transfer.transfer_count)}`}>
                            {transfer.transfer_count}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getTransferBadge(transfer.transfer_count)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
