import { describe, expect, it } from "vitest";
import { isLate, recalculateDates, suggestPlan, topoSort, wouldCreateCycle } from "../planner";

const act = (id: string, start: string | null, end: string | null, status = "nao_iniciada") => ({
  id,
  name: id,
  start_date: start,
  end_date: end,
  duration_days: null,
  status: status as never,
});

describe("recalculateDates", () => {
  it("empurra a sucessora sequencial para o dia seguinte ao fim da predecessora, mantendo a duração", () => {
    const { changes } = recalculateDates(
      [act("a", "2027-01-01", "2027-01-10"), act("b", "2027-01-05", "2027-01-07")],
      [{ activity_id: "b", predecessor_id: "a", kind: "sequencial" }],
    );
    expect(changes).toEqual([
      { id: "b", name: "b", from: { start: "2027-01-05", end: "2027-01-07" }, to: { start: "2027-01-11", end: "2027-01-13" } },
    ]);
  });

  it("propaga em cadeia", () => {
    const { changes } = recalculateDates(
      [act("a", "2027-01-01", "2027-01-10"), act("b", "2027-01-02", "2027-01-03"), act("c", "2027-01-04", "2027-01-04")],
      [
        { activity_id: "b", predecessor_id: "a", kind: "sequencial" },
        { activity_id: "c", predecessor_id: "b", kind: "sequencial" },
      ],
    );
    expect(changes.map((c) => [c.id, c.to.start, c.to.end])).toEqual([
      ["b", "2027-01-11", "2027-01-12"],
      ["c", "2027-01-13", "2027-01-13"],
    ]);
  });

  it("paralela só exige começar junto ou depois", () => {
    const { changes } = recalculateDates(
      [act("a", "2027-01-05", "2027-01-10"), act("b", "2027-01-01", "2027-01-02")],
      [{ activity_id: "b", predecessor_id: "a", kind: "paralela" }],
    );
    expect(changes[0].to).toEqual({ start: "2027-01-05", end: "2027-01-06" });
  });

  it("não antecipa atividades já programadas para depois e não move concluídas", () => {
    const { changes } = recalculateDates(
      [act("a", "2027-01-01", "2027-01-02"), act("b", "2027-02-01", "2027-02-02"), act("c", "2026-12-01", "2026-12-02", "concluida")],
      [
        { activity_id: "b", predecessor_id: "a", kind: "sequencial" },
        { activity_id: "c", predecessor_id: "a", kind: "sequencial" },
      ],
    );
    expect(changes).toEqual([]);
  });

  it("detecta ciclos", () => {
    expect(topoSort(["a", "b"], [{ activity_id: "a", predecessor_id: "b" }, { activity_id: "b", predecessor_id: "a" }])).toBeNull();
    expect(wouldCreateCycle("a", "c", [{ activity_id: "b", predecessor_id: "a" }, { activity_id: "c", predecessor_id: "b" }])).toBe(true);
    expect(wouldCreateCycle("c", "a", [{ activity_id: "b", predecessor_id: "a" }])).toBe(false);
  });
});

describe("isLate", () => {
  it("considera atrasada a atividade vencida e não concluída", () => {
    expect(isLate({ status: "em_andamento", end_date: "2027-01-01" }, "2027-01-02")).toBe(true);
    expect(isLate({ status: "concluida", end_date: "2027-01-01" }, "2027-01-02")).toBe(false);
    expect(isLate({ status: "nao_iniciada", end_date: "2027-01-02" }, "2027-01-02")).toBe(false);
  });
});

describe("suggestPlan", () => {
  const base = {
    est_words: 70000,
    est_pages: null,
    est_chars: null,
    weekly_hours: 10,
    target_date: null,
    current_stage: "concepcao" as const,
    budget_total: 2000,
    genre: "Romance",
    subgenre: "Fantasia cristã",
  };

  it("gera etapas encadeadas, com a escrita ligada à meta de palavras", () => {
    const plan = suggestPlan(base, { startDate: "2027-01-04" });
    const writing = plan.activities.find((a) => a.key === "escrita")!;
    expect(writing.word_target).toBe(70000);
    // 10 h * 0,7 * 400 = 2.800 palavras/semana -> 25 semanas
    expect(writing.end_date > writing.start_date).toBe(true);
    for (const a of plan.activities) {
      for (const d of a.depends_on) {
        const p = plan.activities.find((x) => x.key === d.key)!;
        if (d.kind === "sequencial") expect(a.start_date > p.end_date).toBe(true);
        else expect(a.start_date >= p.start_date).toBe(true);
      }
    }
    expect(plan.phases[0]).toBe("Concepção do livro");
  });

  it("adapta-se ao estágio atual, descontando o que já foi escrito", () => {
    const plan = suggestPlan({ ...base, current_stage: "escrita" }, { startDate: "2027-01-04", currentWords: 30000 });
    expect(plan.activities.some((a) => a.key === "ideia")).toBe(false);
    expect(plan.activities[0].key).toBe("escrita");
    expect(plan.activities[0].word_target).toBe(40000);
  });

  it("avisa quando o prazo desejado não cabe", () => {
    const plan = suggestPlan({ ...base, target_date: "2027-03-01" }, { startDate: "2027-01-04" });
    expect(plan.warnings.length).toBe(1);
  });
});
