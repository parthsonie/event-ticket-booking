import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TicketCard } from "../components/TicketCard.jsx";

function makeEvent(overrides = {}) {
  return {
    id: 1,
    eventCode: "ROC-27",
    name: "Midnight Rock Fest",
    venue: "Mumbai Dome",
    category: "concert",
    startsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 150000, // ₹1,500
    seatsAvailable: 12,
    ...overrides,
  };
}

describe("TicketCard", () => {
  it("renders event details, formatted price, seats left, and triggers onBook", () => {
    const onBook = vi.fn();
    const event = makeEvent();

    render(<TicketCard event={event} onBook={onBook} />);

    expect(screen.getByText("Midnight Rock Fest")).toBeInTheDocument();
    expect(screen.getByText(/Mumbai Dome/i)).toBeInTheDocument();
    expect(screen.getByText(/ROC-27/i)).toBeInTheDocument();
    expect(screen.getByText(/1,500/)).toBeInTheDocument();
    expect(screen.getByText(/12 seats left/i)).toBeInTheDocument();

    const bookBtn = screen.getByRole("button", { name: /book/i });
    expect(bookBtn).toBeEnabled();

    fireEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it("disables Book button with 'Sold out' when seatsAvailable is 0", () => {
    const event = makeEvent({ seatsAvailable: 0 });

    render(<TicketCard event={event} onBook={vi.fn()} />);

    const bookBtn = screen.getByRole("button", { name: /sold out/i });
    expect(bookBtn).toBeDisabled();
    expect(bookBtn).toHaveAttribute("aria-disabled", "true");
  });

  it("disables Book button with 'Started' when event has already started", () => {
    const past = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const event = makeEvent({ startsAt: past, seatsAvailable: 20 });

    render(<TicketCard event={event} onBook={vi.fn()} />);

    const bookBtn = screen.getByRole("button", { name: /started/i });
    expect(bookBtn).toBeDisabled();
    expect(bookBtn).toHaveAttribute("aria-disabled", "true");
  });
});
