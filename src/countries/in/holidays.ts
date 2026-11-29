export type SuggestedHoliday = {
  month: number;
  day: number;
  nameEn: string;
  nameHi: string;
};

// National dates that do not move. Festival dates are NOT listed here.
// TODO: verify against the official Gazette of India each year.
export const suggestedFixedHolidays: SuggestedHoliday[] = [
  { month: 1, day: 26, nameEn: "Republic Day", nameHi: "गणतंत्र दिवस" },
  { month: 8, day: 15, nameEn: "Independence Day", nameHi: "स्वतंत्रता दिवस" },
  { month: 10, day: 2, nameEn: "Gandhi Jayanti", nameHi: "गाँधी जयंती" },
];
