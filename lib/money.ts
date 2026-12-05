// Shared by server and client. Money is stored as whole taka.

export const CATEGORIES = [
  "Food",
  "Shirt",
  "Decoration",
  "Sound",
  "Transport",
  "Other",
];

export const taka = (amount: number) =>
  `${amount < 0 ? "-" : ""}৳${Math.abs(amount).toLocaleString("en-IN")}`;

export const day = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });

export const time = (value: string) =>
  new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  });
