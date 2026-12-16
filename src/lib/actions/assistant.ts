"use server";

import { buildProjectContext } from "@/lib/ai/context";
import { ASSISTANT_TOOLS, TOOL_KIND } from "@/lib/ai/tools";
import { durationInclusive } from "@/lib/dates";
import { requireUser } from "@/lib/supabase/server";
import Anthropic from "@anthropic-ai/sdk";
import { revalidatePath } from "next/cache";

const MODEL = "claude-opus-5-5";

const SYSTEM = `Você é o assistente da Baruque, uma plataforma de gestão de projetos literários para escritores de ficção cristã. Você conversa com o autor sobre o livro descrito no contexto.

Como trabalhar:
- Responda em português do Brasil, com calor e objetividade, em poucos parágrafos curtos.
- Use os dados do contexto. Diga de onde vem cada número: dado real (do manuscrito ou registrado pelo autor), estimativa (cálculo da plataforma) ou sugestão sua. Nunca invente dados que não estão no contexto; se faltar informação, diga o que falta e onde o autor pode preencher.
- Não confunda gênero literário, subgênero e classificação bibliográfica.
- Você não altera nada diretamente. Quando uma mudança concreta ajudar (nova atividade, metas de escrita, item narrativo), use uma das ferramentas para propor; a proposta aparece para o autor aprovar ou recusar. Proponha só o que o autor pediu ou o que for claramente útil, no máximo três propostas por resposta, e mencione na resposta o que propôs.
- Respeite a fé e a visão do autor. Sugestões criativas são ideias, não correções.`;

export type AssistantResult = { error?: string } | undefined;

export async function askAssistant(_: AssistantResult, fd: FormData): Promise<AssistantResult> {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const question = String(fd.get("message") ?? "").trim().slice(0, 4000);
  if (!question) return { error: "Escreva uma pergunta." };
  if (!process.env.ANTHROPIC_API_KEY) return { error: "O assistente está desativado: falta configurar a chave ANTHROPIC_API_KEY." };

  const { data: history } = await supabase
    .from("ai_messages")
    .select("role, content")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(20);
  await supabase.from("ai_messages").insert({ project_id: projectId, role: "user", content: question });

  const context = await buildProjectContext(projectId);
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...(history ?? []).reverse().map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: question },
  ];
  // O contexto muda a cada pedido: vai como mensagem de sistema no fim, depois do histórico estável
  messages.push({ role: "system", content: `Contexto atual do projeto:\n${context}` });

  const client = new Anthropic();
  const proposals: string[] = [];
  let answer = "";
  try {
    for (let turn = 0; turn < 4; turn++) {
      const res = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system: SYSTEM,
        tools: ASSISTANT_TOOLS,
        messages,
      });
      if (res.stop_reason === "refusal") {
        answer = "Não consigo ajudar com esse pedido. Posso ajudar com o planejamento, as metas ou a história do livro.";
        break;
      }
      const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
      if (text) answer = text;
      const uses = res.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      if (res.stop_reason !== "tool_use" || !uses.length) break;

      messages.push({ role: "assistant", content: res.content as Anthropic.Beta.BetaContentBlockParam[] });
      const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const u of uses) {
        const input = u.input as Record<string, unknown>;
        const kind = TOOL_KIND[u.name];
        if (!kind || proposals.length >= 3) {
          results.push({ type: "tool_result", tool_use_id: u.id, content: "Proposta não registrada.", is_error: true });
          continue;
        }
        const title = suggestionTitle(u.name, input);
        await supabase.from("suggestions").insert({
          project_id: projectId,
          origin: "ia",
          kind,
          title,
          rationale: String(input.justificativa ?? ""),
          payload: input,
        });
        proposals.push(title);
        results.push({ type: "tool_result", tool_use_id: u.id, content: "Proposta registrada. Ela aguarda a aprovação do autor." });
      }
      messages.push({ role: "user", content: results });
    }
  } catch (e) {
    const msg =
      e instanceof Anthropic.AuthenticationError
        ? "A chave da API da Anthropic é inválida."
        : e instanceof Anthropic.RateLimitError
          ? "Muitas perguntas em pouco tempo. Tente de novo em instantes."
          : e instanceof Anthropic.APIError
            ? `O assistente não respondeu (erro ${e.status}).`
            : "Não foi possível falar com o assistente.";
    await supabase.from("ai_messages").insert({ project_id: projectId, role: "assistant", content: msg });
    revalidatePath(`/projetos/${projectId}`, "layout");
    return { error: msg };
  }

  if (!answer) answer = proposals.length ? `Deixei ${proposals.length} proposta(s) para você revisar.` : "Não tenho uma resposta para isso agora.";
  await supabase.from("ai_messages").insert({ project_id: projectId, role: "assistant", content: answer });
  revalidatePath(`/projetos/${projectId}`, "layout");
  return undefined;
}

