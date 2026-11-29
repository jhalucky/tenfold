import { describe, expect, it } from "vitest";
import { computePayslipLines } from "../server/compute";

describe("computePayslipLines", () => {
  it("pays the full monthly structure when expected hours are not set", () => {
    const result = computePayslipLines(
      [
        { kind: "EARNING", name: "Basic", monthlyPaise: 2_000_000 },
        { kind: "EARNING", name: "HRA", monthlyPaise: 800_000 },
      ],
      0,
      null,
    );
    expect(result.prorated).toBe(false);
    expect(result.netPaise).toBe(2_800_000);
  });

  it("scales by punched minutes against expected minutes", () => {
    const result = computePayslipLines(
      [
        { kind: "EARNING", name: "Basic", monthlyPaise: 160_000 },
        { kind: "DEDUCTION", name: "Advance", monthlyPaise: 16_000 },
      ],
      80 * 60,
      160 * 60,
    );
    expect(result.prorated).toBe(true);
    expect(result.earningsPaise).toBe(80_000);
    expect(result.deductionsPaise).toBe(8_000);
    expect(result.netPaise).toBe(72_000);
  });
});
