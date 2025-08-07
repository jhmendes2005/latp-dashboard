-- Limpar completamente todos os dados corrompidos
DELETE FROM prompt_components 
WHERE component_value LIKE '%{"%' 
   OR component_value LIKE '%"}%'
   OR component_value LIKE '%Laura%'
   OR component_value LIKE '%Ana Paula%';

-- Remover duplicatas, mantendo apenas o mais recente
DELETE FROM prompt_components 
WHERE id NOT IN (
    SELECT MAX(id) 
    FROM prompt_components 
    GROUP BY tenant_id, component_type, component_key
);

-- Limpar prompts corrompidos da tabela principal
UPDATE tenantsconfigs 
SET prompt = NULL 
WHERE prompt LIKE '%Laura%' 
   OR prompt LIKE '%Ana Paula%'
   OR prompt LIKE '%{"%{"%';

-- Verificar limpeza
SELECT 
    tenant_id,
    component_type,
    component_key,
    LEFT(component_value, 100) as valor_preview,
    created_at
FROM prompt_components 
ORDER BY tenant_id, component_type, created_at DESC;
