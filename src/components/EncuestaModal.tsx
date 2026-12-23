import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ClipboardList, Send } from "lucide-react";

interface EncuestaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
  onReject: () => void;
}

export function EncuestaModal({ isOpen, onClose, onComplete, onReject }: EncuestaModalProps) {
  const queryClient = useQueryClient();
  const [satisfaccion, setSatisfaccion] = useState("5");
  const [cantidadVisitantes, setCantidadVisitantes] = useState("1");
  const [motivo, setMotivo] = useState("turismo");
  const [rangoEdad, setRangoEdad] = useState("25-35");
  const [nacionalidad, setNacionalidad] = useState("Chilena");
  const [comentario, setComentario] = useState("");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    try {
      const { error } = await supabase.from("encuestas" as never).insert({
        satisfaccion: parseInt(satisfaccion, 10),
        cantidad_visitantes: parseInt(cantidadVisitantes, 10),
        motivo,
        rango_edad: rangoEdad,
        nacionalidad,
        comentario: comentario.trim() || null,
        nombre: nombre.trim() || null,
        email: email.trim() || null,
      } as never);

      if (error) throw error;

      toast.success("¡Muchas gracias!", {
        description: "Tu opinión ayuda a mejorar Rutas Vivas en Casablanca.",
      });
      void queryClient.invalidateQueries({ queryKey: ["encuestas_stats"] });
      onComplete();
      resetForm();
    } catch (err: unknown) {
      console.error("Error al enviar encuesta:", err);
      const mensaje =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String(err.message)
            : "No se pudo guardar la encuesta. Inténtalo nuevamente.";
      toast.error("No se guardó la encuesta", { description: mensaje });
    } finally {
      setEnviando(false);
    }
  }

  function resetForm() {
    setSatisfaccion("5");
    setCantidadVisitantes("1");
    setMotivo("turismo");
    setRangoEdad("25-35");
    setNacionalidad("Chilena");
    setComentario("");
    setNombre("");
    setEmail("");
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[min(92dvh,52rem)] max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] min-h-0 flex-col gap-3 overflow-hidden rounded-3xl border-border/80 bg-card p-4 shadow-lift sm:max-w-xl sm:rounded-3xl sm:p-6">
        <div className="survey-photo-banner -mx-4 -mt-4 h-24 shrink-0 overflow-hidden rounded-t-3xl sm:-mx-6 sm:-mt-6 sm:h-28">
          <div className="flex h-full items-end px-5 pb-3 text-xs font-semibold uppercase tracking-[0.18em] text-white sm:px-7">
            Casablanca · Chile
          </div>
        </div>
        <DialogHeader className="shrink-0 pr-8">
          <DialogTitle className="flex items-center gap-2 font-display text-xl tracking-tight">
            <ClipboardList className="size-5 text-primary" />
            Encuesta de Satisfacción - Rutas Vivas
          </DialogTitle>
          <DialogDescription>
            Cuéntanos tu experiencia visitando Casablanca. Tu feedback es muy valioso para nosotros.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pt-1 pr-1"
        >
          <div className="space-y-2">
            <Label htmlFor="satisfaccion">¿Cómo calificarías tu experiencia general?</Label>
            <RadioGroup
              id="satisfaccion"
              value={satisfaccion}
              onValueChange={setSatisfaccion}
              className="flex justify-between gap-1 pt-1"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                <div key={num} className="flex flex-col items-center gap-1">
                  <RadioGroupItem value={num.toString()} id={`sat-${num}`} />
                  <Label htmlFor={`sat-${num}`} className="text-xs font-normal cursor-pointer">
                    {num}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            <div className="flex justify-between text-[10px] text-muted-foreground px-1">
              <span>1 (Mala)</span>
              <span>7 (Excelente)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cantidadVisitantes">Cantidad de visitantes (1–30)</Label>
              <select
                id="cantidadVisitantes"
                required
                value={cantidadVisitantes}
                onChange={(event) => setCantidadVisitantes(event.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-xs ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {Array.from({ length: 30 }, (_, index) => index + 1).map((cantidad) => (
                  <option key={cantidad} value={cantidad}>
                    {cantidad} {cantidad === 1 ? "visitante" : "visitantes"}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="motivo">Motivo principal de tu visita</Label>
              <select
                id="motivo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-xs ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="turismo">Turismo y Enoturismo</option>
                <option value="gastronomia">Gastronomía</option>
                <option value="negocios">Negocios / Trabajo</option>
                <option value="familiar">Visita familiar</option>
                <option value="otro">Otro</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rangoEdad">Rango de edad</Label>
              <select
                id="rangoEdad"
                value={rangoEdad}
                onChange={(e) => setRangoEdad(e.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-xs ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="18-25">18 - 25 años</option>
                <option value="25-35">25 - 35 años</option>
                <option value="35-50">35 - 50 años</option>
                <option value="50 o mas">50 o más años</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="nacionalidad">Nacionalidad</Label>
            <select
              id="nacionalidad"
              value={nacionalidad}
              onChange={(e) => setNacionalidad(e.target.value)}
              className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-xs ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="Chilena">Chilena</option>
              <option value="Argentina">Argentina</option>
              <option value="Brasileña">Brasileña</option>
              <option value="Americana / EE.UU.">Americana / EE.UU.</option>
              <option value="Europea (España, Francia, etc.)">
                Europea (España, Francia, etc.)
              </option>
              <option value="Otra">Otra internacional</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comentario">Comentarios o sugerencias (opcional)</Label>
            <Textarea
              id="comentario"
              placeholder="¿Qué lugares visitaste? ¿Qué podríamos mejorar?"
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre (opcional)</Label>
              <Input
                id="nombre"
                placeholder="Tu nombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Correo (opcional)</Label>
              <Input
                id="email"
                type="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="sticky bottom-0 grid grid-cols-1 gap-2 bg-card/95 py-3 pt-2 backdrop-blur sm:flex sm:justify-end">
            <Button type="button" variant="outline" onClick={onReject} disabled={enviando}>
              No, gracias / Rechazar
            </Button>
            <Button type="submit" disabled={enviando} className="gap-1.5">
              <Send className="size-4" />
              {enviando ? "Enviando..." : "Enviar Encuesta"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
