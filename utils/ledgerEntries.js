import { toAmount } from "./money.js";

const toPositiveAmount = (value, fieldName) => {
  const amount = toAmount(value);
  if (amount === null || amount <= 0) {
    throw new Error(`Invalid ${fieldName}`);
  }
  return amount;
};

const toNonNegativeAmount = (value, fieldName) => {
  const amount = toAmount(value);
  if (amount === null || amount < 0) {
    throw new Error(`Invalid ${fieldName}`);
  }
  return amount;
};

const createLedgerEntry = ({ userId, type, amount, description, refId }) => ({
  userId,
  type,
  amount,
  description,
  refId
});

export const isValidCounterpartyUser = (counterpartyUserId, primaryUserId) =>
  Number.isInteger(counterpartyUserId) &&
  counterpartyUserId > 0 &&
  counterpartyUserId !== primaryUserId;

export const isBalancedLedgerEntries = (entries) => {
  const totals = entries.reduce(
    (acc, entry) => {
      const normalizedAmount = toAmount(entry.amount) || 0;
      if (entry.type === "credit") {
        acc.credit += normalizedAmount;
      } else if (entry.type === "debit") {
        acc.debit += normalizedAmount;
      }
      return acc;
    },
    { credit: 0, debit: 0 }
  );

  return Number(totals.credit.toFixed(2)) === Number(totals.debit.toFixed(2));
};

export const buildAddLedgerEntries = ({
  transactionRef,
  userId,
  counterpartyUserId,
  amount,
  description
}) => {
  const normalizedAmount = toPositiveAmount(amount, "amount");
  return [
    createLedgerEntry({
      userId,
      type: "credit",
      amount: normalizedAmount,
      description: description || "Funds added",
      refId: `${transactionRef}:user-credit`
    }),
    createLedgerEntry({
      userId: counterpartyUserId,
      type: "debit",
      amount: normalizedAmount,
      description: `Funding source for user ${userId}`,
      refId: `${transactionRef}:counterparty-debit`
    })
  ];
};

export const buildDeductLedgerEntries = ({
  transactionRef,
  userId,
  counterpartyUserId,
  amount,
  description
}) => {
  const normalizedAmount = toPositiveAmount(amount, "amount");
  return [
    createLedgerEntry({
      userId,
      type: "debit",
      amount: normalizedAmount,
      description: description || "Wallet deduction",
      refId: `${transactionRef}:user-debit`
    }),
    createLedgerEntry({
      userId: counterpartyUserId,
      type: "credit",
      amount: normalizedAmount,
      description: `Received from user ${userId}`,
      refId: `${transactionRef}:counterparty-credit`
    })
  ];
};

export const buildCheckoutLedgerEntries = ({
  transactionRef,
  userId,
  counterpartyUserId,
  walletAmount,
  cardAmount
}) => {
  const walletPart = toNonNegativeAmount(walletAmount, "walletAmount");
  const cardPart = toNonNegativeAmount(cardAmount, "cardAmount");

  if (walletPart === 0 && cardPart === 0) {
    throw new Error("At least one checkout amount must be greater than 0");
  }

  const entries = [];

  if (walletPart > 0) {
    entries.push(
      createLedgerEntry({
        userId,
        type: "debit",
        amount: walletPart,
        description: "Checkout Payment (Wallet)",
        refId: `${transactionRef}:wallet-debit`
      }),
      createLedgerEntry({
        userId: counterpartyUserId,
        type: "credit",
        amount: walletPart,
        description: `Checkout received from user ${userId} (Wallet)`,
        refId: `${transactionRef}:wallet-credit`
      })
    );
  }

  if (cardPart > 0) {
    entries.push(
      createLedgerEntry({
        userId,
        type: "debit",
        amount: cardPart,
        description: "Checkout Payment (Card Portion)",
        refId: `${transactionRef}:card-debit`
      }),
      createLedgerEntry({
        userId: counterpartyUserId,
        type: "credit",
        amount: cardPart,
        description: `Checkout received from user ${userId} (Card)`,
        refId: `${transactionRef}:card-credit`
      })
    );
  }

  return entries;
};
