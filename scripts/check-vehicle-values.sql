-- Verificar valores dos veículos no banco
SELECT 
    id,
    marca,
    modelo,
    preco,
    combustivel,
    CASE 
        WHEN preco IS NULL THEN 'PREÇO NULO'
        WHEN preco = 0 THEN 'PREÇO ZERO'
        ELSE 'PREÇO OK'
    END as status_preco,
    CASE 
        WHEN combustivel IS NULL OR combustivel = '' THEN 'COMBUSTÍVEL VAZIO'
        ELSE 'COMBUSTÍVEL OK'
    END as status_combustivel
FROM veiculos 
ORDER BY createdat DESC 
LIMIT 10;

-- Contar veículos com problemas
SELECT 
    COUNT(*) as total_veiculos,
    COUNT(CASE WHEN preco IS NULL OR preco = 0 THEN 1 END) as precos_zerados,
    COUNT(CASE WHEN combustivel IS NULL OR combustivel = '' THEN 1 END) as combustivel_vazio
FROM veiculos;

-- Verificar tipos de dados das colunas
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'veiculos' 
AND column_name IN ('preco', 'combustivel', 'ano', 'km')
ORDER BY column_name;
