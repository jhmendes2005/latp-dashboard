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
import { Plus, Edit, Trash2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Client {
  id: number
  tenantid: string
  userphone: string
  username?: string
  createdat: string
}

interface TenantClientsManagementProps {
  tenantId: string
}

export default function TenantClientsManagement({ tenantId }: TenantClientsManagementProps) {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [formData, setFormData] = useState({
    userphone: "",
    username: "",
  })
  const [error, setError] = useState("")

  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchClients()
  }, [tenantId])

  const fetchClients = async () => {
    try {
      const response = await fetch(`/api/clients?tenantid=${tenantId}`)
      const data = await response.json()
      setClients(data || [])
    } catch (err) {
      console.error("Erro ao buscar clientes:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    try {
      const method = editingClient ? "PUT" : "POST"
      const body = editingClient
        ? { id: editingClient.id, username: formData.username }
        : { ...formData, tenantid: tenantId }

      const response = await fetch("/api/clients", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error)
      }

      setIsDialogOpen(false)
      setEditingClient(null)
      resetForm()
      fetchClients()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const resetForm = () => {
    setFormData({
      userphone: "",
      username: "",
    })
  }

  const handleEdit = (client: Client) => {
    setEditingClient(client)
    setFormData({
      userphone: client.userphone,
      username: client.username || "",
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (confirm("Tem certeza que deseja excluir este cliente?")) {
      try {
        const response = await fetch(`/api/clients?id=${id}`, { method: "DELETE" })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error)
        }

        fetchClients()
      } catch (err) {
        console.error("Erro ao excluir cliente:", err)
      }
    }
  }

  const openNewClientDialog = () => {
    setEditingClient(null)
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
            <CardTitle>Meus Clientes</CardTitle>
            <CardDescription>Gerencie os clientes da sua loja</CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNewClientDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Novo Cliente
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingClient ? "Editar Cliente" : "Novo Cliente"}</DialogTitle>
                <DialogDescription>
                  {editingClient ? "Edite as informações do cliente" : "Adicione um novo cliente à sua loja"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="userphone">Telefone</Label>
                  <Input
                    id="userphone"
                    value={formData.userphone}
                    onChange={(e) => setFormData({ ...formData, userphone: e.target.value })}
                    required
                    disabled={!!editingClient}
                    placeholder="(11) 99999-9999"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="username">Nome</Label>
                  <Input
                    id="username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="Nome do cliente"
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
                  <Button type="submit">{editingClient ? "Salvar" : "Criar"}</Button>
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
              <TableHead>Telefone</TableHead>
              <TableHead>Data de Cadastro</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((client) => (
              <TableRow key={client.id}>
                <TableCell className="font-medium">{client.username || "Sem nome"}</TableCell>
                <TableCell>{client.userphone}</TableCell>
                <TableCell>{new Date(client.createdat).toLocaleDateString("pt-BR")}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(client)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(client.id)}>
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
