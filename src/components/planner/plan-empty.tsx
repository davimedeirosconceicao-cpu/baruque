import { generatePlanSuggestion, startBlankPlan } from "@/lib/actions/planner";
import type { Project } from "@/lib/types";
import { todayISO } from "@/lib/dates";
import { CalendarPlus, LayoutTemplate, Wand2 } from "lucide-react";
import Link from "next/link";
import { Button } from "../ui/button";
import { Card, CardBody } from "../ui/card";
import { Input } from "../ui/form";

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
              A Baruque monta uma proposta de etapas, atividades, datas e dependências a partir da Identidade do Projeto: gênero,
              extensão ({project.est_words ? `${project.est_words.toLocaleString("pt-BR")} palavras` : "não informada"}), estágio
              atual, prazo, disponibilidade e orçamento. Você revisa, edita e só então aprova.
            </p>
          </div>
          <form action={generatePlanSuggestion} className="mt-auto flex flex-wrap items-end gap-3">
            <input type="hidden" name="project_id" value={project.id} />
            <label className="flex flex-col gap-1 text-sm font-semibold text-petroleo-900">
              Começar em
              <Input type="date" name="start_date" defaultValue={todayISO()} className="w-44" />
            </label>
            <Button variant="gold" type="submit">
              <Wand2 size={16} /> Gerar sugestão
            </Button>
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
