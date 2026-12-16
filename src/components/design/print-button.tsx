"use client";

import { Printer } from "lucide-react";
import { Button } from "../ui/button";

export function PrintButton() {
  return (
    <Button type="button" variant="ghost" className="justify-center" onClick={() => window.print()}>
      <Printer size={16} /> Imprimir ou salvar em PDF
    </Button>
  );
}
