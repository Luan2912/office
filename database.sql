CREATE TABLE corporations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NOT NULL,
  tax_code  VARCHAR(20),
  representative_name VARCHAR(20),/*Người đại diện, sau cần phải link với bảng users*/
  phone VARCHAR(20),
  address VARCHAR(500),
  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,

  UNIQUE KEY uk_corp_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE subsidiaries (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  corporation_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NOT NULL,
  code_tax varchar(50),
  representative_name VARCHAR(20),
  phone varchar(20),
  address VARCHAR(500),
  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,

  UNIQUE KEY uk_sub_corp_code (corporation_id, code),
  KEY idx_sub_corp (corporation_id),

  CONSTRAINT fk_sub_corp
    FOREIGN KEY (corporation_id)
    REFERENCES corporations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE departments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subsidiary_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NOT NULL,

  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,

  UNIQUE KEY uk_dept_sub_code (subsidiary_id, code),
  KEY idx_dept_sub (subsidiary_id),

  CONSTRAINT fk_dept_sub
    FOREIGN KEY (subsidiary_id)
    REFERENCES subsidiaries(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  fullname VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  password VARCHAR(255) NOT NULL,
  address VARCHAR(500),
  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,

  UNIQUE KEY uk_user_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_departments (
  user_id BIGINT UNSIGNED NOT NULL,
  department_id BIGINT UNSIGNED NOT NULL,
  position VARCHAR(100),
  is_primary BOOLEAN DEFAULT FALSE,

  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (user_id, department_id),
  KEY idx_ud_dept_user (department_id, user_id),

  CONSTRAINT fk_ud_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_ud_dept FOREIGN KEY (department_id) REFERENCES departments(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  document_code VARCHAR(100),

  scope ENUM('DEPARTMENT','SUBSIDIARY','CORPORATION') NOT NULL,

  department_id BIGINT UNSIGNED NULL,
  subsidiary_id BIGINT UNSIGNED NULL,
  corporation_id BIGINT UNSIGNED NULL,

  created_by BIGINT UNSIGNED NOT NULL,
  status ENUM('DRAFT','PENDING','APPROVED','ARCHIVED') DEFAULT 'DRAFT',

  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,

  UNIQUE KEY uk_doc_code (document_code),

  -- INDEX THEO QUERY FASTIFY
  KEY idx_docs_scope_dept_status_date
    (scope, department_id, status, created_at DESC),
  KEY idx_docs_scope_sub_status_date
    (scope, subsidiary_id, status, created_at DESC),
  KEY idx_docs_scope_corp_status_date
    (scope, corporation_id, status, created_at DESC),
  KEY idx_docs_creator (created_by),

  CONSTRAINT fk_doc_user FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT fk_doc_dept FOREIGN KEY (department_id) REFERENCES departments(id),
  CONSTRAINT fk_doc_sub FOREIGN KEY (subsidiary_id) REFERENCES subsidiaries(id),
  CONSTRAINT fk_doc_corp FOREIGN KEY (corporation_id) REFERENCES corporations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE document_files (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  document_id BIGINT UNSIGNED NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type VARCHAR(50),
  file_size BIGINT,

  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  KEY idx_df_doc (document_id),

  CONSTRAINT fk_df_doc
    FOREIGN KEY (document_id) REFERENCES documents(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE roles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255),

  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uk_role_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE permissions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(100) NOT NULL,
  description VARCHAR(255),

  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uk_perm_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE role_permissions (
  role_id BIGINT UNSIGNED NOT NULL,
  permission_id BIGINT UNSIGNED NOT NULL,

  PRIMARY KEY (role_id, permission_id),
  KEY idx_rp_permission_role (permission_id, role_id),

  CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES roles(id),
  CONSTRAINT fk_rp_perm FOREIGN KEY (permission_id) REFERENCES permissions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_roles (
  user_id BIGINT UNSIGNED NOT NULL,
  role_id BIGINT UNSIGNED NOT NULL,
  scope ENUM('DEPARTMENT','SUBSIDIARY','CORPORATION') NOT NULL,

  department_id BIGINT UNSIGNED NULL,
  subsidiary_id BIGINT UNSIGNED NULL,
  corporation_id BIGINT UNSIGNED NULL,

  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (user_id, role_id, scope),

  KEY idx_ur_user_scope_dept (user_id, scope, department_id),
  KEY idx_ur_user_scope_sub  (user_id, scope, subsidiary_id),
  KEY idx_ur_user_scope_corp (user_id, scope, corporation_id),

  CONSTRAINT fk_ur_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_ur_role FOREIGN KEY (role_id) REFERENCES roles(id),
  CONSTRAINT fk_ur_dept FOREIGN KEY (department_id) REFERENCES departments(id),
  CONSTRAINT fk_ur_sub FOREIGN KEY (subsidiary_id) REFERENCES subsidiaries(id),
  CONSTRAINT fk_ur_corp FOREIGN KEY (corporation_id) REFERENCES corporations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE document_approvals (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  document_id BIGINT UNSIGNED NOT NULL,
  approved_by BIGINT UNSIGNED NOT NULL,
  action ENUM('APPROVE','REJECT') NOT NULL,
  comment VARCHAR(500),

  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  KEY idx_da_doc_date (document_id, created_at DESC),

  CONSTRAINT fk_da_doc FOREIGN KEY (document_id) REFERENCES documents(id),
  CONSTRAINT fk_da_user FOREIGN KEY (approved_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED,
  action VARCHAR(100),
  target_table VARCHAR(50),
  target_id BIGINT UNSIGNED,

  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  KEY idx_audit_user_date (user_id, created_at DESC),

  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE approval_workflows (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  scope ENUM('DEPARTMENT','SUBSIDIARY','CORPORATION') NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE approval_workflow_steps (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  workflow_id BIGINT UNSIGNED NOT NULL,
  step_order INT NOT NULL,
  role_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(255),
  is_required BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  KEY idx_steps_workflow (workflow_id),
  KEY idx_steps_role (role_id),

  CONSTRAINT fk_steps_workflow
    FOREIGN KEY (workflow_id)
    REFERENCES approval_workflows(id),

  CONSTRAINT fk_steps_role
    FOREIGN KEY (role_id)
    REFERENCES roles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE document_workflow_instances (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  document_id BIGINT UNSIGNED NOT NULL,
  workflow_step_id BIGINT UNSIGNED NOT NULL,
  approver_id BIGINT UNSIGNED NULL,

  status ENUM('PENDING','APPROVED','REJECTED') DEFAULT 'PENDING',
  comment TEXT,
  approved_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  KEY idx_dwi_doc_step (document_id, workflow_step_id),
  KEY idx_dwi_approver (approver_id),

  CONSTRAINT fk_dwi_doc
    FOREIGN KEY (document_id) REFERENCES documents(id),

  CONSTRAINT fk_dwi_step
    FOREIGN KEY (workflow_step_id)
    REFERENCES approval_workflow_steps(id),

  CONSTRAINT fk_dwi_user
    FOREIGN KEY (approver_id)
    REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
