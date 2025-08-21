-- Script para atualizar preços nulos com valores de exemplo
-- ATENÇÃO: Este script é apenas um exemplo. Ajuste os valores conforme necessário.

-- Primeiro, vamos ver os veículos com preços nulos
SELECT 
    id,
    marca,
    modelo,
    ano,
    preco,
    tenantid
FROM veiculos 
WHERE preco IS NULL 
ORDER BY marca, modelo, ano
LIMIT 10;

-- Exemplo de como atualizar preços baseado em marca/modelo/ano
-- DESCOMENTE E AJUSTE OS VALORES CONFORME NECESSÁRIO:

-- Renault Kardian 2025
-- UPDATE veiculos 
-- SET preco = 85000.00 
-- WHERE marca = 'RENAULT' 
-- AND modelo = 'KARDIAN' 
-- AND ano = 2025 
-- AND preco IS NULL;

-- Ou atualizar todos os preços nulos para um valor padrão (ex: 50000)
-- UPDATE veiculos 
-- SET preco = 50000.00 
-- WHERE preco IS NULL;

-- Verificar quantos foram atualizados
SELECT 
    COUNT(*) as total_veiculos,
    COUNT(CASE WHEN preco IS NULL THEN 1 END) as ainda_null,
    COUNT(CASE WHEN preco > 0 THEN 1 END) as com_preco,
    AVG(CASE WHEN preco > 0 THEN preco END) as preco_medio
FROM veiculos;
