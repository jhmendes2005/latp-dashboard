"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { createBrowserClient } from "@supabase/ssr"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Edit, Trash2, Power, PowerOff, Info, Eye, EyeOff } from 'lucide-react'
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface TenantConfig {
  tenantid: string
  ownerid: string
  tenantname: string
  delaytime: number
  prompt?: string
  active: boolean
  estoque_tipo?: string
  estoque_api_url?: string
  apiurl?: string
  bearertoken?: string
  owner_user_id?: string
  createdat: string
  deactivated_at?: string
  deactivation_internal_reason?: string
  deactivation_client_reason?: string
  users?: {
    id: string
    name: string
    email: string
  }
}

interface User {
  id: string
  email: string
  name: string
}

interface TenantsManagementProps {
  onDeactivate?: (tenant: TenantConfig) => void
  onReactivate?: (tenantid: string) => void
  isAdmin?: boolean
}

export default function TenantsManagement({ onDeactivate, onReactivate, isAdmin = false }: TenantsManagementProps) {
  const [tenants, setTenants] = useState<TenantConfig[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isDeactivationInfoOpen, setIsDeactivationInfoOpen] = useState(false)
  const [selectedTenant, setSelectedTenant] = useState<TenantConfig | null>(null)
  const [editingTenant, setEditingTenant] = useState<TenantConfig | null>(null)
  const [showBearerToken, setShowBearerToken] = useState(false)
  const [formData, setFormData] = useState({
    tenantid: "",
    ownerid: "",
    tenantname: "",
    delaytime: 40,
    prompt: "",
    estoque_tipo: "",
    estoque_api_url: "",
    apiurl: "",
    bearertoken: "",
    owner_user_id: "",
  })
  const [error, setError] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [stockTypeFilter, setStockTypeFilter] = useState("all")
  const [filteredTenants, setFilteredTenants] = useState<TenantConfig[]>([])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    fetchTenants()
    fetchUsers()
  }, [])

  useEffect(() => {
    let filtered = tenants

    // Filtro por texto
    if (searchTerm) {
      filtered = filtered.filter(
        (tenant) =>
          tenant.tenantname.toLowerCase().includes(searchTerm.toLowerCase()) ||
          tenant.tenantid.toLowerCase().includes(searchTerm.toLowerCase()) ||
          tenant.ownerid.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Filtro por status
    if (statusFilter !== "all") {
      filtered = filtered.filter((tenant) => (statusFilter === "active" ? tenant.active : !tenant.active))
    }

    // Filtro por tipo de estoque
    if (stockTypeFilter !== "all") {
      filtered = filtered.filter((tenant) => tenant.estoque_tipo === stockTypeFilter)
    }

    setFilteredTenants(filtered)
  }, [tenants, searchTerm, statusFilter, stockTypeFilter])

  const fetchTenants = async () => {
    try {
      const response = await fetch("/api/tenants")
      if (response.ok) {
        const responseText = await response.text()
        if (!responseText.startsWith('<')) {
          const data = JSON.parse(responseText)
          const tenantsArray = Array.isArray(data) ? data : []
          setTenants(tenantsArray)
        } else {
          console.warn("Resposta HTML recebida em vez de JSON")
          setTenants([])
        }
      }
    } catch (err) {
      console.error("Erro ao buscar lojistas:", err)
      setTenants([])
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const response = await fetch("/api/users")
      if (response.ok) {
        const responseText = await response.text()
        if (!responseText.startsWith('<')) {
          const data = JSON.parse(responseText)
          const usersArray = Array.isArray(data) ? data.filter((user: any) => user.active) : []
          setUsers(usersArray)
        } else {
          console.warn("Resposta HTML recebida em vez de JSON")
          setUsers([])
        }
      }
    } catch (err) {
      console.error("Erro ao buscar usuários:", err)
      setUsers([])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    // Validação básica no frontend
    if (!editingTenant && !formData.tenantid.trim()) {
      setError("ID do lojista é obrigatório")
      return
    }

    if (!formData.tenantname.trim()) {
      setError("Nome do lojista é obrigatório")
      return
    }

    if (!editingTenant && !formData.ownerid.trim()) {
      setError("ID do proprietário é obrigatório")
      return
    }

    try {
      const method = editingTenant ? "PUT" : "POST"

      // Preparar dados para envio
      const dataToSend = editingTenant
        ? {
            ...formData,
            tenantid: editingTenant.tenantid, // Garantir que o ID está incluído na edição
          }
        : formData

      const response = await fetch("/api/tenants", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dataToSend),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Erro desconhecido")
      }

      setIsDialogOpen(false)
      setEditingTenant(null)
      setFormData({
        tenantid: "",
        ownerid: "",
        tenantname: "",
        delaytime: 40,
        prompt: "",
        estoque_tipo: "",
        estoque_api_url: "",
        apiurl: "",
        bearertoken: "",
        owner_user_id: "",
      })
      fetchTenants()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleEdit = (tenant: TenantConfig) => {
    setEditingTenant(tenant)
    setFormData({
      tenantid: tenant.tenantid,
      ownerid: tenant.ownerid,
      tenantname: tenant.tenantname,
      delaytime: tenant.delaytime,
      prompt: tenant.prompt || "",
      estoque_tipo: tenant.estoque_tipo || "",
      estoque_api_url: tenant.estoque_api_url || "",
      apiurl: tenant.apiurl || "",
      bearertoken: tenant.bearertoken || "",
      owner_user_id: tenant.owner_user_id || "",
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (tenantid: string) => {
    if (confirm("Tem certeza que deseja excluir este lojista?")) {
      try {
        const response = await fetch(`/api/tenants?tenantid=${tenantid}`, {
          method: "DELETE",
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error)
        }

        fetchTenants()
      } catch (err) {
        console.error("Erro ao excluir lojista:", err)
      }
    }
  }

  const openNewTenantDialog = () => {
    setEditingTenant(null)
    setFormData({
      tenantid: "",
      ownerid: "",
      tenantname: "",
      delaytime: 40,
      prompt: "",
      estoque_tipo: "",
      estoque_api_url: "",
      apiurl: "",
      bearertoken: "",
      owner_user_id: "",
    })
    setIsDialogOpen(true)
  }

  const showDeactivationInfo = (tenant: TenantConfig) => {
    setSelectedTenant(tenant)
    setIsDeactivationInfoOpen(true)
  }

  const getUserName = (tenant: TenantConfig) => {
    if (tenant.users) {
      return `${tenant.users.name} (${tenant.users.email})`
    }
    return tenant.ownerid
  }

  if (loading) {
    return <div>Carregando...</div>
  }

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Gerenciamento de Lojistas</CardTitle>
              <CardDescription>Gerencie as configurações dos lojistas</CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={openNewTenantDialog}>
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Lojista
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingTenant ? "Editar Lojista" : "Novo Lojista"}</DialogTitle>
                  <DialogDescription>
                    {editingTenant ? "Edite as configurações do lojista" : "Adicione um novo lojista ao sistema"}
                  </DialogDescription>
                </DialogHeader>
                <div className="max-h-[70vh] overflow-y-auto">
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Informações Básicas */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Informações Básicas</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="tenantid">ID do Lojista *</Label>
                          <Input
                            id="tenantid"
                            value={formData.tenantid}
                            onChange={(e) => setFormData({ ...formData, tenantid: e.target.value })}
                            required
                            disabled={!!editingTenant}
                            placeholder="ex: loja123"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="ownerid">ID do Proprietário *</Label>
                          <Input
                            id="ownerid"
                            value={formData.ownerid}
                            onChange={(e) => setFormData({ ...formData, ownerid: e.target.value })}
                            required
                            disabled={!!editingTenant}
                            placeholder="ex: owner123"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="tenantname">Nome do Lojista *</Label>
                        <Input
                          id="tenantname"
                          value={formData.tenantname}
                          onChange={(e) => setFormData({ ...formData, tenantname: e.target.value })}
                          required
                          placeholder="Nome da loja"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="delaytime">Tempo de Delay (segundos)</Label>
                          <Input
                            id="delaytime"
                            type="number"
                            value={formData.delaytime}
                            onChange={(e) => setFormData({ ...formData, delaytime: Number.parseInt(e.target.value) })}
                            required
                            min="1"
                            placeholder="40"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="owner_user_id">Usuário Proprietário (Opcional)</Label>
                          <Select
                            value={formData.owner_user_id || "none"}
                            onValueChange={(value) =>
                              setFormData({ ...formData, owner_user_id: value === "none" ? "" : value })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione o usuário" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">Nenhum usuário selecionado</SelectItem>
                              {users.map((user) => (
                                <SelectItem key={user.id} value={user.id}>
                                  {user.name} ({user.email})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    {/* Configurações de Estoque */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Configurações de Estoque</h3>
                      <div className="space-y-2">
                        <Label htmlFor="estoque_tipo">Tipo de Estoque</Label>
                        <Select
                          value={formData.estoque_tipo}
                          onValueChange={(value) => setFormData({ ...formData, estoque_tipo: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o tipo" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Manual">Manual</SelectItem>
                            <SelectItem value="API Externa">API Externa</SelectItem>
                            <SelectItem value="CSV">CSV</SelectItem>
                            <SelectItem value="XML">XML</SelectItem>
                            <SelectItem value="Altimus">Altimus</SelectItem>
                            <SelectItem value="Boom">Boom</SelectItem>
                            <SelectItem value="RevendaMais">RevendaMais</SelectItem>
                            <SelectItem value="Outro">Outro</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Campos condicionais baseados no tipo de estoque */}
                      {(formData.estoque_tipo === "API Externa" || 
                        formData.estoque_tipo === "CSV" || 
                        formData.estoque_tipo === "XML" ||
                        formData.estoque_tipo === "Altimus" ||
                        formData.estoque_tipo === "Boom" ||
                        formData.estoque_tipo === "RevendaMais") && (
                        <div className="grid grid-cols-1 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="estoque_api_url">URL do Estoque</Label>
                            <Input
                              id="estoque_api_url"
                              value={formData.estoque_api_url}
                              onChange={(e) => setFormData({ ...formData, estoque_api_url: e.target.value })}
                              placeholder="https://api.exemplo.com/estoque"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="apiurl">URL da API</Label>
                            <Input
                              id="apiurl"
                              value={formData.apiurl}
                              onChange={(e) => setFormData({ ...formData, apiurl: e.target.value })}
                              placeholder="https://api.exemplo.com"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="bearertoken">Bearer Token</Label>
                            <div className="relative">
                              <Input
                                id="bearertoken"
                                type={showBearerToken ? "text" : "password"}
                                value={formData.bearertoken}
                                onChange={(e) => setFormData({ ...formData, bearertoken: e.target.value })}
                                placeholder="Token de autenticação"
                                className="pr-10"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowBearerToken(!showBearerToken)}
                              >
                                {showBearerToken ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Prompt */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Configurações de IA</h3>
                      <div className="space-y-2">
                        <Label htmlFor="prompt">Prompt Personalizado</Label>
                        <Textarea
                          id="prompt"
                          value={formData.prompt}
                          onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
                          rows={4}
                          placeholder="Prompt personalizado para o assistente de IA..."
                        />
                      </div>
                    </div>

                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}
                    <div className="flex justify-end space-x-2">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancelar
                      </Button>
                      <Button type="submit">{editingTenant ? "Salvar" : "Criar"}</Button>
                    </div>
                  </form>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {/* Seção de Filtros */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <Input
                placeholder="Pesquisar por nome, ID do lojista ou proprietário..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="active">Ativos</SelectItem>
                  <SelectItem value="inactive">Inativos</SelectItem>
                </SelectContent>
              </Select>
              <Select value={stockTypeFilter} onValueChange={setStockTypeFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Tipo de Estoque" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os tipos</SelectItem>
                  <SelectItem value="Manual">Manual</SelectItem>
                  <SelectItem value="API Externa">API Externa</SelectItem>
                  <SelectItem value="CSV">CSV</SelectItem>
                  <SelectItem value="XML">XML</SelectItem>
                  <SelectItem value="Altimus">Altimus</SelectItem>
                  <SelectItem value="Boom">Boom</SelectItem>
                  <SelectItem value="RevendaMais">RevendaMais</SelectItem>
                  <SelectItem value="Outro">Outro</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("")
                  setStatusFilter("all")
                  setStockTypeFilter("all")
                }}
              >
                Limpar
              </Button>
            </div>
          </div>

          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-muted-foreground">
              Mostrando {filteredTenants.length} de {tenants.length} lojistas
            </p>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Proprietário</TableHead>
                <TableHead>Usuário Vinculado</TableHead>
                <TableHead>Tipo de Estoque</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data de Criação</TableHead>
                <TableHead>Motivo Desativação</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.isArray(filteredTenants) &&
                filteredTenants.map((tenant) => (
                  <TableRow key={tenant.tenantid}>
                    <TableCell className="font-medium">{tenant.tenantid}</TableCell>
                    <TableCell>{tenant.tenantname}</TableCell>
                    <TableCell>{tenant.ownerid}</TableCell>
                    <TableCell>{tenant.users ? `${tenant.users.name} (${tenant.users.email})` : "-"}</TableCell>
                    <TableCell>{tenant.estoque_tipo || "-"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={tenant.active ? "default" : "secondary"}>
                          {tenant.active ? "Ativo" : "Inativo"}
                        </Badge>
                        {!tenant.active && tenant.deactivated_at && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => showDeactivationInfo(tenant)}
                              >
                                <Info className="h-3 w-3" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Ver motivo da desativação</p>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{new Date(tenant.createdat).toLocaleDateString("pt-BR")}</TableCell>
                    <TableCell className="max-w-[200px]">
                      {!tenant.active && tenant.deactivation_client_reason ? (
                        <div className="space-y-1">
                          <p className="text-sm truncate" title={tenant.deactivation_client_reason}>
                            {tenant.deactivation_client_reason}
                          </p>
                          {isAdmin && tenant.deactivation_internal_reason && (
                            <>
                              <p className="text-xs text-muted-foreground">Interno:</p>
                              <p className="text-sm truncate" title={tenant.deactivation_internal_reason}>
                                {tenant.deactivation_internal_reason}
                              </p>
                            </>
                          )}
                        </div>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button variant="outline" size="sm" onClick={() => handleEdit(tenant)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        {isAdmin && (
                          <>
                            {tenant.active ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onDeactivate?.(tenant)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <PowerOff className="w-4 h-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onReactivate?.(tenant.tenantid)}
                                className="text-green-600 hover:text-green-700"
                              >
                                <Power className="w-4 h-4" />
                              </Button>
                            )}
                          </>
                        )}
                        {!isAdmin && (
                          <Button variant="outline" size="sm" onClick={() => handleDelete(tenant.tenantid)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>

        {/* Dialog para mostrar informações de desativação */}
        <Dialog open={isDeactivationInfoOpen} onOpenChange={setIsDeactivationInfoOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Informações de Desativação</DialogTitle>
              <DialogDescription>
                Lojista: <strong>{selectedTenant?.tenantname}</strong>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {selectedTenant?.deactivated_at && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Data de Desativação</Label>
                  <p className="text-sm text-muted-foreground">
                    {new Date(selectedTenant.deactivated_at).toLocaleString("pt-BR")}
                  </p>
                </div>
              )}
              {selectedTenant?.deactivation_client_reason && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Motivo da Desativação</Label>
                  <p className="text-sm bg-muted p-3 rounded-md">{selectedTenant.deactivation_client_reason}</p>
                </div>
              )}
              {selectedTenant?.deactivation_internal_reason && isAdmin && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Motivo Interno</Label>
                  <p className="text-sm bg-muted p-3 rounded-md">{selectedTenant.deactivation_internal_reason}</p>
                </div>
              )}
              <div className="flex justify-end">
                <Button onClick={() => setIsDeactivationInfoOpen(false)}>Fechar</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </Card>
    </TooltipProvider>
  )
}
