import "./globals.css";

export const metadata = {
  title: "TabNews",
  description:
    "Clone do TabNews feito com IA: um lugar para todos devs que querem informações de valor concreto.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
