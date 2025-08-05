"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Building2,
  Settings,
  LogOut,
  Save,
  AlertTriangle,
  Lock,
  Users,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
} from "lucide-react"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { useRouter } from "next/navigation"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface User {
  id: string
  email: string
  name: string
  phone?: string
}

interface TenantConfig {
  tenantid: string
  tenantname: string
  ownerid: string
  delaytime: number
  prompt?: string
  estoque_tipo?: string
  active: boolean
  deactivated_at?: string
  deactivation_client_reason?: string
}

interface ClientStats {
  total: number
  last7Days: number
  last30Days: number
  growthLast7Days: number
  growthLast30Days: number
}

interface ClientDashboardProps {
  user: User
}

export default function ClientDashboard({ user }: ClientDashboardProps) {
  const [activeTab, setActiveTab] = useState("overview")
  const [tenantConfig, setTenantConfig] = useState<TenantConfig | null>(null)
  const [clientStats, setClientStats] = useState<ClientStats | null>(null)
  const [loadingStats, setLoadingStats] = useState(true)
  const [profileData, setProfileData] = useState({
    name: user.name,
    phone: user.phone || "",
  })
  const [tenantData, setTenantData] = useState({
    tenantname: "",
    prompt: "",
    delaytime: 40,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [showDeactivationDialog, setShowDeactivationDialog] = useState(false)
  const router = useRouter()
  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchTenantConfig()
    fetchClientStats()
  }, [user.id])

  useEffect(() => {
    if (tenantConfig && !tenantConfig.active) {
      setShowDeactivationDialog(true)
    }
  }, [tenantConfig])

  const fetchTenantConfig = async () => {
    try {
      const { data } = await supabase.from("tenantsconfigs").select("*").eq("owner_user_id", user.id).single()

      if (data) {
        setTenantConfig(data)
        setTenantData({
          tenantname: data.tenantname,
          prompt: data.prompt || "",
          delaytime: data.delaytime,
        })
      }
    } catch (error) {
      console.error("Erro ao buscar configuração:", error)
    }
  }

  const fetchClientStats = async () => {
    try {
      setLoadingStats(true)
      console.log("🔄 Buscando estatísticas de clientes...")

      const response = await fetch("/api/clients/stats")
      console.log("📡 Response status:", response.status)

      if (response.ok) {
        const stats = await response.json()
        console.log("📊 Estatísticas recebidas:", stats)
        setClientStats(stats)
      } else {
        console.error("❌ Erro na resposta:", response.status, response.statusText)
        // Definir dados padrão em caso de erro
        setClientStats({
          total: 0,
          last7Days: 0,
          last30Days: 0,
          growthLast7Days: 0,
          growthLast30Days: 0,
        })
      }
    } catch (error) {
      console.error("❌ Erro ao buscar estatísticas:", error)
      // Definir dados padrão em caso de erro
      setClientStats({
        total: 0,
        last7Days: 0,
        last30Days: 0,
        growthLast7Days: 0,
        growthLast30Days: 0,
      })
    } finally {
      setLoadingStats(false)
    }
  }

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!tenantConfig?.active) {
      setError("Sua conta está desativada. Não é possível fazer alterações.")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: user.id,
          name: profileData.name,
          phone: profileData.phone,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error)
      }

      setSuccess("Perfil atualizado com sucesso!")
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleTenantUpdate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!tenantConfig?.active) {
      setError("Sua conta está desativada. Não é possível fazer alterações.")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      if (!tenantConfig) {
        setError("Configuração de lojista não encontrada")
        return
      }

      const response = await fetch("/api/tenants", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantid: tenantConfig.tenantid,
          tenantname: tenantData.tenantname,
          prompt: tenantData.prompt,
          delaytime: tenantData.delaytime,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error)
      }

      setSuccess("Configurações da empresa atualizadas com sucesso!")
      fetchTenantConfig()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  const isAccountDeactivated = tenantConfig && !tenantConfig.active

  const getGrowthIcon = (growth: number) => {
    if (growth > 0) return <TrendingUp className="h-4 w-4 text-green-500" />
    if (growth < 0) return <TrendingDown className="h-4 w-4 text-red-500" />
    return <Minus className="h-4 w-4 text-gray-500" />
  }

  const getGrowthColor = (growth: number) => {
    if (growth > 0) return "text-green-600"
    if (growth < 0) return "text-red-600"
    return "text-gray-600"
  }

  const getGrowthText = (growth: number) => {
    if (growth > 0) return "Crescimento"
    if (growth < 0) return "Declínio"
    return "Estável"
  }

  const getGrowthEmoji = (growth: number) => {
    if (growth > 0) return "📈"
    if (growth < 0) return "📉"
    return "➡️"
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Painel do Cliente</h1>
              <div className="flex items-center gap-2">
                <p className="text-gray-600">Bem-vindo, {user.name}</p>
                {isAccountDeactivated && (
                  <Badge variant="destructive" className="ml-2">
                    <Lock className="w-3 h-3 mr-1" />
                    Conta Desativada
                  </Badge>
                )}
              </div>
            </div>
            <Button onClick={handleLogout} variant="outline">
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Alert de conta desativada */}
      {isAccountDeactivated && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Conta Desativada:</strong>{" "}
              {tenantConfig?.deactivation_client_reason ||
                "Sua conta foi temporariamente desativada. Entre em contato com o suporte para mais informações."}
            </AlertDescription>
          </Alert>
        </div>
      )}

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="analytics">Análise de Clientes</TabsTrigger>
            <TabsTrigger value="profile" disabled={isAccountDeactivated}>
              Meu Perfil
            </TabsTrigger>
            <TabsTrigger value="company" disabled={isAccountDeactivated}>
              Minha Empresa
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {/* Cards de Status da Conta */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Status da Conta</CardTitle>
                  <Settings className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    <Badge variant={tenantConfig?.active ? "default" : "destructive"}>
                      {tenantConfig?.active ? "Ativa" : "Desativada"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {tenantConfig?.active ? "Sua empresa está configurada" : "Conta temporariamente desativada"}
                  </p>
                  {isAccountDeactivated && tenantConfig?.deactivated_at && (
                    <p className="text-xs text-red-600 mt-2">
                      Desativada em: {new Date(tenantConfig.deactivated_at).toLocaleDateString("pt-BR")}
                    </p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Empresa</CardTitle>
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{tenantConfig ? tenantConfig.tenantname : "Não configurada"}</div>
                  <p className="text-xs text-muted-foreground">
                    {tenantConfig ? `ID: ${tenantConfig.tenantid}` : "Configure sua empresa"}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Preview das Estatísticas */}
            {clientStats && !loadingStats && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-blue-600" />
                    Resumo de Clientes
                  </CardTitle>
                  <CardDescription>Visão rápida do crescimento dos seus leads</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">{clientStats.total}</div>
                      <p className="text-sm text-blue-700">Total de Clientes</p>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">{clientStats.last7Days}</div>
                      <p className="text-sm text-green-700">Últimos 7 Dias</p>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">{clientStats.last30Days}</div>
                      <p className="text-sm text-purple-700">Últimos 30 Dias</p>
                    </div>
                  </div>
                  <div className="mt-4 text-center">
                    <Button onClick={() => setActiveTab("analytics")} variant="outline" disabled={isAccountDeactivated}>
                      <BarChart3 className="w-4 h-4 mr-2" />
                      Ver Análise Completa
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {loadingStats && (
              <Card>
                <CardHeader>
                  <CardTitle>Carregando Estatísticas...</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="animate-pulse space-y-4">
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="h-20 bg-gray-200 rounded"></div>
                      <div className="h-20 bg-gray-200 rounded"></div>
                      <div className="h-20 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {!tenantConfig && (
              <Card>
                <CardHeader>
                  <CardTitle>Configuração Pendente</CardTitle>
                  <CardDescription>
                    Sua conta ainda não foi configurada como lojista. Entre em contato com o administrador do sistema.
                  </CardDescription>
                </CardHeader>
              </Card>
            )}

            {isAccountDeactivated && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-500" />
                    Conta Desativada
                  </CardTitle>
                  <CardDescription>
                    Sua conta foi temporariamente desativada. Todas as funcionalidades estão bloqueadas.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm font-medium">Motivo da Desativação:</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        {tenantConfig?.deactivation_client_reason || "Não informado"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Data da Desativação:</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        {tenantConfig?.deactivated_at
                          ? new Date(tenantConfig.deactivated_at).toLocaleString("pt-BR")
                          : "Não informado"}
                      </p>
                    </div>
                    <div className="bg-yellow-50 p-3 rounded-md border border-yellow-200">
                      <p className="text-sm text-yellow-800">
                        <strong>O que fazer:</strong> Entre em contato com o suporte para reativar sua conta ou
                        esclarecer dúvidas sobre a desativação.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            {clientStats && !loadingStats ? (
              <div className="space-y-6">
                {/* Header da seção */}
                <div className="flex items-center gap-2">
                  <Users className="h-6 w-6 text-blue-600" />
                  <h2 className="text-2xl font-bold text-gray-900">Análise de Clientes</h2>
                </div>

                {/* Cards principais de métricas */}
                <div className="grid gap-4 md:grid-cols-4">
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
                      {getGrowthIcon(clientStats.growthLast7Days)}
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{clientStats.last7Days}</div>
                      <p className={`text-xs ${getGrowthColor(clientStats.growthLast7Days)}`}>
                        {clientStats.growthLast7Days > 0 ? "+" : ""}
                        {clientStats.growthLast7Days}% vs semana anterior
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Últimos 30 Dias</CardTitle>
                      {getGrowthIcon(clientStats.growthLast30Days)}
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{clientStats.last30Days}</div>
                      <p className={`text-xs ${getGrowthColor(clientStats.growthLast30Days)}`}>
                        {clientStats.growthLast30Days > 0 ? "+" : ""}
                        {clientStats.growthLast30Days}% vs mês anterior
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Tendência</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{getGrowthEmoji(clientStats.growthLast7Days)}</div>
                      <p className="text-xs text-muted-foreground">{getGrowthText(clientStats.growthLast7Days)}</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Resumo detalhado */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Resumo do Crescimento</CardTitle>
                    <CardDescription>Análise detalhada do desempenho dos seus leads cadastrados</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div>
                          <p className="font-semibold text-blue-900">Base Total de Clientes</p>
                          <p className="text-sm text-blue-700">Todos os clientes cadastrados na plataforma</p>
                        </div>
                        <div className="text-3xl font-bold text-blue-600">{clientStats.total}</div>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                        <div>
                          <p className="font-semibold text-green-900">Crescimento Semanal</p>
                          <p className="text-sm text-green-700">Novos clientes cadastrados nos últimos 7 dias</p>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-bold text-green-600">{clientStats.last7Days}</div>
                          <div className={`text-sm font-medium ${getGrowthColor(clientStats.growthLast7Days)}`}>
                            {clientStats.growthLast7Days > 0 ? "+" : ""}
                            {clientStats.growthLast7Days}% vs semana anterior
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <div>
                          <p className="font-semibold text-purple-900">Crescimento Mensal</p>
                          <p className="text-sm text-purple-700">Novos clientes cadastrados nos últimos 30 dias</p>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-bold text-purple-600">{clientStats.last30Days}</div>
                          <div className={`text-sm font-medium ${getGrowthColor(clientStats.growthLast30Days)}`}>
                            {clientStats.growthLast30Days > 0 ? "+" : ""}
                            {clientStats.growthLast30Days}% vs mês anterior
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Insights e recomendações */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Insights e Recomendações</CardTitle>
                    <CardDescription>Análise automática baseada nos seus dados</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {clientStats.growthLast7Days > 0 && (
                        <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                          <div className="text-green-600 mt-0.5">✅</div>
                          <div>
                            <p className="font-medium text-green-900">Crescimento Positivo</p>
                            <p className="text-sm text-green-700">
                              Parabéns! Você teve {clientStats.last7Days} novos clientes na última semana, um
                              crescimento de {clientStats.growthLast7Days}%.
                            </p>
                          </div>
                        </div>
                      )}

                      {clientStats.growthLast7Days < 0 && (
                        <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                          <div className="text-yellow-600 mt-0.5">⚠️</div>
                          <div>
                            <p className="font-medium text-yellow-900">Atenção ao Declínio</p>
                            <p className="text-sm text-yellow-700">
                              Houve uma redução de {Math.abs(clientStats.growthLast7Days)}% nos novos cadastros.
                              Considere revisar suas estratégias de captação.
                            </p>
                          </div>
                        </div>
                      )}

                      {clientStats.growthLast7Days === 0 && (
                        <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <div className="text-blue-600 mt-0.5">ℹ️</div>
                          <div>
                            <p className="font-medium text-blue-900">Crescimento Estável</p>
                            <p className="text-sm text-blue-700">
                              Seus cadastros estão estáveis. Considere implementar novas estratégias para acelerar o
                              crescimento.
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="text-gray-600 mt-0.5">💡</div>
                        <div>
                          <p className="font-medium text-gray-900">Dica</p>
                          <p className="text-sm text-gray-700">
                            Monitore essas métricas regularmente para identificar tendências e otimizar suas estratégias
                            de captação de clientes.
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : loadingStats ? (
              <div className="space-y-4">
                <div className="animate-pulse">
                  <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
                  <div className="grid gap-4 md:grid-cols-4">
                    <div className="h-24 bg-gray-200 rounded"></div>
                    <div className="h-24 bg-gray-200 rounded"></div>
                    <div className="h-24 bg-gray-200 rounded"></div>
                    <div className="h-24 bg-gray-200 rounded"></div>
                  </div>
                  <div className="h-48 bg-gray-200 rounded mt-4"></div>
                </div>
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Erro ao Carregar Estatísticas</CardTitle>
                  <CardDescription>Não foi possível carregar os dados de análise</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={fetchClientStats} variant="outline">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Tentar Novamente
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Meu Perfil</CardTitle>
                <CardDescription>Gerencie suas informações pessoais</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleProfileUpdate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome Completo</Label>
                    <Input
                      id="name"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      required
                      disabled={isAccountDeactivated}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" value={user.email} disabled />
                    <p className="text-xs text-muted-foreground">O email não pode ser alterado</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Telefone</Label>
                    <Input
                      id="phone"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      placeholder="(11) 99999-9999"
                      disabled={isAccountDeactivated}
                    />
                  </div>
                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                  {success && (
                    <Alert>
                      <AlertDescription>{success}</AlertDescription>
                    </Alert>
                  )}
                  <Button type="submit" disabled={loading || isAccountDeactivated}>
                    <Save className="w-4 h-4 mr-2" />
                    {loading ? "Salvando..." : "Salvar Alterações"}
                  </Button>
                  {isAccountDeactivated && (
                    <p className="text-sm text-red-600">
                      <Lock className="w-3 h-3 inline mr-1" />
                      Alterações bloqueadas - conta desativada
                    </p>
                  )}
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="company">
            <Card>
              <CardHeader>
                <CardTitle>Configurações da Empresa</CardTitle>
                <CardDescription>
                  {tenantConfig ? "Gerencie as configurações da sua empresa" : "Empresa não configurada"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {tenantConfig ? (
                  <form onSubmit={handleTenantUpdate} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="tenant-id">ID da Empresa</Label>
                      <Input id="tenant-id" value={tenantConfig.tenantid} disabled />
                      <p className="text-xs text-muted-foreground">O ID da empresa não pode ser alterado</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tenant-name">Nome da Empresa</Label>
                      <Input
                        id="tenant-name"
                        value={tenantData.tenantname}
                        onChange={(e) => setTenantData({ ...tenantData, tenantname: e.target.value })}
                        required
                        disabled={isAccountDeactivated}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="delay-time">Tempo de Delay (segundos)</Label>
                      <Input
                        id="delay-time"
                        type="number"
                        value={tenantData.delaytime}
                        onChange={(e) => setTenantData({ ...tenantData, delaytime: Number.parseInt(e.target.value) })}
                        required
                        disabled={isAccountDeactivated}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prompt">Prompt Personalizado</Label>
                      <Textarea
                        id="prompt"
                        value={tenantData.prompt}
                        onChange={(e) => setTenantData({ ...tenantData, prompt: e.target.value })}
                        rows={4}
                        placeholder="Digite seu prompt personalizado..."
                        disabled={isAccountDeactivated}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Tipo de Estoque</Label>
                      <Input value={tenantConfig.estoque_tipo || "Não definido"} disabled />
                      <p className="text-xs text-muted-foreground">
                        Entre em contato com o administrador para alterar o tipo de estoque
                      </p>
                    </div>
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}
                    {success && (
                      <Alert>
                        <AlertDescription>{success}</AlertDescription>
                      </Alert>
                    )}
                    <Button type="submit" disabled={loading || isAccountDeactivated}>
                      <Save className="w-4 h-4 mr-2" />
                      {loading ? "Salvando..." : "Salvar Configurações"}
                    </Button>
                    {isAccountDeactivated && (
                      <p className="text-sm text-red-600">
                        <Lock className="w-3 h-3 inline mr-1" />
                        Alterações bloqueadas - conta desativada
                      </p>
                    )}
                  </form>
                ) : (
                  <div className="text-center py-8">
                    <Building2 className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Empresa não configurada</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Entre em contato com o administrador do sistema para configurar sua empresa.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Dialog de conta desativada */}
      <Dialog open={showDeactivationDialog} onOpenChange={setShowDeactivationDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Conta Desativada
            </DialogTitle>
            <DialogDescription>Sua conta foi temporariamente desativada</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-red-50 p-4 rounded-md border border-red-200">
              <p className="text-sm text-red-800">
                <strong>Motivo:</strong> {tenantConfig?.deactivation_client_reason || "Não informado"}
              </p>
              {tenantConfig?.deactivated_at && (
                <p className="text-sm text-red-700 mt-2">
                  <strong>Data:</strong> {new Date(tenantConfig.deactivated_at).toLocaleString("pt-BR")}
                </p>
              )}
            </div>
            <div className="bg-yellow-50 p-4 rounded-md border border-yellow-200">
              <p className="text-sm text-yellow-800">
                Todas as funcionalidades da plataforma estão temporariamente bloqueadas. Entre em contato com o suporte
                para reativar sua conta.
              </p>
            </div>
            <div className="flex justify-end">
              <Button onClick={() => setShowDeactivationDialog(false)}>Entendi</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
