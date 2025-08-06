"use client"

import { useState, useEffect } from "react"
import AdminDashboard from "./admin-dashboard"
import TenantDashboard from "./tenant-dashboard"
import ClientDashboard from "./client-dashboard"
import SellerDashboard from "./seller-dashboard"
import ImpersonationBanner from "./impersonation-banner"

interface ImpersonationDashboardProps {
  adminUser: {
    id: string
    email: string
    name: string
  }
}

interface ImpersonationData {
  isImpersonating: boolean
  adminUser: {
    id: string
    email: string
    name: string
  }
  impersonatedUser: {
    id: string
    email: string
    name: string
    role: string
  }
  tenantConfig?: any
  sellerData?: any
}

export default function ImpersonationDashboard({ adminUser }: ImpersonationDashboardProps) {
  const [impersonationData, setImpersonationData] = useState<ImpersonationData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkImpersonation = () => {
      try {
        const storedData = sessionStorage.getItem("impersonation")
        if (storedData) {
          const data = JSON.parse(storedData)
          console.log("🔍 Dados de impersonation encontrados:", data)
          if (data.isImpersonating) {
            setImpersonationData(data)
          } else {
            setImpersonationData(null)
          }
        } else {
          setImpersonationData(null)
        }
      } catch (error) {
        console.error("Erro ao verificar impersonation:", error)
        sessionStorage.removeItem("impersonation")
        setImpersonationData(null)
      } finally {
        setLoading(false)
      }
    }

    checkImpersonation()

    // Verificar mudanças no sessionStorage
    const handleStorageChange = () => {
      checkImpersonation()
    }

    window.addEventListener("storage", handleStorageChange)
    const interval = setInterval(checkImpersonation, 1000)

    return () => {
      window.removeEventListener("storage", handleStorageChange)
      clearInterval(interval)
    }
  }, [])

  const handleExitImpersonation = async () => {
    try {
      sessionStorage.removeItem("impersonation")
      setImpersonationData(null)
      
      // Fazer chamada para a API se necessário
      await fetch("/api/admin/impersonate", { method: "DELETE" })
    } catch (error) {
      console.error("Erro ao sair do modo impersonation:", error)
      sessionStorage.removeItem("impersonation")
      setImpersonationData(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
          <p className="mt-4">Carregando...</p>
        </div>
      </div>
    )
  }

  // Se está impersonando, mostrar o dashboard do usuário impersonado
  if (impersonationData && impersonationData.isImpersonating) {
    const { impersonatedUser, tenantConfig, sellerData } = impersonationData

    console.log("🎭 Renderizando impersonation:", {
      user: impersonatedUser,
      role: impersonatedUser.role,
      hasTenantConfig: !!tenantConfig,
      hasSellerData: !!sellerData
    })

    return (
      <div>
        <ImpersonationBanner
          adminUser={impersonationData.adminUser}
          impersonatedUser={impersonatedUser}
          onExitImpersonation={handleExitImpersonation}
        />
        {renderUserDashboard(impersonatedUser, tenantConfig, sellerData)}
      </div>
    )
  }

  // Caso contrário, mostrar o dashboard admin normal
  return <AdminDashboard user={adminUser} />
}

function renderUserDashboard(user: any, tenantConfig?: any, sellerData?: any) {
  console.log("🎯 Renderizando dashboard para:", {
    role: user.role,
    hasTenantConfig: !!tenantConfig,
    hasSellerData: !!sellerData
  })

  switch (user.role) {
    case "tenant":
      if (tenantConfig) {
        console.log("✅ Renderizando TenantDashboard com config:", tenantConfig)
        return <TenantDashboard tenantConfig={tenantConfig} />
      }
      console.log("⚠️ Usuário é tenant mas não tem config, renderizando ClientDashboard")
      return <ClientDashboard user={user} />
    case "seller":
      if (sellerData) {
        console.log("✅ Renderizando SellerDashboard com data:", sellerData)
        return <SellerDashboard user={{ id: user.id, email: user.email, name: sellerData.nome }} />
      }
      console.log("⚠️ Usuário é seller mas não tem data, renderizando ClientDashboard")
      return <ClientDashboard user={user} />
    case "user":
    default:
      console.log("✅ Renderizando ClientDashboard para usuário comum")
      return <ClientDashboard user={user} />
  }
}
