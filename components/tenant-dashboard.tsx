"use client"

import { useState, useEffect } from "react"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Users, Car, UserCheck, MessageSquare, AlertTriangle, TrendingUp, TrendingDown, Minus, BarChart3, LogOut, ArrowRightLeft } from 'lucide-react'
import TenantVehiclesManagement from "./tenant-vehicles-management"
import TenantClientsManagement from "./tenant-clients-management"
import TenantSellersManagement from "./tenant-sellers-management"
import TenantFollowupsManagement from "./tenant-followups-management"
import TenantSettingsManagement from "./tenant-settings-management"
import TenantTransfersManagement from "./tenant-transfers-management"
import { Badge } from "@/components/ui/badge"

interface TenantConfig {
  tenantid: string
  tenantname: string
  owner_user_id: string
  active: boolean
  deactivated_at?: string
  deactivation_client_reason?: string
  deactivation_internal_reason?: string
}

interface ClientStats {
  total: number
  last7Days: number
  last30Days: number
  growth7Days: number
  growth30Days: number
}

interface TransferStats {
  totalTransfers: number
  uniqueSellers: number
  problematicLeads: number
  maxTransfers: number
}

interface TenantDashboardProps {
  tenantConfig: TenantConfig
}

export default function TenantDashboard({ tenantConfig }: TenantDashboardProps) {
  const [activeTab, setActiveTab] = useState("overview")
  const [stats, setStats] = useState({
    vehicles: 0,
    clients: 0,
    sellers: 0,
    followups: 0,
  })
  const [clientStats, setClientStats] = useState<ClientStats>({
    total: 0,
    last7Days: 0,
    last30Days: 0,
    growth7Days: 0,
    growth30Days: 0,
  })
  const [transferStats, setTransferStats] = useState<TransferStats>({
    totalTransfers: 0,
    uniqueSellers: 0,
    problematicLeads: 0,
    maxTransfers: 0,
  })
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [transferStatsLoading, setTransferStatsLoading] = useState(true)

  const supabase = createClientComponentClient()

  useEffect(() => {
    if (tenantConfig?.tenantid) {
      fetchStats()
      fetchClientStats()
      fetchTransferStats()
    }
  }, [tenantConfig?.tenantid])

  const fetchStats = async () => {
    if (!tenantConfig?.tenantid) return

    try {
      console.log("📊 Buscando estatísticas para tenant:", tenantConfig.tenantid)

      const [vehiclesRes, clientsRes, sellersRes, followupsRes] = await Promise.all([
        fetch(`/api/vehicles?tenantid=${tenantConfig.tenantid}`),
        fetch(`/api/clients?tenantId=${tenantConfig.tenantid}`),
        fetch(`/api/sellers?tenantId=${tenantConfig.tenantid}`),
        fetch(`/api/followups?tenantId=${tenantConfig.tenantid}`),
      ])

      const [vehicles, clients, sellers, followups] = await Promise.all([
        vehiclesRes.json(),
        clientsRes.json(),
        sellersRes.json(),
        followupsRes.json(),
      ])

      console.log("📊 Dados recebidos:", {
        vehicles: vehicles?.length || 0,
        clients: clients?.length || 0,
        sellers: sellers?.length || 0,
        followups: followups?.length || 0,
      })

      // Filtrar apenas dados do tenant atual
      const filteredVehicles = vehicles?.filter((v: any) => v.tenantid === tenantConfig.tenantid) || []
      const filteredClients = clients?.filter((c: any) => c.tenantid === tenantConfig.tenantid) || []
      const filteredSellers = sellers?.filter((s: any) => s.tenantid === tenantConfig.tenantid) || []
      const filteredFollowups = followups?.filter((f: any) => f.tenantid === tenantConfig.tenantid) || []

      setStats({
        vehicles: filteredVehicles.length,
        clients: filteredClients.length,
        sellers: filteredSellers.length,
        followups: filteredFollowups.length,
      })
    } catch (error) {
      console.error("Erro ao buscar estatísticas:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchClientStats = async () => {
    if (!tenantConfig?.tenantid) return

    try {
      console.log("🔄 Buscando estatísticas de clientes para tenant:", tenantConfig.tenantid)
      const response = await fetch(`/api/clients/stats?tenantId=${tenantConfig.tenantid}`)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      console.log("📊 Dados de clientes recebidos:", data)

      setClientStats(data)
    } catch (error) {
      console.error("Erro ao buscar estatísticas de clientes:", error)
      // Dados padrão em caso de erro
      setClientStats({
        total: 0,
        last7Days: 0,
        last30Days: 0,
        growth7Days: 0,
        growth30Days: 0,
      })
    } finally {
      setStatsLoading(false)
    }
  }

  const fetchTransferStats = async () => {
    if (!tenantConfig?.tenantid) return

    try {
      console.log("🔄 Buscando estatísticas de transferências para tenant:", tenantConfig.tenantid)
      const response = await fetch(`/api/sended-to-sales/stats?tenantId=${tenantConfig.tenantid}`)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      console.log("📊 Dados de transferências recebidos:", data)

      setTransferStats({
        totalTransfers: data.totalTransfers || 0,
        uniqueSellers: data.uniqueSellers || 0,
        problematicLeads: data.problematicLeads || 0,
        maxTransfers: data.maxTransfers || 0,
      })
    } catch (error) {
      console.error("Erro ao buscar estatísticas de transferências:", error)
      setTransferStats({
        totalTransfers: 0,
        uniqueSellers: 0,
        problematicLeads: 0,
        maxTransfers: 0,
      })
    } finally {
      setTransferStatsLoading(false)
    }
  }

  const getTrendIcon = (growth: number) => {
    if (growth > 0) return <TrendingUp className="w-4 h-4 text-green-600" />
    if (growth < 0) return <TrendingDown className="w-4 h-4 text-red-600" />
    return <Minus className="w-4 h-4 text-gray-600" />
  }

  const getTrendEmoji = (growth: number) => {
    if (growth > 10) return "📈"
    if (growth < -5) return "📉"
    return "➡️"
  }

  const getInsight = () => {
    const { growth7Days, growth30Days } = clientStats

    if (growth7Days > 10 && growth30Days > 10) {
      return "🚀 Performance excelente! Seu crescimento está acelerado."
    }
    if (growth7Days < -5 || growth30Days < -5) {
      return "⚠️ Atenção: há uma tendência de declínio nos cadastros."
    }
    if (growth7Days > 0 && growth30Days > 0) {
      return "✅ Crescimento estável e consistente."
    }
    return "📊 Mantenha o foco na captação de novos leads."
  }

  const isBlocked = !tenantConfig.active

  return (
    <div className="min-h-screen bg-gray-50">
      {tenantConfig ? (
        <>
          <header className="bg-white shadow">
            <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{tenantConfig.tenantname}</h1>
                  <p className="text-sm text-gray-600">
                    Tenant ID: {tenantConfig.tenantid} | Owner: {tenantConfig.owner_user_id}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <Badge variant={tenantConfig.active ? "default" : "destructive"}>
                    {tenantConfig.active ? "Ativo" : "Inativo"}
                  </Badge>
                  <Button
                    onClick={async () => {
                      await supabase.auth.signOut()
                      window.location.href = "/"
                    }}
                    variant="outline"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sair
                  </Button>
                </div>
              </div>
            </div>
          </header>

          {/* Alert para conta desativada */}
          {isBlocked && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">Sua conta está desativada</p>
                    {tenantConfig.deactivation_client_reason && (
                      <p className="text-sm">
                        <strong>Motivo:</strong> {tenantConfig.deactivation_client_reason}
                      </p>
                    )}
                    <p className="text-sm">
                      Todas as funcionalidades de edição estão bloqueadas. Entre em contato com o suporte para mais
                      informações.
                    </p>
                  </div>
                </AlertDescription>
              </Alert>
            </div>
          )}

          <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="grid w-full grid-cols-8">
                <TabsTrigger value="overview">Visão Geral</TabsTrigger>
                <TabsTrigger value="analysis">Análise</TabsTrigger>
                <TabsTrigger value="vehicles">Veículos</TabsTrigger>
                <TabsTrigger value="clients">Clientes</TabsTrigger>
                <TabsTrigger value="sellers">Vendedores</TabsTrigger>
                <TabsTrigger value="followups">Follow-ups</TabsTrigger>
                <TabsTrigger value="transfers">Transferências SDR</TabsTrigger>
                <TabsTrigger value="settings" disabled={isBlocked}>
                  Configurações
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Veículos</CardTitle>
                      <Car className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{loading ? "..." : stats.vehicles}</div>
                      <p className="text-xs text-muted-foreground">Total no estoque</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Clientes</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{loading ? "..." : stats.clients}</div>
                      <p className="text-xs text-muted-foreground">Total cadastrados</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Vendedores</CardTitle>
                      <UserCheck className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{loading ? "..." : stats.sellers}</div>
                      <p className="text-xs text-muted-foreground">Equipe ativa</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Follow-ups</CardTitle>
                      <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{loading ? "..." : stats.followups}</div>
                      <p className="text-xs text-muted-foreground">Total registrados</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Transferências SDR</CardTitle>
                      <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {transferStatsLoading ? "..." : transferStats.totalTransfers}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {transferStats.problematicLeads > 0 && (
                          <span className="text-orange-600">{transferStats.problematicLeads} problemáticos</span>
                        )}
                        {transferStats.problematicLeads === 0 && "Hoje"}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Preview da Análise de Clientes */}
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <div>
                        <CardTitle>Resumo de Crescimento</CardTitle>
                        <CardDescription>Visão rápida do crescimento de clientes</CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => setActiveTab("analysis")}
                        className="flex items-center gap-2"
                      >
                        <BarChart3 className="w-4 h-4" />
                        Ver Análise Completa
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {statsLoading ? (
                      <div className="grid gap-4 md:grid-cols-3">
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                      </div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-3">
                        <div className="text-center p-4 bg-blue-50 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600">{clientStats.total}</div>
                          <div className="text-sm text-blue-600">Total de Clientes</div>
                        </div>
                        <div className="text-center p-4 bg-green-50 rounded-lg">
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-2xl font-bold text-green-600">{clientStats.last7Days}</span>
                            {getTrendIcon(clientStats.growth7Days)}
                          </div>
                          <div className="text-sm text-green-600">Últimos 7 dias</div>
                        </div>
                        <div className="text-center p-4 bg-purple-50 rounded-lg">
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-2xl font-bold text-purple-600">{clientStats.last30Days}</span>
                            {getTrendIcon(clientStats.growth30Days)}
                          </div>
                          <div className="text-sm text-purple-600">Últimos 30 dias</div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Preview das Transferências SDR */}
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <div>
                        <CardTitle>Resumo de Transferências SDR</CardTitle>
                        <CardDescription>Estatísticas de hoje sobre transferências de leads</CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => setActiveTab("transfers")}
                        className="flex items-center gap-2"
                      >
                        <ArrowRightLeft className="w-4 h-4" />
                        Ver Detalhes
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {transferStatsLoading ? (
                      <div className="grid gap-4 md:grid-cols-4">
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                      </div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-4">
                        <div className="text-center p-4 bg-blue-50 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600">{transferStats.totalTransfers}</div>
                          <div className="text-sm text-blue-600">Total Hoje</div>
                        </div>
                        <div className="text-center p-4 bg-green-50 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">{transferStats.uniqueSellers}</div>
                          <div className="text-sm text-green-600">Vendedores Ativos</div>
                        </div>
                        <div className="text-center p-4 bg-orange-50 rounded-lg">
                          <div className="text-2xl font-bold text-orange-600">{transferStats.problematicLeads}</div>
                          <div className="text-sm text-orange-600">Leads Problemáticos</div>
                        </div>
                        <div className="text-center p-4 bg-red-50 rounded-lg">
                          <div className="text-2xl font-bold text-red-600">{transferStats.maxTransfers}</div>
                          <div className="text-sm text-red-600">Máx. Transferências</div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="analysis" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="w-5 h-5" />
                      Análise de Crescimento de Clientes
                    </CardTitle>
                    <CardDescription>Acompanhe o crescimento dos seus leads e clientes cadastrados</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {statsLoading ? (
                      <div className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-4">
                          <Skeleton className="h-32 w-full" />
                          <Skeleton className="h-32 w-full" />
                          <Skeleton className="h-32 w-full" />
                          <Skeleton className="h-32 w-full" />
                        </div>
                        <Skeleton className="h-20 w-full" />
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Cards de Estatísticas */}
                        <div className="grid gap-4 md:grid-cols-4">
                          <Card className="border-blue-200 bg-blue-50">
                            <CardHeader className="pb-2">
                              <CardTitle className="text-sm font-medium text-blue-700">Total de Clientes</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="text-3xl font-bold text-blue-600">{clientStats.total}</div>
                              <p className="text-xs text-blue-600 mt-1">Base completa de leads</p>
                            </CardContent>
                          </Card>

                          <Card className="border-green-200 bg-green-50">
                            <CardHeader className="pb-2">
                              <CardTitle className="text-sm font-medium text-green-700 flex items-center gap-2">
                                Últimos 7 Dias
                                {getTrendIcon(clientStats.growth7Days)}
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="text-3xl font-bold text-green-600">{clientStats.last7Days}</div>
                              <p className="text-xs text-green-600 mt-1">
                                {clientStats.growth7Days > 0 ? "+" : ""}
                                {clientStats.growth7Days.toFixed(1)}% vs semana anterior
                              </p>
                            </CardContent>
                          </Card>

                          <Card className="border-purple-200 bg-purple-50">
                            <CardHeader className="pb-2">
                              <CardTitle className="text-sm font-medium text-purple-700 flex items-center gap-2">
                                Últimos 30 Dias
                                {getTrendIcon(clientStats.growth30Days)}
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="text-3xl font-bold text-purple-600">{clientStats.last30Days}</div>
                              <p className="text-xs text-purple-600 mt-1">
                                {clientStats.growth30Days > 0 ? "+" : ""}
                                {clientStats.growth30Days.toFixed(1)}% vs mês anterior
                              </p>
                            </CardContent>
                          </Card>

                          <Card className="border-gray-200 bg-gray-50">
                            <CardHeader className="pb-2">
                              <CardTitle className="text-sm font-medium text-gray-700">
                                Tendência {getTrendEmoji(clientStats.growth7Days)}
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="text-lg font-semibold text-gray-600">
                                {clientStats.growth7Days > clientStats.growth30Days
                                  ? "Acelerando"
                                  : clientStats.growth7Days < clientStats.growth30Days
                                    ? "Desacelerando"
                                    : "Estável"}
                              </div>
                              <p className="text-xs text-gray-600 mt-1">Comparação de períodos</p>
                            </CardContent>
                          </Card>
                        </div>

                        {/* Resumo Detalhado */}
                        <Card className="border-l-4 border-l-blue-500">
                          <CardHeader>
                            <CardTitle className="text-lg">Resumo da Performance</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="grid gap-4 md:grid-cols-2">
                              <div className="space-y-2">
                                <h4 className="font-medium text-sm text-gray-700">📊 Análise Semanal</h4>
                                <p className="text-sm text-gray-600">
                                  {clientStats.last7Days} novos clientes nos últimos 7 dias
                                  {clientStats.growth7Days !== 0 && (
                                    <span className={clientStats.growth7Days > 0 ? "text-green-600" : "text-red-600"}>
                                      {" "}
                                      ({clientStats.growth7Days > 0 ? "+" : ""}
                                      {clientStats.growth7Days.toFixed(1)}%)
                                    </span>
                                  )}
                                </p>
                              </div>
                              <div className="space-y-2">
                                <h4 className="font-medium text-sm text-gray-700">📈 Análise Mensal</h4>
                                <p className="text-sm text-gray-600">
                                  {clientStats.last30Days} novos clientes nos últimos 30 dias
                                  {clientStats.growth30Days !== 0 && (
                                    <span className={clientStats.growth30Days > 0 ? "text-green-600" : "text-red-600"}>
                                      {" "}
                                      ({clientStats.growth30Days > 0 ? "+" : ""}
                                      {clientStats.growth30Days.toFixed(1)}%)
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="pt-3 border-t">
                              <h4 className="font-medium text-sm text-gray-700 mb-2">💡 Insights</h4>
                              <p className="text-sm text-gray-600">{getInsight()}</p>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="vehicles">
                <TenantVehiclesManagement tenantId={tenantConfig.tenantid} isBlocked={isBlocked} />
              </TabsContent>

              <TabsContent value="clients">
                <TenantClientsManagement tenantId={tenantConfig.tenantid} isBlocked={isBlocked} />
              </TabsContent>

              <TabsContent value="sellers">
                <TenantSellersManagement tenantId={tenantConfig.tenantid} isBlocked={isBlocked} />
              </TabsContent>

              <TabsContent value="followups">
                <TenantFollowupsManagement tenantId={tenantConfig.tenantid} isBlocked={isBlocked} />
              </TabsContent>

              <TabsContent value="transfers">
                <TenantTransfersManagement tenantId={tenantConfig.tenantid} isBlocked={isBlocked} />
              </TabsContent>

              <TabsContent value="settings">
                <TenantSettingsManagement tenantConfig={tenantConfig} />
              </TabsContent>
            </Tabs>
          </main>
        </>
      ) : (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Erro de Configuração</h1>
            <p className="text-gray-600">Configuração do tenant não encontrada.</p>
          </div>
        </div>
      )}
    </div>
  )
}
