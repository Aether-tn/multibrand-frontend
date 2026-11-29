import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "La Piscine — écoles de natation",
  description: "Découvrez nos cours de natation et trouvez le vôtre.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
