-- Adicionar configurações de horário de funcionamento à tabela tenantsconfigs
ALTER TABLE tenantsconfigs 
ADD COLUMN IF NOT EXISTS working_hours_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS working_days jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS working_start_time time DEFAULT '09:00:00',
ADD COLUMN IF NOT EXISTS working_end_time time DEFAULT '18:00:00',
ADD COLUMN IF NOT EXISTS timezone varchar(50) DEFAULT 'America/Sao_Paulo';

-- Comentários para documentar as colunas
COMMENT ON COLUMN tenantsconfigs.working_hours_enabled IS 'Habilita/desabilita controle de horário de funcionamento da IA';
COMMENT ON COLUMN tenantsconfigs.working_days IS 'Array com dias da semana que a IA funciona (0=domingo, 1=segunda, ..., 6=sábado)';
COMMENT ON COLUMN tenantsconfigs.working_start_time IS 'Horário de início do funcionamento da IA';
COMMENT ON COLUMN tenantsconfigs.working_end_time IS 'Horário de fim do funcionamento da IA';
COMMENT ON COLUMN tenantsconfigs.timezone IS 'Fuso horário para cálculo dos horários de funcionamento';

-- Exemplo de configuração padrão (segunda a sexta, 9h às 18h)
UPDATE tenantsconfigs 
SET working_days = '[1,2,3,4,5]'::jsonb 
WHERE working_days = '[]'::jsonb;
