import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate } from "../src/index";
import { ImpulseNoiseReductionPanel } from "../src/Panel";
import { qualified } from "../src/params";
import { React } from "../src/rt";
import { fakeApi } from "./support/fake-api";

function setup(params: Record<string, unknown> = {}) {
  const rig = fakeApi(params);
  activate(rig.api);
  const view = render(<ImpulseNoiseReductionPanel />);
  const slider = () => {
    const found = rig.sliders(view.container).find((s) => s.label === "Threshold");
    if (!found) throw new Error("no Threshold slider");
    return found;
  };
  return { rig, view, slider };
}

afterEach(cleanup);

describe("the panel", () => {
  it("has its one slider and no switch or title row of its own, since core's panel header carries the switch", () => {
    const { rig, view } = setup();
    expect(rig.sliders(view.container).map((s) => s.label)).toEqual(["Threshold"]);
    expect(view.container.querySelector('input[type="checkbox"]')).toBeNull();
    expect(view.container.querySelector("section")).toBeNull();
  });

  it("insets its body by 12 px in the dock, as the other panels do, and adds nothing in a mask card", () => {
    const { view } = setup();
    expect((view.container.firstElementChild as HTMLElement).style.padding).toBe("12px");
    const rig = fakeApi({}, "m1");
    activate(rig.api);
    const mask = render(<ImpulseNoiseReductionPanel />);
    expect((mask.container.lastElementChild as HTMLElement).style.padding).toBe("");
  });

  it("shows the tool's default and range: 50 of 0 to 100", () => {
    const { slider } = setup();
    expect(slider()).toMatchObject({ value: 50, min: 0, max: 100, step: 1, defaultValue: 50 });
  });

  it("writes the threshold as the slider moves, and one undo step on release", () => {
    const { rig, slider } = setup();
    act(() => slider().onChange(80));
    expect(rig.params()).toEqual({ [qualified("enabled")]: 0, [qualified("threshold")]: 80 });
    expect(slider().value).toBe(80);
    act(() => slider().onCommit?.());
    expect(rig.commits).toEqual(["Impulse Noise Reduction: Threshold"]);
  });
});
