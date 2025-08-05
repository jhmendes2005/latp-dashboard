-- Primeiro, vamos verificar a estrutura atual da tabela
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'veiculos' 
ORDER BY ordinal_position;

-- Criar a tabela se não existir
CREATE TABLE IF NOT EXISTS veiculos (
    id SERIAL PRIMARY KEY,
    tenantid VARCHAR(255) NOT NULL,
    marca VARCHAR(255),
    modelo VARCHAR(255),
    ano INTEGER,
    preco DECIMAL(10,2) DEFAULT 0,
    cor VARCHAR(100),
    combustivel VARCHAR(50),
    cambio VARCHAR(50),
    km INTEGER DEFAULT 0,
    descricao TEXT,
    imagens TEXT[],
    ativo BOOLEAN DEFAULT true,
    createdat TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updatedat TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Adicionar colunas que podem estar faltando
ALTER TABLE veiculos 
ADD COLUMN IF NOT EXISTS tenantid VARCHAR(255),
ADD COLUMN IF NOT EXISTS marca VARCHAR(255),
ADD COLUMN IF NOT EXISTS modelo VARCHAR(255),
ADD COLUMN IF NOT EXISTS ano INTEGER,
ADD COLUMN IF NOT EXISTS preco DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS cor VARCHAR(100),
ADD COLUMN IF NOT EXISTS combustivel VARCHAR(50),
ADD COLUMN IF NOT EXISTS cambio VARCHAR(50),
ADD COLUMN IF NOT EXISTS km INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS descricao TEXT,
ADD COLUMN IF NOT EXISTS imagens TEXT[],
ADD COLUMN IF NOT EXISTS ativo BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS createdat TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updatedat TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Atualizar registros existentes que podem ter valores nulos
UPDATE veiculos 
SET 
  preco = COALESCE(preco, 0),
  km = COALESCE(km, 0),
  ativo = COALESCE(ativo, true),
  createdat = COALESCE(createdat, NOW()),
  updatedat = COALESCE(updatedat, NOW())
WHERE preco IS NULL OR km IS NULL OR ativo IS NULL OR createdat IS NULL OR updatedat IS NULL;

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_veiculos_tenantid ON veiculos(tenantid);
CREATE INDEX IF NOT EXISTS idx_veiculos_ativo ON veiculos(ativo);
CREATE INDEX IF NOT EXISTS idx_veiculos_marca_modelo ON veiculos(marca, modelo);

-- Verificar a estrutura final
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'veiculos' 
ORDER BY ordinal_position;
