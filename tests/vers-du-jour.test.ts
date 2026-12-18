import { describe, expect, it } from "vitest";
import { versDuJour } from "../lib/vers-du-jour";

describe("vers du jour", () => {
  it("donne le même vers toute la journée, et un autre le lendemain", async () => {
    const matin = await versDuJour(new Date("2026-12-17T06:00:00Z"));
    const soir = await versDuJour(new Date("2026-12-17T22:00:00Z"));
    const demain = await versDuJour(new Date("2026-12-18T06:00:00Z"));
    expect(matin).not.toBeNull();
    expect(soir?.href).toBe(matin?.href);
    expect(demain?.href).not.toBe(matin?.href);
  });

  it("choisit un vers découpé en mots, avec le temps de chaque mot", async () => {
    const v = (await versDuJour(new Date("2026-12-17T12:00:00Z")))!;
    expect(v.debuts.length).toBeGreaterThanOrEqual(3);
    expect(v.debuts[0]).toBe(v.debut);
    expect(v.fins.at(-1)!).toBeLessThanOrEqual(v.fin);
    expect(v.page.rows).toHaveLength(1);
  });
});
