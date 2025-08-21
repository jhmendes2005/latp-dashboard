-- Verificar veículos com valor NULL ou 0
SELECT 
  id,
  marca,
  modelo,
  ano,
  valor,
  'PRECISA_CORRIGIR' as status
FROM vehicles 
WHERE tenantid = '9' 
  AND (valor IS NULL OR valor = 0)
ORDER BY marca, modelo, ano;

-- Exemplo de como corrigir valores específicos
-- DESCOMENTE E AJUSTE OS VALORES CONFORME NECESSÁRIO:

/*
-- Exemplo para Honda Civic 2014
UPDATE vehicles 
SET valor = 45000.00 
WHERE tenantid = '9' 
  AND marca = 'HONDA' 
  AND modelo = 'CIVIC' 
  AND ano = 2014;

-- Exemplo para Renault Kardian 2025
UPDATE vehicles 
SET valor = 85000.00 
WHERE tenantid = '9' 
  AND marca = 'RENAULT' 
  AND modelo = 'KARDIAN' 
  AND ano = 2025;

-- Para corrigir todos os valores NULL com um valor padrão baseado no ano
UPDATE vehicles 
SET valor = CASE 
  WHEN ano >= 2020 THEN 60000.00
  WHEN ano >= 2015 THEN 40000.00
  WHEN ano >= 2010 THEN 25000.00
  ELSE 15000.00
END
WHERE tenantid = '9' 
  AND valor IS NULL;
*/

-- Verificar após as correções
SELECT 
  marca,
  modelo,
  ano,
  valor,
  'CORRIGIDO' as status
FROM vehicles 
WHERE tenantid = '9' 
  AND valor IS NOT NULL 
  AND valor > 0
ORDER BY marca, modelo, ano;
