"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Save, Bot, User, Building2, MessageSquare, Settings, Eye, Wrench, Database, Phone, ArrowRight, AlertCircle, CheckCircle, Copy, ExternalLink, Car } from 'lucide-react'
import { Alert, AlertDescription } from "@/components/ui/alert"

interface TenantPromptBuilderProps {
  tenantId: string
}

interface PromptComponent {
  id: string
  tenant_id: string
  component_type: string
  component_key: string
  component_value: string
  is_active: boolean
}

interface AvailableTool {
  id: string
  tool_name: string
  tool_description: string
  tool_category: string
  is_active: boolean
}

interface TenantTool {
  id: string
  tenant_id: string
  tool_id: string
  is_enabled: boolean
  custom_config: any
  available_tools: AvailableTool
}

export default function TenantPromptBuilder({ tenantId }: TenantPromptBuilderProps) {
  const [activeTab, setActiveTab] = useState("identity")
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const [components, setComponents] = useState<PromptComponent[]>([])
  const [availableTools, setAvailableTools] = useState<AvailableTool[]>([])
  const [tenantTools, setTenantTools] = useState<TenantTool[]>([])
  const [generatedPrompt, setGeneratedPrompt] = useState<any>(null)

  // Estados para cada categoria de componente
  const [identityData, setIdentityData] = useState({
    assistant_name: "Laura",
    identity: "Consultora Comercial Digital",
    business_name: "",
  })

  const [businessData, setBusinessData] = useState({
    endereco: "",
    horario_funcionamento: "Segunda a sexta-feira das 08:30 às 18:30",
    telefone: "",
    whatsapp: "",
  })

  const [personalityData, setPersonalityData] = useState({
    tone: "Proativa e consultiva, mantendo um tom amigável",
    emojis: "Uso estratégico para criar conexão (1-2 por mensagem)",
    response_length: "Respostas curtas e diretas (idealmente 2-3 frases)",
    personalization: "Usar nome do cliente quando possível",
  })

  const [vehicleTypesData, setVehicleTypesData] = useState({
    types: "Carros de passeio, SUVs, Pick-ups, Hatches, Sedans",
    focus: "Automóveis para uso pessoal, familiar e profissional",
  })

  // URL da API pública
  const publicApiUrl = typeof window !== "undefined" ? `${window.location.origin}/api/prompt/${tenantId}` : ""

  useEffect(() => {
    console.log("🔧 TenantPromptBuilder iniciado com tenantId:", tenantId)
    if (tenantId) {
      loadData()
    }
  }, [tenantId])

  const loadData = async () => {
    try {
      setInitialLoading(true)
      setError("")
      console.log("🔧 Carregando dados para tenant:", tenantId)

      const response = await fetch(`/api/prompt-components?tenant_id=${tenantId}`)

      if (!response.ok) {
        const errorData = await response.json()
        console.log("⚠️ Erro na resposta ou nenhuma configuração encontrada:", errorData)
        // Se não há configurações, usar valores padrão
        return
      }

      const data = await response.json()
      console.log("🔧 Dados carregados para tenant", tenantId, ":", data)

      setComponents(data.components || [])
      setAvailableTools(data.availableTools || [])
      setTenantTools(data.tenantTools || [])

      // Preencher estados com dados existentes
      populateStates(data.components || [])
    } catch (error: any) {
      console.error("Erro ao carregar dados para tenant", tenantId, ":", error)
      setError(`Erro ao carregar dados: ${error.message}`)
    } finally {
      setInitialLoading(false)
    }
  }

  const populateStates = (components: PromptComponent[]) => {
    console.log("🔧 Populando estados com componentes:", components)
    
    // Resetar estados para valores padrão antes de popular
    const newIdentityData = {
      assistant_name: "Laura",
      identity: "Consultora Comercial Digital", 
      business_name: "",
    }
    const newBusinessData = {
      endereco: "",
      horario_funcionamento: "Segunda a sexta-feira das 08:30 às 18:30",
      telefone: "",
      whatsapp: "",
    }
    const newPersonalityData = {
      tone: "Proativa e consultiva, mantendo um tom amigável",
      emojis: "Uso estratégico para criar conexão (1-2 por mensagem)",
      response_length: "Respostas curtas e diretas (idealmente 2-3 frases)",
      personalization: "Usar nome do cliente quando possível",
    }
    const newVehicleTypesData = {
      types: "Carros de passeio, SUVs, Pick-ups, Hatches, Sedans",
      focus: "Automóveis para uso pessoal, familiar e profissional",
    }

    // Popular apenas com dados do tenant específico
    components.forEach((comp) => {
      console.log("🔧 Processando componente:", comp.component_type, comp.component_key, "para tenant:", comp.tenant_id)
      
      // Verificar se o componente é realmente do tenant correto
      if (comp.tenant_id !== tenantId) {
        console.warn("⚠️ Componente ignorado - tenant_id não confere:", comp.tenant_id, "vs", tenantId)
        return
      }

      switch (comp.component_type) {
        case "identity":
          if (comp.component_key in newIdentityData) {
            newIdentityData[comp.component_key as keyof typeof newIdentityData] = comp.component_value
            console.log("✅ Identity atualizado:", comp.component_key, "=", comp.component_value)
          }
          break
        case "business_info":
          if (comp.component_key in newBusinessData) {
            newBusinessData[comp.component_key as keyof typeof newBusinessData] = comp.component_value
            console.log("✅ Business atualizado:", comp.component_key, "=", comp.component_value)
          }
          break
        case "personality":
          if (comp.component_key in newPersonalityData) {
            newPersonalityData[comp.component_key as keyof typeof newPersonalityData] = comp.component_value
            console.log("✅ Personality atualizado:", comp.component_key, "=", comp.component_value)
          }
          break
        case "vehicle_types":
          if (comp.component_key in newVehicleTypesData) {
            newVehicleTypesData[comp.component_key as keyof typeof newVehicleTypesData] = comp.component_value
            console.log("✅ Vehicle types atualizado:", comp.component_key, "=", comp.component_value)
          }
          break
      }
    })

    console.log("🔧 Estados finais para tenant", tenantId, ":")
    console.log("Identity:", newIdentityData)
    console.log("Business:", newBusinessData)
    console.log("Personality:", newPersonalityData)
    console.log("Vehicle Types:", newVehicleTypesData)

    setIdentityData(newIdentityData)
    setBusinessData(newBusinessData)
    setPersonalityData(newPersonalityData)
    setVehicleTypesData(newVehicleTypesData)
  }

  const saveComponent = async (componentType: string, componentKey: string, componentValue: string) => {
    try {
      console.log("💾 Salvando componente para tenant", tenantId, ":", componentType, componentKey, componentValue)
      
      const response = await fetch("/api/prompt-components", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenant_id: tenantId,
          component_type: componentType,
          component_key: componentKey,
          component_value: componentValue,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || `Erro ${response.status}`)
      }

      console.log("✅ Componente salvo com sucesso:", result)
      return result.success
    } catch (error: any) {
      console.error("Erro ao salvar componente para tenant", tenantId, ":", error)
      throw error
    }
  }

  const handleIdentitySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    try {
      console.log("💾 Salvando identidade para tenant", tenantId, ":", identityData)
      
      const savePromises = Object.entries(identityData).map(([key, value]) => saveComponent("identity", key, value))

      await Promise.all(savePromises)

      setSuccess("Identidade da IA atualizada com sucesso!")
      await loadData()
    } catch (err: any) {
      setError(`Erro ao salvar identidade: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleBusinessSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const savePromises = Object.entries(businessData).map(([key, value]) =>
        saveComponent("business_info", key, value),
      )

      await Promise.all(savePromises)

      setSuccess("Informações do negócio atualizadas com sucesso!")
      await loadData()
    } catch (err: any) {
      setError(`Erro ao salvar informações do negócio: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handlePersonalitySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const savePromises = Object.entries(personalityData).map(([key, value]) =>
        saveComponent("personality", key, value),
      )

      await Promise.all(savePromises)

      setSuccess("Personalidade da IA atualizada com sucesso!")
      await loadData()
    } catch (err: any) {
      setError(`Erro ao salvar personalidade: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleVehicleTypesSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const savePromises = Object.entries(vehicleTypesData).map(([key, value]) =>
        saveComponent("vehicle_types", key, value),
      )

      await Promise.all(savePromises)

      setSuccess("Tipos de veículos atualizados com sucesso!")
      await loadData()
    } catch (err: any) {
      setError(`Erro ao salvar tipos de veículos: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const toggleTool = async (toolId: string, enabled: boolean) => {
    try {
      setLoading(true)
      const response = await fetch("/api/tenant-tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenant_id: tenantId,
          tool_id: toolId,
          is_enabled: enabled,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || `Erro ${response.status}`)
      }

      await loadData()
      setSuccess(result.message || `Ferramenta ${enabled ? "habilitada" : "desabilitada"} com sucesso!`)
    } catch (error: any) {
      setError(`Erro ao configurar ferramenta: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const generatePrompt = async () => {
    try {
      setLoading(true)
      setError("")

      const response = await fetch(`/api/generate-prompt?tenant_id=${tenantId}`)

      if (!response.ok) {
        throw new Error(`Erro ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      setGeneratedPrompt(data)
      setSuccess("Visualização gerada com sucesso!")
    } catch (error: any) {
      setError(`Erro ao gerar visualização: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setSuccess("URL copiada para a área de transferência!")
    } catch (error) {
      setError("Erro ao copiar URL")
    }
  }

  const getToolIcon = (category: string) => {
    switch (category) {
      case "estoque":
        return <Database className="w-4 h-4" />
      case "qualificacao":
        return <User className="w-4 h-4" />
      case "transferencia":
        return <ArrowRight className="w-4 h-4" />
      case "comunicacao":
        return <Phone className="w-4 h-4" />
      default:
        return <Wrench className="w-4 h-4" />
    }
  }

  const isToolEnabled = (toolId: string) => {
    return tenantTools.some((tt) => tt.tool_id === toolId && tt.is_enabled)
  }

  if (initialLoading) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardContent className="flex items-center justify-center p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p>Carregando configurações da IA para tenant {tenantId}...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-4">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2 text-lg">
            <Bot className="w-5 h-5" />
            <span>Configurador de IA Personalizada - Tenant: {tenantId}</span>
          </CardTitle>
          <CardDescription className="text-sm">
            Configure a personalidade, comportamento e ferramentas da sua assistente virtual
          </CardDescription>
        </CardHeader>
      </Card>

      {/* URL da API Pública */}
      {publicApiUrl && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-base">
              <ExternalLink className="w-4 h-4" />
              <span>URL da API do Seu Prompt</span>
            </CardTitle>
            <CardDescription className="text-sm">
              Use esta URL para acessar o prompt personalizado da sua empresa
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-2">
              <Input value={publicApiUrl} readOnly className="font-mono text-xs flex-1 min-w-0" />
              <div className="flex space-x-2 flex-shrink-0">
                <Button variant="outline" size="sm" onClick={() => copyToClipboard(publicApiUrl)}>
                  <Copy className="w-3 h-3" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => window.open(publicApiUrl, "_blank")}>
                  <ExternalLink className="w-3 h-3" />
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Esta URL retorna o prompt completo em formato JSON, atualizado automaticamente com suas configurações.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Alertas globais */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-sm">{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription className="text-sm">{success}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="p-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <div className="overflow-x-auto">
              <TabsList className="grid w-full grid-cols-6 min-w-max">
                <TabsTrigger value="identity" className="text-xs">
                  Identidade
                </TabsTrigger>
                <TabsTrigger value="business" className="text-xs">
                  Negócio
                </TabsTrigger>
                <TabsTrigger value="personality" className="text-xs">
                  Personalidade
                </TabsTrigger>
                <TabsTrigger value="vehicle-types" className="text-xs">
                  Veículos
                </TabsTrigger>
                <TabsTrigger value="tools" className="text-xs">
                  Ferramentas
                </TabsTrigger>
                <TabsTrigger value="preview" className="text-xs">
                  Visualizar
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Identidade da IA */}
            <TabsContent value="identity" className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4" />
                  <h3 className="text-base font-medium">Identidade da Assistente</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Configure quem é sua assistente virtual e como ela se apresenta
                </p>

                <form onSubmit={handleIdentitySubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="assistant-name" className="text-sm">
                        Nome da Assistente *
                      </Label>
                      <Input
                        id="assistant-name"
                        value={identityData.assistant_name}
                        onChange={(e) => setIdentityData({ ...identityData, assistant_name: e.target.value })}
                        placeholder="Ex: Laura, Ana, Carla..."
                        required
                        className="text-sm"
                      />
                      <p className="text-xs text-muted-foreground">
                        Nome que a assistente usará para se apresentar aos clientes
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="identity" className="text-sm">
                        Função/Cargo *
                      </Label>
                      <Select
                        value={identityData.identity}
                        onValueChange={(value) => setIdentityData({ ...identityData, identity: value })}
                      >
                        <SelectTrigger className="text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Consultora Comercial Digital">Consultora Comercial Digital</SelectItem>
                          <SelectItem value="Assistente Virtual de Vendas">Assistente Virtual de Vendas</SelectItem>
                          <SelectItem value="Especialista em Veículos">Especialista em Veículos</SelectItem>
                          <SelectItem value="Consultora de Negócios Automotivos">
                            Consultora de Negócios Automotivos
                          </SelectItem>
                          <SelectItem value="Atendente Virtual Especializada">
                            Atendente Virtual Especializada
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">Como a assistente se identifica profissionalmente</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="business-name" className="text-sm">
                      Nome do Seu Negócio *
                    </Label>
                    <Input
                      id="business-name"
                      value={identityData.business_name}
                      onChange={(e) => setIdentityData({ ...identityData, business_name: e.target.value })}
                      placeholder="Ex: Primos Veículos, AutoMax, CarCenter..."
                      required
                      className="text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      Nome da sua empresa que será mencionado nas conversas
                    </p>
                  </div>

                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                    <h4 className="font-medium mb-2 text-blue-900 text-sm">💡 Exemplo de apresentação:</h4>
                    <p className="text-xs text-blue-800 break-words">
                      "Olá! Sou a <strong>{identityData.assistant_name}</strong>, sua{" "}
                      <strong>{identityData.identity}</strong> na{" "}
                      <strong>{identityData.business_name || "[Nome da Empresa]"}</strong>. Como posso te ajudar a
                      encontrar o veículo ideal hoje?"
                    </p>
                  </div>

                  <Button type="submit" disabled={loading} size="sm">
                    <Save className="w-3 h-3 mr-2" />
                    {loading ? "Salvando..." : "Salvar Identidade"}
                  </Button>
                </form>
              </div>
            </TabsContent>

            {/* Informações do Negócio */}
            <TabsContent value="business" className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Building2 className="w-4 h-4" />
                  <h3 className="text-base font-medium">Informações do Negócio</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Configure as informações da sua empresa que a IA compartilhará
                </p>

                <form onSubmit={handleBusinessSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="endereco" className="text-sm">
                      Endereço Completo
                    </Label>
                    <Textarea
                      id="endereco"
                      value={businessData.endereco}
                      onChange={(e) => setBusinessData({ ...businessData, endereco: e.target.value })}
                      placeholder="Rua, número, bairro, cidade - Estado, CEP"
                      rows={2}
                      className="text-sm resize-y"
                    />
                    <p className="text-xs text-muted-foreground">
                      Endereço que será informado aos clientes interessados em visitar
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="horario" className="text-sm">
                      Horário de Funcionamento *
                    </Label>
                    <Textarea
                      id="horario"
                      value={businessData.horario_funcionamento}
                      onChange={(e) => setBusinessData({ ...businessData, horario_funcionamento: e.target.value })}
                      placeholder="Ex: Segunda a sexta das 08:30 às 18:30, Sábados das 08:30 às 15:00"
                      rows={2}
                      required
                      className="text-sm resize-y"
                    />
                    <p className="text-xs text-muted-foreground">Horário que será informado aos clientes</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="telefone" className="text-sm">
                        Telefone Principal
                      </Label>
                      <Input
                        id="telefone"
                        value={businessData.telefone}
                        onChange={(e) => setBusinessData({ ...businessData, telefone: e.target.value })}
                        placeholder="(48) 99999-9999"
                        className="text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsapp" className="text-sm">
                        WhatsApp
                      </Label>
                      <Input
                        id="whatsapp"
                        value={businessData.whatsapp}
                        onChange={(e) => setBusinessData({ ...businessData, whatsapp: e.target.value })}
                        placeholder="(48) 99999-9999"
                        className="text-sm"
                      />
                    </div>
                  </div>

                  <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                    <h4 className="font-medium mb-2 text-green-900 text-sm">📍 Como será usado:</h4>
                    <ul className="text-xs text-green-800 space-y-1">
                      <li>
                        • <strong>Endereço:</strong> Informado quando cliente quer visitar
                      </li>
                      <li>
                        • <strong>Horário:</strong> Usado para atendimento fora do expediente
                      </li>
                      <li>
                        • <strong>Contatos:</strong> Fornecidos para contato direto quando necessário
                      </li>
                    </ul>
                  </div>

                  <Button type="submit" disabled={loading} size="sm">
                    <Save className="w-3 h-3 mr-2" />
                    {loading ? "Salvando..." : "Salvar Informações"}
                  </Button>
                </form>
              </div>
            </TabsContent>

            {/* Personalidade */}
            <TabsContent value="personality" className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="w-4 h-4" />
                  <h3 className="text-base font-medium">Personalidade da IA</h3>
                </div>
                <p className="text-sm text-muted-foreground">Configure como sua assistente se comporta e se comunica</p>

                <form onSubmit={handlePersonalitySubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="tone" className="text-sm">
                        Tom de Voz *
                      </Label>
                      <Select
                        value={personalityData.tone}
                        onValueChange={(value) => setPersonalityData({ ...personalityData, tone: value })}
                      >
                        <SelectTrigger className="text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Proativa e consultiva, mantendo um tom amigável">
                            Amigável e Consultiva
                          </SelectItem>
                          <SelectItem value="Formal e profissional, focada em resultados">
                            Formal e Profissional
                          </SelectItem>
                          <SelectItem value="Descontraída e próxima, como uma amiga">Descontraída e Próxima</SelectItem>
                          <SelectItem value="Técnica e especializada, demonstrando conhecimento">
                            Técnica e Especializada
                          </SelectItem>
                          <SelectItem value="Entusiasta e energética, criando empolgação">
                            Entusiasta e Energética
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="emojis" className="text-sm">
                        Uso de Emojis
                      </Label>
                      <Select
                        value={personalityData.emojis}
                        onValueChange={(value) => setPersonalityData({ ...personalityData, emojis: value })}
                      >
                        <SelectTrigger className="text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Uso estratégico para criar conexão (1-2 por mensagem)">
                            Uso Moderado (1-2 por mensagem)
                          </SelectItem>
                          <SelectItem value="Uso frequente para criar proximidade (3-4 por mensagem)">
                            Uso Frequente (3-4 por mensagem)
                          </SelectItem>
                          <SelectItem value="Uso mínimo, apenas quando necessário">Uso Mínimo</SelectItem>
                          <SelectItem value="Não usar emojis, manter comunicação formal">Não Usar Emojis</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="response-length" className="text-sm">
                        Tamanho das Respostas
                      </Label>
                      <Select
                        value={personalityData.response_length}
                        onValueChange={(value) => setPersonalityData({ ...personalityData, response_length: value })}
                      >
                        <SelectTrigger className="text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Respostas curtas e diretas (idealmente 2-3 frases)">
                            Curtas e Diretas (2-3 frases)
                          </SelectItem>
                          <SelectItem value="Respostas médias com mais detalhes (4-6 frases)">
                            Médias com Detalhes (4-6 frases)
                          </SelectItem>
                          <SelectItem value="Respostas completas e explicativas (7+ frases)">
                            Completas e Explicativas (7+ frases)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="personalization" className="text-sm">
                        Personalização
                      </Label>
                      <Select
                        value={personalityData.personalization}
                        onValueChange={(value) => setPersonalityData({ ...personalityData, personalization: value })}
                      >
                        <SelectTrigger className="text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Usar nome do cliente quando possível">Usar Nome do Cliente</SelectItem>
                          <SelectItem value="Sempre perguntar o nome no início da conversa">
                            Sempre Perguntar Nome
                          </SelectItem>
                          <SelectItem value="Manter tratamento genérico e profissional">Tratamento Genérico</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                    <h4 className="font-medium mb-2 text-purple-900 text-sm">🎭 Exemplo de mensagem:</h4>
                    <div className="text-xs text-purple-800 bg-white p-2 rounded border break-words">
                      {personalityData.tone.includes("amigável") && (
                        <p>
                          "Oi! Tudo bem? Sou a {identityData.assistant_name} e estou aqui para te ajudar a encontrar o
                          carro perfeito! 😊 Qual modelo você tem em mente?"
                        </p>
                      )}
                      {personalityData.tone.includes("Formal") && (
                        <p>
                          "Bom dia. Sou {identityData.assistant_name}, consultora especializada da{" "}
                          {identityData.business_name || "[Nome da Empresa]"}. Como posso auxiliá-lo na escolha do seu
                          próximo veículo?"
                        </p>
                      )}
                      {personalityData.tone.includes("Descontraída") && (
                        <p>
                          "E aí! 👋 Sou a {identityData.assistant_name} e vou te ajudar a achar o carrão dos seus
                          sonhos! 🚗✨ Me conta, que tipo de carro você tá procurando?"
                        </p>
                      )}
                      {!personalityData.tone.includes("amigável") &&
                        !personalityData.tone.includes("Formal") &&
                        !personalityData.tone.includes("Descontraída") && (
                          <p>
                            "Olá! Sou a {identityData.assistant_name}, sua consultora na{" "}
                            {identityData.business_name || "[Nome da Empresa]"}. Como posso te ajudar hoje?"
                          </p>
                        )}
                    </div>
                  </div>

                  <Button type="submit" disabled={loading} size="sm">
                    <Save className="w-3 h-3 mr-2" />
                    {loading ? "Salvando..." : "Salvar Personalidade"}
                  </Button>
                </form>
              </div>
            </TabsContent>

            {/* Tipos de Veículos */}
            <TabsContent value="vehicle-types" className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Car className="w-4 h-4" />
                  <h3 className="text-base font-medium">Tipos de Veículos</h3>
                </div>
                <p className="text-sm text-muted-foreground">Configure quais tipos de veículos sua empresa trabalha</p>

                <form onSubmit={handleVehicleTypesSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="vehicle-types" className="text-sm">
                      Tipos de Veículos que Trabalha *
                    </Label>
                    <Textarea
                      id="vehicle-types"
                      value={vehicleTypesData.types}
                      onChange={(e) => setVehicleTypesData({ ...vehicleTypesData, types: e.target.value })}
                      placeholder="Ex: Carros de passeio, SUVs, Pick-ups, Hatches, Sedans, Motos, Caminhões..."
                      rows={3}
                      required
                      className="text-sm resize-y"
                    />
                    <p className="text-xs text-muted-foreground">
                      Liste os tipos de veículos que sua empresa comercializa
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="vehicle-focus" className="text-sm">
                      Foco do Negócio
                    </Label>
                    <Textarea
                      id="vehicle-focus"
                      value={vehicleTypesData.focus}
                      onChange={(e) => setVehicleTypesData({ ...vehicleTypesData, focus: e.target.value })}
                      placeholder="Ex: Automóveis para uso pessoal, familiar e profissional"
                      rows={2}
                      className="text-sm resize-y"
                    />
                    <p className="text-xs text-muted-foreground">
                      Descreva o foco principal do seu negócio de veículos
                    </p>
                  </div>

                  <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                    <h4 className="font-medium mb-2 text-green-900 text-sm">🚗 Como será usado:</h4>
                    <ul className="text-xs text-green-800 space-y-1">
                      <li>
                        • <strong>Qualificação:</strong> A IA saberá quais tipos de veículos oferecer
                      </li>
                      <li>
                        • <strong>Direcionamento:</strong> Clientes serão direcionados para veículos do seu portfólio
                      </li>
                      <li>
                        • <strong>Rejeição educada:</strong> Veículos fora do escopo serão educadamente recusados
                      </li>
                    </ul>
                  </div>

                  <Button type="submit" disabled={loading} size="sm">
                    <Save className="w-3 h-3 mr-2" />
                    {loading ? "Salvando..." : "Salvar Tipos de Veículos"}
                  </Button>
                </form>
              </div>
            </TabsContent>

            {/* Ferramentas */}
            <TabsContent value="tools" className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Settings className="w-4 h-4" />
                  <h3 className="text-base font-medium">Ferramentas Disponíveis</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Selecione quais ferramentas sua assistente pode usar para atender os clientes
                </p>

                <div className="grid gap-3">
                  {availableTools.map((tool) => (
                    <div key={tool.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-start space-x-3 flex-1 min-w-0">
                        <div className="mt-0.5">{getToolIcon(tool.tool_category)}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="font-medium text-sm break-words">{tool.tool_name}</h4>
                            <Badge variant="outline" className="text-xs">
                              {tool.tool_category}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground break-words">{tool.tool_description}</p>
                        </div>
                      </div>
                      <Switch
                        checked={isToolEnabled(tool.id)}
                        onCheckedChange={(checked) => toggleTool(tool.id, checked)}
                        disabled={loading}
                      />
                    </div>
                  ))}
                </div>

                <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
                  <h4 className="font-medium mb-2 text-yellow-900 text-sm">⚡ Sobre as Ferramentas:</h4>
                  <ul className="text-xs text-yellow-800 space-y-1">
                    <li>
                      • <strong>Estoque:</strong> Consulta preços e disponibilidade de veículos
                    </li>
                    <li>
                      • <strong>Qualificação:</strong> Identifica intenções e qualifica leads
                    </li>
                    <li>
                      • <strong>Transferência:</strong> Passa leads qualificados para vendedores
                    </li>
                    <li>
                      • <strong>Comunicação:</strong> Envia imagens e verifica horários
                    </li>
                  </ul>
                </div>
              </div>
            </TabsContent>

            {/* Visualizar Prompt */}
            <TabsContent value="preview" className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Eye className="w-4 h-4" />
                  <h3 className="text-base font-medium">Visualizar Configuração</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Veja como ficará sua assistente virtual com as configurações atuais
                </p>

                <Button onClick={generatePrompt} disabled={loading} size="sm">
                  <Eye className="w-3 h-3 mr-2" />
                  {loading ? "Gerando..." : "Gerar Visualização"}
                </Button>

                {generatedPrompt && (
                  <div className="space-y-3">
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <h4 className="font-medium mb-2 text-sm">👤 Identidade:</h4>
                      <p className="text-xs break-words">
                        <strong>Nome:</strong> {generatedPrompt.name}
                        <br />
                        <strong>Função:</strong> {generatedPrompt.context.identity}
                        <br />
                        <strong>Empresa:</strong> {generatedPrompt.context.business}
                      </p>
                    </div>

                    <div className="bg-blue-50 p-3 rounded-lg">
                      <h4 className="font-medium mb-2 text-sm">🏢 Informações do Negócio:</h4>
                      <p className="text-xs break-words">
                        <strong>Endereço:</strong> {generatedPrompt.context.endereco || "Não configurado"}
                        <br />
                        <strong>Horário:</strong> {generatedPrompt.context.horario_funcionamento}
                      </p>
                    </div>

                    <div className="bg-purple-50 p-3 rounded-lg">
                      <h4 className="font-medium mb-2 text-sm">🎭 Personalidade:</h4>
                      <p className="text-xs break-words">
                        <strong>Tom:</strong> {generatedPrompt.personality.tone}
                        <br />
                        <strong>Emojis:</strong> {generatedPrompt.personality.emojis}
                        <br />
                        <strong>Tamanho das respostas:</strong> {generatedPrompt.personality.response_length}
                      </p>
                    </div>

                    <div className="bg-green-50 p-3 rounded-lg">
                      <h4 className="font-medium mb-2 text-sm">🚗 Tipos de Veículos:</h4>
                      <p className="text-xs break-words">
                        <strong>Tipos:</strong> {generatedPrompt.context.vehicle_types || "Não configurado"}
                        <br />
                        <strong>Foco:</strong> {generatedPrompt.context.vehicle_focus || "Não configurado"}
                      </p>
                    </div>

                    <div className="bg-yellow-50 p-3 rounded-lg">
                      <h4 className="font-medium mb-2 text-sm">🛠️ Ferramentas Habilitadas:</h4>
                      <div className="flex flex-wrap gap-1">
                        {generatedPrompt.tools && generatedPrompt.tools.length > 0 ? (
                          generatedPrompt.tools.map((tool: any, index: number) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {tool.name}
                            </Badge>
                          ))
                        ) : (
                          <p className="text-xs text-muted-foreground">Nenhuma ferramenta habilitada</p>
                        )}
                      </div>
                    </div>

                    <div className="bg-orange-50 p-3 rounded-lg">
                      <h4 className="font-medium mb-2 text-sm">💬 Exemplo de Conversa:</h4>
                      <div className="space-y-2 text-xs">
                        <div className="bg-white p-2 rounded border-l-4 border-blue-500">
                          <strong>Cliente:</strong> Oi, bom dia!
                        </div>
                        <div className="bg-white p-2 rounded border-l-4 border-green-500">
                          <strong>{generatedPrompt.name}:</strong> Bom dia! Sou a {generatedPrompt.name}, sua{" "}
                          {generatedPrompt.context.identity} na {generatedPrompt.context.business}. Para agilizar seu
                          atendimento, qual modelo de veículo você está procurando? 😊
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
