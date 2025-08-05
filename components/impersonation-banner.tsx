"use client"

import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { User, ArrowLeft } from "lucide-react"

interface ImpersonationBannerProps {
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
  onExitImpersonation: () => void
}

export default function ImpersonationBanner({
  adminUser,
  impersonatedUser,
  onExitImpersonation,
}: ImpersonationBannerProps) {
  return (
    <Alert className="bg-orange-50 border-orange-200 mb-4">
      <User className="h-4 w-4 text-orange-600" />
      <AlertDescription className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-orange-800">
            <strong>Modo Impersonation:</strong> Você está visualizando como <strong>{impersonatedUser.name}</strong> (
            {impersonatedUser.email})
          </span>
        </div>
        <Button onClick={onExitImpersonation} variant="outline" size="sm" className="ml-4 bg-transparent">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar ao Admin
        </Button>
      </AlertDescription>
    </Alert>
  )
}
