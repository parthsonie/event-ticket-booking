import { useEffect, useState } from "react";
import { couponsApi } from "../api/client.js";
import { formatPaiseToRupees } from "../lib/format.js";

const EMPTY_COUPON = {
  code: "",
  type: "PERCENT",
  value: "",
  maxDiscountRupees: "",
  minOrderRupees: "",
  applicableCategories: "",
  validDays: "30",
};

/**
 * Calm "Backstage" Admin section to create, list, and toggle promo coupons.
 */
export function AdminCouponsSection({ token }) {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [error, setError] = useState("");

  async function loadCoupons() {
    try {
      const data = await couponsApi.listAdmin(token);
      setCoupons(data.coupons || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadCoupons();
  }, [token]);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    const now = Date.now();
    const days = Math.max(1, Number(form.validDays || 30));

    const payload = {
      code: form.code,
      type: form.type,
      value:
        form.type === "PERCENT"
          ? Number(form.value)
          : Math.round(Number(form.value) * 100),
      maxDiscount:
        form.type === "PERCENT" && form.maxDiscountRupees !== ""
          ? Math.round(Number(form.maxDiscountRupees) * 100)
          : null,
      minOrderAmount:
        form.minOrderRupees !== "" ? Math.round(Number(form.minOrderRupees) * 100) : 0,
      applicableCategories: form.applicableCategories.trim() || null,
      validFrom: new Date(now - 60 * 1000).toISOString(),
      validTo: new Date(now + days * 24 * 60 * 60 * 1000).toISOString(),
      perUserLimit: 1,
    };

    try {
      await couponsApi.createAdmin(payload, token);
      setForm(EMPTY_COUPON);
      await loadCoupons();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggle(coupon) {
    setError("");
    try {
      await couponsApi.updateAdmin(coupon.id, { active: !coupon.active }, token);
      await loadCoupons();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl font-extrabold">Manage Promo Coupons</h2>

      {error && (
        <p role="alert" className="rounded-2xl border-2 border-signal-600 bg-signal-600/10 p-3 text-sm font-semibold text-signal-600">
          {error}
        </p>
      )}

      <form
        onSubmit={handleCreate}
        className="rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-5 shadow-sticker grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <input
          required
          placeholder="Code (e.g. SAVE20)"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value })}
          className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 font-mono text-sm uppercase text-ink-950"
        />
        <select
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
          className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
        >
          <option value="PERCENT">Percent (%)</option>
          <option value="FLAT">Flat (₹)</option>
        </select>
        <input
          required
          type="number"
          min="1"
          placeholder={form.type === "PERCENT" ? "Percent (e.g. 15)" : "Flat off in ₹"}
          value={form.value}
          onChange={(e) => setForm({ ...form, value: e.target.value })}
          className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
        />
        <input
          type="number"
          min="0"
          placeholder="Min order in ₹ (optional)"
          value={form.minOrderRupees}
          onChange={(e) => setForm({ ...form, minOrderRupees: e.target.value })}
          className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
        />
        <input
          type="text"
          placeholder="Category (optional, e.g. concert)"
          value={form.applicableCategories}
          onChange={(e) => setForm({ ...form, applicableCategories: e.target.value })}
          className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
        />
        <input
          type="number"
          min="1"
          placeholder="Valid days (default 30)"
          value={form.validDays}
          onChange={(e) => setForm({ ...form, validDays: e.target.value })}
          className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
        />
        <button
          type="submit"
          className="min-h-[42px] rounded-full border-2 border-ink-950 bg-tangerine-500 px-5 font-display text-sm font-extrabold uppercase text-ink-950"
        >
          Create Coupon
        </button>
      </form>

      <div className="overflow-x-auto rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 shadow-sticker">
        <table className="w-full text-left text-sm">
          <thead className="border-b-2 border-ink-950 bg-ink-950 text-paper-50 font-mono text-xs uppercase">
            <tr>
              <th className="p-4">Code</th>
              <th className="p-4">Discount</th>
              <th className="p-4">Min Order</th>
              <th className="p-4">Category</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id} className="border-b border-paper-300">
                <td className="p-4 font-mono font-bold">{c.code}</td>
                <td className="p-4 font-mono">
                  {c.type === "PERCENT" ? `${c.value}%` : formatPaiseToRupees(c.value)}
                </td>
                <td className="p-4 font-mono">{formatPaiseToRupees(c.minOrderAmount)}</td>
                <td className="p-4">{c.applicableCategories || "All"}</td>
                <td className="p-4">
                  <button
                    type="button"
                    onClick={() => handleToggle(c)}
                    className={`rounded-full border-2 border-ink-950 px-3 py-1 font-mono text-xs font-extrabold uppercase ${
                      c.active ? "bg-acid-400 text-ink-950" : "bg-paper-300 text-ink-600"
                    }`}
                  >
                    {c.active ? "Active" : "Disabled"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
