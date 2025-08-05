"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Save, Settings, MessageSquare, Building2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface TenantConfig {
  tenantid: string
  tenantname: string
  ownerid: string
  delaytime: number
  prompt?: string
  estoque_tipo?: string
  active: boolean
  createdat: string
}

interface SellerTenantSettingsProps {
  tenantConfig: TenantConfig
  onUpdate: () => void
}

export default function SellerTenantSettings({ tenantConfig, onUpdate }: SellerTenantSettingsProps) {
  const [activeTab, setActiveTab] = useState("general")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const [generalData, setGeneralData] = useState({
    tenantname: tenantConfig.tenantname,
    delaytime: tenantConfig.delaytime,
  })

  const [promptData, setPromptData] = useState({
    prompt: tenantConfig.prompt || "",
  })

  const handleGeneralSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch("/api/tenants", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantid: tenantConfig.tenantid,
          tenantname: generalData.tenantname,
          delaytime: generalData.delaytime,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error)
      }

      setSuccess("Configurações gerais atualizadas com sucesso!")
      onUpdate()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch("/api/tenants", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantid: tenantConfig.tenantid,
          prompt: promptData.prompt,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error)
      }

      setSuccess("Prompt atualizado com sucesso!")
      onUpdate()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Settings className="w-5 h-5" />
            <span>Configurações da Empresa</span>
          </CardTitle>
          <CardDescription>Gerencie as configurações da sua empresa como vendedor</CardDescription>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="general">Informações Gerais</TabsTrigger>
          <TabsTrigger value="prompt">Prompt da IA</TabsTrigger>
          <TabsTrigger value="info">Informações do Sistema</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Building2 className="w-5 h-5" />
                <span>Configurações Gerais</span>
              </CardTitle>
              <CardDescription>Configure as informações básicas da empresa</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGeneralSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tenant-id">ID da Empresa</Label>
                    <Input id="tenant-id" value={tenantConfig.tenantid} disabled />
                    <p className="text-xs text-muted-foreground">O ID da empresa não pode ser alterado</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="owner-id">ID do Proprietário</Label>
                    <Input id="owner-id" value={tenantConfig.ownerid} disabled />
                    <p className="text-xs text-muted-foreground">O ID do proprietário não pode ser alterado</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tenant-name">Nome da Empresa</Label>
                  <Input
                    id="tenant-name"
                    value={generalData.tenantname}
                    onChange={(e) => setGeneralData({ ...generalData, tenantname: e.target.value })}
                    required
                    placeholder="Digite o nome da empresa"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="delay-time">Tempo de Delay (segundos)</Label>
                  <Input
                    id="delay-time"
                    type="number"
                    value={generalData.delaytime}
                    onChange={(e) => setGeneralData({ ...generalData, delaytime: Number.parseInt(e.target.value) })}
                    required
                    min="1"
                    max="300"
                  />
                  <p className="text-xs text-muted-foreground">Tempo de espera entre mensagens (1-300 segundos)</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Tipo de Estoque</Label>
                    <Input value={tenantConfig.estoque_tipo || "Não definido"} disabled />
                    <p className="text-xs text-muted-foreground">Entre em contato com o administrador para alterar</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <div>
                      <Badge variant={tenantConfig.active ? "default" : "secondary"}>
                        {tenantConfig.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                  </div>
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                {success && (
                  <Alert>
                    <AlertDescription>{success}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" disabled={loading}>
                  <Save className="w-4 h-4 mr-2" />
                  {loading ? "Salvando..." : "Salvar Configurações"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="prompt">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5" />
                <span>Configuração do Prompt da IA</span>
              </CardTitle>
              <CardDescription>
                Configure o prompt que será usado pelo sistema de IA para responder aos clientes automaticamente
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePromptSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="prompt">Prompt do Sistema de IA</Label>
                  <Textarea
                    id="prompt"
                    value={promptData.prompt}
                    onChange={(e) => setPromptData({ ...promptData, prompt: e.target.value })}
                    rows={12}
                    placeholder="Digite o prompt personalizado que o sistema de IA deve usar para responder aos clientes...

Exemplo:
Você é um assistente virtual especializado em vendas de veículos da [NOME DA EMPRESA]. 
Seja sempre cordial, profissional e prestativo. 
Responda perguntas sobre nossos veículos, preços, financiamento e agende visitas.
Sempre termine oferecendo ajuda adicional e forneça nosso contato para mais informações."
                    className="min-h-[300px] font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Este prompt será usado pelo sistema de IA para personalizar as respostas aos clientes. Seja
                    específico sobre o tom, estilo e informações que devem ser incluídas.
                  </p>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h4 className="font-medium mb-2 text-blue-900">💡 Dicas para um prompt eficaz:</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>
                      • <strong>Tom de voz:</strong> Defina se deve ser formal, amigável, profissional
                    </li>
                    <li>
                      • <strong>Informações da empresa:</strong> Inclua nome, especialidades, diferenciais
                    </li>
                    <li>
                      • <strong>Tipos de veículos:</strong> Mencione as categorias que vocês vendem
                    </li>
                    <li>
                      • <strong>Serviços:</strong> Financiamento, garantia, pós-venda
                    </li>
                    <li>
                      • <strong>Contato:</strong> Horário de funcionamento, telefone, endereço
                    </li>
                    <li>
                      • <strong>Objeções:</strong> Como tratar dúvidas sobre preço, qualidade, etc.
                    </li>
                  </ul>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium mb-2">📝 Exemplo de prompt estruturado:</h4>
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap">
                    {`Você é um consultor de vendas virtual da ${tenantConfig.tenantname}.

PERSONALIDADE:
- Seja sempre cordial, profissional e prestativo
- Use linguagem clara e acessível
- Demonstre conhecimento sobre veículos

OBJETIVOS:
- Responder dúvidas sobre veículos
- Agendar visitas e test drives
- Explicar opções de financiamento
- Capturar interesse do cliente

INFORMAÇÕES DA EMPRESA:
- Nome: ${tenantConfig.tenantname}
- Especialidade: [Descreva sua especialidade]
- Horário: [Seu horário de funcionamento]
- Contato: [Seu telefone/WhatsApp]

INSTRUÇÕES:
- Sempre pergunte o nome do cliente
- Identifique o interesse específico
- Ofereça agendamento de visita
- Forneça informações de contato ao final`}
                  </pre>
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                {success && (
                  <Alert>
                    <AlertDescription>{success}</AlertDescription>
                  </Alert>
                )}

                <div className="flex justify-between">
                  <Button type="button" variant="outline" onClick={() => setPromptData({ prompt: "" })}>
                    Limpar Prompt
                  </Button>
                  <Button type="submit" disabled={loading}>
                    <Save className="w-4 h-4 mr-2" />
                    {loading ? "Salvando..." : "Salvar Prompt"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="info">
          <Card>
            <CardHeader>
              <CardTitle>Informações do Sistema</CardTitle>
              <CardDescription>Informações técnicas e dados da empresa</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>ID da Empresa</Label>
                  <div className="p-2 bg-gray-50 rounded border">
                    <code className="text-sm">{tenantConfig.tenantid}</code>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>ID do Proprietário</Label>
                  <div className="p-2 bg-gray-50 rounded border">
                    <code className="text-sm">{tenantConfig.ownerid}</code>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Nome da Empresa</Label>
                <div className="p-2 bg-gray-50 rounded border">{tenantConfig.tenantname}</div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Tipo de Estoque</Label>
                  <div className="p-2 bg-gray-50 rounded border">{tenantConfig.estoque_tipo || "Não definido"}</div>
                </div>
                <div className="space-y-2">
                  <Label>Delay (segundos)</Label>
                  <div className="p-2 bg-gray-50 rounded border">{tenantConfig.delaytime}</div>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <div className="p-2">
                    <Badge variant={tenantConfig.active ? "default" : "secondary"}>
                      {tenantConfig.active ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Data de Criação</Label>
                <div className="p-2 bg-gray-50 rounded border">
                  {new Date(tenantConfig.createdat).toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Prompt Atual</Label>
                <div className="p-3 bg-gray-50 rounded border max-h-32 overflow-y-auto">
                  {tenantConfig.prompt ? (
                    <pre className="text-xs whitespace-pre-wrap">{tenantConfig.prompt}</pre>
                  ) : (
                    <span className="text-gray-500 text-sm">Nenhum prompt configurado</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
