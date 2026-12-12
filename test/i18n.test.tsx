// Impulse Noise Reduction in the interface's language (Safelight 3.2.11,
// #326). Its text is keyed by the English: the panel reads it through
// api.i18n, and what it registers (the panel's title) Safelight translates
// under the same keys. Every locale file translates every key the extension
// shows.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate } from "../src/index";
import { ImpulseNoiseReductionPanel } from "../src/Panel";
import { React } from "../src/rt";
import manifest from "../safelight.json";
import { fakeApi } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(cleanup);

/** Every key the extension shows: what it registers, and what its panel asks
 *  for in the dock and in a mask. */
function shownKeys(): Set<string> {
  const keys = new Set<string>([manifest.name]);
  for (const maskId of [null, "m1"]) {
    const rig = fakeApi({}, maskId);
    activate(rig.api);
    for (const p of rig.panels) keys.add(p.title);
    render(<ImpulseNoiseReductionPanel />);
    cleanup();
    for (const k of rig.asked) keys.add(k);
  }
  return keys;
}

describe("Impulse Noise Reduction in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels its slider in the language in use, and keeps Undo's step name in English", () => {
    const fr = locale("fr");
    const rig = fakeApi({}, null, { language: "fr", messages: fr });
    activate(rig.api);
    const { container } = render(<ImpulseNoiseReductionPanel />);
    const [threshold] = rig.sliders(container);
    expect(threshold.label).toBe(fr.Threshold);
    expect(threshold.label).not.toBe("Threshold");
    act(() => threshold.onChange(80));
    act(() => rig.sliders(container)[0].onCommit?.());
    expect(rig.commits).toEqual(["Impulse Noise Reduction: Threshold"]);
  });
});
