"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "@/hooks/use-toast"
import { Clock, Calendar, Settings } from "lucide-react"

interface WorkingHoursConfig {
  working_hours_enabled: boolean
  working_days: number[]
  working_start_time: string
  working_end_time: string
  timezone: string
}

interface TenantWorkingHoursManagementProps {
  tenantId: string
}

const DAYS_OF_WEEK = [
  { value: 0, label: "Domingo" },
  { value: 1, label: "Segunda-feira" },
  { value: 2, label: "Terça-feira" },
  { value: 3, label: "Quarta-feira" },
  { value: 4, label: "Quinta-feira" },
  { value: 5, label: "Sexta-feira" },
  { value: 6, label: "Sábado" },
]

const TIMEZONES = [
  { value: "America/Sao_Paulo", label: "Brasília (GMT-3)" },
  { value: "America/Manaus", label: "Manaus (GMT-4)" },
  { value: "America/Rio_Branco", label: "Acre (GMT-5)" },
  { value: "America/Noronha", label: "Fernando de Noronha (GMT-2)" },
]

export default function TenantWorkingHoursManagement({ tenantId }: TenantWorkingHoursManagementProps) {
  const [config, setConfig] = useState<WorkingHoursConfig>({
    working_hours_enabled: false,
    working_days: [1, 2, 3, 4, 5], // Segunda a sexta por padrão
    working_start_time: "09:00",
    working_end_time: "18:00",
    timezone: "America/Sao_Paulo",
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadWorkingHours()
  }, [tenantId])

  const loadWorkingHours = async () => {
    try {
      const response = await fetch(`/api/tenants/working-hours?tenantId=${tenantId}`)
      if (response.ok) {
        const data = await response.json()
        setConfig({
          working_hours_enabled: data.working_hours_enabled || false,
          working_days: data.working_days || [1, 2, 3, 4, 5],
          working_start_time: data.working_start_time || "09:00",
          working_end_time: data.working_end_time || "18:00",
          timezone: data.timezone || "America/Sao_Paulo",
        })
      }
    } catch (error) {
      console.error("Erro ao carregar configurações de horário:", error)
      toast({
        title: "Erro",
        description: "Erro ao carregar configurações de horário",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await fetch(`/api/tenants/working-hours?tenantId=${tenantId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(config),
      })

      if (response.ok) {
        toast({
          title: "Sucesso",
          description: "Configurações de horário salvas com sucesso",
        })
      } else {
        throw new Error("Erro ao salvar")
      }
    } catch (error) {
      console.error("Erro ao salvar configurações:", error)
      toast({
        title: "Erro",
        description: "Erro ao salvar configurações de horário",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDayToggle = (dayValue: number, checked: boolean) => {
    if (checked) {
      setConfig((prev) => ({
        ...prev,
        working_days: [...prev.working_days, dayValue].sort(),
      }))
    } else {
      setConfig((prev) => ({
        ...prev,
        working_days: prev.working_days.filter((day) => day !== dayValue),
      }))
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Horários de Funcionamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Horários de Funcionamento da IA
        </CardTitle>
        <CardDescription>Configure os dias e horários em que a IA estará disponível para atendimento</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Habilitar/Desabilitar */}
        <div className="flex items-center space-x-2">
          <Switch
            id="working-hours-enabled"
            checked={config.working_hours_enabled}
            onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, working_hours_enabled: checked }))}
          />
          <Label htmlFor="working-hours-enabled">Controlar horários de funcionamento</Label>
        </div>

        {config.working_hours_enabled && (
          <>
            {/* Dias da Semana */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Dias de Funcionamento
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {DAYS_OF_WEEK.map((day) => (
                  <div key={day.value} className="flex items-center space-x-2">
                    <Checkbox
                      id={`day-${day.value}`}
                      checked={config.working_days.includes(day.value)}
                      onCheckedChange={(checked) => handleDayToggle(day.value, checked as boolean)}
                    />
                    <Label htmlFor={`day-${day.value}`} className="text-sm">
                      {day.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Horários */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-time">Horário de Início</Label>
                <Input
                  id="start-time"
                  type="time"
                  value={config.working_start_time}
                  onChange={(e) => setConfig((prev) => ({ ...prev, working_start_time: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end-time">Horário de Fim</Label>
                <Input
                  id="end-time"
                  type="time"
                  value={config.working_end_time}
                  onChange={(e) => setConfig((prev) => ({ ...prev, working_end_time: e.target.value }))}
                />
              </div>
            </div>

            {/* Fuso Horário */}
            <div className="space-y-2">
              <Label>Fuso Horário</Label>
              <Select
                value={config.timezone}
                onValueChange={(value) => setConfig((prev) => ({ ...prev, timezone: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Botão Salvar */}
        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Salvando...
            </>
          ) : (
            <>
              <Settings className="h-4 w-4 mr-2" />
              Salvar Configurações
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
