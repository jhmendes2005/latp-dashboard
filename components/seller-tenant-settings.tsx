"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Settings, Save, AlertTriangle, CheckCircle, Eye, EyeOff } from 'lucide-react'

interface TenantConfig {
  tenantid: string
  tenantname: string
  delaytime: number
  prompt?: string
  estoque_tipo?: string
  estoque_api_url?: string
  apiurl?: string
  bearertoken?: string
}

interface SellerTenantSettingsProps {
  tenantId: string
}

export default function SellerTenantSettings({ tenantId }: SellerTenantSettingsProps) {
  const [config, setConfig] = useState<TenantConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [showBearerToken, setShowBearerToken] = useState(false)

  useEffect(() => {
    fetchTenantConfig()
  }, [tenantId])

  const fetchTenantConfig = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tenants?tenantid=${tenantId}`)
      
      if (!response.ok) {
        throw new Error("Erro ao carregar configurações")
      }

      const data = await response.json()
      if (data && data.length > 0) {
        setConfig(data[0])
      }
    } catch (err: any) {
      setError(err.message || "Erro ao carregar configurações")
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!config) return

    try {
      setSaving(true)
      setError("")
      setSuccess("")

      const response = await fetch("/api/tenants", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })

      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.error || "Erro ao salvar configurações")
      }

      setSuccess("Configurações salvas com sucesso!")
      
      // Limpar mensagem de sucesso após 3 segundos
      setTimeout(() => setSuccess(""), 3000)
    } catch (err: any) {
      setError(err.message || "Erro ao salvar configurações")
    } finally {
      setSaving(false)
    }
  }

  const updateConfig = (field: keyof TenantConfig, value: any) => {
    if (!config) return
    setConfig({ ...config, [field]: value })
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Carregando configurações...</div>
        </CardContent>
      </Card>
    )
  }

  if (!config) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            Nenhuma configuração encontrada para este lojista.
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
            <Settings className="h-5 w-5" />
            Configurações do Lojista
          </CardTitle>
          <CardDescription>
            Configure as informações básicas e integrações do seu negócio
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          {/* Informações Básicas */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-medium">Informações Básicas</h3>
              <p className="text-sm text-muted-foreground">
                Configure as informações principais do seu negócio
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tenantname">Nome do Lojista</Label>
                <Input
                  id="tenantname"
                  value={config.tenantname}
                  onChange={(e) => updateConfig("tenantname", e.target.value)}
                  placeholder="Nome da sua loja"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="delaytime">Tempo de Resposta (segundos)</Label>
                <Input
                  id="delaytime"
                  type="number"
                  value={config.delaytime}
                  onChange={(e) => updateConfig("delaytime", parseInt(e.target.value) || 40)}
                  placeholder="40"
                  min="1"
                  max="300"
                />
                <p className="text-xs text-muted-foreground">
                  Tempo de espera antes de enviar respostas automáticas
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prompt">Prompt Personalizado</Label>
              <Textarea
                id="prompt"
                value={config.prompt || ""}
                onChange={(e) => updateConfig("prompt", e.target.value)}
                placeholder="Digite aqui instruções específicas para o assistente..."
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                Instruções personalizadas que o assistente seguirá nas conversas
              </p>
            </div>
          </div>

          {/* Configurações de Estoque */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-medium">Configurações de Estoque</h3>
              <p className="text-sm text-muted-foreground">
                Configure como o sistema acessa e gerencia seu estoque
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="estoque_tipo">Tipo de Estoque</Label>
              <Select
                value={config.estoque_tipo || "Manual"}
                onValueChange={(value) => updateConfig("estoque_tipo", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo de estoque" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Manual">Manual</SelectItem>
                  <SelectItem value="API Externa">API Externa</SelectItem>
                  <SelectItem value="CSV">CSV</SelectItem>
                  <SelectItem value="XML">XML</SelectItem>
                  <SelectItem value="Altimus">Altimus</SelectItem>
                  <SelectItem value="Boom">Boom</SelectItem>
                  <SelectItem value="RevendaMais">RevendaMais</SelectItem>
                  <SelectItem value="Outro">Outro</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Escolha como o sistema deve acessar as informações do seu estoque
              </p>
            </div>

            {(config.estoque_tipo === "API Externa" || 
              config.estoque_tipo === "CSV" || 
              config.estoque_tipo === "XML" ||
              config.estoque_tipo === "Altimus" ||
              config.estoque_tipo === "Boom" ||
              config.estoque_tipo === "RevendaMais") && (
              <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                <div className="space-y-2">
                  <Label htmlFor="estoque_api_url">URL do Estoque</Label>
                  <Input
                    id="estoque_api_url"
                    value={config.estoque_api_url || ""}
                    onChange={(e) => updateConfig("estoque_api_url", e.target.value)}
                    placeholder="https://api.exemplo.com/estoque"
                    type="url"
                  />
                  <p className="text-xs text-muted-foreground">
                    URL para sincronização do estoque
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="apiurl">URL da API</Label>
                  <Input
                    id="apiurl"
                    value={config.apiurl || ""}
                    onChange={(e) => updateConfig("apiurl", e.target.value)}
                    placeholder="https://api.exemplo.com"
                    type="url"
                  />
                  <p className="text-xs text-muted-foreground">
                    URL base da sua API de estoque
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bearertoken">Token de Autenticação</Label>
                  <div className="relative">
                    <Input
                      id="bearertoken"
                      type={showBearerToken ? "text" : "password"}
                      value={config.bearertoken || ""}
                      onChange={(e) => updateConfig("bearertoken", e.target.value)}
                      placeholder="Bearer token ou API key"
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowBearerToken(!showBearerToken)}
                    >
                      {showBearerToken ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Token para autenticação na API (será criptografado)
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving}>
              <Save className="w-4 h-4 mr-2" />
              {saving ? "Salvando..." : "Salvar Configurações"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
