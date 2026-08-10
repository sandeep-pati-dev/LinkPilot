import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata = {
  title: "LinkPulse - Smart links. Powerful insights.",
  description: "LinkPulse: Your premium, efficient URL shortener and tracking platform. Shorten URLs with smart analytics.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className="antialiased bg-white text-zinc-900 font-sans min-h-screen flex flex-col"
      >
        <Navbar />
        <main className="flex-grow">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
