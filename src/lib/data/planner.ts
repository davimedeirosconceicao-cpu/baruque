import "server-only";
import { requireUser } from "@/lib/supabase/server";
import type { Activity, ActivityDependency, BudgetItem, Person, Phase, Resource, Suggestion } from "@/lib/types";
import { cache } from "react";

export const getPlannerData = cache(async (projectId: string) => {
  const { supabase } = await requireUser();
  const [phases, activities, deps, people, resources, budget] = await Promise.all([
    supabase.from("phases").select("*").eq("project_id", projectId).order("position"),
    supabase.from("activities").select("*").eq("project_id", projectId).order("position").order("start_date"),
    supabase.from("activity_dependencies").select("*").eq("project_id", projectId),
    supabase.from("people").select("*").eq("project_id", projectId).order("created_at"),
    supabase.from("resources").select("*").eq("project_id", projectId).order("created_at"),
    supabase.from("budget_items").select("*").eq("project_id", projectId).order("created_at"),
  ]);
  for (const r of [phases, activities, deps, people, resources, budget]) if (r.error) throw r.error;
  return {
    phases: (phases.data ?? []) as Phase[],
    activities: (activities.data ?? []).map(normalizeActivity),
    deps: (deps.data ?? []) as ActivityDependency[],
    people: (people.data ?? []) as Person[],
    resources: (resources.data ?? []).map((r) => ({ ...r, estimated_cost: num(r.estimated_cost) })) as Resource[],
    budget: (budget.data ?? []).map((b) => ({ ...b, planned: num(b.planned) ?? 0, actual: num(b.actual) ?? 0 })) as BudgetItem[],
  };
});

export const getPendingSuggestions = cache(async (projectId: string, kind?: string) => {
  const { supabase } = await requireUser();
  let q = supabase.from("suggestions").select("*").eq("project_id", projectId).eq("status", "pendente");
  if (kind) q = q.eq("kind", kind);
  const { data } = await q.order("created_at", { ascending: false });
  return (data ?? []) as Suggestion[];
});

const num = (v: unknown) => (v == null ? null : Number(v));

// O Postgres devolve numeric como texto: normaliza para número
export function normalizeActivity(a: Record<string, unknown>): Activity {
  return { ...(a as Activity), cost_planned: num(a.cost_planned), cost_actual: num(a.cost_actual) };
}
