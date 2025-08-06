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
import { Settings, User, MessageSquare, Building, Database, Eye, Save, CheckCircle, AlertCircle, Wrench, FileText, CreditCard, RefreshCw, Copy, UserX, Car } from 'lucide-react'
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
  allow_immediate_transfer: boolean
}

export default function TenantSettingsManagement({ tenantConfig }: TenantSettingsProps) {
  const [activeTab, setActiveTab] = useState("identity")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [generatedPrompt, setGeneratedPrompt] = useState<any>(null)
  const [showPrompt, setShowPrompt] = useState(false)

  // Estados para cada seção - SEMPRE COMEÇAR VAZIO
  const [identity, setIdentity] = useState({
    name: "",
    role: "",
    company: "",
  })

  const [personality, setPersonality] = useState({
    tone: "",
    emojis: "",
    response_length: "",
  })

  const [business, setBusiness] = useState({
    address: "",
    hours: "",
  })

  const [vehicleTypes, setVehicleTypes] = useState({
    types: "",
    focus: "",
  })

  const [dataCollection, setDataCollection] = useState<DataCollectionConfig>({
    cash: { nome: true, cpf: false, data_nascimento: false, email: false },
    financing: { nome: true, cpf: true, data_nascimento: true, email: false },
    trade: { nome: true, cpf: false, data_nascimento: false, email: false },
    allow_immediate_transfer: false,
  })

  const [availableTools, setAvailableTools] = useState<any[]>([])
  const [tenantTools, setTenantTools] = useState<any[]>([])

  useEffect(() => {
    console.log("🔧 TenantSettingsManagement iniciado para tenant:", tenantConfig.tenantid)
    loadSettings()
    loadTools()
  }, [tenantConfig.tenantid])

  const loadSettings = async () => {
    try {
      setLoading(true)
      console.log("🔧 Carregando configurações para tenant:", tenantConfig.tenantid)

      const response = await fetch(`/api/prompt-components?tenant_id=${tenantConfig.tenantid}`)

      if (!response.ok) {
        console.log("⚠️ Nenhuma configuração encontrada, mantendo campos vazios")
        return
      }

      const data = await response.json()
      console.log("🔧 Dados recebidos da API:", data)

      if (data.components && data.components.length > 0) {
        console.log("📋 Processando", data.components.length, "componentes:")
        
        // Processar cada componente individualmente
        data.components.forEach((component: any) => {
          console.log(`🔧 Componente: ${component.component_type}.${component.component_key} = "${component.component_value}"`)
          
          // Garantir que o valor é uma string simples (exceto data_collection)
          let cleanValue = String(component.component_value || "").trim()
          
          // Para data_collection, tentar fazer parse do JSON
          if (component.component_type === 'data_collection' && component.component_key === 'data_collection') {
            try {
              const parsedData = JSON.parse(cleanValue)
              if (parsedData && typeof parsedData === 'object') {
                console.log("✅ Carregando configuração de coleta de dados:", parsedData)
                setDataCollection(prev => ({ ...prev, ...parsedData }))
                return
              }
            } catch (e) {
              console.error("Erro ao fazer parse de data_collection:", e)
              return
            }
          }
          
          // Para outros tipos, limpar JSON se houver
          if (cleanValue.includes('{"') || cleanValue.includes('"}')) {
            console.warn("⚠️ Valor JSON detectado, tentando extrair:", cleanValue)
            try {
              const parsed = JSON.parse(cleanValue)
              if (typeof parsed === 'string') {
                cleanValue = parsed
              } else if (parsed && typeof parsed === 'object') {
                // Extrair primeiro valor string encontrado
                const values = Object.values(parsed)
                const firstString = values.find(v => typeof v === 'string' && v.length > 0)
                cleanValue = firstString ? String(firstString) : ""
              }
            } catch (e) {
              console.error("Erro ao fazer parse, ignorando componente:", e)
              cleanValue = ""
            }
          }

          console.log(`🧹 Valor limpo: "${cleanValue}"`)

          if (!cleanValue) {
            console.log("⚠️ Valor vazio, ignorando componente")
            return
          }

          // Aplicar valor ao estado correto
          switch (component.component_type) {
            case "identity":
              if (component.component_key === "name" || component.component_key === "assistant_name") {
                console.log("✅ Atualizando identity.name:", cleanValue)
                setIdentity(prev => ({ ...prev, name: cleanValue }))
              } else if (component.component_key === "role" || component.component_key === "identity") {
                console.log("✅ Atualizando identity.role:", cleanValue)
                setIdentity(prev => ({ ...prev, role: cleanValue }))
              } else if (component.component_key === "company" || component.component_key === "business_name") {
                console.log("✅ Atualizando identity.company:", cleanValue)
                setIdentity(prev => ({ ...prev, company: cleanValue }))
              }
              break

            case "personality":
              if (component.component_key === "tone") {
                console.log("✅ Atualizando personality.tone:", cleanValue)
                setPersonality(prev => ({ ...prev, tone: cleanValue }))
              } else if (component.component_key === "emojis") {
                console.log("✅ Atualizando personality.emojis:", cleanValue)
                setPersonality(prev => ({ ...prev, emojis: cleanValue }))
              } else if (component.component_key === "response_length") {
                console.log("✅ Atualizando personality.response_length:", cleanValue)
                setPersonality(prev => ({ ...prev, response_length: cleanValue }))
              }
              break

            case "business":
              if (component.component_key === "address" || component.component_key === "endereco") {
                console.log("✅ Atualizando business.address:", cleanValue)
                setBusiness(prev => ({ ...prev, address: cleanValue }))
              } else if (component.component_key === "hours" || component.component_key === "horario_funcionamento") {
                console.log("✅ Atualizando business.hours:", cleanValue)
                setBusiness(prev => ({ ...prev, hours: cleanValue }))
              }
              break

            case "vehicle_types":
              if (component.component_key === "types") {
                console.log("✅ Atualizando vehicleTypes.types:", cleanValue)
                setVehicleTypes(prev => ({ ...prev, types: cleanValue }))
              } else if (component.component_key === "focus") {
                console.log("✅ Atualizando vehicleTypes.focus:", cleanValue)
                setVehicleTypes(prev => ({ ...prev, focus: cleanValue }))
              }
              break

            default:
              console.log("⚠️ Tipo de componente não reconhecido:", component.component_type)
          }
        })
      }
    } catch (error) {
      console.error("Erro ao carregar configurações:", error)
      toast({
        title: "Erro",
        description: "Erro ao carregar configurações. Os campos permanecerão vazios.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const loadTools = async () => {
    try {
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
          description: "Consulta a base de dados para verificar valores, estoque, quilometragem exata e especificações técnicas de veículos",
          category: "estoque",
        },
        {
          id: 5,
          name: "qualificar_intencao",
          description: "Identifica a intenção do cliente: Troca, Financiamento, Detalhes técnicos ou Falar com vendedor",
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
    }
  }

  const saveComponent = async (componentType: string, componentKey: string, componentValue: string | object) => {
    try {
      console.log("💾 Salvando componente:", { componentType, componentKey, componentValue })

      // Para data_collection, permitir objeto
      let valueToSave = componentValue
      if (componentType === 'data_collection') {
        // Manter como objeto para ser convertido para JSON na API
        console.log("📋 Salvando data_collection como objeto:", componentValue)
      } else {
        // Para outros tipos, garantir que é string
        const cleanValue = String(componentValue || "").trim()
        if (!cleanValue) {
          throw new Error("Valor não pode estar vazio")
        }

        // Garantir que não é JSON
        if (cleanValue.includes('{"') || cleanValue.includes('"}')) {
          throw new Error("Valor não pode conter estruturas JSON")
        }
        valueToSave = cleanValue
      }

      const response = await fetch("/api/prompt-components", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantConfig.tenantid,
          component_type: componentType,
          component_key: componentKey,
          component_value: valueToSave,
          is_active: true,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        console.log("✅ Componente salvo com sucesso:", result)
        return true
      } else {
        const errorData = await response.json()
        console.error("Erro na resposta:", errorData)
        throw new Error(errorData.error || "Erro ao salvar configuração")
      }
    } catch (error) {
      console.error("Erro ao salvar componente:", error)
      throw error
    }
  }

  const saveIdentity = async () => {
    try {
      setSaving(true)
      console.log("💾 Salvando identidade completa:", identity)

      // Validar campos obrigatórios
      if (!identity.name.trim()) {
        throw new Error("Nome do assistente é obrigatório")
      }
      if (!identity.role.trim()) {
        throw new Error("Função/cargo é obrigatório")
      }
      if (!identity.company.trim()) {
        throw new Error("Nome da empresa é obrigatório")
      }

      // Salvar cada campo individualmente
      await saveComponent("identity", "name", identity.name)
      await saveComponent("identity", "role", identity.role)
      await saveComponent("identity", "company", identity.company)

      toast({
        title: "Sucesso",
        description: "Identidade salva com sucesso!",
      })
    } catch (error) {
      console.error("Erro ao salvar identidade:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar identidade",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const savePersonality = async () => {
    try {
      setSaving(true)
      console.log("💾 Salvando personalidade:", personality)

      if (!personality.tone.trim()) {
        throw new Error("Tom de voz é obrigatório")
      }

      await saveComponent("personality", "tone", personality.tone)
      await saveComponent("personality", "emojis", personality.emojis)
      await saveComponent("personality", "response_length", personality.response_length)

      toast({
        title: "Sucesso",
        description: "Personalidade salva com sucesso!",
      })
    } catch (error) {
      console.error("Erro ao salvar personalidade:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar personalidade",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const saveBusiness = async () => {
    try {
      setSaving(true)
      console.log("💾 Salvando informações do negócio:", business)

      if (!business.address.trim()) {
        throw new Error("Endereço é obrigatório")
      }
      if (!business.hours.trim()) {
        throw new Error("Horário de funcionamento é obrigatório")
      }

      await saveComponent("business", "address", business.address)
      await saveComponent("business", "hours", business.hours)

      toast({
        title: "Sucesso",
        description: "Informações do negócio salvas com sucesso!",
      })
    } catch (error) {
      console.error("Erro ao salvar informações do negócio:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar informações do negócio",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const saveVehicleTypes = async () => {
    try {
      setSaving(true)
      console.log("💾 Salvando tipos de veículos:", vehicleTypes)

      if (!vehicleTypes.types.trim()) {
        throw new Error("Tipos de veículos é obrigatório")
      }

      await saveComponent("vehicle_types", "types", vehicleTypes.types)
      await saveComponent("vehicle_types", "focus", vehicleTypes.focus)

      toast({
        title: "Sucesso",
        description: "Tipos de veículos salvos com sucesso!",
      })
    } catch (error) {
      console.error("Erro ao salvar tipos de veículos:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar tipos de veículos",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const saveDataCollection = async () => {
    try {
      setSaving(true)
      console.log("💾 Salvando configurações de coleta de dados:", dataCollection)

      // Salvar como objeto (será convertido para JSON na API)
      await saveComponent("data_collection", "data_collection", dataCollection)

      toast({
        title: "Sucesso",
        description: "Configurações de coleta de dados salvas com sucesso!",
      })
    } catch (error) {
      console.error("Erro ao salvar configurações de coleta:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar configurações de coleta",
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

      await saveComponent("tools", "tools", JSON.stringify(tenantTools))

      toast({
        title: "Sucesso",
        description: "Configurações de ferramentas salvas com sucesso!",
      })
    } catch (error) {
      console.error("Erro ao salvar ferramentas:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar ferramentas",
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

      const updatedTools = tenantTools.map((tool) => 
        tool.tool_name === toolName ? { ...tool, enabled } : tool
      )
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
    console.log("🔧 Atualizando coleta de dados:", saleType, field, value)
    
    if (saleType === "allow_immediate_transfer") {
      setDataCollection((prev) => {
        const updated = {
          ...prev,
          allow_immediate_transfer: value,
        }
        console.log("✅ Nova configuração de coleta:", updated)
        return updated
      })
    } else {
      setDataCollection((prev) => {
        const updated = {
          ...prev,
          [saleType]: {
            ...prev[saleType as keyof Omit<DataCollectionConfig, "allow_immediate_transfer">],
            [field]: value,
          },
        }
        console.log("✅ Nova configuração de coleta:", updated)
        return updated
      })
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

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
            <p>Carregando configurações...</p>
          </div>
        </CardContent>
      </Card>
    )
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
                  <Label htmlFor="name">Nome do Assistente *</Label>
                  <Input
                    id="name"
                    value={identity.name}
                    onChange={(e) => setIdentity({ ...identity, name: e.target.value })}
                    placeholder="Ex: Larissa"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Função/Cargo *</Label>
                  <Input
                    id="role"
                    value={identity.role}
                    onChange={(e) => setIdentity({ ...identity, role: e.target.value })}
                    placeholder="Ex: Consultora Comercial Digital"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="company">Nome da Empresa *</Label>
                <Input
                  id="company"
                  value={identity.company}
                  onChange={(e) => setIdentity({ ...identity, company: e.target.value })}
                  placeholder="Ex: Boni Multimarcas"
                />
              </div>
              <Button onClick={saveIdentity} disabled={saving} className="w-full">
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
                <Label htmlFor="tone">Tom de Voz *</Label>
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
              <Button onClick={savePersonality} disabled={saving} className="w-full">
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
                <Label htmlFor="address">Endereço Completo *</Label>
                <Textarea
                  id="address"
                  value={business.address}
                  onChange={(e) => setBusiness({ ...business, address: e.target.value })}
                  placeholder="Endereço completo da loja..."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hours">Horário de Funcionamento *</Label>
                <Input
                  id="hours"
                  value={business.hours}
                  onChange={(e) => setBusiness({ ...business, hours: e.target.value })}
                  placeholder="Ex: Segunda a sexta das 09:00 às 18:00"
                />
              </div>
              <Button onClick={saveBusiness} disabled={saving} className="w-full">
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
                <Label htmlFor="vehicle-types">Tipos de Veículos *</Label>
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
              <Button onClick={saveVehicleTypes} disabled={saving} className="w-full">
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

              <Button onClick={saveDataCollection} disabled={saving} className="w-full">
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
