-- Script para debugar os preços dos veículos
-- Verificar os dados brutos na tabela
SELECT 
    id,
    marca,
    modelo,
    preco,
    pg_typeof(preco) as tipo_preco,
    CASE 
        WHEN preco IS NULL THEN 'NULL'
        WHEN preco = 0 THEN 'ZERO'
        WHEN preco::text = '0' THEN 'STRING_ZERO'
        ELSE 'TEM_VALOR'
    END as status_preco,
    combustivel,
    CASE 
        WHEN combustivel IS NULL THEN 'NULL'
        WHEN combustivel = '' THEN 'VAZIO'
        ELSE 'TEM_VALOR'
    END as status_combustivel
FROM veiculos 
WHERE tenantid = '9'
ORDER BY createdat DESC 
LIMIT 5;

-- Verificar se há algum padrão nos preços zerados
SELECT 
    COUNT(*) as total,
    COUNT(CASE WHEN preco IS NULL THEN 1 END) as precos_null,
    COUNT(CASE WHEN preco = 0 THEN 1 END) as precos_zero,
    COUNT(CASE WHEN preco > 0 THEN 1 END) as precos_positivos,
    AVG(CASE WHEN preco > 0 THEN preco END) as media_precos_positivos
FROM veiculos 
WHERE tenantid = '9';

-- Verificar alguns exemplos específicos
SELECT 
    id,
    marca,
    modelo,
    preco,
    preco::text as preco_como_texto,
    LENGTH(preco::text) as tamanho_preco
FROM veiculos 
WHERE tenantid = '9' 
AND id IN ('7072700_9', '7072701_9', '7072702_9')
ORDER BY id;
