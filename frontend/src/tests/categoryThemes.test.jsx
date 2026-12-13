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

  it("renders concert decorative motif (aria-hidden), ADMIT ONE • GA stub, and front-row flair", () => {
    const { container } = render(
      <TicketCard
        event={makeEvent("concert", { name: "Midnight Neon Rock Fest" })}
        onBook={vi.fn()}
      />
    );

    const motif = container.querySelector('[data-motif="concert"]');
    expect(motif).not.toBeNull();
    expect(motif).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("ADMIT ONE • GA")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Midnight Neon Rock Fest" })).toBeInTheDocument();
  });

  it("keeps Book disabled for sold-out and started concert events", () => {
    const { rerender } = render(
      <TicketCard event={makeEvent("concert", { seatsAvailable: 0 })} onBook={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();

    const past = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    rerender(
      <TicketCard event={makeEvent("concert", { startsAt: past, seatsAvailable: 10 })} onBook={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: /started/i })).toBeDisabled();
  });

  it("renders theatre decorative motif (aria-hidden), serif italic title, and ROW • ORCHESTRA", () => {
    const { container } = render(
      <TicketCard
        event={makeEvent("theatre", { name: "Hamlet: After Hours" })}
        onBook={vi.fn()}
      />
    );

    const motif = container.querySelector('[data-motif="theatre"]');
    expect(motif).not.toBeNull();
    expect(motif).toHaveAttribute("aria-hidden", "true");

    const heading = screen.getByRole("heading", { name: "Hamlet: After Hours" });
    expect(heading).toHaveClass("font-serif", "italic");
    expect(screen.getByText(/ROW • ORCHESTRA/i)).toBeInTheDocument();
  });

  it("renders sports decorative motif, scoreboard countdown, and stadium SeatMeter", () => {
    const { container } = render(
      <TicketCard
        event={makeEvent("sports", { name: "Super League Night Derby" })}
        onBook={vi.fn()}
      />
    );

    const motif = container.querySelector('[data-motif="sports"]');
    expect(motif).not.toBeNull();
    expect(motif).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("MATCH DAY PASS")).toBeInTheDocument();
    expect(container.querySelector('[data-scoreboard="true"]')).not.toBeNull();
    expect(container.querySelector('[data-meter-variant="stadium"]')).not.toBeNull();
  });

  it("renders conference badge motif, capacity SeatMeter, and decorative QR block", () => {
    const { container } = render(
      <TicketCard
        event={makeEvent("conference", { name: "CraftCode India Summit" })}
        onBook={vi.fn()}
      />
    );

    const motif = container.querySelector('[data-motif="conference"]');
    expect(motif).not.toBeNull();
    expect(motif).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("SPEAKER • PASS")).toBeInTheDocument();
    expect(container.querySelector('[data-meter-variant="capacity"]')).not.toBeNull();

    const qr = container.querySelector('[data-qr-decorative="true"]');
    expect(qr).not.toBeNull();
    expect(qr).toHaveAttribute("aria-hidden", "true");
  });

  it("renders classic playbill 'other' motif for unknown categories", () => {
    const { container } = render(
      <TicketCard
        event={makeEvent("workshop", { name: "Pottery Basics" })}
        onBook={vi.fn()}
      />
    );

    const motif = container.querySelector('[data-motif="other"]');
    expect(motif).not.toBeNull();
    expect(motif).toHaveAttribute("aria-hidden", "true");
  });
});
