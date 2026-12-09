import { describe, expect, it } from "bun:test";
import { safeHttpUrl } from "./ads";

describe("sponsor ad links", () => {
  it("accepts ordinary secure web links", () => {
    expect(safeHttpUrl("https://sponsor.example/offer")).toBe("https://sponsor.example/offer");
  });

  it("rejects script and other unsafe link protocols", () => {
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,advert")).toBeNull();
    expect(safeHttpUrl("not a URL")).toBeNull();
  });
});
