"use client"

import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { UserCheck, LogOut } from 'lucide-react'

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
    <Alert className="border-orange-200 bg-orange-50 text-orange-800 mb-0 rounded-none">
      <UserCheck className="h-4 w-4" />
      <AlertDescription className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <span>
            <strong>Modo Impersonation:</strong> Você ({adminUser.name}) está visualizando como{" "}
            <strong>{impersonatedUser.name}</strong> ({impersonatedUser.email})
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onExitImpersonation}
          className="bg-white hover:bg-orange-100 border-orange-300 text-orange-800"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sair do Modo
        </Button>
      </AlertDescription>
    </Alert>
  )
}
