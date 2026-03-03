import { randomUUID } from "crypto";

const normalizeRef = (value) => {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
};

export const resolveTransactionRef = (req, prefix = "txn") => {
  const bodyRef = normalizeRef(req.body?.transactionRef);
  if (bodyRef) {
    return bodyRef;
  }

  const headerRef = normalizeRef(req.header("Idempotency-Key"));
  if (headerRef) {
    return headerRef;
  }

  return `${prefix}_${randomUUID()}`;
};
