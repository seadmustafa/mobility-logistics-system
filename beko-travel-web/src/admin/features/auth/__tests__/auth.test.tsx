import { screen, waitFor } from "@testing-library/react";
import { renderApp } from "@admin/test/renderApp";

describe("authentication", () => {
  it("logs in with valid credentials and lands on the dashboard", async () => {
    const { user, router } = renderApp("/login");
    await user.type(await screen.findByLabelText(/username/i), "user");
    await user.type(screen.getByLabelText(/password/i), "secret-password");
    await user.click(screen.getByRole("button", { name: "Login" }));

    expect(await screen.findByRole("heading", { name: "Welcome back, John" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/dashboard");
  });

  it("shows a localized, generic error for invalid credentials", async () => {
    const { user } = renderApp("/login");
    await user.type(await screen.findByLabelText(/username/i), "user");
    await user.type(screen.getByLabelText(/password/i), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Login" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid username or password.");
    expect(screen.queryByRole("heading", { name: /welcome back/i })).not.toBeInTheDocument();
  });

  it("validates required fields before calling the API", async () => {
    const { user } = renderApp("/login");
    await user.click(await screen.findByRole("button", { name: "Login" }));
    expect(await screen.findAllByText("This field is required.")).toHaveLength(2);
  });

  it("redirects anonymous users from protected routes to /login", async () => {
    const { router } = renderApp("/reservations");
    expect(await screen.findByRole("button", { name: "Login" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
  });

  it("redirects authenticated users away from /login", async () => {
    const { router } = renderApp("/login", { as: "USER" });
    await waitFor(() => expect(router.state.location.pathname).toBe("/dashboard"));
  });

  it("logs out and returns to the login page", async () => {
    const { user, router } = renderApp("/dashboard", { as: "USER" });
    await screen.findByRole("heading", { name: "Welcome back, John" });
    const nav = screen.getByRole("complementary", { name: "Main navigation" });
    await user.click(nav.querySelector(".nav-logout") as HTMLElement);
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(await screen.findByRole("button", { name: "Login" })).toBeInTheDocument();
  });
});
