import "@fontsource-variable/lora/index.css";
import "@fontsource-variable/playfair-display/index.css";
import "@fontsource-variable/montserrat/index.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/dm-sans/index.css";
import "./globals.css";
export const metadata = {
  title: "Viewfolio",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
