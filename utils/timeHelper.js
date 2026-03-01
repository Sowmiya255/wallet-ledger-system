export const toIST = (utcDate) => {
  const date = new Date(utcDate);
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
};