const units = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const tens = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];
export function words(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw Error("Invalid net pay");
  if (n < 20) return units[n];
  for (const [value, name] of [
    [10000000, "Crore"],
    [100000, "Lakh"],
    [1000, "Thousand"],
    [100, "Hundred"],
    [10, ""],
  ]) {
    if (n >= value) {
      const first = Math.floor(n / value);
      return (
        (name ? words(first) + " " + name : tens[first]) +
        (n % value ? " " + words(n % value) : "")
      );
    }
  }
}
