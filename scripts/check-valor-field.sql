-- Script para verificar o campo "valor" na tabela veiculos
-- Verificar se o campo "valor" existe e seus dados
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'veiculos' 
AND column_name IN ('valor', 'preco')
ORDER BY column_name;

-- Verificar dados do campo valor
SELECT 
    id,
    marca,
    modelo,
    valor,
    pg_typeof(valor) as tipo_valor,
    CASE 
        WHEN valor IS NULL THEN 'NULL'
        WHEN valor = 0 THEN 'ZERO'
        WHEN valor > 0 THEN 'TEM_VALOR'
        ELSE 'OUTRO'
    END as status_valor
FROM veiculos 
WHERE tenantid = '9'
ORDER BY createdat DESC 
LIMIT 10;

-- Estatísticas do campo valor
SELECT 
    COUNT(*) as total_veiculos,
    COUNT(CASE WHEN valor IS NULL THEN 1 END) as valores_null,
    COUNT(CASE WHEN valor = 0 THEN 1 END) as valores_zero,
    COUNT(CASE WHEN valor > 0 THEN 1 END) as valores_positivos,
    AVG(CASE WHEN valor > 0 THEN valor END) as media_valores_positivos,
    MIN(CASE WHEN valor > 0 THEN valor END) as menor_valor,
    MAX(valor) as maior_valor
FROM veiculos 
WHERE tenantid = '9';
