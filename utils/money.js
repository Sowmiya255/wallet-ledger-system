export const toAmount = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return null;
  }
  return Math.round((amount + Number.EPSILON) * 100) / 100;
};

export const isPositiveAmount = (value) => {
  const amount = toAmount(value);
  return amount !== null && amount > 0;
};

export const isNonNegativeAmount = (value) => {
  const amount = toAmount(value);
  return amount !== null && amount >= 0;
};

export const isExactSplit = (walletAmount, cardAmount, totalAmount) => {
  const wallet = toAmount(walletAmount);
  const card = toAmount(cardAmount);
  const total = toAmount(totalAmount);
  if (wallet === null || card === null || total === null) {
    return false;
  }
  return Number((wallet + card).toFixed(2)) === total;
};
