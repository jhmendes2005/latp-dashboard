-- Criar tabela de ferramentas disponíveis
CREATE TABLE IF NOT EXISTS available_tools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tool_name VARCHAR(100) NOT NULL UNIQUE,
    tool_description TEXT NOT NULL,
    tool_category VARCHAR(50) NOT NULL,
    tool_config_schema JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar tabela de componentes do prompt
CREATE TABLE IF NOT EXISTS prompt_components (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    component_type VARCHAR(100) NOT NULL,
    component_key VARCHAR(100) NOT NULL,
    component_value TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, component_type, component_key)
);

-- Criar tabela de ferramentas por tenant
CREATE TABLE IF NOT EXISTS tenant_tools (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    tool_id INTEGER REFERENCES available_tools(id),
    is_enabled BOOLEAN DEFAULT false,
    custom_config JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, tool_id)
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_prompt_components_tenant_id ON prompt_components(tenant_id);
CREATE INDEX IF NOT EXISTS idx_prompt_components_type ON prompt_components(component_type);
CREATE INDEX IF NOT EXISTS idx_tenant_tools_tenant_id ON tenant_tools(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_tools_enabled ON tenant_tools(is_enabled);
CREATE INDEX IF NOT EXISTS idx_available_tools_category ON available_tools(tool_category);
CREATE INDEX IF NOT EXISTS idx_available_tools_active ON available_tools(is_active);

-- Inserir ferramentas padrão se a tabela estiver vazia
INSERT INTO available_tools (tool_name, tool_description, tool_category, tool_config_schema) 
VALUES 
    ('Consulta de Estoque', 'Consulta preços e disponibilidade de veículos no estoque', 'estoque', '{"api_url": {"type": "string", "required": true}, "api_key": {"type": "string", "required": false}}'),
    ('Qualificação de Lead', 'Identifica intenções de compra e qualifica potenciais clientes', 'vendas', '{"qualification_questions": {"type": "array", "required": true}}'),
    ('Transferência para Vendedor', 'Transfere leads qualificados para vendedores humanos', 'vendas', '{"transfer_conditions": {"type": "object", "required": true}}'),
    ('Calculadora de Financiamento', 'Calcula parcelas e condições de financiamento', 'financeiro', '{"interest_rates": {"type": "object", "required": true}}'),
    ('Consulta de Cliente', 'Busca informações de clientes no CRM', 'crm', '{"crm_integration": {"type": "object", "required": true}}'),
    ('Agendamento de Visita', 'Agenda visitas e test drives para clientes', 'atendimento', '{"calendar_integration": {"type": "object", "required": false}}'),
    ('Envio de Imagens', 'Envia fotos dos veículos para os clientes', 'atendimento', '{"image_storage": {"type": "string", "required": true}}'),
    ('Histórico de Conversas', 'Acessa histórico de conversas anteriores do cliente', 'crm', '{"chat_history_api": {"type": "string", "required": true}}'),
    ('verificar_expediente', 'Verifica se está dentro do horário comercial da empresa', 'comunicacao', '{}'),
    ('send_images', 'Envia imagens de veículos específicos para o cliente', 'comunicacao', '{}'),
    ('avaliar_troca', 'Avalia veículos para troca e calcula valores', 'estoque', '{}'),
    ('estoque_veiculos', 'Consulta a base de dados para verificar valores, estoque, quilometragem exata e especificações técnicas de veículos', 'estoque', '{}'),
    ('qualificar_intencao', 'Identifica a intenção do cliente: Troca, Financiamento, Detalhes técnicos ou Falar com vendedor', 'qualificacao', '{}'),
    ('calcular_financiamento', 'Calcula simulações de financiamento baseado no perfil do cliente', 'qualificacao', '{}'),
    ('send_to_sales', 'Transfere o lead qualificado para um vendedor humano', 'transferencia', '{}')
ON CONFLICT (tool_name) DO NOTHING;

-- Inserir dados de exemplo para o tenant 13
INSERT INTO prompt_components (tenant_id, component_type, component_key, component_value) VALUES
('13', 'identity', 'assistant_name', 'Laura'),
('13', 'identity', 'identity', 'Consultora Comercial Digital'),
('13', 'identity', 'business_name', 'LeadAutoPRO'),
('13', 'business_info', 'endereco', 'Rua das Concessionárias, 123 - Centro Automotivo - São Paulo/SP'),
('13', 'business_info', 'horario_funcionamento', 'Segunda a sexta-feira das 08:00 às 18:00, Sábados das 08:00 às 14:00'),
('13', 'business_info', 'telefone', '(11) 3456-7890'),
('13', 'business_info', 'whatsapp', '(11) 99876-5432'),
('13', 'personality', 'tone', 'Proativa e consultiva, mantendo um tom amigável e profissional'),
('13', 'personality', 'emojis', 'Uso estratégico para criar conexão (1-2 por mensagem)'),
('13', 'personality', 'response_length', 'Respostas curtas e diretas (idealmente 2-3 frases)'),
('13', 'personality', 'personalization', 'Usar nome do cliente quando possível e personalizar ofertas')
ON CONFLICT (tenant_id, component_type, component_key) DO UPDATE SET
component_value = EXCLUDED.component_value,
updated_at = CURRENT_TIMESTAMP;

-- Ativar algumas ferramentas para o tenant 13
INSERT INTO tenant_tools (tenant_id, tool_id, is_enabled, custom_config) VALUES
('13', 1, true, '{"api_url": "https://estoque.altimus.com.br/api/estoquejson", "api_key": "12345"}'),
('13', 2, true, '{"qualification_questions": ["Qual é o seu interesse em veículos?", "Qual é o seu orçamento?"]}'),
('13', 3, true, '{"transfer_conditions": {"min_score": 80}}'),
('13', 4, true, '{"interest_rates": {"fixed": 0.89, "variable": [1.19, 1.49]}}'),
('13', 5, true, '{"crm_integration": {"endpoint": "https://crm.altimus.com.br/api"}}'),
('13', 6, true, '{"calendar_integration": {"service": "google"}}'),
('13', 7, true, '{"image_storage": "s3"}}'),
('13', 8, true, '{"chat_history_api": "https://chat.altimus.com.br/api"}}')
ON CONFLICT (tenant_id, tool_id) DO UPDATE SET
is_enabled = EXCLUDED.is_enabled,
custom_config = EXCLUDED.custom_config,
updated_at = CURRENT_TIMESTAMP;

-- Verificar dados inseridos
SELECT 
    tool_category,
    COUNT(*) as quantidade,
    STRING_AGG(tool_name, ', ') as ferramentas
FROM available_tools 
WHERE is_active = true
GROUP BY tool_category
ORDER BY tool_category;

-- Mostrar total
SELECT COUNT(*) as total_ferramentas_ativas FROM available_tools WHERE is_active = true;

-- Comentários para documentação
COMMENT ON TABLE available_tools IS 'Tabela com todas as ferramentas disponíveis no sistema';
COMMENT ON TABLE prompt_components IS 'Componentes personalizáveis do prompt por tenant';
COMMENT ON TABLE tenant_tools IS 'Configuração de ferramentas ativadas por tenant';
