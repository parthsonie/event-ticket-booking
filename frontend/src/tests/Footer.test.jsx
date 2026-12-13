import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Footer } from "../components/Footer.jsx";

describe("Footer", () => {
  it("renders Encore brand and user links, hiding Admin for regular USER", () => {
    render(
      <MemoryRouter>
        <Footer user={{ name: "Priya", role: "USER" }} />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: /encore/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /events/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("shows Admin link in Footer when user is ADMIN", () => {
    render(
      <MemoryRouter>
        <Footer user={{ name: "Admin", role: "ADMIN" }} />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: /admin/i })).toBeInTheDocument();
  });
});
