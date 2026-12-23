import { createFileRoute } from "@tanstack/react-router";
import { ConversorCLP } from "@/components/ConversorCLP";
import { FondoRotativo } from "@/components/FondoRotativo";
import { PageHero } from "@/components/SiteLayout";
import { useIdioma } from "@/hooks/idioma-context";

export const Route = createFileRoute("/conversor")({
  head: () => ({
    meta: [
      { title: "Conversor · Rutas Casa Blanca" },
      {
        name: "description",
        content: "Calcula valores en pesos chilenos y consulta tarifas de transporte del valle.",
      },
    ],
  }),
  component: Conversor,
});

function Conversor() {
  const { t } = useIdioma();
  return (
    <main className="relative isolate">
      <FondoRotativo />
      <PageHero
        eyebrow={t("conv.chip")}
        title={t("conv.titulo")}
        text={t("conv.texto")}
        image="/images/bodegas-casablanca.jpg"
      />
      <ConversorCLP />
    </main>
  );
}
