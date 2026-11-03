import { Baloo_2 } from "next/font/google";
import "./globals.css";

const baloo = Baloo_2({ weight: ["600", "800"], subsets: ["latin"], variable: "--font-baloo" });

export const metadata = { title: "Pescaria Maluca" };

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#5ec8ff",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={baloo.variable}>
      <body>{children}</body>
    </html>
  );
}
