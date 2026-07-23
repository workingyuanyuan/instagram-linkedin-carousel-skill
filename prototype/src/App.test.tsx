import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("visual prototype controls", () => {
  it("renders all five approved representative slides", () => {
    render(<App />);

    expect(screen.getAllByRole("article")).toHaveLength(5);
  });

  it("switches every slide to Paper mode from one accessible control", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Paper" }));

    expect(screen.getByTestId("carousel-preview")).toHaveAttribute(
      "data-surface",
      "paper"
    );
    expect(screen.getByRole("button", { name: "Paper" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("changes the global grain level without offering an off state", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Heavy" }));

    expect(screen.getByTestId("carousel-preview")).toHaveStyle({
      "--grain-opacity": "0.12"
    });
    expect(screen.queryByRole("button", { name: /off/i })).not.toBeInTheDocument();
  });

  it("gives each explanatory routing diagram an accessible name", () => {
    render(<App />);

    expect(
      screen.getByRole("img", { name: "多模型路由切換盤" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "AGENTS.md 路由流程" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "推理資源分配圖" })
    ).toBeInTheDocument();
  });

  it("uses an upper copy zone and lower visual zone without a size footer", () => {
    render(<App />);

    for (const slide of screen.getAllByRole("article")) {
      expect(slide.querySelector('[data-zone="copy"]')).toBeInTheDocument();
      expect(slide.querySelector('[data-zone="visual"]')).toBeInTheDocument();
    }

    expect(screen.queryByText("1080 × 1350")).not.toBeInTheDocument();
  });
});
