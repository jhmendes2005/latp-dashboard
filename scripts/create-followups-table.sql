-- Criar tabela de follow-ups se não existir
CREATE TABLE IF NOT EXISTS followups (
    id SERIAL PRIMARY KEY,
    tenantid VARCHAR(255) NOT NULL,
    userphone VARCHAR(20) NOT NULL,
    username VARCHAR(255),
    message TEXT,
    scheduled_date TIMESTAMP,
    active BOOLEAN DEFAULT true,
    seller_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    
    -- Índices para melhor performance
    INDEX idx_followups_tenantid (tenantid),
    INDEX idx_followups_active (active),
    INDEX idx_followups_scheduled_date (scheduled_date),
    
    -- Constraint para evitar follow-ups duplicados ativos
    UNIQUE KEY unique_active_followup (tenantid, userphone, active)
);

-- Inserir alguns dados de exemplo para teste
INSERT INTO followups (tenantid, userphone, username, message, scheduled_date, active, created_at) VALUES
('loja01', '(11) 99999-1111', 'João Silva', 'Cliente interessado em Civic 2020', '2024-01-15 14:00:00', true, NOW()),
('loja01', '(11) 99999-2222', 'Maria Santos', 'Follow-up sobre financiamento', '2024-01-16 10:30:00', true, NOW()),
('loja01', '(11) 99999-3333', 'Pedro Costa', 'Cliente visitou a loja, aguardando decisão', '2024-01-14 16:00:00', false, NOW())
ON DUPLICATE KEY UPDATE id=id;
