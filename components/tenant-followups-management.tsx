"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MessageSquare, Calendar, CheckCircle, Clock, Phone, Send } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useSupabase } from "@/lib/supabase-client"

interface Followup {
  id: number
  tenantid: string
  phone: string
  createdat: string
  active: boolean
  send: boolean
  send_time?: string
  followup_count: number
}

interface TenantFollowupsManagementProps {
  tenantId: string
}

export default function TenantFollowupsManagement({ tenantId }: TenantFollowupsManagementProps) {
  const [followups, setFollowups] = useState<Followup[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("all")
  const [error, setError] = useState("")

  const supabase = useSupabase()

  useEffect(() => {
    fetchFollowups()
  }, [tenantId])

  const fetchFollowups = async () => {
    try {
      console.log("Buscando follow-ups para tenant:", tenantId)

      // Buscar follow-ups via API
      try {
        const response = await fetch(`/api/followups?tenantid=${tenantId}`)
        if (response.ok) {
          const data = await response.json()
          console.log("Follow-ups via API:", data)
          setFollowups(data || [])
        } else {
          // Se API falhar, tentar buscar diretamente do Supabase
          const { data: supabaseData, error: supabaseError } = await supabase
            .from("followups")
            .select("*")
            .eq("tenantid", tenantId)
            .order("createdat", { ascending: false })

          if (supabaseError) {
            console.error("Erro no Supabase:", supabaseError)
            setError("Erro ao carregar follow-ups")
          } else {
            console.log("Follow-ups via Supabase:", supabaseData)
            setFollowups(supabaseData || [])
          }
        }
      } catch (apiError) {
        console.log("Erro na API, tentando Supabase:", apiError)

        // Fallback para Supabase direto
        const { data: supabaseData, error: supabaseError } = await supabase
          .from("followups")
          .select("*")
          .eq("tenantid", tenantId)
          .order("createdat", { ascending: false })

        if (supabaseError) {
          console.error("Erro no Supabase:", supabaseError)
          setError("Erro ao carregar follow-ups")
        } else {
          console.log("Follow-ups via Supabase (fallback):", supabaseData)
          setFollowups(supabaseData || [])
        }
      }
    } catch (err) {
      console.error("Erro geral ao buscar follow-ups:", err)
      setError("Erro ao carregar follow-ups")
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const isToday = (dateString: string) => {
    const today = new Date()
    const date = new Date(dateString)
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    )
  }

  const getFilteredFollowups = () => {
    switch (activeTab) {
      case "active":
        return followups.filter((f) => f.active)
      case "sent":
        return followups.filter((f) => f.send)
      case "pending":
        return followups.filter((f) => f.active && !f.send)
      case "today":
        return followups.filter((f) => isToday(f.createdat))
      default:
        return followups
    }
  }

  const getStats = () => {
    const total = followups.length
    const active = followups.filter((f) => f.active).length
    const sent = followups.filter((f) => f.send).length
    const pending = followups.filter((f) => f.active && !f.send).length
    const today = followups.filter((f) => isToday(f.createdat)).length
    const totalCount = followups.reduce((sum, f) => sum + (f.followup_count || 0), 0)

    return { total, active, sent, pending, today, totalCount }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div>Carregando follow-ups...</div>
        </CardContent>
      </Card>
    )
  }

  const stats = getStats()
  const filteredFollowups = getFilteredFollowups()

  return (
    <div className="space-y-6">
      {/* Cards de Estatísticas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">Follow-ups registrados</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ativos</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            <p className="text-xs text-muted-foreground">Follow-ups ativos</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Enviados</CardTitle>
            <Send className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.sent}</div>
            <p className="text-xs text-muted-foreground">Mensagens enviadas</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pendentes</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
            <p className="text-xs text-muted-foreground">Aguardando envio</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Follow-ups Registrados</CardTitle>
              <CardDescription>Visualize todos os follow-ups do sistema para sua empresa</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">Todos ({stats.total})</TabsTrigger>
              <TabsTrigger value="active">Ativos ({stats.active})</TabsTrigger>
              <TabsTrigger value="sent">Enviados ({stats.sent})</TabsTrigger>
              <TabsTrigger value="pending">Pendentes ({stats.pending})</TabsTrigger>
              <TabsTrigger value="today">Hoje ({stats.today})</TabsTrigger>
            </TabsList>

            <TabsContent value={activeTab}>
              {filteredFollowups.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">
                    {activeTab === "all"
                      ? "Nenhum follow-up encontrado"
                      : `Nenhum follow-up ${
                          activeTab === "active"
                            ? "ativo"
                            : activeTab === "sent"
                              ? "enviado"
                              : activeTab === "pending"
                                ? "pendente"
                                : "para hoje"
                        }`}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {activeTab === "all"
                      ? "Os follow-ups aparecerão aqui quando forem criados pelo sistema."
                      : "Verifique outras abas para ver mais follow-ups."}
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Telefone</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Enviado</TableHead>
                      <TableHead>Data de Envio</TableHead>
                      <TableHead>Contagem</TableHead>
                      <TableHead>Criado em</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredFollowups.map((followup) => (
                      <TableRow key={followup.id}>
                        <TableCell className="font-medium">#{followup.id}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Phone className="w-4 h-4" />
                            <span>{followup.phone}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={followup.active ? "default" : "secondary"}>
                            {followup.active ? "Ativo" : "Inativo"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Badge variant={followup.send ? "default" : "outline"}>
                              {followup.send ? "Enviado" : "Pendente"}
                            </Badge>
                            {followup.send && <Send className="w-4 h-4 text-green-600" />}
                          </div>
                        </TableCell>
                        <TableCell>
                          {followup.send_time ? (
                            <div className="flex items-center space-x-2">
                              <Calendar className="w-4 h-4" />
                              <span>{formatDate(followup.send_time)}</span>
                            </div>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{followup.followup_count || 0}</Badge>
                        </TableCell>
                        <TableCell>{formatDate(followup.createdat)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
          </Tabs>

          {/* Informações adicionais */}
          {stats.total > 0 && (
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h4 className="font-medium mb-2 text-blue-900">📊 Resumo dos Follow-ups:</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-blue-800">
                <div>
                  <span className="font-medium">Total de registros:</span> {stats.total}
                </div>
                <div>
                  <span className="font-medium">Follow-ups ativos:</span> {stats.active}
                </div>
                <div>
                  <span className="font-medium">Mensagens enviadas:</span> {stats.sent}
                </div>
                <div>
                  <span className="font-medium">Contagem total:</span> {stats.totalCount}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
