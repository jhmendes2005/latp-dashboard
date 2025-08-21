-- Verificar e corrigir tipos de dados dos veículos
-- Primeiro, vamos ver os dados atuais
SELECT 
  id,
  marca,
  modelo,
  preco,
  combustivel,
  ano,
  km
FROM veiculos 
WHERE tenantid IS NOT NULL
LIMIT 10;

-- Atualizar valores nulos ou inválidos de preço
UPDATE veiculos 
SET preco = 0 
WHERE preco IS NULL OR preco = '' OR preco::text = 'NaN';

-- Atualizar valores nulos de combustível
UPDATE veiculos 
SET combustivel = NULL 
WHERE combustivel = '' OR combustivel = 'null' OR combustivel = 'undefined';

-- Atualizar valores nulos de ano
UPDATE veiculos 
SET ano = EXTRACT(YEAR FROM CURRENT_DATE)
WHERE ano IS NULL OR ano = 0 OR ano::text = 'NaN';

-- Atualizar valores nulos de km
UPDATE veiculos 
SET km = 0 
WHERE km IS NULL OR km::text = 'NaN';

-- Verificar os dados após a correção
SELECT 
  id,
  marca,
  modelo,
  preco,
  combustivel,
  ano,
  km
FROM veiculos 
WHERE tenantid IS NOT NULL
LIMIT 10;
