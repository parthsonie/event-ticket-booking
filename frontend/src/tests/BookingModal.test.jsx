import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BookingModal } from "../components/BookingModal.jsx";

const sampleEvent = {
  id: 1,
  eventCode: "ROC-27",
  name: "Midnight Rock Fest",
  venue: "Mumbai Dome",
  category: "concert",
  startsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 150000, // ₹1,500
  seatsAvailable: 3,
};

describe("BookingModal", () => {
  it("clamps ticket stepper between 1 and seatsAvailable and updates live total", () => {
    render(
      <BookingModal
        event={sampleEvent}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        isSubmitting={false}
        error=""
      />
    );

    const minusBtn = screen.getByRole("button", { name: /decrease tickets/i });
    const plusBtn = screen.getByRole("button", { name: /increase tickets/i });

    // Starts at 1, cannot go below 1
    expect(minusBtn).toBeDisabled();
    expect(screen.getByText(/1 × ₹1,500 = ₹1,500/i)).toBeInTheDocument();

    // Increase to 2, then 3 (max seatsAvailable)
    fireEvent.click(plusBtn);
    expect(screen.getByText(/2 × ₹1,500 = ₹3,000/i)).toBeInTheDocument();

    fireEvent.click(plusBtn);
    expect(screen.getByText(/3 × ₹1,500 = ₹4,500/i)).toBeInTheDocument();
    expect(plusBtn).toBeDisabled();
  });

  it("calls onConfirm with the chosen ticket count", () => {
    const onConfirm = vi.fn();
    render(
      <BookingModal
        event={sampleEvent}
        onClose={vi.fn()}
        onConfirm={onConfirm}
        isSubmitting={false}
        error=""
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /increase tickets/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(onConfirm).toHaveBeenCalledWith(2);
  });
});
