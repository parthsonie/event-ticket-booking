import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { getCategoryTheme } from "../lib/categoryThemes.js";
import { TicketCard } from "../components/TicketCard.jsx";

function makeEvent(category, overrides = {}) {
  return {
    id: 1,
    eventCode: "TST-01",
    name: "Sample Event",
    venue: "Main Hall",
    category,
    startsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 100000,
    seatsAvailable: 20,
    ...overrides,
  };
}

describe("getCategoryTheme", () => {
  it("returns the matching theme config for concert, theatre, sports, and conference", () => {
    expect(getCategoryTheme("concert").key).toBe("concert");
    expect(getCategoryTheme("theatre").key).toBe("theatre");
    expect(getCategoryTheme("sports").key).toBe("sports");
    expect(getCategoryTheme("conference").key).toBe("conference");
  });

  it("handles uppercase/whitespace and falls back to 'other' for unknown categories", () => {
    expect(getCategoryTheme("  CONCERT ").key).toBe("concert");
    expect(getCategoryTheme("festival").key).toBe("other");
    expect(getCategoryTheme("").key).toBe("other");
    expect(getCategoryTheme(undefined).key).toBe("other");
  });
});

describe("TicketCard theme plumbing", () => {
  it("exposes data-category on the card article and falls back to other", () => {
    const { rerender } = render(<TicketCard event={makeEvent("concert")} onBook={vi.fn()} />);
    expect(screen.getByRole("article")).toHaveAttribute("data-category", "concert");

    rerender(<TicketCard event={makeEvent("comedy-night")} onBook={vi.fn()} />);
    expect(screen.getByRole("article")).toHaveAttribute("data-category", "other");
  });
});
