"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Edit, Trash2, Search, X, ChevronDown, AlertTriangle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Vehicle {
  id: string
  tenantid: string
  tipo?: string
  marca?: string
  modelo?: string
  portas?: number
  cor?: string
  combustivel?: string
  ano?: number
  cambio?: string
  km?: number
  preco?: number
  valor?: number
  imagens?: string[]
  ativo?: boolean
  createdat?: string
}

interface TenantConfig {
  tenantid: string
  tenantname: string
  active: boolean
}

const ITEMS_PER_PAGE = 50

export default function VehiclesManagement() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [tenants, setTenants] = useState<TenantConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [formData, setFormData] = useState({
    id: "",
    tenantid: "",
    tipo: "",
    marca: "",
    modelo: "",
    portas: 0,
    cor: "",
    combustivel: "",
    ano: new Date().getFullYear(),
    cambio: "",
    km: 0,
    preco: 0,
    imagens: [] as string[],
  })
  const [error, setError] = useState("")

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedTenant, setSelectedTenant] = useState("all")
  const [selectedMarca, setSelectedMarca] = useState("all")

  // Pagination states
  const [displayedCount, setDisplayedCount] = useState(ITEMS_PER_PAGE)
  const [loadingMore, setLoadingMore] = useState(false)

  const supabase = createClientComponentClient()

  useEffect(() => {
    fetchVehicles()
    fetchTenants()
  }, [])

  // Reset displayed count when filters change
  useEffect(() => {
    setDisplayedCount(ITEMS_PER_PAGE)
  }, [searchTerm, selectedTenant, selectedMarca])

  const fetchVehicles = async () => {
    try {
      const response = await fetch("/api/vehicles")
      const data = await response.json()
      console.log("🚗 Dados recebidos do backend:", data?.slice(0, 2))

      // Log detalhado dos primeiros veículos
      if (data && data.length > 0) {
        console.log("🔍 Análise detalhada dos primeiros veículos:")
        data.slice(0, 3).forEach((vehicle: Vehicle, index: number) => {
          console.log(`Veículo ${index + 1}:`, {
            id: vehicle.id,
            valor: vehicle.valor,
            preco: vehicle.preco,
            valor_tipo: typeof vehicle.valor,
            preco_tipo: typeof vehicle.preco,
            valor_eh_zero: vehicle.valor === 0,
            valor_eh_null: vehicle.valor === null,
            combustivel: vehicle.combustivel,
            marca: vehicle.marca,
            modelo: vehicle.modelo,
          })
        })
      }

      setVehicles(data || [])
    } catch (err) {
      console.error("Erro ao buscar veículos:", err)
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

  // Get unique brands for filter
  const uniqueBrands = useMemo(() => {
    const brands = vehicles
      .map((vehicle) => vehicle.marca)
      .filter(Boolean)
      .filter((brand, index, self) => self.indexOf(brand) === index)
      .sort()
    return brands
  }, [vehicles])

  // Filter vehicles based on search and filters
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((vehicle) => {
      const matchesSearch =
        searchTerm === "" ||
        vehicle.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vehicle.marca?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vehicle.modelo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vehicle.cor?.toLowerCase().includes(searchTerm.toLowerCase())

      const matchesTenant = selectedTenant === "" || selectedTenant === "all" || vehicle.tenantid === selectedTenant
      const matchesMarca = selectedMarca === "" || selectedMarca === "all" || vehicle.marca === selectedMarca

      return matchesSearch && matchesTenant && matchesMarca
    })
  }, [vehicles, searchTerm, selectedTenant, selectedMarca])

  // Get displayed vehicles (with pagination)
  const displayedVehicles = useMemo(() => {
    return filteredVehicles.slice(0, displayedCount)
  }, [filteredVehicles, displayedCount])

  const hasMoreVehicles = displayedCount < filteredVehicles.length

  const loadMoreVehicles = async () => {
    setLoadingMore(true)
    // Simulate loading delay for better UX
    await new Promise((resolve) => setTimeout(resolve, 300))
    setDisplayedCount((prev) => prev + ITEMS_PER_PAGE)
    setLoadingMore(false)
  }

  const clearFilters = () => {
    setSearchTerm("")
    setSelectedTenant("all")
    setSelectedMarca("all")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    try {
      const method = editingVehicle ? "PUT" : "POST"
      const response = await fetch("/api/vehicles", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error)
      }

      setIsDialogOpen(false)
      setEditingVehicle(null)
      resetForm()
      fetchVehicles()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const resetForm = () => {
    setFormData({
      id: "",
      tenantid: "",
      tipo: "",
      marca: "",
      modelo: "",
      portas: 0,
      cor: "",
      combustivel: "",
      ano: new Date().getFullYear(),
      cambio: "",
      km: 0,
      preco: 0,
      imagens: [],
    })
  }

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle)
    setFormData({
      id: vehicle.id,
      tenantid: vehicle.tenantid,
      tipo: vehicle.tipo || "",
      marca: vehicle.marca || "",
      modelo: vehicle.modelo || "",
      portas: vehicle.portas || 0,
      cor: vehicle.cor || "",
      combustivel: vehicle.combustivel || "",
      ano: vehicle.ano || new Date().getFullYear(),
      cambio: vehicle.cambio || "",
      km: vehicle.km || 0,
      preco: vehicle.preco || vehicle.valor || 0, // Usar preco ou valor
      imagens: vehicle.imagens || [],
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (confirm("Tem certeza que deseja excluir este veículo?")) {
      try {
        const response = await fetch(`/api/vehicles?id=${id}`, { method: "DELETE" })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error)
        }

        fetchVehicles()
      } catch (err) {
        console.error("Erro ao excluir veículo:", err)
      }
    }
  }

  const openNewVehicleDialog = () => {
    setEditingVehicle(null)
    resetForm()
    setIsDialogOpen(true)
  }

  const getTenantName = (tenantid: string) => {
    const tenant = tenants.find((t) => t.tenantid === tenantid)
    return tenant ? tenant.tenantname : tenantid
  }

  // Helper function to format currency
  const formatCurrency = (vehicle: Vehicle) => {
    // Usar valor ou preco (para compatibilidade)
    const value = vehicle.valor !== undefined ? vehicle.valor : vehicle.preco

    console.log("💰 Formatando valor:", {
      vehicle_id: vehicle.id,
      valor: vehicle.valor,
      preco: vehicle.preco,
      value_usado: value,
      tipo: typeof value,
      eh_numero: typeof value === "number",
      eh_zero: value === 0,
      eh_null: value === null,
      eh_undefined: value === undefined,
    })

    // Se o valor é null ou undefined
    if (value === null || value === undefined) {
      console.log("💰 Valor nulo/undefined, retornando 'Preço não informado'")
      return "Preço não informado"
    }

    // Converter para número se necessário
    let numValue: number
    if (typeof value === "number") {
      numValue = value
    } else {
      numValue = Number.parseFloat(String(value))
    }

    // Se não é um número válido
    if (isNaN(numValue)) {
      console.log("💰 Valor inválido (NaN), retornando 'Preço inválido'")
      return "Preço inválido"
    }

    // Se é zero, mostrar como "A consultar"
    if (numValue === 0) {
      console.log("💰 Valor é zero, retornando 'A consultar'")
      return "A consultar"
    }

    // Formatar o valor
    const formatted = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(numValue)

    console.log("💰 Valor formatado:", formatted)
    return formatted
  }

  // Helper function to display fuel type
  const displayFuelType = (fuel?: string | null) => {
    if (!fuel || fuel.trim() === "" || fuel === "null") {
      return "Não informado"
    }
    return fuel
  }

  // Helper function to format number safely
  const formatNumber = (value?: number | null) => {
    if (value === null || value === undefined || isNaN(Number(value))) {
      return "0"
    }
    return Number(value).toLocaleString("pt-BR")
  }

  // Count vehicles with missing prices
  const vehiclesWithoutPrice = vehicles.filter((v) => {
    const value = v.valor !== undefined ? v.valor : v.preco
    return value === null || value === undefined || value === 0
  }).length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-2"></div>
          <p>Carregando veículos...</p>
        </div>
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Gerenciamento de Veículos</CardTitle>
            <CardDescription>
              Gerencie todos os veículos do sistema
              {filteredVehicles.length !== vehicles.length && (
                <span>
                  {" "}
                  (mostrando {displayedVehicles.length} de {filteredVehicles.length} filtrados de {vehicles.length}{" "}
                  total)
                </span>
              )}
              {filteredVehicles.length === vehicles.length && (
                <span>
                  {" "}
                  (mostrando {displayedVehicles.length} de {vehicles.length} veículos)
                </span>
              )}
            </CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNewVehicleDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Novo Veículo
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingVehicle ? "Editar Veículo" : "Novo Veículo"}</DialogTitle>
                <DialogDescription>
                  {editingVehicle ? "Edite as informações do veículo" : "Adicione um novo veículo ao sistema"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="id">ID do Veículo</Label>
                    <Input
                      id="id"
                      value={formData.id}
                      onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                      required
                      disabled={!!editingVehicle}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tenantid">Lojista</Label>
                    <Select
                      value={formData.tenantid}
                      onValueChange={(value) => setFormData({ ...formData, tenantid: value })}
                      disabled={!!editingVehicle}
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
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tipo">Tipo</Label>
                    <Input
                      id="tipo"
                      value={formData.tipo}
                      onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="marca">Marca</Label>
                    <Input
                      id="marca"
                      value={formData.marca}
                      onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="modelo">Modelo</Label>
                    <Input
                      id="modelo"
                      value={formData.modelo}
                      onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="portas">Portas</Label>
                    <Input
                      id="portas"
                      type="number"
                      value={formData.portas}
                      onChange={(e) => setFormData({ ...formData, portas: Number.parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cor">Cor</Label>
                    <Input
                      id="cor"
                      value={formData.cor}
                      onChange={(e) => setFormData({ ...formData, cor: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="combustivel">Combustível</Label>
                    <Input
                      id="combustivel"
                      value={formData.combustivel}
                      onChange={(e) => setFormData({ ...formData, combustivel: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ano">Ano</Label>
                    <Input
                      id="ano"
                      type="number"
                      value={formData.ano}
                      onChange={(e) =>
                        setFormData({ ...formData, ano: Number.parseInt(e.target.value) || new Date().getFullYear() })
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="cambio">Câmbio</Label>
                    <Input
                      id="cambio"
                      value={formData.cambio}
                      onChange={(e) => setFormData({ ...formData, cambio: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="km">Quilometragem</Label>
                    <Input
                      id="km"
                      type="number"
                      value={formData.km}
                      onChange={(e) => setFormData({ ...formData, km: Number.parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="preco">Preço (R$)</Label>
                    <Input
                      id="preco"
                      type="number"
                      step="0.01"
                      value={formData.preco}
                      onChange={(e) => setFormData({ ...formData, preco: Number.parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="space-y-4">
                  <Label>Imagens do Veículo</Label>
                  <div className="space-y-2">
                    {formData.imagens.map((imagem, index) => (
                      <div key={index} className="flex items-center gap-2 p-2 border rounded">
                        <Input
                          value={imagem}
                          onChange={(e) => {
                            const newImagens = [...formData.imagens]
                            newImagens[index] = e.target.value
                            setFormData({ ...formData, imagens: newImagens })
                          }}
                          placeholder="URL da imagem"
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const newImagens = formData.imagens.filter((_, i) => i !== index)
                            setFormData({ ...formData, imagens: newImagens })
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setFormData({ ...formData, imagens: [...formData.imagens, ""] })
                      }}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Imagem
                    </Button>
                  </div>
                  {formData.imagens.length > 0 && (
                    <div className="text-sm text-gray-500">
                      <p>Preview das imagens:</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                        {formData.imagens
                          .filter((img) => img.trim())
                          .map((imagem, index) => (
                            <div key={index} className="relative">
                              <img
                                src={imagem || "/placeholder.svg"}
                                alt={`Preview ${index + 1}`}
                                className="w-full h-20 object-cover rounded border"
                                onError={(e) => {
                                  e.currentTarget.src = "/placeholder.svg?height=80&width=120&text=Erro+ao+carregar"
                                }}
                              />
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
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
                  <Button type="submit">{editingVehicle ? "Salvar" : "Criar"}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {/* Alert for vehicles without price */}
        {vehiclesWithoutPrice > 0 && (
          <Alert className="mb-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Atenção:</strong> {vehiclesWithoutPrice} veículos não possuem valor informado no banco de dados.
              Execute o script de correção para resolver este problema.
            </AlertDescription>
          </Alert>
        )}

        {/* Search and Filter Section */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Pesquisar por ID, marca, modelo ou cor..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={selectedTenant} onValueChange={setSelectedTenant}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filtrar por lojista" />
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
              <Select value={selectedMarca} onValueChange={setSelectedMarca}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filtrar por marca" />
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
              {(searchTerm ||
                (selectedTenant && selectedTenant !== "all") ||
                (selectedMarca && selectedMarca !== "all")) && (
                <Button variant="outline" onClick={clearFilters} size="sm">
                  <X className="w-4 h-4 mr-1" />
                  Limpar
                </Button>
              )}
            </div>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Lojista</TableHead>
              <TableHead>Marca/Modelo</TableHead>
              <TableHead>Ano</TableHead>
              <TableHead>Cor</TableHead>
              <TableHead>KM</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Combustível</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedVehicles.map((vehicle) => {
              const value = vehicle.valor !== undefined ? vehicle.valor : vehicle.preco
              return (
                <TableRow key={vehicle.id}>
                  <TableCell className="font-medium">{vehicle.id}</TableCell>
                  <TableCell>{getTenantName(vehicle.tenantid)}</TableCell>
                  <TableCell>
                    {vehicle.marca} {vehicle.modelo}
                  </TableCell>
                  <TableCell>{vehicle.ano}</TableCell>
                  <TableCell>{vehicle.cor}</TableCell>
                  <TableCell>{formatNumber(vehicle.km)} km</TableCell>
                  <TableCell
                    className={`font-medium ${
                      value === null || value === undefined || value === 0 ? "text-orange-600" : "text-green-600"
                    }`}
                  >
                    {formatCurrency(vehicle)}
                  </TableCell>
                  <TableCell>{displayFuelType(vehicle.combustivel)}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(vehicle)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(vehicle.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>

        {/* Load More Button */}
        {hasMoreVehicles && (
          <div className="flex justify-center mt-6">
            <Button
              variant="outline"
              onClick={loadMoreVehicles}
              disabled={loadingMore}
              className="min-w-[200px] bg-transparent"
            >
              {loadingMore ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900 mr-2"></div>
                  Carregando...
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 mr-2" />
                  Carregar mais {Math.min(ITEMS_PER_PAGE, filteredVehicles.length - displayedCount)} veículos
                </>
              )}
            </Button>
          </div>
        )}

        {/* No results message */}
        {filteredVehicles.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p>Nenhum veículo encontrado com os filtros aplicados.</p>
          </div>
        )}

        {/* End of results message */}
        {!hasMoreVehicles && filteredVehicles.length > ITEMS_PER_PAGE && (
          <div className="text-center mt-6 text-gray-500">
            <p>Todos os veículos foram carregados ({filteredVehicles.length} total)</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
