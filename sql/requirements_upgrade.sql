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

-- Optional but recommended for immutable-ledger guarantee.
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
