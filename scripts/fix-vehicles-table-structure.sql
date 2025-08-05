-- Verificar a estrutura atual da tabela veiculos
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'veiculos' 
ORDER BY ordinal_position;

-- Adicionar colunas que podem estar faltando
ALTER TABLE veiculos 
ADD COLUMN IF NOT EXISTS ativo BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS createdat TIMESTAMP DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS preco DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS ano INTEGER;

-- Migrar dados se necessário (caso existam campos antigos)
UPDATE veiculos 
SET preco = valor 
WHERE preco IS NULL AND valor IS NOT NULL;

UPDATE veiculos 
SET ano = CAST(SUBSTRING(ano_mod FROM 1 FOR 4) AS INTEGER)
WHERE ano IS NULL AND ano_mod IS NOT NULL AND ano_mod ~ '^\d{4}';

-- Definir valores padrão para registros existentes
UPDATE veiculos 
SET ativo = true 
WHERE ativo IS NULL;

UPDATE veiculos 
SET createdat = NOW() 
WHERE createdat IS NULL;

-- Verificar os dados após a migração
SELECT id, marca, modelo, ano, preco, ativo, createdat 
FROM veiculos 
LIMIT 5;
