
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'engineer', 'supervisor', 'owner') NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(200),
    budget DECIMAL(15,2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    engineer_id INT NOT NULL,
    FOREIGN KEY (engineer_id) REFERENCES users(id),
    CHECK (budget > 0),
    CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS project_members (
    project_id INT,
    user_id INT,
    PRIMARY KEY (project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS workers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    trade VARCHAR(100),
    daily_wage DECIMAL(10,2) NULL DEFAULT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    joining_date DATE DEFAULT NULL,
    removed_at DATETIME DEFAULT NULL,
    removal_reason VARCHAR(255) DEFAULT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    CHECK (daily_wage >= 0)
);

CREATE TABLE IF NOT EXISTS attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    worker_id INT NOT NULL,
    date DATE NOT NULL,
    status ENUM('present', 'absent') NOT NULL,
    labour_cost DECIMAL(10,2) NULL DEFAULT NULL,
    FOREIGN KEY (worker_id) REFERENCES workers(id),
    UNIQUE (worker_id, date)
);

CREATE TABLE IF NOT EXISTS materials (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    unit VARCHAR(30) NOT NULL,
    unit_cost DECIMAL(12,2) NOT NULL,
    stock DECIMAL(12,2) DEFAULT 0,
    reorder_level DECIMAL(12,2) DEFAULT 0,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    CHECK (stock >= 0),
    CHECK (unit_cost >= 0),
    CHECK (reorder_level >= 0)
);

CREATE TABLE IF NOT EXISTS material_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    material_id INT NOT NULL,
    type ENUM('received', 'used') NOT NULL,
    quantity DECIMAL(12,2) NOT NULL,
    cost DECIMAL(15,2) DEFAULT 0,
    date DATE NOT NULL,
    FOREIGN KEY (material_id) REFERENCES materials(id),
    CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS daily_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    supervisor_id INT NOT NULL,
    date DATE NOT NULL,
    work_done TEXT NOT NULL,
    progress DECIMAL(5,2) NOT NULL,
    issues TEXT,
    photo VARCHAR(500),
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (supervisor_id) REFERENCES users(id),
    CHECK (progress BETWEEN 0 AND 100),
    UNIQUE (project_id, date)
);

CREATE TABLE IF NOT EXISTS weekly_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    week_start DATE NOT NULL,
    week_end DATE NOT NULL,
    report TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id)
);

CREATE TABLE IF NOT EXISTS boq_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    description VARCHAR(255) NOT NULL,
    unit VARCHAR(30),
    quantity DECIMAL(12,2),
    rate DECIMAL(12,2),
    verified BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (project_id) REFERENCES projects(id)
);

CREATE TABLE IF NOT EXISTS milestones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    target_date DATE NOT NULL,
    target_progress DECIMAL(5,2) NOT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    CHECK (target_progress > 0 AND target_progress <= 100),
    UNIQUE (project_id, target_date)
);

CREATE TABLE IF NOT EXISTS engineer_invitations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code_hash CHAR(64) NOT NULL UNIQUE,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL,
    used_by INT DEFAULT NULL,
    used_at DATETIME DEFAULT NULL,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (created_by) REFERENCES users(id),
    FOREIGN KEY (used_by) REFERENCES users(id)
);
