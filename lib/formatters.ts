export const currency = (value: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

export const percent = (value: number) =>
  `${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(
    Number.isFinite(value) ? value : 0,
  )}%`;

export const number = (value: number) =>
  new Intl.NumberFormat("en-GB", {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
