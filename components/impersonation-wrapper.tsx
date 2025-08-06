"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import ImpersonationBanner from "./impersonation-banner"

interface ImpersonationWrapperProps {
  children: React.ReactNode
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
  }
}

export default function ImpersonationWrapper({ children }: ImpersonationWrapperProps) {
  const [impersonationData, setImpersonationData] = useState<ImpersonationData | null>(null)
  const router = useRouter()

  useEffect(() => {
    const checkImpersonation = () => {
      try {
        const storedData = sessionStorage.getItem("impersonation")
        if (storedData) {
          const data = JSON.parse(storedData)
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
      }
    }

    // Verificar inicialmente
    checkImpersonation()

    // Verificar quando o sessionStorage muda
    const handleStorageChange = () => {
      checkImpersonation()
    }

    window.addEventListener("storage", handleStorageChange)
    
    // Verificar periodicamente (para mudanças na mesma aba)
    const interval = setInterval(checkImpersonation, 1000)

    return () => {
      window.removeEventListener("storage", handleStorageChange)
      clearInterval(interval)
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

  return (
    <>
      {impersonationData && (
        <ImpersonationBanner
          adminUser={impersonationData.adminUser}
          impersonatedUser={impersonationData.impersonatedUser}
          onExitImpersonation={handleExitImpersonation}
        />
      )}
      {children}
    </>
  )
}
