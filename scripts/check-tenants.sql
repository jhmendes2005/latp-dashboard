-- Verificar estrutura das tabelas principais
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name IN ('tenantsconfigs', 'prompt_components', 'tenant_tools', 'available_tools')
ORDER BY table_name, ordinal_position;

-- Verificar dados do tenant 13
SELECT 
    'tenantsconfigs' as tabela,
    tenantid,
    tenantname,
    ownerid,
    owner_user_id,
    active,
    delaytime
FROM tenantsconfigs 
WHERE tenantid = '13';

-- Verificar componentes do prompt para o tenant 13
SELECT 
    'prompt_components' as tabela,
    component_type,
    component_key,
    LEFT(component_value, 50) || '...' as component_value_preview,
    is_active,
    created_at
FROM prompt_components 
WHERE tenant_id = '13'
ORDER BY component_type, component_key;

-- Verificar ferramentas disponíveis
SELECT 
    'available_tools' as tabela,
    id,
    tool_name,
    tool_category,
    is_active
FROM available_tools
ORDER BY tool_category, tool_name;

-- Verificar ferramentas do tenant 13
SELECT 
    'tenant_tools' as tabela,
    tt.tenant_id,
    at.tool_name,
    at.tool_category,
    tt.is_enabled,
    tt.custom_config
FROM tenant_tools tt
JOIN available_tools at ON tt.tool_id = at.id
WHERE tt.tenant_id = '13'
ORDER BY at.tool_category, at.tool_name;

-- Verificar se existem outros tenants
SELECT 
    'outros_tenants' as info,
    COUNT(*) as total_tenants,
    COUNT(CASE WHEN active = true THEN 1 END) as tenants_ativos
FROM tenantsconfigs;

-- Verificar integridade dos dados
SELECT 
    'integridade' as verificacao,
    'prompt_components' as tabela,
    COUNT(*) as total_registros,
    COUNT(DISTINCT tenant_id) as tenants_com_componentes
FROM prompt_components
UNION ALL
SELECT 
    'integridade' as verificacao,
    'tenant_tools' as tabela,
    COUNT(*) as total_registros,
    COUNT(DISTINCT tenant_id) as tenants_com_ferramentas
FROM tenant_tools;
