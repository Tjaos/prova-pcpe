import { describe, expect, it } from "vitest";
import { nextReviewDate, REVIEW_INTERVALS } from "./review";

describe("revisao espaçada", () => {
  it("avanca para o intervalo seguinte", () => {
    expect(REVIEW_INTERVALS).toEqual([1, 3, 7, 15, 30]);
    expect(nextReviewDate(new Date("2026-12-16T14:36:23Z"), 1)).toBe("2026-12-17");
  });
});
