import { randomUUID } from "crypto";

const parseConfiguredSystemUserId = () => {
  const parsed = Number.parseInt(process.env.SYSTEM_USER_ID || "", 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const ensureSystemWallet = async (conn, userId) => {
  await conn.query(
    "INSERT INTO wallet (user_id, balance) VALUES (?, 0.00) ON DUPLICATE KEY UPDATE user_id = user_id",
    [userId]
  );
};

const createFallbackSystemUser = async (conn) => {
  const email = `system+${randomUUID()}@wallet.local`;
  const [insertUserResult] = await conn.query(
    "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
    ["System Counterparty", email, "INTERNAL_SYSTEM_ACCOUNT"]
  );
  const systemUserId = insertUserResult.insertId;
  await ensureSystemWallet(conn, systemUserId);
  return systemUserId;
};

export const resolveCounterpartyUserId = async (conn, actorUserId) => {
  const configuredSystemUserId = parseConfiguredSystemUserId();

  if (configuredSystemUserId && configuredSystemUserId !== actorUserId) {
    const [configuredUserRows] = await conn.query(
      "SELECT id FROM users WHERE id = ? LIMIT 1",
      [configuredSystemUserId]
    );
    if (configuredUserRows.length > 0) {
      return configuredSystemUserId;
    }
  }

  const [existingCounterpartyRows] = await conn.query(
    "SELECT id FROM users WHERE id <> ? ORDER BY id ASC LIMIT 1",
    [actorUserId]
  );
  if (existingCounterpartyRows.length > 0) {
    return Number(existingCounterpartyRows[0].id);
  }

  return createFallbackSystemUser(conn);
};
