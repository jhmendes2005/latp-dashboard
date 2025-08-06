"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Users, Building2, Car, UserCheck, LogOut, AlertTriangle, TrendingUp, TrendingDown, Calendar, BarChart3 } from 'lucide-react'
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { useRouter } from "next/navigation"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import UsersManagement from "@/components/users-management"
import TenantsManagement from "@/components/tenants-management"
import VehiclesManagement from "@/components/vehicles-management"
import SellersManagement from "@/components/sellers-management"
import AdminsManagement from "@/components/admins-management"

interface AdminUser {
  id: string
  email: string
  name: string
}

interface AdminDashboardProps {
  user: AdminUser
}

interface ClientStats {
  total: number
  last7Days: number
  last30Days: number
  growthLast7Days: number
  growthLast30Days: number
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState("overview")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [stats, setStats] = useState({
    users: 0,
    tenants: 0,
    vehicles: 0,
    sellers: 0,
  })
  const [clientStats, setClientStats] = useState<ClientStats>({
    total: 0,
    last7Days: 0,
    last30Days: 0,
    growthLast7Days: 0,
    growthLast30Days: 0,
  })
  const [isDeactivationDialogOpen, setIsDeactivationDialogOpen] = useState(false)
  const [selectedTenant, setSelectedTenant] = useState<any>(null)
  const [deactivationData, setDeactivationData] = useState({
    clientReason: "",
    internalReason: "",
  })

