import { scalePaise } from "@/lib/money/paise";

export type SalaryLineInput = {
  kind: "EARNING" | "DEDUCTION";
  name: string;
  monthlyPaise: number;
};

export type PayslipLine = SalaryLineInput & { paidPaise: number };

export function computePayslipLines(
  lines: SalaryLineInput[],
  workedMinutes: number,
  expectedMinutesPerMonth: number | null,
): {
  lines: PayslipLine[];
  earningsPaise: number;
  deductionsPaise: number;
  netPaise: number;
  prorated: boolean;
} {
  const prorated =
    expectedMinutesPerMonth != null && expectedMinutesPerMonth > 0;
  const paidLines = lines.map((line) => ({
    ...line,
    paidPaise: prorated
      ? scalePaise(line.monthlyPaise, workedMinutes, expectedMinutesPerMonth)
      : line.monthlyPaise,
  }));
  const earningsPaise = paidLines
    .filter((line) => line.kind === "EARNING")
    .reduce((sum, line) => sum + line.paidPaise, 0);
  const deductionsPaise = paidLines
    .filter((line) => line.kind === "DEDUCTION")
    .reduce((sum, line) => sum + line.paidPaise, 0);
  return {
    lines: paidLines,
    earningsPaise,
    deductionsPaise,
    netPaise: earningsPaise - deductionsPaise,
    prorated,
  };
}
