import { useEffect, useState } from "react";
import { FOTOS_CASABLANCA } from "@/data/fotos-casablanca";

export function FondoRotativo() {
  const [activa, setActiva] = useState(0);

  useEffect(() => {
    const temporizador = window.setInterval(() => {
      setActiva((actual) => (actual + 1) % FOTOS_CASABLANCA.length);
    }, 5000);
    return () => window.clearInterval(temporizador);
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      {FOTOS_CASABLANCA.map((imagen, indice) => (
        <img
          key={imagen}
          src={imagen}
          alt=""
          loading={indice === 0 ? "eager" : "lazy"}
          fetchPriority="low"
          className={`absolute inset-0 size-full object-cover object-center transition-opacity duration-700 ${indice === activa ? "opacity-[0.28]" : "opacity-0"}`}
        />
      ))}
    </div>
  );
}
