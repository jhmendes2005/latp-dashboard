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
import { Textarea } from "@/components/ui/textarea"
import { Plus, Edit, Trash2, X, ImageIcon } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Vehicle {
  id: string
  tenantid: string
  marca: string
  modelo: string
  ano: number
  preco: number
  cor?: string
  combustivel?: string
  cambio?: string
  km?: number
  descricao?: string
  imagens?: string[]
  ativo: boolean
  createdat: string
}

interface TenantVehiclesManagementProps {
  tenantId: string
  isBlocked?: boolean
}

export default function TenantVehiclesManagement({ tenantId, isBlocked = false }: TenantVehiclesManagementProps) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [formData, setFormData] = useState({
    tenantid: tenantId,
    marca: "",
    modelo: "",
    ano: new Date().getFullYear(),
    preco: 0,
    cor: "",
    combustivel: "",
    cambio: "",
    km: 0,
    descricao: "",
    imagens: [] as string[],
  })
  const [error, setError] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [brandFilter, setBrandFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [filteredVehicles, setFilteredVehicles] = useState<Vehicle[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [vehiclesPerPage] = useState(50)

  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchVehicles()
  }, [tenantId])

  useEffect(() => {
    let filtered = vehicles

    // Filtro por texto
    if (searchTerm) {
      filtered = filtered.filter(
        (vehicle) =>
          vehicle.marca.toLowerCase().includes(searchTerm.toLowerCase()) ||
          vehicle.modelo.toLowerCase().includes(searchTerm.toLowerCase()) ||
          vehicle.cor?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Filtro por marca
    if (brandFilter !== "all") {
      filtered = filtered.filter((vehicle) => vehicle.marca === brandFilter)
    }

    // Filtro por status
    if (statusFilter !== "all") {
      filtered = filtered.filter((vehicle) => (statusFilter === "active" ? vehicle.ativo : !vehicle.ativo))
    }

    setFilteredVehicles(filtered)
    setCurrentPage(1)
  }, [vehicles, searchTerm, brandFilter, statusFilter])

  const fetchVehicles = async () => {
    try {
      console.log("🚗 Buscando veículos para tenant:", tenantId)
      const response = await fetch(`/api/vehicles?tenantid=${tenantId}`)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      console.log("🚗 Veículos recebidos:", data?.length || 0)

      // Filtrar apenas veículos do tenant atual
      const filteredData = data?.filter((vehicle: Vehicle) => vehicle.tenantid === tenantId) || []
      console.log("🚗 Veículos filtrados para o tenant:", filteredData.length)

      setVehicles(filteredData)
    } catch (err) {
      console.error("Erro ao buscar veículos:", err)
      setError("Erro ao carregar veículos")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (isBlocked) {
      setError("Sua conta está desativada. Não é possível realizar alterações.")
      return
    }

    setError("")

    try {
      const method = editingVehicle ? "PUT" : "POST"
      const submitData = {
        ...formData,
        id: editingVehicle?.id || `veiculo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        tenantid: tenantId,
        imagens: formData.imagens.filter((img) => img.trim() !== ""),
        preco: Number(formData.preco) || 0,
        ano: Number(formData.ano) || new Date().getFullYear(),
        km: Number(formData.km) || 0,
      }

      console.log("Enviando dados:", submitData)

      const response = await fetch("/api/vehicles", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitData),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Erro desconhecido")
      }

      setIsDialogOpen(false)
      setEditingVehicle(null)
      setFormData({
        tenantid: tenantId,
        marca: "",
        modelo: "",
        ano: new Date().getFullYear(),
        preco: 0,
        cor: "",
        combustivel: "",
        cambio: "",
        km: 0,
        descricao: "",
        imagens: [],
      })
      fetchVehicles()
    } catch (err: any) {
      console.error("Erro ao salvar veículo:", err)
      setError(err.message)
    }
  }

  const handleEdit = (vehicle: Vehicle) => {
    if (isBlocked) {
      setError("Sua conta está desativada. Não é possível realizar alterações.")
      return
    }

    setEditingVehicle(vehicle)
    setFormData({
      tenantid: vehicle.tenantid,
      marca: vehicle.marca,
      modelo: vehicle.modelo,
      ano: vehicle.ano,
      preco: vehicle.preco,
      cor: vehicle.cor || "",
      combustivel: vehicle.combustivel || "",
      cambio: vehicle.cambio || "",
      km: vehicle.km || 0,
      descricao: vehicle.descricao || "",
      imagens: vehicle.imagens || [],
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (isBlocked) {
      setError("Sua conta está desativada. Não é possível realizar alterações.")
      return
    }

    if (confirm("Tem certeza que deseja excluir este veículo?")) {
      try {
        const response = await fetch(`/api/vehicles?id=${id}`, {
          method: "DELETE",
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error)
        }

        fetchVehicles()
      } catch (err) {
        console.error("Erro ao excluir veículo:", err)
        setError("Erro ao excluir veículo")
      }
    }
  }

  const openNewVehicleDialog = () => {
    if (isBlocked) {
      setError("Sua conta está desativada. Não é possível realizar alterações.")
      return
    }

    setEditingVehicle(null)
    setFormData({
      tenantid: tenantId,
      marca: "",
      modelo: "",
      ano: new Date().getFullYear(),
      preco: 0,
      cor: "",
      combustivel: "",
      cambio: "",
      km: 0,
      descricao: "",
      imagens: [],
    })
    setIsDialogOpen(true)
  }

  const addImageField = () => {
    setFormData({
      ...formData,
      imagens: [...formData.imagens, ""],
    })
  }

  const removeImageField = (index: number) => {
    const newImages = formData.imagens.filter((_, i) => i !== index)
    setFormData({
      ...formData,
      imagens: newImages,
    })
  }

  const updateImageField = (index: number, value: string) => {
    const newImages = [...formData.imagens]
    newImages[index] = value
    setFormData({
      ...formData,
      imagens: newImages,
    })
  }

  const uniqueBrands = Array.from(new Set(vehicles.map((v) => v.marca))).sort()

  // Helper function to format currency safely
  const formatCurrency = (value?: number | null) => {
    if (value === null || value === undefined) {
      return "R$ 0,00"
    }
    const numValue = Number(value)
    if (isNaN(numValue) || numValue === 0) {
      return "R$ 0,00"
    }
    return `R$ ${numValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  // Helper function to display fuel type
  const displayFuelType = (fuel?: string | null) => {
    if (!fuel || fuel.trim() === "" || fuel === "null") {
      return "Não informado"
    }
    return fuel
  }

  // Paginação
  const indexOfLastVehicle = currentPage * vehiclesPerPage
  const indexOfFirstVehicle = indexOfLastVehicle - vehiclesPerPage
  const currentVehicles = filteredVehicles.slice(indexOfFirstVehicle, indexOfLastVehicle)
  const totalPages = Math.ceil(filteredVehicles.length / vehiclesPerPage)

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Carregando veículos...</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Meus Veículos</CardTitle>
            <CardDescription>Gerencie seu estoque de veículos</CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNewVehicleDialog} disabled={isBlocked}>
                <Plus className="w-4 h-4 mr-2" />
                Novo Veículo
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingVehicle ? "Editar Veículo" : "Novo Veículo"}</DialogTitle>
                <DialogDescription>
                  {editingVehicle ? "Edite as informações do veículo" : "Adicione um novo veículo ao seu estoque"}
                </DialogDescription>
              </DialogHeader>
              <div className="max-h-[70vh] overflow-y-auto">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="marca">Marca</Label>
                      <Input
                        id="marca"
                        value={formData.marca}
                        onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
                        required
                        disabled={isBlocked}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="modelo">Modelo</Label>
                      <Input
                        id="modelo"
                        value={formData.modelo}
                        onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                        required
                        disabled={isBlocked}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="ano">Ano</Label>
                      <Input
                        id="ano"
                        type="number"
                        value={formData.ano}
                        onChange={(e) => setFormData({ ...formData, ano: Number.parseInt(e.target.value) })}
                        required
                        disabled={isBlocked}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="preco">Preço</Label>
                      <Input
                        id="preco"
                        type="number"
                        step="0.01"
                        value={formData.preco}
                        onChange={(e) => setFormData({ ...formData, preco: Number.parseFloat(e.target.value) })}
                        required
                        disabled={isBlocked}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="km">Quilometragem</Label>
                      <Input
                        id="km"
                        type="number"
                        value={formData.km}
                        onChange={(e) => setFormData({ ...formData, km: Number.parseInt(e.target.value) })}
                        disabled={isBlocked}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cor">Cor</Label>
                      <Input
                        id="cor"
                        value={formData.cor}
                        onChange={(e) => setFormData({ ...formData, cor: e.target.value })}
                        disabled={isBlocked}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="combustivel">Combustível</Label>
                      <Select
                        value={formData.combustivel}
                        onValueChange={(value) => setFormData({ ...formData, combustivel: value })}
                        disabled={isBlocked}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Gasolina">Gasolina</SelectItem>
                          <SelectItem value="Etanol">Etanol</SelectItem>
                          <SelectItem value="Flex">Flex</SelectItem>
                          <SelectItem value="Diesel">Diesel</SelectItem>
                          <SelectItem value="GNV">GNV</SelectItem>
                          <SelectItem value="Híbrido">Híbrido</SelectItem>
                          <SelectItem value="Elétrico">Elétrico</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cambio">Câmbio</Label>
                      <Select
                        value={formData.cambio}
                        onValueChange={(value) => setFormData({ ...formData, cambio: value })}
                        disabled={isBlocked}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Manual">Manual</SelectItem>
                          <SelectItem value="Automático">Automático</SelectItem>
                          <SelectItem value="CVT">CVT</SelectItem>
                          <SelectItem value="Automatizado">Automatizado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Seção de Imagens */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <Label className="text-base font-medium">Imagens do Veículo</Label>
                      <Button type="button" variant="outline" size="sm" onClick={addImageField} disabled={isBlocked}>
                        <Plus className="w-4 h-4 mr-2" />
                        Adicionar Imagem
                      </Button>
                    </div>

                    {formData.imagens.length > 0 && (
                      <div className="space-y-2">
                        {formData.imagens.map((image, index) => (
                          <div key={index} className="flex gap-2 items-center">
                            <div className="flex-1">
                              <Input
                                placeholder={`URL da imagem ${index + 1}`}
                                value={image}
                                onChange={(e) => updateImageField(index, e.target.value)}
                                disabled={isBlocked}
                              />
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => removeImageField(index)}
                              className="text-red-600 hover:text-red-700"
                              disabled={isBlocked}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Preview das Imagens */}
                    {formData.imagens.some((img) => img.trim() !== "") && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Preview das Imagens</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {formData.imagens
                            .filter((img) => img.trim() !== "")
                            .map((image, index) => (
                              <div key={index} className="relative">
                                <img
                                  src={image || "/placeholder.svg"}
                                  alt={`Preview ${index + 1}`}
                                  className="w-full h-24 object-cover rounded border"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement
                                    target.src = "/placeholder.svg?height=96&width=128&text=Erro+ao+carregar"
                                  }}
                                />
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="descricao">Descrição</Label>
                    <Textarea
                      id="descricao"
                      value={formData.descricao}
                      onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                      rows={3}
                      disabled={isBlocked}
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
                    <Button type="submit" disabled={isBlocked}>
                      {editingVehicle ? "Salvar" : "Criar"}
                    </Button>
                  </div>
                </form>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Seção de Filtros */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <Input
              placeholder="Pesquisar por marca, modelo ou cor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
          </div>
          <div className="flex gap-2">
            <Select value={brandFilter} onValueChange={setBrandFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Marca" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as marcas</SelectItem>
                {uniqueBrands.map((brand) => (
                  <SelectItem key={brand} value={brand}>
                    {brand}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm("")
                setBrandFilter("all")
                setStatusFilter("all")
              }}
            >
              Limpar
            </Button>
          </div>
        </div>

        <div className="flex justify-between items-center mb-4">
          <p className="text-sm text-muted-foreground">
            Mostrando {currentVehicles.length} de {filteredVehicles.length} veículos
          </p>
          {totalPages > 1 && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                Anterior
              </Button>
              <span className="flex items-center px-3 text-sm">
                Página {currentPage} de {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                Próxima
              </Button>
            </div>
          )}
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Imagem</TableHead>
              <TableHead>Marca/Modelo</TableHead>
              <TableHead>Ano</TableHead>
              <TableHead>Preço</TableHead>
              <TableHead>Cor</TableHead>
              <TableHead>Combustível</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentVehicles.length > 0 ? (
              currentVehicles.map((vehicle) => (
                <TableRow key={vehicle.id}>
                  <TableCell>
                    {vehicle.imagens && vehicle.imagens.length > 0 ? (
                      <img
                        src={vehicle.imagens[0] || "/placeholder.svg"}
                        alt={`${vehicle.marca} ${vehicle.modelo}`}
                        className="w-16 h-12 object-cover rounded"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement
                          target.src = "/placeholder.svg?height=48&width=64&text=Sem+imagem"
                        }}
                      />
                    ) : (
                      <div className="w-16 h-12 bg-gray-200 rounded flex items-center justify-center">
                        <ImageIcon className="w-6 h-6 text-gray-400" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">
                    {vehicle.marca} {vehicle.modelo}
                  </TableCell>
                  <TableCell>{vehicle.ano}</TableCell>
                  <TableCell className="font-medium text-green-600">{formatCurrency(vehicle.preco)}</TableCell>
                  <TableCell>{vehicle.cor || "Não informado"}</TableCell>
                  <TableCell>{displayFuelType(vehicle.combustivel)}</TableCell>
                  <TableCell>
                    <Badge variant={vehicle.ativo ? "default" : "secondary"}>
                      {vehicle.ativo ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(vehicle)} disabled={isBlocked}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(vehicle.id)} disabled={isBlocked}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  <div className="text-gray-500">
                    <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Nenhum veículo encontrado</p>
                    <p className="text-sm">Adicione seu primeiro veículo clicando no botão "Novo Veículo"</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
