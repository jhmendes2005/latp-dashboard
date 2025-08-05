-- Criar tabela para componentes do prompt
CREATE TABLE IF NOT EXISTS prompt_components (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  component_type VARCHAR(50) NOT NULL,
  component_key VARCHAR(100) NOT NULL,
  component_value TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(tenant_id, component_type, component_key)
);

-- Criar tabela para ferramentas disponíveis
CREATE TABLE IF NOT EXISTS available_tools (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tool_name VARCHAR(100) NOT NULL UNIQUE,
  tool_description TEXT NOT NULL,
  tool_category VARCHAR(50) NOT NULL,
  tool_config JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar tabela para ferramentas habilitadas por tenant
CREATE TABLE IF NOT EXISTS tenant_tools (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  tool_id UUID NOT NULL REFERENCES available_tools(id) ON DELETE CASCADE,
  is_enabled BOOLEAN DEFAULT true,
  custom_config JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(tenant_id, tool_id)
);

-- Inserir ferramentas padrão
INSERT INTO available_tools (tool_name, tool_description, tool_category) VALUES
('estoque_veiculos', 'Consulta a base de dados para verificar: valores, estoque, quilometragem exata e especificações técnicas de um ou mais veículos.', 'estoque'),
('qualificar_intencao', 'Identifica a intenção do cliente: 1) Troca 2) Financiamento 3) Detalhes técnicos 4) Falar com vendedor.', 'qualificacao'),
('verificar_expediente', 'Checa se está dentro do horário comercial.', 'comunicacao'),
('send_to_sales', 'Transfere o lead para um vendedor humano APENAS após a coleta dos dados necessários e confirmação do interesse em um veículo específico.', 'transferencia'),
('send_images', 'Envia imagens de um veículo específico para o cliente. A ferramenta precisa do modelo completo do veículo que o cliente deseja imagem.', 'comunicacao'),
('calcular_financiamento', 'Calcula simulações de financiamento com base nos dados do cliente e valor do veículo.', 'qualificacao'),
('agendar_visita', 'Agenda visitas dos clientes à loja, verificando disponibilidade de horários.', 'comunicacao')
ON CONFLICT (tool_name) DO NOTHING;

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_prompt_components_tenant_id ON prompt_components(tenant_id);
CREATE INDEX IF NOT EXISTS idx_prompt_components_type ON prompt_components(component_type);
CREATE INDEX IF NOT EXISTS idx_tenant_tools_tenant_id ON tenant_tools(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_tools_enabled ON tenant_tools(tenant_id, is_enabled);

-- Habilitar RLS
ALTER TABLE prompt_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE available_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_tools ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para prompt_components
CREATE POLICY "Users can view their tenant prompt components" ON prompt_components
  FOR SELECT USING (
    tenant_id IN (
      SELECT tenantid FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can manage their tenant prompt components" ON prompt_components
  FOR ALL USING (
    tenant_id IN (
      SELECT tenantid FROM users WHERE id = auth.uid()
    )
  );

-- Políticas RLS para available_tools (todos podem ver)
CREATE POLICY "Everyone can view available tools" ON available_tools
  FOR SELECT USING (is_active = true);

-- Políticas RLS para tenant_tools
CREATE POLICY "Users can view their tenant tools" ON tenant_tools
  FOR SELECT USING (
    tenant_id IN (
      SELECT tenantid FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can manage their tenant tools" ON tenant_tools
  FOR ALL USING (
    tenant_id IN (
      SELECT tenantid FROM users WHERE id = auth.uid()
    )
  );
