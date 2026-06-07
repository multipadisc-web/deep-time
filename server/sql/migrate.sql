-- Migration: add intention column + new tables for existing databases
-- Run this if you already have the old schema:

USE `cyber_zen_room`;

-- Add intention column (safe to re-run, ignores error if column exists)
-- MySQL doesn't have ADD COLUMN IF NOT EXISTS, so wrap in a procedure
DROP PROCEDURE IF EXISTS migrate_add_intention;
DELIMITER //
CREATE PROCEDURE migrate_add_intention()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = 'cyber_zen_room'
      AND TABLE_NAME = 'study_logs'
      AND COLUMN_NAME = 'intention'
  ) THEN
    ALTER TABLE study_logs ADD COLUMN intention VARCHAR(200) DEFAULT '' COMMENT '自习宣言' AFTER subject_name;
  END IF;
END//
DELIMITER ;
CALL migrate_add_intention();
DROP PROCEDURE IF EXISTS migrate_add_intention;

-- Widen setting_value for JSON preferences
ALTER TABLE user_settings MODIFY setting_value TEXT NOT NULL;

-- New tables (safe to re-run with IF NOT EXISTS)
CREATE TABLE IF NOT EXISTS user_achievements (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  achievement_key VARCHAR(50) NOT NULL COMMENT '成就标识',
  unlocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_achievement (user_id, achievement_key),
  CONSTRAINT fk_achievements_user
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_subjects (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL COMMENT '科目名称',
  emoji VARCHAR(10) DEFAULT '📚' COMMENT '科目图标',
  color VARCHAR(20) DEFAULT '#60a5fa' COMMENT '科目标签色',
  sort_order INT DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_subject (user_id, name),
  CONSTRAINT fk_subjects_user
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
