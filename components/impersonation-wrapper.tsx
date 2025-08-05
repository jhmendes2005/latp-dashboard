"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import ImpersonationBanner from "@/components/impersonation-banner"
import TenantDashboard from "@/components/tenant-dashboard"
import ClientDashboard from "@/components/client-dashboard"

interface ImpersonationWrapperProps {
  adminUser: {
    id: string
    email: string
    name: string
  }
  children: React.ReactNode
}

interface ImpersonationData {
  impersonatedUser: {
    id: string
    email: string
    name: string
  }
  tenantConfig: any
  adminUser: {
    id: string
    email: string
    name: string
  }
}

export default function ImpersonationWrapper({ adminUser, children }: ImpersonationWrapperProps) {
  const [impersonationData, setImpersonationData] = useState<ImpersonationData | null>(null)
  const router = useRouter()

  useEffect(() => {
    // Verificar se há dados de impersonation no sessionStorage
    const storedData = sessionStorage.getItem("impersonation")
    if (storedData) {
      try {
        const data = JSON.parse(storedData)
        setImpersonationData(data)
      } catch (error) {
        console.error("Erro ao parsear dados de impersonation:", error)
        sessionStorage.removeItem("impersonation")
      }
    }
  }, [])

  const handleExitImpersonation = async () => {
    try {
      // Limpar dados de impersonation
      sessionStorage.removeItem("impersonation")
      setImpersonationData(null)

      // Fazer chamada para a API para limpar sessão se necessário
      await fetch("/api/admin/impersonate", { method: "DELETE" })

      // Refresh da página para voltar ao dashboard admin
      router.refresh()
    } catch (error) {
      console.error("Erro ao sair do modo impersonation:", error)
      // Mesmo com erro, limpar o estado local
      sessionStorage.removeItem("impersonation")
      setImpersonationData(null)
      router.refresh()
    }
  }

  // Se está em modo impersonation, mostrar a visualização do usuário impersonado
  if (impersonationData) {
    return (
      <div>
        <ImpersonationBanner
          adminUser={impersonationData.adminUser}
          impersonatedUser={impersonationData.impersonatedUser}
          onExitImpersonation={handleExitImpersonation}
        />
        {impersonationData.tenantConfig ? (
          <TenantDashboard tenantConfig={impersonationData.tenantConfig} />
        ) : (
          <ClientDashboard user={impersonationData.impersonatedUser} />
        )}
      </div>
    )
  }

  // Caso contrário, mostrar o dashboard admin normal
  return <>{children}</>
}
