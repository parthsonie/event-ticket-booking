/**
 * Strategy interface implementation for simulated payments (Demo mode).
 * Never touches real card networks, CVVs, or UPI PINs.
 */
export class MockPaymentProvider {
  async processPayment({ maskedDetail = "", simulateOutcome }) {
    const detail = String(maskedDetail).toLowerCase();

    if (
      simulateOutcome === "FAILED" ||
      detail.includes("fail") ||
      detail.endsWith("0002")
    ) {
      return {
        status: "FAILED",
        failureReason: "Payment declined by demo gateway.",
      };
    }

    if (
      simulateOutcome === "PENDING" ||
      detail.includes("pending") ||
      detail.endsWith("0003")
    ) {
      return { status: "PENDING" };
    }

    return { status: "SUCCEEDED" };
  }

  async checkPendingStatus() {
    return { status: "SUCCEEDED" };
  }
}
