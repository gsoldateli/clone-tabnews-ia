"use client";

import { useEffect, useState } from "react";
import Confetti from "react-confetti";

export default function Confetes() {
  const [tamanho, setTamanho] = useState(null);

  useEffect(() => {
    function atualizar() {
      setTamanho({ width: window.innerWidth, height: window.innerHeight });
    }
    atualizar();
    window.addEventListener("resize", atualizar);
    return () => window.removeEventListener("resize", atualizar);
  }, []);

  if (!tamanho) return null;

  return (
    <Confetti
      width={tamanho.width}
      height={tamanho.height}
      recycle={false}
      numberOfPieces={400}
      style={{ position: "fixed", pointerEvents: "none" }}
    />
  );
}
