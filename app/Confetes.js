"use client";

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";

// Carrega o react-confetti em um chunk separado, só no navegador, para não
// pesar no bundle inicial nem atrasar a hidratação da página.
const Confetti = dynamic(() => import("react-confetti"), { ssr: false });

const CONSULTA_MOVIMENTO_REDUZIDO = "(prefers-reduced-motion: reduce)";

function assinarRedimensionamento(callback) {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}

function assinarMovimentoReduzido(callback) {
  const consulta = window.matchMedia(CONSULTA_MOVIMENTO_REDUZIDO);
  consulta.addEventListener("change", callback);
  return () => consulta.removeEventListener("change", callback);
}

const lerLargura = () => window.innerWidth;
const lerAltura = () => window.innerHeight;
const lerMovimentoReduzido = () =>
  window.matchMedia(CONSULTA_MOVIMENTO_REDUZIDO).matches;
const valorNoServidor = () => null;

export default function Confetes() {
  const largura = useSyncExternalStore(
    assinarRedimensionamento,
    lerLargura,
    valorNoServidor,
  );
  const altura = useSyncExternalStore(
    assinarRedimensionamento,
    lerAltura,
    valorNoServidor,
  );
  const movimentoReduzido = useSyncExternalStore(
    assinarMovimentoReduzido,
    lerMovimentoReduzido,
    valorNoServidor,
  );
  const [terminou, setTerminou] = useState(false);

  // No servidor os valores são null, então nada é renderizado até hidratar.
  if (terminou || movimentoReduzido !== false || largura === null) return null;

  return (
    <Confetti
      width={largura}
      height={altura}
      recycle={false}
      numberOfPieces={400}
      // Desmonta o canvas quando a animação termina.
      onConfettiComplete={() => setTerminou(true)}
      style={{ position: "fixed", pointerEvents: "none" }}
    />
  );
}
