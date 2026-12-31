/**
 * DDL idempoten yang dijalankan oleh `npm run db:migrate` dan `npm run db:seed`.
 * Ditulis manual agar cocok dengan TiDB Cloud Serverless (tanpa perlu driver TCP).
 */
export const DDL_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS \`admin_users\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`email\` VARCHAR(190) NOT NULL,
    \`name\` VARCHAR(120) NOT NULL DEFAULT 'Administrator',
    \`password_hash\` VARCHAR(255) NOT NULL,
    \`last_login_at\` TIMESTAMP NULL DEFAULT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY \`admin_users_email_unique\` (\`email\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`site_settings\` (
    \`key\` VARCHAR(80) NOT NULL PRIMARY KEY,
    \`value\` TEXT NOT NULL,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`services\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`number\` VARCHAR(8) NOT NULL DEFAULT '01',
    \`title\` VARCHAR(160) NOT NULL,
    \`tag\` VARCHAR(160) NOT NULL DEFAULT '',
    \`description\` TEXT NOT NULL,
    \`icon\` VARCHAR(32) NOT NULL DEFAULT 'truck',
    \`featured\` BOOLEAN NOT NULL DEFAULT FALSE,
    \`sort_order\` INT NOT NULL DEFAULT 0,
    \`is_active\` BOOLEAN NOT NULL DEFAULT TRUE,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`process_steps\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`number\` VARCHAR(8) NOT NULL DEFAULT '01',
    \`title\` VARCHAR(160) NOT NULL,
    \`description\` TEXT NOT NULL,
    \`icon\` VARCHAR(32) NOT NULL DEFAULT 'message',
    \`featured\` BOOLEAN NOT NULL DEFAULT FALSE,
    \`sort_order\` INT NOT NULL DEFAULT 0,
    \`is_active\` BOOLEAN NOT NULL DEFAULT TRUE,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`advantages\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`number\` VARCHAR(8) NOT NULL DEFAULT '01',
    \`title\` VARCHAR(160) NOT NULL,
    \`description\` TEXT NOT NULL,
    \`icon\` VARCHAR(32) NOT NULL DEFAULT 'shield',
    \`sort_order\` INT NOT NULL DEFAULT 0,
    \`is_active\` BOOLEAN NOT NULL DEFAULT TRUE,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`inquiries\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`name\` VARCHAR(120) NOT NULL,
    \`phone\` VARCHAR(40) NOT NULL,
    \`origin\` VARCHAR(160) NOT NULL DEFAULT '',
    \`destination\` VARCHAR(160) NOT NULL DEFAULT '',
    \`service\` VARCHAR(160) NOT NULL DEFAULT '',
    \`message\` TEXT NOT NULL,
    \`status\` VARCHAR(20) NOT NULL DEFAULT 'baru',
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX \`inquiries_status_idx\` (\`status\`),
    INDEX \`inquiries_created_at_idx\` (\`created_at\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`customers\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`name\` VARCHAR(190) NOT NULL,
    \`contact_name\` VARCHAR(120) NOT NULL DEFAULT '',
    \`phone\` VARCHAR(40) NOT NULL DEFAULT '',
    \`email\` VARCHAR(190) NOT NULL DEFAULT '',
    \`address\` TEXT NOT NULL,
    \`notes\` TEXT NOT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX \`customers_name_idx\` (\`name\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`documents\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`type\` VARCHAR(20) NOT NULL,
    \`number\` VARCHAR(60) NOT NULL,
    \`doc_date\` VARCHAR(10) NOT NULL,
    \`status\` VARCHAR(20) NOT NULL DEFAULT 'draft',
    \`customer_id\` INT NULL DEFAULT NULL,
    \`customer_name\` VARCHAR(190) NOT NULL,
    \`customer_attn\` VARCHAR(190) NOT NULL DEFAULT '',
    \`customer_address\` TEXT NOT NULL,
    \`customer_phone\` VARCHAR(40) NOT NULL DEFAULT '',
    \`customer_email\` VARCHAR(190) NOT NULL DEFAULT '',
    \`subject\` VARCHAR(190) NOT NULL DEFAULT '',
    \`intro\` TEXT NOT NULL,
    \`closing\` TEXT NOT NULL,
    \`notes\` TEXT NOT NULL,
    \`items\` LONGTEXT NOT NULL,
    \`subtotal\` VARCHAR(24) NOT NULL DEFAULT '0',
    \`discount\` VARCHAR(24) NOT NULL DEFAULT '0',
    \`tax_percent\` VARCHAR(12) NOT NULL DEFAULT '0',
    \`tax_amount\` VARCHAR(24) NOT NULL DEFAULT '0',
    \`total\` VARCHAR(24) NOT NULL DEFAULT '0',
    \`paid_amount\` VARCHAR(24) NOT NULL DEFAULT '0',
    \`source_quotation_id\` INT NULL DEFAULT NULL,
    \`converted_invoice_id\` INT NULL DEFAULT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY \`documents_type_number_unique\` (\`type\`, \`number\`),
    INDEX \`documents_type_idx\` (\`type\`),
    INDEX \`documents_status_idx\` (\`status\`),
    INDEX \`documents_doc_date_idx\` (\`doc_date\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`vehicles\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`plate_number\` VARCHAR(24) NOT NULL,
    \`name\` VARCHAR(120) NOT NULL,
    \`type\` VARCHAR(60) NOT NULL DEFAULT '',
    \`driver_name\` VARCHAR(120) NOT NULL DEFAULT '',
    \`notes\` TEXT NOT NULL,
    \`is_active\` BOOLEAN NOT NULL DEFAULT TRUE,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY \`vehicles_plate_number_unique\` (\`plate_number\`),
    INDEX \`vehicles_is_active_idx\` (\`is_active\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`vehicle_expenses\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`vehicle_id\` INT NULL DEFAULT NULL,
    \`expense_date\` VARCHAR(10) NOT NULL,
    \`category\` VARCHAR(32) NOT NULL,
    \`amount\` VARCHAR(24) NOT NULL DEFAULT '0',
    \`odometer\` INT NULL DEFAULT NULL,
    \`driver_name\` VARCHAR(120) NOT NULL DEFAULT '',
    \`vendor\` VARCHAR(160) NOT NULL DEFAULT '',
    \`description\` VARCHAR(300) NOT NULL DEFAULT '',
    \`notes\` TEXT NOT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX \`vehicle_expenses_vehicle_id_idx\` (\`vehicle_id\`),
    INDEX \`vehicle_expenses_expense_date_idx\` (\`expense_date\`),
    INDEX \`vehicle_expenses_category_idx\` (\`category\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`container_proof_jobs\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`token\` VARCHAR(48) NOT NULL,
    \`share_token\` VARCHAR(48) NOT NULL,
    \`container_no\` VARCHAR(60) NOT NULL,
    \`vehicle_id\` INT NULL DEFAULT NULL,
    \`driver_name\` VARCHAR(120) NOT NULL DEFAULT '',
    \`driver_phone\` VARCHAR(40) NOT NULL DEFAULT '',
    \`customer_name\` VARCHAR(190) NOT NULL DEFAULT '',
    \`origin\` VARCHAR(160) NOT NULL DEFAULT '',
    \`destination\` VARCHAR(160) NOT NULL DEFAULT '',
    \`status\` VARCHAR(24) NOT NULL DEFAULT 'aktif',
    \`notes\` TEXT NOT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY \`container_proof_jobs_token_unique\` (\`token\`),
    UNIQUE KEY \`container_proof_jobs_share_token_unique\` (\`share_token\`),
    INDEX \`container_proof_jobs_status_idx\` (\`status\`),
    INDEX \`container_proof_jobs_container_no_idx\` (\`container_no\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`container_proof_photos\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`job_id\` INT NOT NULL,
    \`stage\` VARCHAR(24) NOT NULL,
    \`storage_key\` VARCHAR(255) NOT NULL,
    \`mime_type\` VARCHAR(60) NOT NULL DEFAULT 'image/jpeg',
    \`file_size\` INT NOT NULL DEFAULT 0,
    \`latitude\` VARCHAR(24) NOT NULL,
    \`longitude\` VARCHAR(24) NOT NULL,
    \`accuracy_meters\` INT NOT NULL DEFAULT 0,
    \`captured_at\` VARCHAR(40) NOT NULL,
    \`notes\` TEXT NOT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`container_proof_photos_job_id_idx\` (\`job_id\`),
    INDEX \`container_proof_photos_stage_idx\` (\`stage\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`driver_loads\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`load_date\` VARCHAR(10) NOT NULL,
    \`driver_name\` VARCHAR(120) NOT NULL,
    \`container_size\` VARCHAR(16) NOT NULL,
    \`destination\` VARCHAR(190) NOT NULL,
    \`container_no\` VARCHAR(60) NOT NULL DEFAULT '',
    \`owner_name\` VARCHAR(190) NOT NULL DEFAULT '',
    \`vehicle_id\` INT NULL DEFAULT NULL,
    \`driver_fee\` VARCHAR(24) NOT NULL DEFAULT '0',
    \`payment_status\` VARCHAR(24) NOT NULL DEFAULT 'belum_dibayar',
    \`notes\` TEXT NOT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX \`driver_loads_load_date_idx\` (\`load_date\`),
    INDEX \`driver_loads_driver_name_idx\` (\`driver_name\`),
    INDEX \`driver_loads_payment_status_idx\` (\`payment_status\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`driver_loans\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`loan_date\` VARCHAR(10) NOT NULL,
    \`driver_name\` VARCHAR(120) NOT NULL,
    \`amount\` VARCHAR(24) NOT NULL DEFAULT '0',
    \`notes\` TEXT NOT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX \`driver_loans_loan_date_idx\` (\`loan_date\`),
    INDEX \`driver_loans_driver_name_idx\` (\`driver_name\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS \`driver_load_photos\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`load_id\` INT NOT NULL,
    \`storage_key\` VARCHAR(255) NOT NULL,
    \`file_name\` VARCHAR(180) NOT NULL DEFAULT '',
    \`mime_type\` VARCHAR(60) NOT NULL DEFAULT 'image/jpeg',
    \`file_size\` INT NOT NULL DEFAULT 0,
    \`caption\` VARCHAR(255) NOT NULL DEFAULT '',
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`driver_load_photos_load_id_idx\` (\`load_id\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `ALTER TABLE \`vehicle_expenses\` MODIFY COLUMN \`vehicle_id\` INT NULL DEFAULT NULL`,

  // Kolom tambahan untuk tabel yang sudah ada (error duplikat diabaikan oleh migrate).
  `ALTER TABLE \`driver_loads\` ADD COLUMN \`owner_name\` VARCHAR(190) NOT NULL DEFAULT ''`,
]
