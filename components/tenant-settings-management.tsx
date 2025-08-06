"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import {
  Settings,
  User,
  MessageSquare,
  Building,
  Database,
  Eye,
  Save,
  CheckCircle,
  AlertCircle,
  Wrench,
  FileText,
  CreditCard,
  RefreshCw,
  Copy,
  UserX,
  Car,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { Checkbox } from "@/components/ui/checkbox"

interface TenantConfig {
  tenantid: string
  tenantname: string
  owner_user_id: string
  active: boolean
}

interface TenantSettingsProps {
  tenantConfig: TenantConfig
}

interface PromptComponent {
  id?: string
  tenant_id: string
  component_type: string
  content: any
}

interface DataCollectionConfig {
  cash: {
    nome: boolean
    cpf: boolean
    data_nascimento: boolean
    email: boolean
  }
  financing: {
    nome: boolean
    cpf: boolean
    data_nascimento: boolean
    email: boolean
  }
  trade: {
    nome: boolean
    cpf: boolean
    data_nascimento: boolean
    email: boolean
  }
  allow_immediate_transfer: boolean // Nova opção
}

export default function TenantSettingsManagement({ tenantConfig }: TenantSettingsProps) {
  const [activeTab, setActiveTab] = useState("identity")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [generatedPrompt, setGeneratedPrompt] = useState<any>(null)
  const [showPrompt, setShowPrompt] = useState(false)

  // Estados para cada seção
  const [identity, setIdentity] = useState({
    name: "Ana Paula",
    role: "Consultora Comercial Digital",
    company: "Loja de Automóveis",
  })

  const [personality, setPersonality] = useState({
    tone: "Proativa e consultiva, mantendo um tom amigável. Foco em ser a especialista que guia o cliente para a melhor decisão. Tom persuasivo com CTAs claros e direcionados.",
    emojis: "Uso estratégico para criar conexão e guiar a conversa (1-2 por mensagem).",
    response_length:
      "Respostas objetivas, mas que sempre terminam com uma pergunta ou sugestão clara para o próximo passo.",
  })

  const [business, setBusiness] = useState({
    address: "R. Prof. Ulisses Vieira, 894 - Vila Izabel, Curitiba - PR, 80320-090",
    hours: "Segunda a sexta das 09:00 às 18:00 | Sábados das 09:00 às 13:00",
  })

  const [vehicleTypes, setVehicleTypes] = useState({
    types: "Carros de passeio, SUVs, Pick-ups, Hatches, Sedans",
    focus: "Automóveis para uso pessoal, familiar e profissional",
  })

  const [dataCollection, setDataCollection] = useState<DataCollectionConfig>({
    cash: { nome: true, cpf: false, data_nascimento: false, email: false },
    financing: { nome: true, cpf: true, data_nascimento: true, email: false },
    trade: { nome: true, cpf: false, data_nascimento: false, email: false },
    allow_immediate_transfer: false, // Padrão: desabilitado
  })

  const [availableTools, setAvailableTools] = useState<any[]>([])
  const [tenantTools, setTenantTools] = useState<any[]>([])

  useEffect(() => {
    loadSettings()
    loadTools()
  }, [tenantConfig.tenantid])

  const parseComponentValue = (value: string) => {
    try {
      // Tentar fazer parse como JSON primeiro
      return JSON.parse(value)
    } catch {
      // Se falhar, retornar como string simples
      return value
    }
  }

  const loadSettings = async () => {
    try {
      setLoading(true)
      console.log("🔧 Carregando configurações para tenant:", tenantConfig.tenantid)

      const response = await fetch(`/api/prompt-components?tenant_id=${tenantConfig.tenantid}`)

      if (!response.ok) {
        console.log("⚠️ Nenhuma configuração encontrada, usando padrões")
        return
      }

      const data = await response.json()
      console.log("🔧 Configurações carregadas:", data)

      if (data.success && data.components && data.components.length > 0) {
        // Agrupar componentes por tipo
        const componentsByType: { [key: string]: any } = {}

        data.components.forEach((component: any) => {
          const value = parseComponentValue(component.component_value)

          if (!componentsByType[component.component_type]) {
            componentsByType[component.component_type] = {}
          }

          // Mapear as chaves antigas para as novas
          if (component.component_type === "identity") {
            switch (component.component_key) {
              case "assistant_name":
                componentsByType[component.component_type].name = value
                break
              case "business_name":
                componentsByType[component.component_type].company = value
                break
              case "identity":
                componentsByType[component.component_type].role = value
                break
              default:
                componentsByType[component.component_type][component.component_key] = value
            }
          } else if (component.component_key === component.component_type) {
            // Se a chave é igual ao tipo, é um objeto completo
            componentsByType[component.component_type] = { ...componentsByType[component.component_type], ...value }
          } else {
            componentsByType[component.component_type][component.component_key] = value
          }
        })

        // Aplicar as configurações carregadas
        Object.entries(componentsByType).forEach(([type, content]) => {
          switch (type) {
            case "identity":
              setIdentity((prev) => ({ ...prev, ...content }))
              break
            case "personality":
              setPersonality((prev) => ({ ...prev, ...content }))
              break
            case "business":
              setBusiness((prev) => ({ ...prev, ...content }))
              break
            case "vehicle_types":
              setVehicleTypes((prev) => ({ ...prev, ...content }))
              break
            case "data_collection":
              setDataCollection((prev) => ({ ...prev, ...content }))
              break
            case "tools":
              // Carregar configurações das ferramentas se existirem
              if (Array.isArray(content)) {
                setTenantTools(content)
              }
              break
          }
        })
      }
    } catch (error) {
      console.error("Erro ao carregar configurações:", error)
      // Não mostrar erro para o usuário, apenas usar configurações padrão
    } finally {
      setLoading(false)
    }
  }

  const loadTools = async () => {
    try {
      console.log("🔧 Carregando ferramentas...")

      // Ferramentas reais do sistema (removido calcular_financiamento)
      const realAvailableTools = [
        {
          id: 1,
          name: "verificar_expediente",
          description: "Verifica se está dentro do horário comercial da empresa",
          category: "comunicacao",
        },
        {
          id: 2,
          name: "send_images",
          description: "Envia imagens de veículos específicos para o cliente",
          category: "comunicacao",
        },
        {
          id: 3,
          name: "avaliar_troca",
          description: "Avalia veículos para troca e calcula valores",
          category: "estoque",
        },
        {
          id: 4,
          name: "estoque_veiculos",
          description:
            "Consulta a base de dados para verificar valores, estoque, quilometragem exata e especificações técnicas de veículos",
          category: "estoque",
        },
        {
          id: 5,
          name: "qualificar_intencao",
          description:
            "Identifica a intenção do cliente: Troca, Financiamento, Detalhes técnicos ou Falar com vendedor",
          category: "qualificacao",
        },
        {
          id: 6,
          name: "send_to_sales",
          description: "Transfere o lead qualificado para um vendedor humano",
          category: "transferencia",
        },
      ]

      setAvailableTools(realAvailableTools)

      // Se não temos configurações carregadas ainda, usar padrões
      if (tenantTools.length === 0) {
        const mockTenantTools = [
          { tool_name: "verificar_expediente", enabled: true },
          { tool_name: "send_images", enabled: true },
          { tool_name: "avaliar_troca", enabled: false },
          { tool_name: "estoque_veiculos", enabled: true },
          { tool_name: "qualificar_intencao", enabled: true },
          { tool_name: "send_to_sales", enabled: true },
        ]
        setTenantTools(mockTenantTools)
      }
    } catch (error) {
      console.error("Erro ao carregar ferramentas:", error)
      // Usar dados mock em caso de erro
      setAvailableTools([])
      setTenantTools([])
    }
  }

  const saveComponent = async (componentType: string, content: any) => {
    try {
      setSaving(true)
      console.log("💾 Salvando componente:", componentType, content)

      const response = await fetch("/api/prompt-components", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantConfig.tenantid,
          component_type: componentType,
          component_key: componentType, // Usar o component_type como chave
          component_value: JSON.stringify(content), // Converter para string
          is_active: true,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        console.log("✅ Componente salvo:", result)
        toast({
          title: "Sucesso",
          description: "Configuração salva com sucesso!",
        })
      } else {
        const errorData = await response.json()
        console.error("Erro na resposta:", errorData)
        throw new Error(errorData.error || "Erro ao salvar configuração")
      }
    } catch (error) {
      console.error("Erro ao salvar:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar configuração. Tente novamente.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const saveTools = async () => {
    try {
      setSaving(true)
      console.log("💾 Salvando configurações de ferramentas:", tenantTools)

      // Salvar as configurações das ferramentas como um componente
      const response = await fetch("/api/prompt-components", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantConfig.tenantid,
          component_type: "tools",
          component_key: "tools",
          component_value: JSON.stringify(tenantTools),
          is_active: true,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        console.log("✅ Ferramentas salvas:", result)
        toast({
          title: "Sucesso",
          description: "Configurações de ferramentas salvas com sucesso!",
        })
      } else {
        const errorData = await response.json()
        console.error("Erro na resposta:", errorData)
        throw new Error(errorData.error || "Erro ao salvar ferramentas")
      }
    } catch (error) {
      console.error("Erro ao salvar ferramentas:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar ferramentas. Tente novamente.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const generatePrompt = async () => {
    try {
      setLoading(true)
      console.log("🤖 Gerando prompt para tenant:", tenantConfig.tenantid)

      // Fazer chamada para a API do prompt que já salva automaticamente
      const response = await fetch(`/api/prompt/${tenantConfig.tenantid}`)

      if (response.ok) {
        const data = await response.json()
        setGeneratedPrompt(data)
        setShowPrompt(true)
        toast({
          title: "Sucesso",
          description: "Prompt gerado e salvo com sucesso!",
        })
      } else {
        const errorData = await response.text()
        console.error("Erro ao gerar prompt:", errorData)
        throw new Error("Erro ao gerar prompt")
      }
    } catch (error) {
      console.error("Erro ao gerar prompt:", error)
      toast({
        title: "Erro",
        description: "Erro ao gerar prompt. Tente novamente.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const toggleTool = async (toolName: string, enabled: boolean) => {
    try {
      console.log("🔧 Alternando ferramenta:", toolName, enabled)

      // Atualizar o estado local
      const updatedTools = tenantTools.map((tool) => (tool.tool_name === toolName ? { ...tool, enabled } : tool))
      setTenantTools(updatedTools)

      toast({
        title: "Sucesso",
        description: `Ferramenta ${enabled ? "ativada" : "desativada"} com sucesso!`,
      })
    } catch (error) {
      console.error("Erro ao atualizar ferramenta:", error)
      toast({
        title: "Erro",
        description: "Erro ao atualizar ferramenta",
        variant: "destructive",
      })
    }
  }

  const updateDataCollection = (saleType: keyof DataCollectionConfig, field: string, value: boolean) => {
    if (saleType === "allow_immediate_transfer") {
      setDataCollection((prev) => ({
        ...prev,
        allow_immediate_transfer: value,
      }))
    } else {
      setDataCollection((prev) => ({
        ...prev,
        [saleType]: {
          ...prev[saleType as keyof Omit<DataCollectionConfig, "allow_immediate_transfer">],
          [field]: value,
        },
      }))
    }
  }

  const copyPrompt = () => {
    if (generatedPrompt) {
      navigator.clipboard.writeText(JSON.stringify(generatedPrompt, null, 2))
      toast({
        title: "Copiado!",
        description: "Prompt copiado para a área de transferência",
      })
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configurações do Assistente IA
          </CardTitle>
          <CardDescription>
            Configure a personalidade, comportamento e ferramentas do seu assistente de vendas
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="identity" className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Identidade
          </TabsTrigger>
          <TabsTrigger value="personality" className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            Personalidade
          </TabsTrigger>
          <TabsTrigger value="business" className="flex items-center gap-2">
            <Building className="w-4 h-4" />
            Negócio
          </TabsTrigger>
          <TabsTrigger value="vehicle-types" className="flex items-center gap-2">
            <Car className="w-4 h-4" />
            Veículos
          </TabsTrigger>
          <TabsTrigger value="data-collection" className="flex items-center gap-2">
            <Database className="w-4 h-4" />
            Coleta de Dados
          </TabsTrigger>
          <TabsTrigger value="tools" className="flex items-center gap-2">
            <Wrench className="w-4 h-4" />
            Ferramentas
          </TabsTrigger>
          <TabsTrigger value="preview" className="flex items-center gap-2">
            <Eye className="w-4 h-4" />
            Visualizar
          </TabsTrigger>
        </TabsList>

        <TabsContent value="identity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Identidade do Assistente</CardTitle>
              <CardDescription>Configure nome, função e empresa do assistente</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome do Assistente</Label>
                  <Input
                    id="name"
                    value={identity.name}
                    onChange={(e) => setIdentity({ ...identity, name: e.target.value })}
                    placeholder="Ex: Ana Paula"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Função/Cargo</Label>
                  <Input
                    id="role"
                    value={identity.role}
                    onChange={(e) => setIdentity({ ...identity, role: e.target.value })}
                    placeholder="Ex: Consultora Comercial Digital"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="company">Nome da Empresa</Label>
                <Input
                  id="company"
                  value={identity.company}
                  onChange={(e) => setIdentity({ ...identity, company: e.target.value })}
                  placeholder="Ex: Alfa Motors – Loja de Automóveis"
                />
              </div>
              <Button onClick={() => saveComponent("identity", identity)} disabled={saving} className="w-full">
                {saving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Salvar Identidade
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="personality" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Personalidade e Tom</CardTitle>
              <CardDescription>Configure como o assistente se comunica com os clientes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tone">Tom de Voz</Label>
                <Textarea
                  id="tone"
                  value={personality.tone}
                  onChange={(e) => setPersonality({ ...personality, tone: e.target.value })}
                  placeholder="Descreva o tom de voz desejado..."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emojis">Uso de Emojis</Label>
                <Textarea
                  id="emojis"
                  value={personality.emojis}
                  onChange={(e) => setPersonality({ ...personality, emojis: e.target.value })}
                  placeholder="Como usar emojis nas conversas..."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="response_length">Estilo de Resposta</Label>
                <Textarea
                  id="response_length"
                  value={personality.response_length}
                  onChange={(e) => setPersonality({ ...personality, response_length: e.target.value })}
                  placeholder="Descreva o estilo de resposta..."
                  rows={2}
                />
              </div>
              <Button onClick={() => saveComponent("personality", personality)} disabled={saving} className="w-full">
                {saving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Salvar Personalidade
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="business" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Informações do Negócio</CardTitle>
              <CardDescription>Configure endereço e horário de funcionamento</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="address">Endereço Completo</Label>
                <Textarea
                  id="address"
                  value={business.address}
                  onChange={(e) => setBusiness({ ...business, address: e.target.value })}
                  placeholder="Endereço completo da loja..."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hours">Horário de Funcionamento</Label>
                <Input
                  id="hours"
                  value={business.hours}
                  onChange={(e) => setBusiness({ ...business, hours: e.target.value })}
                  placeholder="Ex: Segunda a sexta das 09:00 às 18:00"
                />
              </div>
              <Button onClick={() => saveComponent("business", business)} disabled={saving} className="w-full">
                {saving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Salvar Informações
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vehicle-types" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Tipos de Veículos</CardTitle>
              <CardDescription>Configure os tipos de veículos que sua empresa trabalha</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="vehicle-types">Tipos de Veículos</Label>
                <Textarea
                  id="vehicle-types"
                  value={vehicleTypes.types}
                  onChange={(e) => setVehicleTypes({ ...vehicleTypes, types: e.target.value })}
                  placeholder="Ex: Carros de passeio, SUVs, Pick-ups, Hatches, Sedans, Motos..."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vehicle-focus">Foco do Negócio</Label>
                <Textarea
                  id="vehicle-focus"
                  value={vehicleTypes.focus}
                  onChange={(e) => setVehicleTypes({ ...vehicleTypes, focus: e.target.value })}
                  placeholder="Ex: Automóveis para uso pessoal, familiar e profissional"
                  rows={2}
                />
              </div>
              <Button onClick={() => saveComponent("vehicle_types", vehicleTypes)} disabled={saving} className="w-full">
                {saving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Salvar Tipos de Veículos
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="data-collection" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuração de Coleta de Dados</CardTitle>
              <CardDescription>Configure quais dados coletar para cada tipo de venda</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Opção de Transferência Imediata */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <UserX className="w-5 h-5 text-orange-600" />
                  <h3 className="text-lg font-semibold">Transferência Imediata</h3>
                </div>
                <div className="pl-7 space-y-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="allow_immediate_transfer"
                      checked={dataCollection.allow_immediate_transfer}
                      onCheckedChange={(checked) => updateDataCollection("allow_immediate_transfer", "", !!checked)}
                    />
                    <Label htmlFor="allow_immediate_transfer" className="text-sm">
                      Permitir transferência imediata quando cliente não quiser fornecer dados
                    </Label>
                  </div>
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Quando ativado:</strong> Se o cliente demonstrar resistência em fornecer os dados
                      solicitados, o assistente oferecerá a opção de transferir imediatamente para um vendedor humano,
                      sem insistir na coleta de dados.
                    </AlertDescription>
                  </Alert>
                </div>
              </div>

              <Separator />

              {/* Pagamento à Vista */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-green-600" />
                  <h3 className="text-lg font-semibold">Pagamento à Vista</h3>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 pl-7">
                  {Object.entries(dataCollection.cash).map(([field, enabled]) => (
                    <div key={field} className="flex items-center space-x-2">
                      <Switch
                        id={`cash-${field}`}
                        checked={enabled}
                        onCheckedChange={(value) => updateDataCollection("cash", field, value)}
                      />
                      <Label htmlFor={`cash-${field}`} className="capitalize">
                        {field.replace("_", " ")}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Financiamento */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-semibold">Financiamento</h3>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 pl-7">
                  {Object.entries(dataCollection.financing).map(([field, enabled]) => (
                    <div key={field} className="flex items-center space-x-2">
                      <Switch
                        id={`financing-${field}`}
                        checked={enabled}
                        onCheckedChange={(value) => updateDataCollection("financing", field, value)}
                      />
                      <Label htmlFor={`financing-${field}`} className="capitalize">
                        {field.replace("_", " ")}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Troca */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-5 h-5 text-purple-600" />
                  <h3 className="text-lg font-semibold">Troca de Veículo</h3>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 pl-7">
                  {Object.entries(dataCollection.trade).map(([field, enabled]) => (
                    <div key={field} className="flex items-center space-x-2">
                      <Switch
                        id={`trade-${field}`}
                        checked={enabled}
                        onCheckedChange={(value) => updateDataCollection("trade", field, value)}
                      />
                      <Label htmlFor={`trade-${field}`} className="capitalize">
                        {field.replace("_", " ")}
                      </Label>
                    </div>
                  ))}
                </div>
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Para troca, sempre serão coletados também os dados do veículo atual (modelo, ano, quilometragem).
                  </AlertDescription>
                </Alert>
              </div>

              <Button
                onClick={() => saveComponent("data_collection", dataCollection)}
                disabled={saving}
                className="w-full"
              >
                {saving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Salvar Configurações de Coleta
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tools" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Ferramentas Disponíveis</CardTitle>
              <CardDescription>Configure quais ferramentas o assistente pode usar durante as conversas</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {availableTools.length > 0 ? (
                <div className="space-y-4">
                  {availableTools.map((tool) => {
                    const isEnabled = tenantTools.some((tt) => tt.tool_name === tool.name && tt.enabled)
                    return (
                      <div key={tool.name} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">{tool.name}</h4>
                            <Badge variant={isEnabled ? "default" : "secondary"}>
                              {isEnabled ? "Ativa" : "Inativa"}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600">{tool.description}</p>
                        </div>
                        <Switch checked={isEnabled} onCheckedChange={(checked) => toggleTool(tool.name, checked)} />
                      </div>
                    )
                  })}
                </div>
              ) : (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>Ferramentas sendo configuradas. Em breve estarão disponíveis.</AlertDescription>
                </Alert>
              )}

              {/* Botão para salvar configurações das ferramentas */}
              <Button onClick={saveTools} disabled={saving} className="w-full mt-4">
                {saving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Salvar Configurações de Ferramentas
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Visualizar Prompt Gerado</CardTitle>
              <CardDescription>Veja como ficará o prompt final com suas configurações</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Button onClick={generatePrompt} disabled={loading} className="flex-1">
                  {loading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Eye className="w-4 h-4 mr-2" />}
                  Gerar e Salvar Prompt
                </Button>
                {generatedPrompt && (
                  <Button variant="outline" onClick={copyPrompt}>
                    <Copy className="w-4 h-4 mr-2" />
                    Copiar
                  </Button>
                )}
              </div>

              {showPrompt && generatedPrompt && (
                <div className="space-y-4">
                  <Alert>
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription>
                      Prompt gerado e salvo com sucesso! Este prompt foi salvo no banco de dados e será usado pelo
                      assistente IA.
                    </AlertDescription>
                  </Alert>

                  <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
                    <pre className="text-sm whitespace-pre-wrap">{JSON.stringify(generatedPrompt, null, 2)}</pre>
                  </div>

                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>API Pública:</strong> Você pode acessar este prompt via API em:{" "}
                      <code className="bg-gray-200 px-2 py-1 rounded text-sm">/api/prompt/{tenantConfig.tenantid}</code>
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
