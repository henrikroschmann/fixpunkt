import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("derives outline entries and opens the reader from one", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "A considered rhythm" }));
    expect(screen.getByRole("button", { name: "Exit reader" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "A considered rhythm" })).toBeInTheDocument();
  });

  it("does not let reader keyboard shortcuts affect an editor", () => {
    render(<App />);
    const editor = screen.getByRole("textbox", { name: "Markdown editor" });
    fireEvent.keyDown(editor, { key: " " });
    expect(screen.getByRole("button", { name: "Start reading" })).toBeInTheDocument();
  });

  it("creates a separate blank document from the local library controls", () => {
    const view = render(<App />);
    fireEvent.click(view.container.querySelector(".document-actions button")!);
    expect(view.container.querySelector("#document-title")).toHaveValue("Untitled document");
    expect(view.container.querySelector("#markdown-editor")).toHaveValue("");
  });

  it("offers only fixed WPM presets in settings and cycles them in the reader", () => {
    const view = render(<App />);
    const scoped = within(view.container);
    fireEvent.click(scoped.getByRole("button", { name: "Settings" }));
    const wpm = scoped.getByLabelText("WPM");
    expect([...wpm.querySelectorAll("option")].map((option) => option.textContent)).toEqual(["100 WPM", "200 WPM", "500 WPM", "800 WPM", "1000 WPM"]);
    fireEvent.change(wpm, { target: { value: "500" } });
    expect(wpm).toHaveValue("500");
    fireEvent.click(scoped.getByRole("button", { name: "Start reading" }));
    fireEvent.click(scoped.getByRole("button", { name: "Reduce words per minute" }));
    expect(scoped.getByText("200 WPM")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(scoped.getByText("500 WPM")).toBeInTheDocument();
  });

  it("labels optional checkpoint study preferences and keeps them disabled by default", () => {
    const view = render(<App />);
    fireEvent.click(within(view.container).getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("checkbox", { name: "Aktivera förståelsepauser" })).not.toBeChecked();
    expect(screen.getByText(/inte diagnostik, betyg eller automatisk förståelsebedömning/i)).toBeInTheDocument();
  });
});
