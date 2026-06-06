CREATE DATABASE IF NOT EXISTS `cyber_zen_room`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `cyber_zen_room`;

CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL COMMENT '名号',
  password_hash VARCHAR(255) NOT NULL COMMENT '进门密钥的 Bcrypt 哈希值',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS study_logs (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '关联的用户 ID',
  subject_name VARCHAR(100) NOT NULL COMMENT '自习科目，支持预设与用户自定义手写',
  duration INT NOT NULL COMMENT '专注时长，单位分钟',
  zen_text TEXT NOT NULL COMMENT '深时禅意文案',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_study_logs_user_created_at (user_id, created_at),
  CONSTRAINT fk_study_logs_user
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_settings (
  user_id INT NOT NULL,
  setting_key VARCHAR(50) NOT NULL,
  setting_value VARCHAR(255) NOT NULL,
  PRIMARY KEY (user_id, setting_key),
  CONSTRAINT fk_settings_user
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
