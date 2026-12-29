import type { Metadata, Viewport } from "next"; 
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { Poppins } from "next/font/google";
import SplashScreen from "@/components/SplashScreen";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Famora",
  description: "Famora | Indonesia",
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={poppins.variable}>
      <body
        className={`${poppins.className} font-sans antialiased bg-white text-black`}
      >
        <SplashScreen />
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}