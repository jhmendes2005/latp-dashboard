-- Criar tabela admin_users se não existir
CREATE TABLE IF NOT EXISTS admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'admin',
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    active BOOLEAN DEFAULT true
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_active ON admin_users(active);

-- Inserir um admin padrão se não existir
INSERT INTO admin_users (email, name, role, active)
SELECT 'admin@example.com', 'Administrador', 'admin', true
WHERE NOT EXISTS (SELECT 1 FROM admin_users WHERE email = 'admin@example.com');

-- Comentários explicativos
COMMENT ON TABLE admin_users IS 'Tabela de usuários administradores do sistema';
COMMENT ON COLUMN admin_users.id IS 'ID único do administrador';
COMMENT ON COLUMN admin_users.email IS 'Email do administrador';
COMMENT ON COLUMN admin_users.name IS 'Nome completo do administrador';
COMMENT ON COLUMN admin_users.role IS 'Papel do administrador no sistema';
COMMENT ON COLUMN admin_users.created_at IS 'Data de criação do registro';
COMMENT ON COLUMN admin_users.updated_at IS 'Data da última atualização';
COMMENT ON COLUMN admin_users.active IS 'Status ativo/inativo do administrador';
