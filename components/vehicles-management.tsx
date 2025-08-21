"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Car,
  Plus,
  Edit,
  Trash2,
  Eye,
  Save,
  X,
  AlertCircle,
  RefreshCw,
  DollarSign,
  Calendar,
  Gauge,
  Fuel,
  ImageIcon,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface Vehicle {
  id: string
  tenantid: string
  marca: string
  modelo: string
  ano: number
  valor?: number | null
  preco?: number | null
  cor: string
  combustivel: string
  cambio: string
  km: number
  descricao: string
  imagens: string[]
  ativo: boolean
  createdat: string
  updatedat: string
}

interface VehiclesManagementProps {
  tenantId?: string
  isAdmin?: boolean
}

export default function VehiclesManagement({ tenantId, isAdmin = false }: VehiclesManagementProps) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showViewDialog, setShowViewDialog] = useState(false)
  const [viewingVehicle, setViewingVehicle] = useState<Vehicle | null>(null)

  const [newVehicle, setNewVehicle] = useState<Partial<Vehicle>>({
    marca: "",
    modelo: "",
    ano: new Date().getFullYear(),
    valor: 0,
    cor: "",
    combustivel: "FLEX",
    cambio: "Manual",
    km: 0,
    descricao: "",
    imagens: [],
    ativo: true,
  })

  useEffect(() => {
    loadVehicles()
  }, [tenantId])

  const loadVehicles = async () => {
    try {
      setLoading(true)
      console.log("🚗 Carregando veículos para tenant:", tenantId)

      const url = tenantId ? `/api/vehicles?tenant_id=${tenantId}` : "/api/vehicles"
      const response = await fetch(url)

      if (response.ok) {
        const data = await response.json()
        console.log("🚗 Dados recebidos da API:", data?.slice(0, 1))
        console.log("🚗 Total de veículos recebidos:", data?.length)

        // Debug detalhado dos valores
        data?.forEach((vehicle: Vehicle, index: number) => {
          if (index < 3) {
            // Log apenas os primeiros 3 para não poluir
            console.log(`🔧 Veículo ${vehicle.id}:`)
            console.log(`  - valor:`, vehicle.valor, typeof vehicle.valor)
            console.log(`  - preco:`, vehicle.preco, typeof vehicle.preco)
            console.log(`  - marca/modelo:`, vehicle.marca, vehicle.modelo)
          }
        })

        setVehicles(data || [])
      } else {
        console.error("Erro ao carregar veículos:", response.status)
        toast({
          title: "Erro",
          description: "Erro ao carregar veículos",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Erro ao carregar veículos:", error)
      toast({
        title: "Erro",
        description: "Erro ao carregar veículos",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (value: number | null | undefined): string => {
    console.log("💰 Formatando valor:", value, typeof value)

    // Verificar se é null ou undefined
    if (value === null || value === undefined) {
      console.log("💰 Valor null/undefined -> 'Preço não informado'")
      return "Preço não informado"
    }

    // Verificar se é zero
    if (value === 0) {
      console.log("💰 Valor zero -> 'A consultar'")
      return "A consultar"
    }

    // Verificar se é um número válido
    const numValue = Number(value)
    if (isNaN(numValue)) {
      console.log("💰 Valor NaN -> 'Valor inválido'")
      return "Valor inválido"
    }

    try {
      const formatted = new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(numValue)

      console.log("💰 Valor formatado:", formatted)
      return formatted
    } catch (error) {
      console.error("💰 Erro na formatação:", error)
      return "Erro na formatação"
    }
  }

  const getDisplayValue = (vehicle: Vehicle): number | null => {
    // Priorizar 'valor' sobre 'preco' para compatibilidade
    const displayValue = vehicle.valor !== undefined ? vehicle.valor : vehicle.preco
    console.log(`🔧 getDisplayValue para ${vehicle.id}:`, {
      valor: vehicle.valor,
      preco: vehicle.preco,
      displayValue: displayValue,
    })
    return displayValue || null
  }

  const displayFuelType = (fuel: string): string => {
    const fuelMap: { [key: string]: string } = {
      FLEX: "Flex",
      GASOLINA: "Gasolina",
      ETANOL: "Etanol",
      DIESEL: "Diesel",
      GNV: "GNV",
      ELETRICO: "Elétrico",
      HIBRIDO: "Híbrido",
    }
    return fuelMap[fuel?.toUpperCase()] || fuel || "Não informado"
  }

  const saveVehicle = async (vehicleData: Partial<Vehicle>, isEdit = false) => {
    try {
      setSaving(true)
      console.log("🚗 Salvando veículo:", vehicleData)

      const dataToSend = {
        ...vehicleData,
        tenantid: tenantId,
        valor: vehicleData.valor ? Number(vehicleData.valor) : null,
      }

      const url = "/api/vehicles"
      const method = isEdit ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataToSend),
      })

      if (response.ok) {
        toast({
          title: "Sucesso",
          description: `Veículo ${isEdit ? "atualizado" : "criado"} com sucesso!`,
        })
        await loadVehicles()
        setShowAddDialog(false)
        setShowEditDialog(false)
        setEditingVehicle(null)
        setNewVehicle({
          marca: "",
          modelo: "",
          ano: new Date().getFullYear(),
          valor: 0,
          cor: "",
          combustivel: "FLEX",
          cambio: "Manual",
          km: 0,
          descricao: "",
          imagens: [],
          ativo: true,
        })
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || "Erro ao salvar veículo")
      }
    } catch (error) {
      console.error("Erro ao salvar veículo:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar veículo",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const deleteVehicle = async (id: string) => {
    try {
      setSaving(true)
      const response = await fetch(`/api/vehicles?id=${id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast({
          title: "Sucesso",
          description: "Veículo excluído com sucesso!",
        })
        await loadVehicles()
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || "Erro ao excluir veículo")
      }
    } catch (error) {
      console.error("Erro ao excluir veículo:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao excluir veículo",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle)
    setShowEditDialog(true)
  }

  const handleView = (vehicle: Vehicle) => {
    setViewingVehicle(vehicle)
    setShowViewDialog(true)
  }

  const handleImageAdd = (vehicleData: Partial<Vehicle>, imageUrl: string) => {
    const currentImages = vehicleData.imagens || []
    return {
      ...vehicleData,
      imagens: [...currentImages, imageUrl],
    }
  }

  const handleImageRemove = (vehicleData: Partial<Vehicle>, index: number) => {
    const currentImages = vehicleData.imagens || []
    return {
      ...vehicleData,
      imagens: currentImages.filter((_, i) => i !== index),
    }
  }

  // Estatísticas dos preços
  const vehiclesWithPrice = vehicles.filter((v) => {
    const value = getDisplayValue(v)
    return value !== null && value !== undefined && value > 0
  })

  const vehiclesWithoutPrice = vehicles.filter((v) => {
    const value = getDisplayValue(v)
    return value === null || value === undefined || value === 0
  })

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
            <p>Carregando veículos...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Car className="w-5 h-5" />
              Gerenciamento de Veículos
              {tenantId && <Badge variant="outline">Tenant: {tenantId}</Badge>}
            </div>
            <Button onClick={() => setShowAddDialog(true)} size="sm">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Veículo
            </Button>
          </CardTitle>
          <CardDescription>
            Gerencie o estoque de veículos {tenantId ? "do tenant" : "de todos os tenants"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Estatísticas de preços */}
          {vehiclesWithoutPrice.length > 0 && (
            <Alert className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Atenção:</strong> {vehiclesWithoutPrice.length} veículo(s) sem preço informado.
                {vehiclesWithPrice.length > 0 && ` ${vehiclesWithPrice.length} veículo(s) com preço válido.`}
              </AlertDescription>
            </Alert>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Veículo</TableHead>
                  <TableHead>Ano</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>KM</TableHead>
                  <TableHead>Combustível</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Car className="w-8 h-8 text-gray-400" />
                        <p className="text-gray-500">Nenhum veículo encontrado</p>
                        <Button onClick={() => setShowAddDialog(true)} variant="outline" size="sm">
                          <Plus className="w-4 h-4 mr-2" />
                          Adicionar primeiro veículo
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  vehicles.map((vehicle) => {
                    const displayValue = getDisplayValue(vehicle)
                    const hasValidPrice = displayValue !== null && displayValue !== undefined && displayValue > 0

                    return (
                      <TableRow key={vehicle.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {vehicle.marca} {vehicle.modelo}
                            </div>
                            <div className="text-sm text-gray-500">{vehicle.cor}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {vehicle.ano}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div
                            className={`flex items-center gap-1 ${hasValidPrice ? "text-green-600" : "text-orange-600"}`}
                          >
                            <DollarSign className="w-3 h-3" />
                            <span className="font-medium">{formatCurrency(displayValue)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Gauge className="w-3 h-3" />
                            {vehicle.km?.toLocaleString() || 0} km
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Fuel className="w-3 h-3" />
                            {displayFuelType(vehicle.combustivel)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={vehicle.ativo ? "default" : "secondary"}>
                            {vehicle.ativo ? "Ativo" : "Inativo"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm" onClick={() => handleView(vehicle)}>
                              <Eye className="w-3 h-3" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(vehicle)}>
                              <Edit className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteVehicle(vehicle.id)}
                              disabled={saving}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialog para adicionar veículo */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Adicionar Novo Veículo</DialogTitle>
            <DialogDescription>Preencha as informações do veículo</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="marca">Marca *</Label>
                <Input
                  id="marca"
                  value={newVehicle.marca}
                  onChange={(e) => setNewVehicle({ ...newVehicle, marca: e.target.value.toUpperCase() })}
                  placeholder="Ex: HONDA"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="modelo">Modelo *</Label>
                <Input
                  id="modelo"
                  value={newVehicle.modelo}
                  onChange={(e) => setNewVehicle({ ...newVehicle, modelo: e.target.value.toUpperCase() })}
                  placeholder="Ex: CIVIC"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ano">Ano *</Label>
                <Input
                  id="ano"
                  type="number"
                  value={newVehicle.ano}
                  onChange={(e) => setNewVehicle({ ...newVehicle, ano: Number.parseInt(e.target.value) })}
                  min="1990"
                  max={new Date().getFullYear() + 1}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="valor">Valor (R$)</Label>
                <Input
                  id="valor"
                  type="number"
                  value={newVehicle.valor || ""}
                  onChange={(e) =>
                    setNewVehicle({ ...newVehicle, valor: e.target.value ? Number.parseFloat(e.target.value) : null })
                  }
                  placeholder="0"
                  min="0"
                  step="1000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="km">Quilometragem</Label>
                <Input
                  id="km"
                  type="number"
                  value={newVehicle.km}
                  onChange={(e) => setNewVehicle({ ...newVehicle, km: Number.parseInt(e.target.value) || 0 })}
                  placeholder="0"
                  min="0"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cor">Cor</Label>
                <Input
                  id="cor"
                  value={newVehicle.cor}
                  onChange={(e) => setNewVehicle({ ...newVehicle, cor: e.target.value.toUpperCase() })}
                  placeholder="Ex: BRANCO"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="combustivel">Combustível</Label>
                <select
                  id="combustivel"
                  value={newVehicle.combustivel}
                  onChange={(e) => setNewVehicle({ ...newVehicle, combustivel: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="FLEX">Flex</option>
                  <option value="GASOLINA">Gasolina</option>
                  <option value="ETANOL">Etanol</option>
                  <option value="DIESEL">Diesel</option>
                  <option value="GNV">GNV</option>
                  <option value="ELETRICO">Elétrico</option>
                  <option value="HIBRIDO">Híbrido</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cambio">Câmbio</Label>
                <select
                  id="cambio"
                  value={newVehicle.cambio}
                  onChange={(e) => setNewVehicle({ ...newVehicle, cambio: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="Manual">Manual</option>
                  <option value="Automático">Automático</option>
                  <option value="CVT">CVT</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea
                id="descricao"
                value={newVehicle.descricao}
                onChange={(e) => setNewVehicle({ ...newVehicle, descricao: e.target.value })}
                placeholder="Descrição adicional do veículo..."
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                <X className="w-4 h-4 mr-2" />
                Cancelar
              </Button>
              <Button onClick={() => saveVehicle(newVehicle)} disabled={saving}>
                {saving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Salvar Veículo
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog para editar veículo */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Veículo</DialogTitle>
            <DialogDescription>Atualize as informações do veículo</DialogDescription>
          </DialogHeader>
          {editingVehicle && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-marca">Marca *</Label>
                  <Input
                    id="edit-marca"
                    value={editingVehicle.marca}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, marca: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-modelo">Modelo *</Label>
                  <Input
                    id="edit-modelo"
                    value={editingVehicle.modelo}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, modelo: e.target.value.toUpperCase() })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-ano">Ano *</Label>
                  <Input
                    id="edit-ano"
                    type="number"
                    value={editingVehicle.ano}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, ano: Number.parseInt(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-valor">Valor (R$)</Label>
                  <Input
                    id="edit-valor"
                    type="number"
                    value={getDisplayValue(editingVehicle) || ""}
                    onChange={(e) =>
                      setEditingVehicle({
                        ...editingVehicle,
                        valor: e.target.value ? Number.parseFloat(e.target.value) : null,
                      })
                    }
                    placeholder="0"
                    min="0"
                    step="1000"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-km">Quilometragem</Label>
                  <Input
                    id="edit-km"
                    type="number"
                    value={editingVehicle.km}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, km: Number.parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                  <X className="w-4 h-4 mr-2" />
                  Cancelar
                </Button>
                <Button onClick={() => saveVehicle(editingVehicle, true)} disabled={saving}>
                  {saving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  Atualizar Veículo
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog para visualizar veículo */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes do Veículo</DialogTitle>
          </DialogHeader>
          {viewingVehicle && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Veículo</Label>
                  <p className="text-lg font-semibold">
                    {viewingVehicle.marca} {viewingVehicle.modelo}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Ano</Label>
                  <p className="text-lg">{viewingVehicle.ano}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Valor</Label>
                  <p className="text-lg font-semibold text-green-600">
                    {formatCurrency(getDisplayValue(viewingVehicle))}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Quilometragem</Label>
                  <p className="text-lg">{viewingVehicle.km?.toLocaleString()} km</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Cor</Label>
                  <p>{viewingVehicle.cor}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Combustível</Label>
                  <p>{displayFuelType(viewingVehicle.combustivel)}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Câmbio</Label>
                  <p>{viewingVehicle.cambio}</p>
                </div>
              </div>

              {viewingVehicle.descricao && (
                <div>
                  <Label className="text-sm font-medium text-gray-500">Descrição</Label>
                  <p className="mt-1">{viewingVehicle.descricao}</p>
                </div>
              )}

              {viewingVehicle.imagens && viewingVehicle.imagens.length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-gray-500">Imagens ({viewingVehicle.imagens.length})</Label>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {viewingVehicle.imagens.slice(0, 6).map((image, index) => (
                      <div key={index} className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                        <ImageIcon className="w-6 h-6 text-gray-400" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button variant="outline" onClick={() => setShowViewDialog(false)}>
                  Fechar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
