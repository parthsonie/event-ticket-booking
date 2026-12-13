import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CheckoutPage } from "../pages/CheckoutPage.jsx";

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => ({
    token: "fake-jwt",
    user: { id: 1, name: "Priya Nair", email: "priya@test.com", role: "USER" },
  }),
}));

const mockClearCart = vi.fn();
vi.mock("../context/CartContext.jsx", () => ({
  useCart: () => ({
    items: [
      {
        event: {
          id: 10,
          eventCode: "CON-1",
          name: "Midnight Rock Fest",
          venue: "Mumbai Dome",
          category: "concert",
          startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
          ticketPrice: 150000,
          seatsAvailable: 10,
        },
        tickets: 2,
      },
    ],
    subtotal: 300000,
    clearCart: mockClearCart,
    updateQuantity: vi.fn(),
    removeFromCart: vi.fn(),
  }),
}));

const mockValidateCoupon = vi.fn();
const mockCheckout = vi.fn();

vi.mock("../api/client.js", () => ({
  couponsApi: {
    validate: (...args) => mockValidateCoupon(...args),
  },
  checkoutApi: {
    checkout: (...args) => mockCheckout(...args),
  },
}));

describe("CheckoutPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("walks through Cart -> Details (SELF/OTHER) -> Bill (Privacy gate + Coupon) -> Payment (7 tiles) -> Confirmation", async () => {
    mockValidateCoupon.mockResolvedValue({
      coupon: { id: 1, code: "ENCORE10", type: "PERCENT", value: 10 },
      subtotal: 300000,
      discountAmount: 30000,
      grandTotal: 270000,
    });

    mockCheckout.mockResolvedValue({
      order: {
        id: 77,
        status: "CONFIRMED",
        paymentMethod: "CASH",
        subtotal: 300000,
        discountAmount: 30000,
        grandTotal: 270000,
        attendeeName: "Priya Nair",
      },
      bookings: [
        {
          id: 99,
          tickets: 2,
          totalPrice: 300000,
          event: { name: "Midnight Rock Fest", eventCode: "CON-1", venue: "Mumbai Dome", startsAt: new Date().toISOString() },
        },
      ],
    });

    render(
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>
    );

    // Step 1: Cart review -> Next
    expect(screen.getByText("Midnight Rock Fest")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /continue to details/i }));

    // Step 2: Details (SELF prefilled + asks for phone)
    expect(screen.getByText("Priya Nair")).toBeInTheDocument();
    expect(screen.getByText("priya@test.com")).toBeInTheDocument();

    // Switch to OTHER and verify inputs appear, then back to SELF
    fireEvent.click(screen.getByRole("radio", { name: /booking for someone else/i }));
    expect(screen.getByLabelText(/attendee name/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /booking for myself/i }));

    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: "9876543210" } });
    fireEvent.click(screen.getByRole("button", { name: /continue to bill/i }));

    // Step 3: Bill + Coupon + Privacy checkbox gate
    const proceedBtn = screen.getByRole("button", { name: /proceed to payment/i });
    expect(proceedBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/coupon code/i), { target: { value: "ENCORE10" } });
    fireEvent.click(screen.getByRole("button", { name: /apply/i }));
    await waitFor(() => expect(screen.getByText(/SAVE ₹300/i)).toBeInTheDocument());

    fireEvent.click(screen.getByRole("checkbox", { name: /privacy policy/i }));
    expect(proceedBtn).toBeEnabled();
    fireEvent.click(proceedBtn);

    // Step 4: Payment-method selection (disabled until chosen)
    expect(screen.getByText(/demo project, no real payment is taken/i)).toBeInTheDocument();
    const confirmBtn = screen.getByRole("button", { name: /confirm booking/i });
    expect(confirmBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /cash/i }));
    expect(screen.getByText(/pay at the venue when you collect your ticket/i)).toBeInTheDocument();
    expect(confirmBtn).toBeEnabled();

    fireEvent.click(confirmBtn);

    // Step 5: Confirmation with printed ticket
    await waitFor(() => expect(screen.getByText(/booking confirmed/i)).toBeInTheDocument());
    expect(mockClearCart).toHaveBeenCalledTimes(1);
    expect(mockCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        bookedFor: "SELF",
        couponCode: "ENCORE10",
        paymentMethod: "CASH",
      }),
      "fake-jwt"
    );
  });
});
