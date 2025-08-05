-- Adicionar coluna prompt na tabela tenantsconfigs se não existir
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'tenantsconfigs' 
        AND column_name = 'prompt'
    ) THEN
        ALTER TABLE tenantsconfigs ADD COLUMN prompt text;
        PRINT 'Coluna prompt adicionada à tabela tenantsconfigs';
    ELSE
        PRINT 'Coluna prompt já existe na tabela tenantsconfigs';
    END IF;
END $$;

-- Verificar a estrutura da tabela
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'tenantsconfigs' 
ORDER BY ordinal_position;
