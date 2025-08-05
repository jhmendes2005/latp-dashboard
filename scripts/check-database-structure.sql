-- Script para verificar a estrutura do banco de dados
-- Verifica se todas as tabelas e colunas necessárias existem

-- Verificar tabela tenantsconfigs
SELECT 'tenantsconfigs' as tabela, 
       COUNT(*) as registros,
       string_agg(column_name, ', ' ORDER BY ordinal_position) as colunas
FROM tenantsconfigs, information_schema.columns 
WHERE table_name = 'tenantsconfigs'
GROUP BY 1;

-- Verificar tabela available_tools
SELECT 'available_tools' as tabela, 
       COUNT(*) as registros,
       string_agg(column_name, ', ' ORDER BY ordinal_position) as colunas
FROM available_tools, information_schema.columns 
WHERE table_name = 'available_tools'
GROUP BY 1;

-- Verificar tabela tenant_tools
SELECT 'tenant_tools' as tabela, 
       COUNT(*) as registros,
       string_agg(column_name, ', ' ORDER BY ordinal_position) as colunas
FROM tenant_tools, information_schema.columns 
WHERE table_name = 'tenant_tools'
GROUP BY 1;

-- Verificar tabela prompt_components
SELECT 'prompt_components' as tabela, 
       COUNT(*) as registros,
       string_agg(column_name, ', ' ORDER BY ordinal_position) as colunas
FROM prompt_components, information_schema.columns 
WHERE table_name = 'prompt_components'
GROUP BY 1;

-- Verificar se tenant_tools tem as colunas necessárias
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'tenant_tools'
ORDER BY ordinal_position;

-- Verificar dados de exemplo
SELECT 'Tenants' as tipo, COUNT(*) as total FROM tenantsconfigs
UNION ALL
SELECT 'Available Tools' as tipo, COUNT(*) as total FROM available_tools
UNION ALL
SELECT 'Tenant Tools' as tipo, COUNT(*) as total FROM tenant_tools
UNION ALL
SELECT 'Prompt Components' as tipo, COUNT(*) as total FROM prompt_components;
