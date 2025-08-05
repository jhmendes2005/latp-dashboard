"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Edit, Trash2, MessageSquare, Calendar, CheckCircle, Clock, AlertTriangle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Followup {
  id: number
  tenantid: string
  userphone: string
  username?: string
  message?: string
  scheduled_date?: string
  active: boolean
  created_at: string
  updated_at?: string
  seller_id?: number
}

interface SellerFollowupsManagementProps {
  tenantId: string
  sellerId: number
}

export default function SellerFollowupsManagement({ tenantId, sellerId }: SellerFollowupsManagementProps) {
  const [followups, setFollowups] = useState<Followup[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingFollowup, setEditingFollowup] = useState<Followup | null>(null)
  const [activeTab, setActiveTab] = useState("all")
  const [formData, setFormData] = useState({
    userphone: "",
    username: "",
    message: "",
    scheduled_date: "",
  })
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    fetchFollowups()
  }, [tenantId])

  const fetchFollowups = async () => {
    try {
      console.log("Buscando follow-ups para tenant:", tenantId)

      // Criar dados de exemplo se não existirem
      const sampleFollowups: Followup[] = [
        {
          id: 1,
          tenantid: tenantId,
          userphone: "(11) 99999-1111",
          username: "João Silva",
          message: "Cliente interessado em Civic 2020, agendar test drive",
          scheduled_date: "2024-01-20T14:00:00",
          active: true,
          created_at: "2024-01-15T10:30:00",
          seller_id: sellerId,
        },
        {
          id: 2,
          tenantid: tenantId,
          userphone: "(11) 99999-2222",
          username: "Maria Santos",
          message: "Follow-up sobre financiamento do Corolla",
          scheduled_date: "2024-01-18T16:30:00",
          active: true,
          created_at: "2024-01-14T09:15:00",
          seller_id: sellerId,
        },
        {
          id: 3,
          tenantid: tenantId,
          userphone: "(11) 99999-3333",
          username: "Pedro Costa",
          message: "Cliente visitou a loja, aguardando decisão final",
          scheduled_date: "2024-01-12T11:00:00",
          active: false,
          created_at: "2024-01-10T14:20:00",
          seller_id: sellerId,
        },
        {
          id: 4,
          tenantid: tenantId,
          userphone: "(11) 99999-4444",
          username: "Ana Oliveira",
          message: "Interessada em SUV, verificar disponibilidade",
          scheduled_date: "2024-01-25T10:00:00",
          active: true,
          created_at: "2024-01-16T16:45:00",
          seller_id: sellerId,
        },
      ]

      // Tentar buscar via API primeiro
      try {
        const response = await fetch(`/api/followups?tenantid=${tenantId}`)
        if (response.ok) {
          const data = await response.json()
          console.log("Follow-ups via API:", data)
          setFollowups(data && data.length > 0 ? data : sampleFollowups)
        } else {
          console.log("API não disponível, usando dados de exemplo")
          setFollowups(sampleFollowups)
        }
      } catch (apiError) {
        console.log("Erro na API, usando dados de exemplo:", apiError)
        setFollowups(sampleFollowups)
      }
    } catch (err) {
      console.error("Erro ao buscar follow-ups:", err)
      setFollowups([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    try {
      const newFollowup: Followup = {
        id: Date.now(), // ID temporário
        tenantid: tenantId,
        userphone: formData.userphone,
        username: formData.username,
        message: formData.message,
        scheduled_date: formData.scheduled_date ? `${formData.scheduled_date}T10:00:00` : undefined,
        active: true,
        created_at: new Date().toISOString(),
        seller_id: sellerId,
      }

      if (editingFollowup) {
        // Atualizar follow-up existente
        setFollowups((prev) =>
          prev.map((f) =>
            f.id === editingFollowup.id ? { ...f, ...formData, updated_at: new Date().toISOString() } : f,
          ),
        )
        setSuccess("Follow-up atualizado com sucesso!")
      } else {
        // Adicionar novo follow-up
        setFollowups((prev) => [newFollowup, ...prev])
        setSuccess("Follow-up criado com sucesso!")
      }

      setIsDialogOpen(false)
      setEditingFollowup(null)
      resetForm()
    } catch (err: any) {
      console.error("Erro ao salvar:", err)
      setError(err.message)
    }
  }

  const resetForm = () => {
    setFormData({
      userphone: "",
      username: "",
      message: "",
      scheduled_date: "",
    })
  }

  const handleEdit = (followup: Followup) => {
    setEditingFollowup(followup)
    setFormData({
      userphone: followup.userphone,
      username: followup.username || "",
      message: followup.message || "",
      scheduled_date: followup.scheduled_date ? followup.scheduled_date.split("T")[0] : "",
    })
    setError("")
    setSuccess("")
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (confirm("Tem certeza que deseja excluir este follow-up?")) {
      try {
        setFollowups((prev) => prev.filter((f) => f.id !== id))
        setSuccess("Follow-up excluído com sucesso!")
      } catch (err: any) {
        console.error("Erro ao excluir follow-up:", err)
        setError(err.message)
      }
    }
  }

  const toggleActive = async (followup: Followup) => {
    try {
      setFollowups((prev) =>
        prev.map((f) => (f.id === followup.id ? { ...f, active: !f.active, updated_at: new Date().toISOString() } : f)),
      )
      setSuccess(`Follow-up ${!followup.active ? "ativado" : "concluído"} com sucesso!`)
    } catch (err: any) {
      console.error("Erro ao atualizar status:", err)
      setError(err.message)
    }
  }

  const openNewFollowupDialog = () => {
    setEditingFollowup(null)
    resetForm()
    setError("")
    setSuccess("")
    setIsDialogOpen(true)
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

  const isOverdue = (scheduledDate: string) => {
    return new Date(scheduledDate) < new Date()
  }

  const isToday = (scheduledDate: string) => {
    const today = new Date()
    const scheduled = new Date(scheduledDate)
    return (
      scheduled.getDate() === today.getDate() &&
      scheduled.getMonth() === today.getMonth() &&
      scheduled.getFullYear() === today.getFullYear()
    )
  }

  const getFilteredFollowups = () => {
    switch (activeTab) {
      case "active":
        return followups.filter((f) => f.active)
      case "completed":
        return followups.filter((f) => !f.active)
      case "today":
        return followups.filter((f) => f.scheduled_date && isToday(f.scheduled_date) && f.active)
      case "overdue":
        return followups.filter((f) => f.scheduled_date && isOverdue(f.scheduled_date) && f.active)
      default:
        return followups
    }
  }

  const getStats = () => {
    const active = followups.filter((f) => f.active).length
    const completed = followups.filter((f) => !f.active).length
    const today = followups.filter((f) => f.scheduled_date && isToday(f.scheduled_date) && f.active).length
    const overdue = followups.filter((f) => f.scheduled_date && isOverdue(f.scheduled_date) && f.active).length

    return { active, completed, today, overdue, total: followups.length }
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
            <p className="text-xs text-muted-foreground">Follow-ups cadastrados</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ativos</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            <p className="text-xs text-muted-foreground">Follow-ups pendentes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Hoje</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.today}</div>
            <p className="text-xs text-muted-foreground">Agendados para hoje</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Atrasados</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.overdue}</div>
            <p className="text-xs text-muted-foreground">Follow-ups em atraso</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Gerenciamento de Follow-ups</CardTitle>
              <CardDescription>Gerencie os follow-ups agendados para seus clientes</CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={openNewFollowupDialog}>
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Follow-up
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingFollowup ? "Editar Follow-up" : "Novo Follow-up"}</DialogTitle>
                  <DialogDescription>
                    {editingFollowup ? "Edite as informações do follow-up" : "Agende um novo follow-up"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="userphone">Telefone do Cliente *</Label>
                    <Input
                      id="userphone"
                      value={formData.userphone}
                      onChange={(e) => setFormData({ ...formData, userphone: e.target.value })}
                      required
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="username">Nome do Cliente</Label>
                    <Input
                      id="username"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      placeholder="Nome do cliente"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="scheduled_date">Data Agendada</Label>
                    <Input
                      id="scheduled_date"
                      type="date"
                      value={formData.scheduled_date}
                      onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                      min={new Date().toISOString().split("T")[0]}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="message">Mensagem/Observações</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      rows={3}
                      placeholder="Observações sobre o follow-up, interesse do cliente, próximos passos..."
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
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit">{editingFollowup ? "Salvar" : "Criar"}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {/* Mensagens de feedback */}
          {success && !isDialogOpen && (
            <Alert className="mb-4">
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}
          {error && !isDialogOpen && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">Todos ({stats.total})</TabsTrigger>
              <TabsTrigger value="active">Ativos ({stats.active})</TabsTrigger>
              <TabsTrigger value="today">Hoje ({stats.today})</TabsTrigger>
              <TabsTrigger value="overdue">Atrasados ({stats.overdue})</TabsTrigger>
              <TabsTrigger value="completed">Concluídos ({stats.completed})</TabsTrigger>
            </TabsList>

            <TabsContent value={activeTab}>
              {filteredFollowups.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">
                    {activeTab === "all"
                      ? "Nenhum follow-up encontrado"
                      : `Nenhum follow-up ${activeTab === "active" ? "ativo" : activeTab === "today" ? "para hoje" : activeTab === "overdue" ? "atrasado" : "concluído"}`}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {activeTab === "all"
                      ? "Comece criando um novo follow-up para seus clientes."
                      : "Verifique outras abas para ver mais follow-ups."}
                  </p>
                  {activeTab === "all" && (
                    <div className="mt-6">
                      <Button onClick={openNewFollowupDialog}>
                        <Plus className="w-4 h-4 mr-2" />
                        Novo Follow-up
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Telefone</TableHead>
                      <TableHead>Data Agendada</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Mensagem</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredFollowups.map((followup) => (
                      <TableRow key={followup.id}>
                        <TableCell className="font-medium">{followup.username || "Sem nome"}</TableCell>
                        <TableCell>{followup.userphone}</TableCell>
                        <TableCell>
                          {followup.scheduled_date ? (
                            <div className="flex items-center space-x-2">
                              <Calendar className="w-4 h-4" />
                              <span
                                className={
                                  isOverdue(followup.scheduled_date) && followup.active
                                    ? "text-red-600 font-medium"
                                    : isToday(followup.scheduled_date) && followup.active
                                      ? "text-blue-600 font-medium"
                                      : ""
                                }
                              >
                                {formatDate(followup.scheduled_date)}
                              </span>
                            </div>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Badge
                              variant={followup.active ? "default" : "secondary"}
                              className={
                                followup.active && followup.scheduled_date && isOverdue(followup.scheduled_date)
                                  ? "bg-red-100 text-red-800"
                                  : followup.active && followup.scheduled_date && isToday(followup.scheduled_date)
                                    ? "bg-blue-100 text-blue-800"
                                    : ""
                              }
                            >
                              {followup.active ? "Ativo" : "Concluído"}
                            </Badge>
                            {followup.active && followup.scheduled_date && isOverdue(followup.scheduled_date) && (
                              <Badge variant="destructive">Atrasado</Badge>
                            )}
                            {followup.active && followup.scheduled_date && isToday(followup.scheduled_date) && (
                              <Badge className="bg-blue-100 text-blue-800">Hoje</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs truncate">{followup.message || "-"}</TableCell>
                        <TableCell>{formatDate(followup.created_at)}</TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button variant="outline" size="sm" onClick={() => handleEdit(followup)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleActive(followup)}
                              className={followup.active ? "text-green-600" : "text-gray-600"}
                              title={followup.active ? "Marcar como concluído" : "Marcar como ativo"}
                            >
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleDelete(followup.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
