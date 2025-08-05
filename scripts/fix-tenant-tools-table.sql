-- Script para corrigir a tabela tenant_tools
-- Adiciona as colunas created_at e updated_at se não existirem

DO $$
BEGIN
    -- Verificar e adicionar coluna created_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tenant_tools' 
        AND column_name = 'created_at'
    ) THEN
        ALTER TABLE tenant_tools ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Coluna created_at adicionada à tabela tenant_tools';
    ELSE
        RAISE NOTICE 'Coluna created_at já existe na tabela tenant_tools';
    END IF;

    -- Verificar e adicionar coluna updated_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tenant_tools' 
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE tenant_tools ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Coluna updated_at adicionada à tabela tenant_tools';
    ELSE
        RAISE NOTICE 'Coluna updated_at já existe na tabela tenant_tools';
    END IF;

    -- Atualizar registros existentes que não têm timestamps
    UPDATE tenant_tools 
    SET created_at = NOW(), updated_at = NOW() 
    WHERE created_at IS NULL OR updated_at IS NULL;

    RAISE NOTICE 'Tabela tenant_tools corrigida com sucesso!';
END $$;
