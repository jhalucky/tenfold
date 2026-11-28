import { describe, expect, it } from "vitest";
import { routing } from "./routing";

describe("i18n routing", () => {
  it("launches with English and Hindi", () => {
    expect(routing.locales).toEqual(["en", "hi"]);
    expect(routing.defaultLocale).toBe("en");
  });
});