  const router = useRouter()
  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchStats()
    fetchClientStats()
  }, [])

  const fetchStats = async () => {
    try {
      const [usersRes, tenantsRes, vehiclesRes, sellersRes] = await Promise.all([
        fetch("/api/users").catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch("/api/tenants").catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch("/api/vehicles").catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch("/api/sellers").catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
      ])

      let users = []
      let tenants = []
      let vehicles = []
      let sellers = []

      try {
        if (usersRes.ok) {
          const usersText = await usersRes.text()
          users = usersText.startsWith('<') ? [] : JSON.parse(usersText)
        }
      } catch (e) {
        console.warn("Erro ao processar usuários:", e)
        users = []
      }

      try {
        if (tenantsRes.ok) {
          const tenantsText = await tenantsRes.text()
          tenants = tenantsText.startsWith('<') ? [] : JSON.parse(tenantsText)
        }
      } catch (e) {
        console.warn("Erro ao processar lojistas:", e)
        tenants = []
      }

      try {
        if (vehiclesRes.ok) {
          const vehiclesText = await vehiclesRes.text()
          vehicles = vehiclesText.startsWith('<') ? [] : JSON.parse(vehiclesText)
        }
      } catch (e) {
        console.warn("Erro ao processar veículos:", e)
        vehicles = []
      }

      try {
        if (sellersRes.ok) {
          const sellersText = await sellersRes.text()
          sellers = sellersText.startsWith('<') ? [] : JSON.parse(sellersText)
        }
      } catch (e) {
        console.warn("Erro ao processar vendedores:", e)
        sellers = []
      }

      setStats({
        users: Array.isArray(users) ? users.length : 0,
        tenants: Array.isArray(tenants) ? tenants.length : 0,
        vehicles: Array.isArray(vehicles) ? vehicles.length : 0,
        sellers: Array.isArray(sellers) ? sellers.filter((s: any) => s.active)?.length || 0 : 0,
      })
    } catch (error) {
      console.error("Erro ao buscar estatísticas:", error)
      setStats({
        users: 0,
        tenants: 0,
        vehicles: 0,
        sellers: 0,
      })
    }
  }

  const fetchClientStats = async () => {
    try {
      const response = await fetch("/api/clients/stats")
      if (response.ok) {
        const responseText = await response.text()
        if (!responseText.startsWith('<')) {
          const data = JSON.parse(responseText)
          setClientStats(data)
        }
      }
    } catch (error) {
      console.error("Erro ao buscar estatísticas de clientes:", error)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  const handleDeactivateTenant = (tenant: any) => {
    setSelectedTenant(tenant)
    setDeactivationData({ clientReason: "", internalReason: "" })
    setIsDeactivationDialogOpen(true)
  }

  const confirmDeactivation = async () => {
    if (!selectedTenant || !deactivationData.clientReason.trim()) {
      setError("Motivo para o cliente é obrigatório")
      return
    }

    try {
      setLoading(true)
      setError("")

      const response = await fetch("/api/tenants/deactivate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantid: selectedTenant.tenantid,
          client_reason: deactivationData.clientReason,
          internal_reason: deactivationData.internalReason,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Erro ao desativar lojista")
      }

      setSuccess("Lojista desativado com sucesso!")
      setIsDeactivationDialogOpen(false)
      setSelectedTenant(null)
      fetchStats()
    } catch (err: any) {
      console.error("Erro ao desativar lojista:", err)
      setError(err.message || "Erro ao desativar lojista")
    } finally {
      setLoading(false)
    }
  }

  const handleReactivateTenant = async (tenantid: string) => {
    if (!confirm("Tem certeza que deseja reativar este lojista?")) {
      return
    }

    try {
      setLoading(true)
      setError("")

      const response = await fetch("/api/tenants/reactivate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantid }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Erro ao reativar lojista")
      }

      setSuccess("Lojista reativado com sucesso!")
      fetchStats()
    } catch (err: any) {
      console.error("Erro ao reativar lojista:", err)
      setError(err.message || "Erro ao reativar lojista")
    } finally {
      setLoading(false)
    }
  }

  const formatGrowthPercentage = (growth: number) => {
    if (growth === 0) return "0%"
    return `${growth > 0 ? "+" : ""}${growth.toFixed(1)}%`
  }

  const getGrowthIcon = (growth: number) => {
    if (growth > 0) return <TrendingUp className="h-4 w-4 text-green-600" />
    if (growth < 0) return <TrendingDown className="h-4 w-4 text-red-600" />
    return <BarChart3 className="h-4 w-4 text-gray-600" />
  }

  const getGrowthColor = (growth: number) => {
    if (growth > 0) return "text-green-600"
    if (growth < 0) return "text-red-600"
    return "text-gray-600"
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Painel Administrativo</h1>
              <p className="text-gray-600">Bem-vindo, {user.name}</p>
            </div>
            <Button onClick={handleLogout} variant="outline">
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Alertas globais */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}

      {success && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Alert>
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        </div>
      )}

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="users">Usuários</TabsTrigger>
            <TabsTrigger value="tenants">Lojistas</TabsTrigger>
            <TabsTrigger value="vehicles">Veículos</TabsTrigger>
            <TabsTrigger value="sellers">Vendedores</TabsTrigger>
            <TabsTrigger value="admins">Admins</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Usuários</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.users}</div>
                  <p className="text-xs text-muted-foreground">Usuários cadastrados</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Lojistas</CardTitle>
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.tenants}</div>
                  <p className="text-xs text-muted-foreground">Lojistas configurados</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Veículos</CardTitle>
                  <Car className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.vehicles}</div>
                  <p className="text-xs text-muted-foreground">Veículos cadastrados</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Vendedores Ativos</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.sellers}</div>
                  <p className="text-xs text-muted-foreground">Vendedores ativos</p>
                </CardContent>
              </Card>
            </div>

            {/* Estatísticas de Clientes */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Clientes</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{clientStats.total}</div>
                  <p className="text-xs text-muted-foreground">Clientes cadastrados</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Últimos 7 Dias</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{clientStats.last7Days}</div>
                  <div className={`text-xs flex items-center gap-1 ${getGrowthColor(clientStats.growthLast7Days)}`}>
                    {getGrowthIcon(clientStats.growthLast7Days)}
                    {formatGrowthPercentage(clientStats.growthLast7Days)} vs semana anterior
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Últimos 30 Dias</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{clientStats.last30Days}</div>
                  <div className={`text-xs flex items-center gap-1 ${getGrowthColor(clientStats.growthLast30Days)}`}>
                    {getGrowthIcon(clientStats.growthLast30Days)}
                    {formatGrowthPercentage(clientStats.growthLast30Days)} vs mês anterior
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Resumo de Crescimento */}
            <Card>
              <CardHeader>
                <CardTitle>Análise de Crescimento de Clientes</CardTitle>
                <CardDescription>Acompanhe o crescimento de novos leads cadastrados</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Crescimento Semanal</span>
                        <div className={`flex items-center gap-1 ${getGrowthColor(clientStats.growthLast7Days)}`}>
                          {getGrowthIcon(clientStats.growthLast7Days)}
                          <span className="text-sm font-medium">
                            {formatGrowthPercentage(clientStats.growthLast7Days)}
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {clientStats.last7Days} novos clientes nos últimos 7 dias
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Crescimento Mensal</span>
                        <div className={`flex items-center gap-1 ${getGrowthColor(clientStats.growthLast30Days)}`}>
                          {getGrowthIcon(clientStats.growthLast30Days)}
                          <span className="text-sm font-medium">
                            {formatGrowthPercentage(clientStats.growthLast30Days)}
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {clientStats.last30Days} novos clientes nos últimos 30 dias
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="font-medium mb-2 text-blue-900">📊 Insights:</h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                      <li>
                        • <strong>Total de clientes:</strong> {clientStats.total} leads cadastrados na plataforma
                      </li>
                      <li>
                        • <strong>Atividade recente:</strong> {clientStats.last7Days} novos cadastros na última semana
                      </li>
                      <li>
                        • <strong>Tendência mensal:</strong>{" "}
                        {clientStats.growthLast30Days > 0
                          ? "Crescimento positivo"
                          : clientStats.growthLast30Days < 0
                            ? "Declínio"
                            : "Estável"}{" "}
                        de {formatGrowthPercentage(clientStats.growthLast30Days)}
                      </li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <UsersManagement />
          </TabsContent>

          <TabsContent value="tenants">
            <TenantsManagement
              onDeactivate={handleDeactivateTenant}
              onReactivate={handleReactivateTenant}
              isAdmin={true}
            />
          </TabsContent>

          <TabsContent value="vehicles">
            <VehiclesManagement />
          </TabsContent>

          <TabsContent value="sellers">
            <SellersManagement />
          </TabsContent>

          <TabsContent value="admins">
            <AdminsManagement />
          </TabsContent>
        </Tabs>
      </main>

      {/* Dialog de desativação */}
      <Dialog open={isDeactivationDialogOpen} onOpenChange={setIsDeactivationDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Desativar Lojista</DialogTitle>
            <DialogDescription>
              Lojista: <strong>{selectedTenant?.tenantname}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="client-reason">Motivo para o Cliente *</Label>
              <Textarea
                id="client-reason"
                placeholder="Motivo que será exibido para o cliente..."
                value={deactivationData.clientReason}
                onChange={(e) => setDeactivationData({ ...deactivationData, clientReason: e.target.value })}
                required
              />
              <p className="text-xs text-muted-foreground">
                Este motivo será exibido para o cliente quando ele acessar a plataforma
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="internal-reason">Motivo Interno (Opcional)</Label>
              <Textarea
                id="internal-reason"
                placeholder="Motivo interno para controle administrativo..."
                value={deactivationData.internalReason}
                onChange={(e) => setDeactivationData({ ...deactivationData, internalReason: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Este motivo é apenas para controle interno e não será exibido para o cliente
              </p>
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsDeactivationDialogOpen(false)}>
                Cancelar
              </Button>
              <Button
                onClick={confirmDeactivation}
                disabled={loading || !deactivationData.clientReason.trim()}
                variant="destructive"
              >
                {loading ? "Desativando..." : "Desativar Lojista"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
