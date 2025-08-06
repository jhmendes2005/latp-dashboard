-- Adicionar campo role na tabela users para distinguir admins
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user';

-- Criar índice para performance
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Atualizar usuários existentes que são admins (você pode ajustar este email)
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';

-- Comentário explicativo
COMMENT ON COLUMN users.role IS 'Papel do usuário: admin, user';
