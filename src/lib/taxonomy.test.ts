import { describe, expect, it } from "vitest";
import { CDD_CLASSES, findCdd, splitList, subgenresFor } from "./taxonomy";

describe("taxonomia", () => {
  it("monta os códigos de forma da CDD", () => {
    const codes = CDD_CLASSES.map((c) => c.code);
    expect(codes).toContain("813");
    expect(codes).toContain("869.3");
    expect(codes).toContain("891.73");
    expect(codes).toContain("888");
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("subgêneros dependem dos gêneros, com os cristãos primeiro", () => {
    expect(subgenresFor([])).toEqual({ christian: [], general: [] });
    const f = subgenresFor(["Romance", "Conto"]);
    expect(f.christian[0]).toBe("Fantasia cristã");
    expect(f.general).toContain("Ficção científica");
    expect(f.general).not.toContain("Soneto");
    expect(subgenresFor(["Poesia"]).general).toContain("Soneto");
  });

  it("lê listas e classes guardadas", () => {
    expect(splitList("Romance, Conto")).toEqual(["Romance", "Conto"]);
    expect(splitList(null)).toEqual([]);
    expect(findCdd("869.3 · Literatura brasileira: ficção")?.code).toBe("869.3");
    expect(findCdd("813 · qualquer rótulo antigo")?.code).toBe("813");
  });

  it("nenhum rótulo tem vírgula (é o separador)", async () => {
    const { GENRES, SUBGENRES_BY_GROUP } = await import("./taxonomy");
    const all = [...GENRES.map((g) => g.label), ...Object.values(SUBGENRES_BY_GROUP).flatMap((s) => [...s.christian, ...s.general])];
    expect(all.filter((l) => l.includes(","))).toEqual([]);
  });
});
