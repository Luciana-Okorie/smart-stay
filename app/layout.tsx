import "./style.css";
import "leaflet/dist/leaflet.css";
export const metadata = { title: "Smart Stay | Step inside your next escape" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