function suggestionTitle(tool: string, i: Record<string, unknown>) {
  if (tool === "propor_atividade") return `Nova atividade: ${i.nome}`;
  if (tool === "propor_metas_escrita") {
    const parts = [
      i.meta_total ? `meta total ${Number(i.meta_total).toLocaleString("pt-BR")}` : null,
      i.meta_semanal ? `${Number(i.meta_semanal).toLocaleString("pt-BR")} por semana` : null,
      i.prazo ? `prazo ${String(i.prazo).split("-").reverse().join("/")}` : null,
    ].filter(Boolean);
    return `Ajustar metas de escrita: ${parts.join(", ")}`;
  }
  return `Novo item narrativo: ${i.titulo}`;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Aplica uma sugestão da IA. Só roda quando o autor clica em Aprovar. */
export async function decideAiSuggestion(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const id = String(fd.get("id"));
  const accept = fd.get("decision") === "aceitar";
  const { data: s } = await supabase.from("suggestions").select("*").eq("id", id).eq("project_id", projectId).eq("origin", "ia").eq("status", "pendente").maybeSingle();
  if (!s) return;
  if (accept) {
    const p = s.payload as Record<string, unknown>;
    if (s.kind === "ia_atividade") {
      const start = ISO.test(String(p.inicio)) ? String(p.inicio) : null;
      const end = ISO.test(String(p.fim)) && (!start || String(p.fim) >= start) ? String(p.fim) : start;
      const { data: phase } = p.fase
        ? await supabase.from("phases").select("id").eq("project_id", projectId).ilike("name", String(p.fase)).limit(1).maybeSingle()
        : { data: null };
      await supabase.from("activities").insert({
        project_id: projectId,
        phase_id: phase?.id ?? null,
        name: String(p.nome).slice(0, 200),
        description: String(p.descricao ?? "").slice(0, 2000) || null,
        start_date: start,
        end_date: end,
        duration_days: start && end ? durationInclusive(start, end) : null,
      });
    } else if (s.kind === "ia_metas") {
      const { data: g } = await supabase.from("writing_goals").select("*").eq("project_id", projectId).maybeSingle();
      const int = (v: unknown) => (typeof v === "number" && v >= 0 ? Math.round(v) : undefined);
      await supabase.from("writing_goals").upsert({
        ...(g ?? {}),
        project_id: projectId,
        total_words: int(p.meta_total) ?? g?.total_words ?? null,
        weekly_words: int(p.meta_semanal) ?? g?.weekly_words ?? null,
        daily_words: int(p.meta_diaria) ?? g?.daily_words ?? null,
        deadline: typeof p.prazo === "string" && ISO.test(p.prazo) ? p.prazo : (g?.deadline ?? null),
        updated_at: new Date().toISOString(),
      });
    } else if (s.kind === "ia_narrativa") {
      await supabase.from("narrative_items").insert({
        project_id: projectId,
        kind: String(p.tipo),
        title: String(p.titulo).slice(0, 200),
        content: String(p.conteudo ?? "").slice(0, 4000) || null,
      });
    }
    await supabase.from("project_events").insert({ project_id: projectId, kind: "sugestao_ia_aceita", summary: s.title });
  }
  await supabase.from("suggestions").update({ status: accept ? "aceita" : "recusada", decided_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(`/projetos/${projectId}`, "layout");
}

export async function clearAssistantHistory(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  await supabase.from("ai_messages").delete().eq("project_id", projectId);
  revalidatePath(`/projetos/${projectId}`, "layout");
}
