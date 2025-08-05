"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Car, Users, MessageSquare, Settings, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import TenantVehiclesManagement from "@/components/tenant-vehicles-management"
import TenantClientsManagement from "@/components/tenant-clients-management"
import SellerFollowupsManagement from "@/components/seller-followups-management"
import SellerTenantSettings from "@/components/seller-tenant-settings"
import { useSupabase } from "@/lib/supabase-client"

interface User {
  id: string
  email: string
  name: string
}

interface Seller {
  id: number
  nome: string
  email: string
  telefone?: string
  active: boolean
  tenantid: string
  filaid?: string
}

interface SellerDashboardProps {
  user: User
}

export default function SellerDashboard({ user }: SellerDashboardProps) {
  const [activeTab, setActiveTab] = useState("overview")
  const [sellerData, setSellerData] = useState<Seller | null>(null)
  const [tenantConfig, setTenantConfig] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    vehicles: 0,
    clients: 0,
    followups: 0,
    activeFollowups: 0,
  })
  const router = useRouter()
  const supabase = useSupabase()

  useEffect(() => {
    const fetchSellerData = async () => {
      try {
        console.log("Buscando dados do vendedor para email:", user.email)

        // Buscar dados do vendedor pelo email
        const { data: seller, error: sellerError } = await supabase
          .from("vendedores")
          .select("*")
          .eq("email", user.email)
          .eq("active", true)
          .single()

        console.log("Dados do vendedor:", seller, "Erro:", sellerError)

        if (seller) {
          setSellerData(seller)

          // Buscar configuração do tenant
          const { data: tenant, error: tenantError } = await supabase
            .from("tenantsconfigs")
            .select("*")
            .eq("tenantid", seller.tenantid)
            .single()

          console.log("Dados do tenant:", tenant, "Erro:", tenantError)
          setTenantConfig(tenant)

          if (tenant) {
            await fetchStats(seller.tenantid)
          }
        }
      } catch (error) {
        console.error("Erro ao buscar dados:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchSellerData()
  }, [user.email, supabase])

  const fetchStats = async (tenantId: string) => {
    try {
      console.log("Buscando estatísticas para tenant:", tenantId)

      const [vehiclesRes, clientsRes] = await Promise.all([
        fetch(`/api/vehicles?tenantid=${tenantId}`),
        fetch(`/api/clients?tenantid=${tenantId}`),
      ])

      const vehicles = await vehiclesRes.json()
      const clients = await clientsRes.json()

      // Buscar follow-ups diretamente do Supabase
      const { data: allFollowups } = await supabase.from("followups").select("id, active").eq("tenantid", tenantId)

      const { data: activeFollowups } = await supabase
        .from("followups")
        .select("id")
        .eq("tenantid", tenantId)
        .eq("active", true)

      console.log("Estatísticas:", {
        vehicles: vehicles?.length || 0,
        clients: clients?.length || 0,
        followups: allFollowups?.length || 0,
        activeFollowups: activeFollowups?.length || 0,
      })

      setStats({
        vehicles: vehicles?.length || 0,
        clients: clients?.length || 0,
        followups: allFollowups?.length || 0,
        activeFollowups: activeFollowups?.length || 0,
      })
    } catch (error) {
      console.error("Erro ao buscar estatísticas:", error)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Carregando...</h1>
          <p className="text-gray-600">Verificando permissões de vendedor...</p>
        </div>
      </div>
    )
  }

  if (!sellerData || !tenantConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Acesso Negado</h1>
          <p className="text-gray-600 mb-4">Você não tem permissão para acessar este painel como vendedor.</p>
          <p className="text-sm text-gray-500 mb-4">Email: {user.email}</p>
          <Button onClick={handleLogout} variant="outline">
            Fazer Login Novamente
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Painel do Vendedor</h1>
              <p className="text-gray-600">
                {sellerData.nome} - {tenantConfig.tenantname}
              </p>
              <p className="text-sm text-gray-500">Tenant ID: {sellerData.tenantid}</p>
            </div>
            <Button onClick={handleLogout} variant="outline">
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="vehicles">Veículos</TabsTrigger>
            <TabsTrigger value="clients">Clientes</TabsTrigger>
            <TabsTrigger value="followups">Follow-ups</TabsTrigger>
            <TabsTrigger value="settings">Configurações</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Veículos</CardTitle>
                  <Car className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.vehicles}</div>
                  <p className="text-xs text-muted-foreground">Veículos disponíveis</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Clientes</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.clients}</div>
                  <p className="text-xs text-muted-foreground">Clientes cadastrados</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Follow-ups Ativos</CardTitle>
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.activeFollowups}</div>
                  <p className="text-xs text-muted-foreground">Follow-ups pendentes</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Follow-ups</CardTitle>
                  <Settings className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.followups}</div>
                  <p className="text-xs text-muted-foreground">Todos os follow-ups</p>
                </CardContent>
              </Card>
            </div>

            {/* Informações do Vendedor */}
            <Card>
              <CardHeader>
                <CardTitle>Informações do Vendedor</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Nome</p>
                    <p className="text-lg">{sellerData.nome}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Email</p>
                    <p className="text-lg">{sellerData.email}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Telefone</p>
                    <p className="text-lg">{sellerData.telefone || "Não informado"}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Filial</p>
                    <p className="text-lg">{sellerData.filaid || "Não informado"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="vehicles">
            <TenantVehiclesManagement tenantId={sellerData.tenantid} />
          </TabsContent>

          <TabsContent value="clients">
            <TenantClientsManagement tenantId={sellerData.tenantid} />
          </TabsContent>

          <TabsContent value="followups">
            <SellerFollowupsManagement tenantId={sellerData.tenantid} sellerId={sellerData.id} />
          </TabsContent>

          <TabsContent value="settings">
            <SellerTenantSettings
              tenantConfig={tenantConfig}
              onUpdate={() => {
                // Recarregar dados do tenant
                const fetchTenantConfig = async () => {
                  const { data: tenant } = await supabase
                    .from("tenantsconfigs")
                    .select("*")
                    .eq("tenantid", sellerData.tenantid)
                    .single()
                  setTenantConfig(tenant)
                }
                fetchTenantConfig()
              }}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
