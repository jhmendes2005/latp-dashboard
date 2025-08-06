-- Limpar todos os componentes corrompidos com estruturas JSON aninhadas
DELETE FROM prompt_components 
WHERE component_value LIKE '%{"name":%' 
   OR component_value LIKE '%"role":{%'
   OR component_value LIKE '%"company":%';

-- Verificar se ainda existem dados corrompidos
SELECT 
  id,
  tenant_id,
  component_type,
  component_key,
  component_value,
  created_at
FROM prompt_components 
WHERE component_value LIKE '%{%' 
  AND component_value LIKE '%}%'
  AND (
    component_value LIKE '%"name":%' 
    OR component_value LIKE '%"role":%'
    OR component_value LIKE '%"company":%'
  )
ORDER BY tenant_id, component_type, component_key;

-- Mostrar todos os componentes restantes para verificação
SELECT 
  tenant_id,
  component_type,
  component_key,
  component_value,
  LENGTH(component_value) as value_length
FROM prompt_components 
ORDER BY tenant_id, component_type, component_key;
