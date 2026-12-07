import "./globals.css";
import { Header, Brand } from "./ui";
export const metadata = {
  title: "BriefReady — Clear before you build",
  description: "Turn client requests into evidence-backed project briefs.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Link className="skip" href="#main">
          Skip to content
        </Link>
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <footer>
          <Brand />
          {[
            "Projects",
            "Settings",
            "Help",
            "Contact",
            "Privacy",
            "Terms",
            "Register",
          ].map((n) => (
            <a key={n} href={"/" + n.toLowerCase()}>
              {n}
            </a>
          ))}
        </footer>
      </body>
    </html>
  );
}

import Link from "next/link";
