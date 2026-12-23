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
]
