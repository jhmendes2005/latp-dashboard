-- Adicionar campos para controle de desativação na tabela tenantsconfigs
ALTER TABLE tenantsconfigs 
ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS deactivation_internal_reason TEXT,
ADD COLUMN IF NOT EXISTS deactivation_client_reason TEXT,
ADD COLUMN IF NOT EXISTS reactivated_at TIMESTAMP WITH TIME ZONE;

-- Adicionar comentários para documentação
COMMENT ON COLUMN tenantsconfigs.deactivated_at IS 'Data e hora da desativação do lojista';
COMMENT ON COLUMN tenantsconfigs.deactivation_internal_reason IS 'Motivo interno para desativação (uso da empresa)';
COMMENT ON COLUMN tenantsconfigs.deactivation_client_reason IS 'Motivo para o cliente sobre a desativação';
COMMENT ON COLUMN tenantsconfigs.reactivated_at IS 'Data e hora da reativação do lojista';

-- Criar índice para consultas por status
CREATE INDEX IF NOT EXISTS idx_tenantsconfigs_active ON tenantsconfigs(active);
CREATE INDEX IF NOT EXISTS idx_tenantsconfigs_deactivated_at ON tenantsconfigs(deactivated_at) WHERE deactivated_at IS NOT NULL;

-- Verificar a estrutura da tabela
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'tenantsconfigs' 
ORDER BY ordinal_position;
