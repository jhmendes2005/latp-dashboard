"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, Database, Link, Clock, User, CheckCircle, AlertCircle, Copy, Eye, EyeOff } from "lucide-react"
import { useState } from "react"

interface TenantConfig {
  tenantid: string
  ownerid: string
  tenantname: string
  delaytime: number
  active: boolean
  createdat: string
  estoque_tipo?: string
  estoque_api_url?: string
  owner_user_id?: string
  prompt?: string
  n8nhistorychatprefix?: string
  apiurl?: string
  bearertoken?: string
}

interface TenantConfigSummaryProps {
  tenantConfig: TenantConfig
}

export default function TenantConfigSummary({ tenantConfig }: TenantConfigSummaryProps) {
  const [showSensitiveData, setShowSensitiveData] = useState(false)

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    // Aqui você pode adicionar uma notificação de sucesso
  }

  const maskSensitiveData = (data: string) => {
    if (!data) return "Não configurado"
    if (!showSensitiveData) {
      return "*".repeat(Math.min(data.length, 20))
    }
    return data
  }

  const getConfigurationScore = () => {
    let score = 0
    let total = 0

    // Configurações básicas (peso 2)
    if (tenantConfig.tenantname) score += 2
    total += 2

    if (tenantConfig.ownerid) score += 2
    total += 2

    // Configurações de estoque (peso 3)
    if (tenantConfig.estoque_tipo) score += 3
    total += 3

    if (tenantConfig.estoque_api_url) score += 2
    total += 2

    // Configurações de integração (peso 1 cada)
    if (tenantConfig.apiurl) score += 1
    total += 1

    if (tenantConfig.bearertoken) score += 1
    total += 1

    if (tenantConfig.n8nhistorychatprefix) score += 1
    total += 1

    // Configuração de IA (peso 2)
    if (tenantConfig.prompt) score += 2
    total += 2

    return Math.round((score / total) * 100)
  }

  const configScore = getConfigurationScore()

  return (
    <div className="space-y-6">
      {/* Score de Configuração */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5" />
              <span>Status da Configuração</span>
            </span>
            <Badge variant={configScore >= 80 ? "default" : configScore >= 60 ? "secondary" : "destructive"}>
              {configScore}% Completo
            </Badge>
          </CardTitle>
          <CardDescription>Nível de completude das configurações do seu tenant</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-300 ${
                configScore >= 80 ? "bg-green-500" : configScore >= 60 ? "bg-yellow-500" : "bg-red-500"
              }`}
              style={{ width: `${configScore}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {configScore >= 80
              ? "Configuração completa! Seu tenant está pronto para uso."
              : configScore >= 60
                ? "Configuração boa, mas algumas melhorias são recomendadas."
                : "Configuração incompleta. Complete as configurações para melhor funcionamento."}
          </p>
        </CardContent>
      </Card>

      {/* Informações Básicas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Building2 className="w-5 h-5" />
            <span>Informações Básicas</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-500">ID do Tenant</label>
              <div className="flex items-center space-x-2">
                <code className="text-sm bg-gray-100 px-2 py-1 rounded">{tenantConfig.tenantid}</code>
                <Button variant="ghost" size="sm" onClick={() => copyToClipboard(tenantConfig.tenantid, "Tenant ID")}>
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Nome da Empresa</label>
              <p className="text-sm">{tenantConfig.tenantname || "Não configurado"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">ID do Proprietário</label>
              <p className="text-sm">{tenantConfig.ownerid || "Não configurado"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Delay (segundos)</label>
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span className="text-sm">{tenantConfig.delaytime}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configurações de Estoque */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Database className="w-5 h-5" />
            <span>Configurações de Estoque</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Tipo de Estoque</label>
              <div className="flex items-center space-x-2">
                {tenantConfig.estoque_tipo ? (
                  <Badge variant="outline">{tenantConfig.estoque_tipo}</Badge>
                ) : (
                  <span className="text-sm text-gray-400">Não configurado</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">URL da API de Estoque</label>
              <p className="text-sm font-mono">{tenantConfig.estoque_api_url || "Não configurado"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configurações de Integração */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center space-x-2">
              <Link className="w-5 h-5" />
              <span>Integrações</span>
            </span>
            <Button variant="ghost" size="sm" onClick={() => setShowSensitiveData(!showSensitiveData)}>
              {showSensitiveData ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showSensitiveData ? "Ocultar" : "Mostrar"}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-500">URL da API Principal</label>
              <p className="text-sm font-mono">{tenantConfig.apiurl || "Não configurado"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Bearer Token</label>
              <div className="flex items-center space-x-2">
                <p className="text-sm font-mono">{maskSensitiveData(tenantConfig.bearertoken || "")}</p>
                {tenantConfig.bearertoken && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(tenantConfig.bearertoken!, "Bearer Token")}
                  >
                    <Copy className="w-3 h-3" />
                  </Button>
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Prefixo N8N</label>
              <p className="text-sm font-mono">{tenantConfig.n8nhistorychatprefix || "Não configurado"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status do Sistema */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <User className="w-5 h-5" />
            <span>Status do Sistema</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {tenantConfig.active ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500" />
              )}
              <span className="text-sm">{tenantConfig.active ? "Tenant Ativo" : "Tenant Inativo"}</span>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Criado em</p>
              <p className="text-sm">{new Date(tenantConfig.createdat).toLocaleDateString("pt-BR")}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recomendações */}
      {configScore < 80 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-yellow-500" />
              <span>Recomendações</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {!tenantConfig.estoque_tipo && (
                <li className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full" />
                  <span>Configure o tipo de estoque para melhor integração</span>
                </li>
              )}
              {!tenantConfig.estoque_api_url && tenantConfig.estoque_tipo && (
                <li className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full" />
                  <span>Adicione a URL da API de estoque</span>
                </li>
              )}
              {!tenantConfig.bearertoken && (
                <li className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full" />
                  <span>Configure o Bearer Token para autenticação</span>
                </li>
              )}
              {!tenantConfig.prompt && (
                <li className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  <span>Use o Configurador de IA para personalizar sua assistente</span>
                </li>
              )}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
