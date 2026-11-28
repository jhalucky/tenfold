import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "../server/csv";

describe("parseCsv", () => {
  it("parses quoted commas", () => {
    const { rows } = parseCsv(
      'employee_code,full_name\nE1,"Last, First"\n',
    );
    expect(rows[0]).toEqual({
      employee_code: "E1",
      full_name: "Last, First",
    });
  });
});

describe("toCsv", () => {
  it("quotes fields that contain commas", () => {
    expect(toCsv(["name"], [["Plant, North"]])).toBe('name\n"Plant, North"');
  });
});
