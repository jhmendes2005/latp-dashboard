-- Script para corrigir preços nulos nos veículos
-- Primeiro, vamos ver quantos veículos têm preços nulos
SELECT 
    COUNT(*) as total_veiculos,
    COUNT(CASE WHEN preco IS NULL THEN 1 END) as precos_null,
    COUNT(CASE WHEN preco = 0 THEN 1 END) as precos_zero,
    COUNT(CASE WHEN preco > 0 THEN 1 END) as precos_com_valor
FROM veiculos;

-- Vamos ver alguns exemplos de veículos com preços nulos
SELECT 
    id,
    marca,
    modelo,
    ano,
    preco,
    createdat
FROM veiculos 
WHERE preco IS NULL 
ORDER BY createdat DESC 
LIMIT 10;

-- Atualizar preços nulos para 0 (temporariamente para teste)
-- DESCOMENTE A LINHA ABAIXO APENAS SE QUISER FAZER A CORREÇÃO
-- UPDATE veiculos SET preco = 0 WHERE preco IS NULL;

-- Verificar se existem outros campos com problemas similares
SELECT 
    COUNT(*) as total,
    COUNT(CASE WHEN km IS NULL THEN 1 END) as km_null,
    COUNT(CASE WHEN ano IS NULL THEN 1 END) as ano_null,
    COUNT(CASE WHEN combustivel IS NULL THEN 1 END) as combustivel_null,
    COUNT(CASE WHEN cor IS NULL THEN 1 END) as cor_null
FROM veiculos;

-- Ver a estrutura da tabela para entender os tipos
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'veiculos' 
AND column_name IN ('preco', 'km', 'ano')
ORDER BY ordinal_position;
