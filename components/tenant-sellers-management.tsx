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

interface TenantSellersManagementProps {
  tenantId: string
}

export default function TenantSellersManagement({ tenantId }: TenantSellersManagementProps) {
  const [sellers, setSellers] = useState<Seller[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSeller, setEditingSeller] = useState<Seller | null>(null)
  const [formData, setFormData] = useState({
    nome: "",
    email: "",
    telefone: "",
    filaid: "",
  })
  const [error, setError] = useState("")

  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchSellers()
  }, [tenantId])

  const fetchSellers = async () => {
    try {
      const response = await fetch(`/api/sellers?tenantid=${tenantId}`)
      const data = await response.json()
      setSellers(data || [])
    } catch (err) {
      console.error("Erro ao buscar vendedores:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    try {
      const method = editingSeller ? "PUT" : "POST"
      const body = editingSeller ? { id: editingSeller.id, ...formData } : { ...formData, tenantid: tenantId }

      const response = await fetch("/api/sellers", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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
      filaid: "",
    })
  }

  const handleEdit = (seller: Seller) => {
    setEditingSeller(seller)
    setFormData({
      nome: seller.nome,
      email: seller.email,
      telefone: seller.telefone || "",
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

  if (loading) {
    return <div>Carregando...</div>
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Meus Vendedores</CardTitle>
            <CardDescription>Gerencie os vendedores da sua loja</CardDescription>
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
                  {editingSeller ? "Edite as informações do vendedor" : "Adicione um novo vendedor à sua loja"}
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
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>Filial</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sellers.map((seller) => (
              <TableRow key={seller.id}>
                <TableCell className="font-medium">{seller.nome}</TableCell>
                <TableCell>{seller.email}</TableCell>
                <TableCell>{seller.telefone || "-"}</TableCell>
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
