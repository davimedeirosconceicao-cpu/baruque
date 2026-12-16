import { describe, expect, it } from "vitest";
import { analyzeProgress } from "../manuscript/progress";

const goals = { total_words: 70000, daily_words: null, weekly_words: null, monthly_words: null, start_date: "2027-01-01", deadline: "2027-07-01" };

describe("analyzeProgress", () => {
  it("compara palavras escritas com o esperado e projeta a conclusão", () => {
    const a = analyzeProgress(
      [
        { date: "2027-01-15", words: 3000 },
        { date: "2027-02-15", words: 9000 },
        { date: "2027-03-01", words: 12000 },
      ],
      goals,
      null,
      "2027-03-01",
    );
    expect(a.current).toBe(12000);
    expect(a.percent).toBeCloseTo(12000 / 70000);
    // 59 de 181 dias -> ~22.818 esperadas
    expect(a.expectedToday).toBe(Math.round((70000 * 59) / 181));
    expect(a.status).toBe("atrasado");
    expect(a.realPacePerWeek).toBeGreaterThan(0);
    expect(a.projectedEnd! > "2027-07-01").toBe(true);
    expect(a.recommendations.map((r) => r.id)).toEqual(["criar-atividade", "ajustar-meta-semanal", "estender-prazo"]);
  });

  it("reconhece ritmo em dia e conclusão", () => {
    const ok = analyzeProgress([{ date: "2027-01-01", words: 0 }, { date: "2027-04-01", words: 35000 }], goals, null, "2027-04-01");
    expect(ok.status).toBe("no_ritmo");
    const done = analyzeProgress([{ date: "2027-06-01", words: 71000 }], goals, null, "2027-06-01");
    expect(done.status).toBe("concluido");
    expect(done.percent).toBe(1);
  });

  it("sem meta e sem versões pede os dados que faltam", () => {
    const a = analyzeProgress([], null, null, "2027-01-01");
    expect(a.status).toBe("sem_meta");
    expect(a.recommendations.map((r) => r.id)).toEqual(["enviar-manuscrito"]);
  });

  it("calcula o que foi escrito na semana", () => {
    const a = analyzeProgress(
      [
        { date: "2027-03-05", words: 10000 }, // sexta anterior
        { date: "2027-03-09", words: 11500 }, // terça
      ],
      goals,
      null,
      "2027-03-10",
    );
    expect(a.thisWeek).toBe(1500);
  });
});
