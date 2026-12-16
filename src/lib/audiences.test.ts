import { describe, expect, it } from "vitest";
import { ageLabel, parseAudiences, summarizeAudiences } from "./audiences";

describe("públicos", () => {
  it("valida, corrige idades e descarta sem nome", () => {
    const l = parseAudiences(
      JSON.stringify([
        { name: " Jovens da igreja ", age_min: 25, age_max: 15, gender: "x", interests: ["Games", "Games", ""] },
        { name: "", age_min: 10 },
      ]),
    );
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ name: "Jovens da igreja", age_min: 15, age_max: 25, gender: "todos", interests: ["Games"] });
    expect(parseAudiences("não é json")).toEqual([]);
  });

  it("resume para os campos de texto", () => {
    const l = parseAudiences([
      { name: "Adolescentes", age_min: 13, age_max: 17 },
      { name: "Adultos", age_min: 30, age_max: 65 },
    ]);
    expect(summarizeAudiences(l)).toEqual({ target_audience: "Adolescentes, Adultos", age_range: "13 a 17 anos; 30+ anos" });
    expect(summarizeAudiences([])).toEqual({ target_audience: null, age_range: null });
    expect(ageLabel({ age_min: null, age_max: 12 })).toBe("até 12 anos");
  });
});
