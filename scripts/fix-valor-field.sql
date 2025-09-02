-- Script para corrigir valores nulos no campo "valor"
-- Primeiro, verificar a situação atual
SELECT 
    COUNT(*) as total,
    COUNT(CASE WHEN valor IS NULL THEN 1 END) as valores_null,
    COUNT(CASE WHEN valor = 0 THEN 1 END) as valores_zero,
    COUNT(CASE WHEN valor > 0 THEN 1 END) as valores_com_preco
FROM veiculos;

-- Ver alguns exemplos de veículos sem valor
SELECT 
    id,
    marca,
    modelo,
    ano,
    valor,
    createdat
FROM veiculos 
WHERE valor IS NULL 
ORDER BY createdat DESC 
LIMIT 10;

-- Exemplo de como atualizar valores baseado em marca/modelo/ano
-- DESCOMENTE E AJUSTE OS VALORES CONFORME NECESSÁRIO:

-- Renault Kardian 2025
-- UPDATE veiculos 
-- SET valor = 85000.00 
-- WHERE marca = 'RENAULT' 
-- AND modelo = 'KARDIAN' 
-- AND ano = 2025 
-- AND valor IS NULL;

-- Ou atualizar todos os valores nulos para um valor padrão
-- UPDATE veiculos 
-- SET valor = 0 
-- WHERE valor IS NULL;

-- Verificar após a atualização
SELECT 
    COUNT(*) as total_veiculos,
    COUNT(CASE WHEN valor IS NULL THEN 1 END) as ainda_null,
    COUNT(CASE WHEN valor > 0 THEN 1 END) as com_valor,
    AVG(CASE WHEN valor > 0 THEN valor END) as valor_medio
FROM veiculos;
