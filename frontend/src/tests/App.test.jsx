import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../App.jsx";

describe("App", () => {
  it("renders the Encore brand heading and auth page when logged out", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByText(/encore/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /enter box office/i })).toBeInTheDocument();
  });
});
