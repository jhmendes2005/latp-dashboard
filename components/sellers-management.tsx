"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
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
import { Plus, Edit, Trash2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Seller {
  id: number
  nome: string
  email: string
  telefone?: string
  active: boolean
  tenantid: string
  filaid?: string
}

interface TenantConfig {
  tenantid: string
  tenantname: string
  active: boolean
}

export default function SellersManagement() {
  const [sellers, setSellers] = useState<Seller[]>([])
  const [tenants, setTenants] = useState<TenantConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSeller, setEditingSeller] = useState<Seller | null>(null)
  const [formData, setFormData] = useState({
    nome: "",
    email: "",
    telefone: "",
    tenantid: "",
    filaid: "",
  })
  const [error, setError] = useState("")

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [tenantFilter, setTenantFilter] = useState("all")
  const [filteredSellers, setFilteredSellers] = useState<Seller[]>([])

  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchSellers()
    fetchTenants()
  }, [])

  useEffect(() => {
    let filtered = sellers

    // Filtro por texto
    if (searchTerm) {
      filtered = filtered.filter(
        (seller) =>
          seller.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
          seller.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (seller.telefone && seller.telefone.includes(searchTerm)),
      )
    }

    // Filtro por status
    if (statusFilter !== "all") {
      filtered = filtered.filter((seller) => (statusFilter === "active" ? seller.active : !seller.active))
    }

    // Filtro por lojista
    if (tenantFilter !== "all") {
      filtered = filtered.filter((seller) => seller.tenantid === tenantFilter)
    }

    setFilteredSellers(filtered)
  }, [sellers, searchTerm, statusFilter, tenantFilter])

  const fetchSellers = async () => {
    try {
      const response = await fetch("/api/sellers")
      const data = await response.json()
      setSellers(data || [])
    } catch (err) {
      console.error("Erro ao buscar vendedores:", err)
    } finally {
      setLoading(false)
    }
  }

  const fetchTenants = async () => {
    try {
      const response = await fetch("/api/tenants")
      const data = await response.json()
      setTenants(data?.filter((tenant: any) => tenant.active) || [])
    } catch (err) {
      console.error("Erro ao buscar lojistas:", err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    try {
      const method = editingSeller ? "PUT" : "POST"
      const requestBody = editingSeller ? { ...formData, id: editingSeller.id } : formData

      const response = await fetch("/api/sellers", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error)
      }

      setIsDialogOpen(false)
      setEditingSeller(null)
      resetForm()
      fetchSellers()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const resetForm = () => {
    setFormData({
      nome: "",
      email: "",
      telefone: "",
      tenantid: "",
      filaid: "",
    })
  }

  const handleEdit = (seller: Seller) => {
    setEditingSeller(seller)
    setFormData({
      nome: seller.nome,
      email: seller.email,
      telefone: seller.telefone || "",
      tenantid: seller.tenantid,
      filaid: seller.filaid || "",
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (confirm("Tem certeza que deseja desativar este vendedor?")) {
      try {
        const response = await fetch(`/api/sellers?id=${id}`, { method: "DELETE" })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error)
        }

        fetchSellers()
      } catch (err) {
        console.error("Erro ao desativar vendedor:", err)
      }
    }
  }

  const openNewSellerDialog = () => {
    setEditingSeller(null)
    resetForm()
    setIsDialogOpen(true)
  }

  const getTenantName = (tenantid: string) => {
    const tenant = tenants.find((t) => t.tenantid === tenantid)
    return tenant ? tenant.tenantname : tenantid
  }

  if (loading) {
    return <div>Carregando...</div>
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Gerenciamento de Vendedores</CardTitle>
            <CardDescription>Gerencie todos os vendedores do sistema</CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNewSellerDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Novo Vendedor
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingSeller ? "Editar Vendedor" : "Novo Vendedor"}</DialogTitle>
                <DialogDescription>
                  {editingSeller ? "Edite as informações do vendedor" : "Adicione um novo vendedor ao sistema"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome</Label>
                  <Input
                    id="nome"
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="telefone">Telefone</Label>
                  <Input
                    id="telefone"
                    value={formData.telefone}
                    onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tenantid">Lojista</Label>
                  <Select
                    value={formData.tenantid}
                    onValueChange={(value) => setFormData({ ...formData, tenantid: value })}
                    disabled={!!editingSeller}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o lojista" />
                    </SelectTrigger>
                    <SelectContent>
                      {tenants.map((tenant) => (
                        <SelectItem key={tenant.tenantid} value={tenant.tenantid}>
                          {tenant.tenantname}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="filaid">ID da Filial</Label>
                  <Input
                    id="filaid"
                    value={formData.filaid}
                    onChange={(e) => setFormData({ ...formData, filaid: e.target.value })}
                  />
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
                  <Button type="submit">{editingSeller ? "Salvar" : "Criar"}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {/* Seção de Filtros */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <Input
              placeholder="Pesquisar por nome, email ou telefone..."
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
            <Select value={tenantFilter} onValueChange={setTenantFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Lojista" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os lojistas</SelectItem>
                {tenants.map((tenant) => (
                  <SelectItem key={tenant.tenantid} value={tenant.tenantid}>
                    {tenant.tenantname}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm("")
                setStatusFilter("all")
                setTenantFilter("all")
              }}
            >
              Limpar
            </Button>
          </div>
        </div>

        <div className="flex justify-between items-center mb-4">
          <p className="text-sm text-muted-foreground">
            Mostrando {filteredSellers.length} de {sellers.length} vendedores
          </p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>Lojista</TableHead>
              <TableHead>Filial</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredSellers.map((seller) => (
              <TableRow key={seller.id}>
                <TableCell className="font-medium">{seller.nome}</TableCell>
                <TableCell>{seller.email}</TableCell>
                <TableCell>{seller.telefone || "-"}</TableCell>
                <TableCell>{getTenantName(seller.tenantid)}</TableCell>
                <TableCell>{seller.filaid || "-"}</TableCell>
                <TableCell>
                  <Badge variant={seller.active ? "default" : "secondary"}>{seller.active ? "Ativo" : "Inativo"}</Badge>
                </TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(seller)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(seller.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
