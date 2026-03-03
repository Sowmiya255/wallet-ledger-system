-- Run this once on your MySQL database to align schema with controller logic.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255) NOT NULL;

ALTER TABLE wallet
  MODIFY user_id INT NOT NULL,
  MODIFY balance DECIMAL(12,2) NOT NULL DEFAULT 0.00;

ALTER TABLE wallet
  ADD CONSTRAINT uq_wallet_user UNIQUE (user_id);

ALTER TABLE ledger
  ADD COLUMN IF NOT EXISTS description VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ref_id VARCHAR(100) NULL;

ALTER TABLE ledger
  ADD UNIQUE KEY uq_ledger_ref_id (ref_id);

CREATE INDEX idx_ledger_user_created ON ledger(user_id, created_at);

-- Strict immutability hardening:
-- prevent automatic ledger deletion when a user row is deleted.
SET @ledger_fk_name := (
  SELECT CONSTRAINT_NAME
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ledger'
    AND COLUMN_NAME = 'user_id'
    AND REFERENCED_TABLE_NAME = 'users'
  LIMIT 1
);

SET @drop_fk_sql := IF(
  @ledger_fk_name IS NOT NULL,
  CONCAT('ALTER TABLE ledger DROP FOREIGN KEY `', @ledger_fk_name, '`'),
  'SELECT 1'
);

PREPARE stmt_drop_fk FROM @drop_fk_sql;
EXECUTE stmt_drop_fk;
DEALLOCATE PREPARE stmt_drop_fk;

ALTER TABLE ledger
  ADD CONSTRAINT fk_ledger_user
  FOREIGN KEY (user_id) REFERENCES users(id)
  ON DELETE RESTRICT
  ON UPDATE CASCADE;

-- Immutable-ledger guarantee.
DELIMITER //
CREATE TRIGGER trg_ledger_no_update
BEFORE UPDATE ON ledger
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ledger is immutable';
END//
CREATE TRIGGER trg_ledger_no_delete
BEFORE DELETE ON ledger
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ledger is immutable';
END//
DELIMITER ;
