import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Tag, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { checkoutApi, couponsApi } from "../api/client.js";
import { formatEventDate, formatPaiseToRupees } from "../lib/format.js";
import { CheckoutStepper } from "../components/checkout/CheckoutStepper.jsx";
import { PaymentMethodStep } from "../components/checkout/PaymentMethodStep.jsx";
import { PrivacyPolicyModal } from "./PrivacyPolicyPage.jsx";

const PHONE_REGEX = /^[6-9]\d{9}$/;

function cleanPhone(raw) {
  return String(raw || "").replace(/[\s-]/g, "").replace(/^\+91/, "");
}

/**
 * 5-step Checkout flow: Cart -> Details (SELF/OTHER) -> Bill (+ Coupon + Privacy) -> Payment -> Confirmation.
 */
export function CheckoutPage() {
  const { user, token } = useAuth();
  const { items, subtotal, clearCart, updateQuantity, removeFromCart } = useCart();

  const [step, setStep] = useState(0);
  const [bookedFor, setBookedFor] = useState("SELF");
  const [selfPhone, setSelfPhone] = useState(user?.phone || "");
  const [otherName, setOtherName] = useState("");
  const [otherEmail, setOtherEmail] = useState("");
  const [otherPhone, setOtherPhone] = useState("");
  const [detailsError, setDetailsError] = useState("");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmedResult, setConfirmedResult] = useState(null);

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const grandTotal = Math.max(0, subtotal - discountAmount);

  function handleDetailsNext(e) {
    e.preventDefault();
    setDetailsError("");
    if (bookedFor === "SELF") {
      if (!PHONE_REGEX.test(cleanPhone(selfPhone))) {
        setDetailsError("Please enter a valid 10-digit Indian mobile number.");
        return;
      }
    } else {
      if (!otherName.trim()) return setDetailsError("Attendee name is required.");
      if (!otherEmail.trim().includes("@")) return setDetailsError("Valid attendee email is required.");
      if (!PHONE_REGEX.test(cleanPhone(otherPhone))) {
        return setDetailsError("Please enter a valid 10-digit Indian mobile number.");
      }
    }
    setStep(2);
  }

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    setCouponError("");
    try {
      const data = await couponsApi.validate(
        {
          code: couponInput.trim(),
          items: items.map((i) => ({ eventId: i.event.id, tickets: i.tickets })),
        },
        token
      );
      setAppliedCoupon(data);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    }
  }

  async function handleConfirmOrder() {
    setSubmitting(true);
    setSubmitError("");
    try {
      const payload = {
        items: items.map((i) => ({ eventId: i.event.id, tickets: i.tickets })),
        bookedFor,
        attendee:
          bookedFor === "SELF"
            ? { phone: cleanPhone(selfPhone) }
            : { name: otherName.trim(), email: otherEmail.trim(), phone: cleanPhone(otherPhone) },
        couponCode: appliedCoupon?.coupon?.code || null,
        savePhone: bookedFor === "SELF" && !user?.phone,
        paymentMethod,
      };
      const result = await checkoutApi.checkout(payload, token);
      setConfirmedResult(result);
      clearCart();
      setStep(4);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0 && step < 4) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-3xl border-2 border-dashed border-ink-950 bg-paper-100/70 dark:bg-ink-800 p-10">
          <h1 className="font-display text-3xl font-extrabold">Your cart is empty</h1>
          <p className="mt-2 text-ink-600 dark:text-paper-300">
            Add tickets from the events dashboard before checking out.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-full border-2 border-ink-950 bg-tangerine-500 px-6 py-2.5 font-display text-sm font-extrabold uppercase text-ink-950 shadow-sticker"
          >
            Browse Events
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-8">
      <CheckoutStepper currentStep={step} />

      {/* Step 0: Cart Review */}
      {step === 0 && (
        <section className="rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-6 shadow-sticker space-y-4">
          <h1 className="font-display text-2xl font-extrabold">Review Your Cart</h1>
          {items.map(({ event, tickets }) => (
            <div
              key={event.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-ink-950 bg-paper-100 dark:bg-ink-950/40 p-4"
            >
              <div>
                <h3 className="font-display text-lg font-extrabold">{event.name}</h3>
                <p className="text-xs text-ink-600 dark:text-paper-300">
                  {formatEventDate(event.startsAt)} · {formatPaiseToRupees(event.ticketPrice)} each
                </p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={Math.min(10, event.seatsAvailable)}
                  value={tickets}
                  onChange={(e) => updateQuantity(event.id, Number(e.target.value))}
                  aria-label={`Quantity for ${event.name}`}
                  className="w-16 rounded-xl border-2 border-ink-950 bg-paper-50 px-2 py-1 text-center font-mono font-bold text-ink-950"
                />
                <span className="font-mono font-extrabold tabular-nums">
                  {formatPaiseToRupees(event.ticketPrice * tickets)}
                </span>
                <button
                  type="button"
                  onClick={() => removeFromCart(event.id)}
                  aria-label={`Remove ${event.name}`}
                  className="text-signal-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[44px] rounded-full border-2 border-ink-950 bg-tangerine-500 px-6 font-display text-sm font-extrabold uppercase text-ink-950 shadow-sticker"
            >
              Continue to Details
            </button>
          </div>
        </section>
      )}

      {/* Step 1: Attendee Details (SELF / OTHER) */}
      {step === 1 && (
        <form
          onSubmit={handleDetailsNext}
          className="rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-6 shadow-sticker space-y-5"
        >
          <h2 className="font-display text-2xl font-extrabold">Attendee Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className={`cursor-pointer rounded-2xl border-2 border-ink-950 p-4 font-display font-extrabold ${bookedFor === "SELF" ? "bg-acid-400 text-ink-950 shadow-[3px_3px_0_0_#100E1B]" : "bg-paper-100 text-ink-950"}`}>
              <input
                type="radio"
                name="bookedFor"
                value="SELF"
                checked={bookedFor === "SELF"}
                onChange={() => setBookedFor("SELF")}
                className="mr-2"
              />
              Booking for myself
            </label>
            <label className={`cursor-pointer rounded-2xl border-2 border-ink-950 p-4 font-display font-extrabold ${bookedFor === "OTHER" ? "bg-acid-400 text-ink-950 shadow-[3px_3px_0_0_#100E1B]" : "bg-paper-100 text-ink-950"}`}>
              <input
                type="radio"
                name="bookedFor"
                value="OTHER"
                checked={bookedFor === "OTHER"}
                onChange={() => setBookedFor("OTHER")}
                className="mr-2"
              />
              Booking for someone else
            </label>
          </div>

          {bookedFor === "SELF" ? (
            <div className="space-y-3 rounded-2xl border-2 border-ink-950 bg-paper-100 dark:bg-ink-950/40 p-4">
              <p className="text-sm"><span className="font-bold">Name:</span> {user?.name}</p>
              <p className="text-sm"><span className="font-bold">Email:</span> {user?.email}</p>
              <div>
                <label htmlFor="self-phone" className="block text-sm font-bold">Phone number</label>
                <input
                  id="self-phone"
                  type="tel"
                  value={selfPhone}
                  onChange={(e) => setSelfPhone(e.target.value)}
                  placeholder="9876543210"
                  className="mt-1 w-full min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-50 px-3 text-ink-950"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label htmlFor="other-name" className="block text-sm font-bold">Attendee Name</label>
                <input
                  id="other-name"
                  type="text"
                  value={otherName}
                  onChange={(e) => setOtherName(e.target.value)}
                  className="mt-1 w-full min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-ink-950"
                />
              </div>
              <div>
                <label htmlFor="other-email" className="block text-sm font-bold">Attendee Email</label>
                <input
                  id="other-email"
                  type="email"
                  value={otherEmail}
                  onChange={(e) => setOtherEmail(e.target.value)}
                  className="mt-1 w-full min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-ink-950"
                />
              </div>
              <div>
                <label htmlFor="other-phone" className="block text-sm font-bold">Attendee Phone</label>
                <input
                  id="other-phone"
                  type="tel"
                  value={otherPhone}
                  onChange={(e) => setOtherPhone(e.target.value)}
                  placeholder="9876543210"
                  className="mt-1 w-full min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-ink-950"
                />
              </div>
            </div>
          )}

          {detailsError && <p role="alert" className="text-sm font-bold text-signal-600">{detailsError}</p>}

          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => setStep(0)} className="min-h-[44px] rounded-full border-2 border-ink-950 bg-paper-100 px-5 font-display text-sm font-bold text-ink-950">
              Back
            </button>
            <button type="submit" className="min-h-[44px] rounded-full border-2 border-ink-950 bg-tangerine-500 px-6 font-display text-sm font-extrabold uppercase text-ink-950 shadow-sticker">
              Continue to Bill
            </button>
          </div>
        </form>
      )}

      {/* Step 2: Thermal Receipt Bill + Coupon + Privacy */}
      {step === 2 && (
        <section className="rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-6 shadow-sticker space-y-5">
          <h2 className="font-display text-2xl font-extrabold">Order Receipt</h2>

          <div className="rounded-2xl border-2 border-dashed border-ink-950 bg-paper-100/70 dark:bg-ink-950/40 p-5 font-mono text-sm space-y-2.5">
            {items.map(({ event, tickets }) => (
              <div key={event.id} className="flex justify-between gap-4">
                <span>
                  {event.name} ({tickets} × {formatPaiseToRupees(event.ticketPrice)})
                </span>
                <span className="font-bold tabular-nums">
                  {formatPaiseToRupees(event.ticketPrice * tickets)}
                </span>
              </div>
            ))}
            <div className="border-t border-dashed border-ink-950/40 pt-2 flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPaiseToRupees(subtotal)}</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-cobalt-600 dark:text-acid-400 font-bold">
                <span>Coupon ({appliedCoupon.coupon.code})</span>
                <span>−{formatPaiseToRupees(discountAmount)}</span>
              </div>
            )}
            <div className="border-t-2 border-ink-950 pt-2 flex justify-between items-center text-base font-extrabold">
              <span>Grand Total</span>
              <span className="rounded-xl border-2 border-ink-950 bg-sun-400 px-3 py-1 text-ink-950 tabular-nums">
                {formatPaiseToRupees(grandTotal)}
              </span>
            </div>
          </div>

          {/* Coupon Promo Stub */}
          <div className="rounded-2xl border-2 border-dashed border-ink-950 p-4 space-y-2">
            <label htmlFor="coupon-input" className="block font-mono text-xs font-bold uppercase">
              Promo / Coupon Code
            </label>
            <div className="flex gap-2">
              <input
                id="coupon-input"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="e.g. ENCORE10"
                className="flex-1 min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 font-mono text-sm uppercase text-ink-950"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="min-h-[42px] rounded-full border-2 border-ink-950 bg-ink-950 px-5 font-display text-xs font-extrabold uppercase text-paper-50"
              >
                Apply
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between rounded-xl bg-acid-400 px-3 py-1.5 font-mono text-xs font-extrabold text-ink-950">
                <span className="inline-flex items-center gap-1">
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  SAVE {formatPaiseToRupees(discountAmount)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput("");
                  }}
                  className="underline"
                >
                  Remove
                </button>
              </div>
            )}
            {couponError && <p role="alert" className="text-xs font-bold text-signal-600">{couponError}</p>}
          </div>

          {/* Privacy Policy Checkbox */}
          <label className="flex items-start gap-3 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedPrivacy}
              onChange={(e) => setAcceptedPrivacy(e.target.checked)}
              className="mt-1 h-4 w-4"
            />
            <span>
              I accept the{" "}
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(true)}
                className="font-bold underline text-cobalt-600 dark:text-lilac-300"
              >
                Privacy Policy
              </button>{" "}
              for this demo booking.
            </span>
          </label>

          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => setStep(1)} className="min-h-[44px] rounded-full border-2 border-ink-950 bg-paper-100 px-5 font-display text-sm font-bold text-ink-950">
              Back
            </button>
            <button
              type="button"
              disabled={!acceptedPrivacy}
              onClick={() => setStep(3)}
              className="min-h-[44px] rounded-full border-2 border-ink-950 bg-tangerine-500 px-6 font-display text-sm font-extrabold uppercase text-ink-950 shadow-sticker disabled:cursor-not-allowed disabled:opacity-50"
            >
              Proceed to payment
            </button>
          </div>
        </section>
      )}

      {/* Step 3: Payment-Method Selection */}
      {step === 3 && (
        <PaymentMethodStep
          selectedMethod={paymentMethod}
          onSelectMethod={setPaymentMethod}
          grandTotal={grandTotal}
          onBack={() => setStep(2)}
          onConfirm={handleConfirmOrder}
          isSubmitting={submitting}
          error={submitError}
        />
      )}

      {/* Step 4: Confirmation Screen */}
      {step === 4 && confirmedResult && (
        <section className="rounded-3xl border-2 border-ink-950 bg-acid-400/20 dark:bg-ink-800 p-6 sm:p-8 shadow-sticker-lg space-y-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-cobalt-600 dark:text-acid-400" aria-hidden="true" />
            <div>
              <h1 className="font-display text-3xl font-extrabold">Booking Confirmed!</h1>
              <p className="font-mono text-xs uppercase text-ink-600 dark:text-paper-300">
                Order #{confirmedResult.order.id} · Method: {confirmedResult.order.paymentMethod}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {confirmedResult.bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-950/60 p-4 flex flex-wrap justify-between items-center gap-3"
              >
                <div>
                  <p className="font-mono text-xs font-bold text-ink-600 dark:text-paper-300">
                    TICKET #{b.id} · {b.event.eventCode}
                  </p>
                  <p className="font-display text-xl font-extrabold">{b.event.name}</p>
                  <p className="text-xs text-ink-600 dark:text-paper-300">
                    {b.tickets} {b.tickets === 1 ? "ticket" : "tickets"} · Attendee: {confirmedResult.order.attendeeName}
                  </p>
                </div>
                <span className="rounded-xl border-2 border-ink-950 bg-sun-400 px-3 py-1 font-mono text-sm font-extrabold text-ink-950">
                  {formatPaiseToRupees(b.totalPrice)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/bookings"
              className="min-h-[44px] inline-flex items-center rounded-full border-2 border-ink-950 bg-tangerine-500 px-6 font-display text-sm font-extrabold uppercase text-ink-950 shadow-sticker"
            >
              View My Bookings
            </Link>
            <Link
              to="/"
              className="min-h-[44px] inline-flex items-center rounded-full border-2 border-ink-950 bg-paper-100 px-6 font-display text-sm font-bold text-ink-950"
            >
              Browse more events
            </Link>
          </div>
        </section>
      )}

      <PrivacyPolicyModal isOpen={privacyModalOpen} onClose={() => setPrivacyModalOpen(false)} />
    </main>
  );
}
