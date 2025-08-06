"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Plus, Edit, Trash2, AlertTriangle, Shield } from "lucide-react"

interface Admin {
  id: string
  email: string
  name: string
  role: string
  active: boolean
  created_at: string
}

export default function AdminsManagement() {
  const [admins, setAdmins] = useState<Admin[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null)
  const [formData, setFormData] = useState({
    email: "",
    name: "",
    password: "",
  })

  useEffect(() => {
    fetchAdmins()
  }, [])

  const fetchAdmins = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/admins")
      const data = await response.json()

      if (response.ok) {
        setAdmins(data)
      } else {
        setError(data.error || "Erro ao carregar administradores")
      }
    } catch (err) {
      setError("Erro ao carregar administradores")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    try {
      const url = "/api/admins"
      const method = editingAdmin ? "PUT" : "POST"
      const body = editingAdmin ? { id: editingAdmin.id, name: formData.name } : formData

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const result = await response.json()

      if (response.ok) {
        setSuccess(editingAdmin ? "Administrador atualizado com sucesso!" : "Administrador criado com sucesso!")
        setIsDialogOpen(false)
        setEditingAdmin(null)
        setFormData({ email: "", name: "", password: "" })
        fetchAdmins()
      } else {
        setError(result.error || "Erro ao salvar administrador")
      }
    } catch (err) {
      setError("Erro ao salvar administrador")
    }
  }

  const handleEdit = (admin: Admin) => {
    setEditingAdmin(admin)
    setFormData({
      email: admin.email,
      name: admin.name,
      password: "",
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (adminId: string) => {
    if (!confirm("Tem certeza que deseja desativar este administrador?")) {
      return
    }

    try {
      const response = await fetch(`/api/admins?id=${adminId}`, {
        method: "DELETE",
      })

      const result = await response.json()

      if (response.ok) {
        setSuccess("Administrador desativado com sucesso!")
        fetchAdmins()
      } else {
        setError(result.error || "Erro ao desativar administrador")
      }
    } catch (err) {
      setError("Erro ao desativar administrador")
    }
  }

  const openCreateDialog = () => {
    setEditingAdmin(null)
    setFormData({ email: "", name: "", password: "" })
    setIsDialogOpen(true)
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Carregando administradores...</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Gerenciar Administradores
              </CardTitle>
              <CardDescription>Gerencie os usuários administradores do sistema</CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={openCreateDialog}>
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Admin
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingAdmin ? "Editar Administrador" : "Novo Administrador"}</DialogTitle>
                  <DialogDescription>
                    {editingAdmin ? "Edite as informações do administrador" : "Crie um novo administrador no sistema"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      disabled={!!editingAdmin}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  {!editingAdmin && (
                    <div className="space-y-2">
                      <Label htmlFor="password">Senha</Label>
                      <Input
                        id="password"
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        required
                      />
                    </div>
                  )}
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit">{editingAdmin ? "Atualizar" : "Criar"}</Button>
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
                <TableHead>Papel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.map((admin) => (
                <TableRow key={admin.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-blue-600" />
                      {admin.name}
                    </div>
                  </TableCell>
                  <TableCell>{admin.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{admin.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={admin.active ? "default" : "secondary"}>{admin.active ? "Ativo" : "Inativo"}</Badge>
                  </TableCell>
                  <TableCell>{new Date(admin.created_at).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(admin)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      {admin.active && (
                        <Button variant="outline" size="sm" onClick={() => handleDelete(admin.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {admins.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">Nenhum administrador encontrado</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
