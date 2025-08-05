-- Script para corrigir a estrutura da tabela available_tools e inserir ferramentas padrão

-- Verificar se a tabela available_tools existe
DO $$
BEGIN
    -- Criar tabela available_tools se não existir
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'available_tools') THEN
        CREATE TABLE available_tools (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tool_name VARCHAR(255) NOT NULL,
            tool_description TEXT,
            tool_category VARCHAR(100),
            tool_config_schema JSONB,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        RAISE NOTICE 'Tabela available_tools criada';
    ELSE
        RAISE NOTICE 'Tabela available_tools já existe';
    END IF;

    -- Remover coluna tool_config_schema se existir (causa problemas)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'available_tools' 
        AND column_name = 'tool_config_schema'
    ) THEN
        ALTER TABLE available_tools DROP COLUMN tool_config_schema;
        RAISE NOTICE 'Coluna tool_config_schema removida da tabela available_tools';
    END IF;
END $$;

-- Inserir ferramentas padrão se não existirem
INSERT INTO available_tools (id, tool_name, tool_description, tool_category, is_active)
VALUES 
    ('3c1cb264-a156-45da-a463-b753d2bd2476', 'estoque_veiculos', 'Consulta a base de dados para verificar valores, estoque, quilometragem exata e especificações técnicas de veículos', 'estoque', true),
    ('ecfa0bfa-8952-4b64-be4f-cf9a3c98f040', 'avaliar_troca', 'Avalia veículos para troca e calcula valores', 'estoque', true),
    ('37dbe0b1-8a5d-42a0-b7dd-0f68b50841a0', 'qualificar_intencao', 'Identifica a intenção do cliente: Troca, Financiamento, Detalhes técnicos ou Falar com vendedor', 'qualificacao', true),
    ('ef09180a-08c4-43da-bd09-da49ad3b096c', 'calcular_financiamento', 'Calcula simulações de financiamento baseado no perfil do cliente', 'qualificacao', true),
    ('78736abc-1c59-4731-8f03-becd5bfe4d15', 'send_to_sales', 'Transfere o lead qualificado para um vendedor humano', 'transferencia', true),
    ('3564e7ee-8995-4fec-b393-0352678865bc', 'send_images', 'Envia imagens de veículos específicos para o cliente', 'comunicacao', true),
    ('a4840f15-f052-464f-b275-aae480712104', 'verificar_expediente', 'Verifica se está dentro do horário comercial da empresa', 'comunicacao', true)
ON CONFLICT (id) DO UPDATE SET
    tool_name = EXCLUDED.tool_name,
    tool_description = EXCLUDED.tool_description,
    tool_category = EXCLUDED.tool_category,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Verificar resultado
SELECT 'Ferramentas inseridas/atualizadas' as status, COUNT(*) as total 
FROM available_tools WHERE is_active = true;
