-- Verificar se o campo 'valor' existe e seus dados
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'vehicles' 
  AND column_name IN ('valor', 'preco');

-- Verificar dados do campo valor
SELECT 
  id,
  marca,
  modelo,
  ano,
  valor,
  CASE 
    WHEN valor IS NULL THEN 'NULL'
    WHEN valor = 0 THEN 'ZERO'
    ELSE 'TEM_VALOR'
  END as status_valor,
  LENGTH(valor::text) as tamanho_valor
FROM vehicles 
WHERE tenantid = '9'
ORDER BY createdat DESC 
LIMIT 10;

-- Estatísticas dos valores
SELECT 
  COUNT(*) as total_veiculos,
  COUNT(valor) as com_valor,
  COUNT(*) - COUNT(valor) as sem_valor,
  AVG(valor) as valor_medio,
  MIN(valor) as valor_minimo,
  MAX(valor) as valor_maximo
FROM vehicles 
WHERE tenantid = '9';
