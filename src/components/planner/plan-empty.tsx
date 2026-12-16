import { generatePlanSuggestion, startBlankPlan } from "@/lib/actions/planner";
import type { Project } from "@/lib/types";
import { todayISO } from "@/lib/dates";
import { PROJECT_STAGES } from "@/lib/domain";
import { CalendarPlus, LayoutTemplate, Wand2 } from "lucide-react";
import Link from "next/link";
import { Button } from "../ui/button";
import { Card, CardBody } from "../ui/card";
import { Field, Input, Select, Textarea } from "../ui/form";

export function PlanEmpty({ project, hasTemplates }: { project: Project; hasTemplates: boolean }) {
  const base = `/projetos/${project.id}/planejador`;
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="border-ouro-300 lg:col-span-2">
        <CardBody className="flex h-full flex-col gap-4 p-6">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-ouro-100 text-ouro-700">
            <Wand2 size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-petroleo-900">Gerar o planejamento sugerido</h2>
            <p className="mt-1 text-sm text-cinza-700">
              A Baruque monta uma proposta de etapas, atividades, datas e dependências a partir da Identidade do Projeto (gênero e
              extensão: {project.est_words ? `${project.est_words.toLocaleString("pt-BR")} palavras` : "não informada"}) e das
              respostas abaixo. Você revisa, edita e só então aprova.
            </p>
          </div>
          <form action={generatePlanSuggestion} className="mt-auto flex flex-col gap-4">
            <input type="hidden" name="project_id" value={project.id} />
            <div className="rounded-lg bg-salvia/60 p-3 text-sm text-petroleo-800">
              <strong>Antes de gerar, conte como está o seu momento.</strong> Essas respostas definem o ritmo e as datas da
              sugestão e ficam salvas no projeto. Nada entra no cronograma sem a sua aprovação.
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Em que estágio o livro está hoje?" htmlFor="current_stage">
                <Select id="current_stage" name="current_stage" defaultValue={project.current_stage ?? "concepcao"}>
                  {Object.entries(PROJECT_STAGES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Começar em" htmlFor="start_date">
                <Input id="start_date" type="date" name="start_date" defaultValue={todayISO()} />
              </Field>
              <Field label="Prazo desejado para a primeira versão" htmlFor="target_date" hint="Opcional. Sem prazo, a Baruque calcula pelo seu ritmo.">
                <Input id="target_date" name="target_date" type="date" defaultValue={project.target_date ?? ""} />
              </Field>
              <Field label="Horas por semana para o livro" htmlFor="weekly_hours">
                <Input id="weekly_hours" name="weekly_hours" inputMode="decimal" defaultValue={project.weekly_hours ?? ""} placeholder="Ex.: 6" />
              </Field>
              <Field label="Orçamento disponível (R$)" htmlFor="budget_total" hint="Para revisão, leitura crítica, capa e outros serviços.">
                <Input id="budget_total" name="budget_total" inputMode="decimal" defaultValue={project.budget_total ?? ""} placeholder="Ex.: 3000" />
              </Field>
              <Field label="Recursos que você já tem" htmlFor="available_resources" hint="Pessoas, ferramentas, fornecedores ou materiais.">
                <Textarea id="available_resources" name="available_resources" rows={2} defaultValue={project.available_resources ?? ""} />
              </Field>
            </div>
            <div>
              <Button variant="gold" type="submit">
                <Wand2 size={16} /> Gerar sugestão
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
      <div className="flex flex-col gap-5">
        <Card>
          <CardBody className="flex flex-col gap-3">
            <CalendarPlus size={20} className="text-petroleo-700" />
            <p className="text-sm font-semibold text-petroleo-900">Começar do zero</p>
            <p className="text-sm text-cinza">Cria as etapas básicas, sem atividades, para você montar o seu jeito.</p>
            <form action={startBlankPlan}>
              <input type="hidden" name="project_id" value={project.id} />
              <Button variant="secondary" size="sm">
                Criar etapas básicas
              </Button>
            </form>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex flex-col gap-3">
            <LayoutTemplate size={20} className="text-petroleo-700" />
            <p className="text-sm font-semibold text-petroleo-900">Usar um modelo</p>
            <p className="text-sm text-cinza">
              {hasTemplates ? "Aplique um planejamento que você salvou de outro livro." : "Você ainda não salvou modelos. Salve um a partir de qualquer planejamento."}
            </p>
            <Link href={`${base}/modelos`} className="text-sm font-semibold text-petroleo-700 hover:underline">
              Ver modelos
            </Link>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
