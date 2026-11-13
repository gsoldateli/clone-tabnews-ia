"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// Carrega o react-confetti em um chunk separado, só no navegador, para não
// pesar no bundle inicial nem atrasar a hidratação da página.
const Confetti = dynamic(() => import("react-confetti"), { ssr: false });

export default function Confetes() {
  const [tamanho, setTamanho] = useState(null);
  const [ativo, setAtivo] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAtivo(false);
      return;
    }

    function atualizar() {
      setTamanho({ width: window.innerWidth, height: window.innerHeight });
    }
    atualizar();
    window.addEventListener("resize", atualizar);
    return () => window.removeEventListener("resize", atualizar);
  }, []);

  if (!ativo || !tamanho) return null;

  return (
    <Confetti
      width={tamanho.width}
      height={tamanho.height}
      recycle={false}
      numberOfPieces={400}
      // Desmonta o canvas e o listener de resize quando a animação termina.
      onConfettiComplete={() => setAtivo(false)}
      style={{ position: "fixed", pointerEvents: "none" }}
    />
  );
}
