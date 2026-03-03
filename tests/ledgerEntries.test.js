import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAddLedgerEntries,
  buildCheckoutLedgerEntries,
  buildDeductLedgerEntries,
  isBalancedLedgerEntries,
  isValidCounterpartyUser
} from "../utils/ledgerEntries.js";

test("add funds builds balanced double-entry ledger rows", () => {
  const entries = buildAddLedgerEntries({
    transactionRef: "add_ref_001",
    userId: 10,
    counterpartyUserId: 1,
    amount: 250.5,
    description: "Top up"
  });

  assert.equal(entries.length, 2);
  assert.equal(entries[0].type, "credit");
  assert.equal(entries[1].type, "debit");
  assert.equal(entries[0].amount, 250.5);
  assert.equal(entries[1].amount, 250.5);
  assert.equal(entries[0].refId, "add_ref_001:user-credit");
  assert.equal(entries[1].refId, "add_ref_001:counterparty-debit");
  assert.equal(isBalancedLedgerEntries(entries), true);
});

test("deduct funds builds balanced double-entry ledger rows", () => {
  const entries = buildDeductLedgerEntries({
    transactionRef: "deduct_ref_001",
    userId: 10,
    counterpartyUserId: 1,
    amount: 99.99,
    description: "Purchase"
  });

  assert.equal(entries.length, 2);
  assert.equal(entries[0].type, "debit");
  assert.equal(entries[1].type, "credit");
  assert.equal(entries[0].amount, 99.99);
  assert.equal(entries[1].amount, 99.99);
  assert.equal(entries[0].refId, "deduct_ref_001:user-debit");
  assert.equal(entries[1].refId, "deduct_ref_001:counterparty-credit");
  assert.equal(isBalancedLedgerEntries(entries), true);
});

test("checkout wallet + card builds balanced entries for both portions", () => {
  const entries = buildCheckoutLedgerEntries({
    transactionRef: "checkout_ref_001",
    userId: 10,
    counterpartyUserId: 1,
    walletAmount: 60,
    cardAmount: 40
  });

  assert.equal(entries.length, 4);
  assert.equal(entries[0].refId, "checkout_ref_001:wallet-debit");
  assert.equal(entries[1].refId, "checkout_ref_001:wallet-credit");
  assert.equal(entries[2].refId, "checkout_ref_001:card-debit");
  assert.equal(entries[3].refId, "checkout_ref_001:card-credit");
  assert.equal(isBalancedLedgerEntries(entries), true);
});

test("checkout with only wallet amount still remains balanced", () => {
  const entries = buildCheckoutLedgerEntries({
    transactionRef: "checkout_ref_002",
    userId: 10,
    counterpartyUserId: 1,
    walletAmount: 75,
    cardAmount: 0
  });

  assert.equal(entries.length, 2);
  assert.equal(entries[0].amount, 75);
  assert.equal(entries[1].amount, 75);
  assert.equal(isBalancedLedgerEntries(entries), true);
});

test("counterparty user validation rejects invalid mappings", () => {
  assert.equal(isValidCounterpartyUser(1, 10), true);
  assert.equal(isValidCounterpartyUser(10, 10), false);
  assert.equal(isValidCounterpartyUser(0, 10), false);
  assert.equal(isValidCounterpartyUser(-1, 10), false);
});
