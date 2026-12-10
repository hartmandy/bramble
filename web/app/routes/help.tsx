import type { Route } from "./+types/help";
import { Link } from "react-router";
import { VideoLibrary } from "./dashboard/help/components/VideoLibrary";
import { FAQSection } from "./dashboard/help/components/FAQSection";
import { Menu, X } from "lucide-react";
import { useState } from "react";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Help & Resources - Bramble" },
    { name: "description", content: "FAQs and video tutorials for Bramble" },
  ];
}

export default function Help() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img src="/bramble.png" alt="Bramble" className="h-10 w-10" />
              <span
                className="text-2xl font-bold"
                style={{
                  fontFamily: "'Averia Serif Libre', serif",
                  color: "#545A50",
                }}
              >
                Bramble
              </span>
            </div>

            {/* Desktop Nav */}
            <div className="hidden md:flex gap-2 items-center">
              <Link
                to="/"
                className="px-4 py-2 rounded-lg transition"
                style={{ color: "#545A50" }}
              >
                Home
              </Link>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg transition"
                style={{ color: "#545A50" }}
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="px-6 py-2 text-white rounded-lg font-semibold transition hover:opacity-90"
                style={{ backgroundColor: "#545A50" }}
              >
                Sign Up
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 transition"
              style={{ color: "#545A50" }}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-4 py-4 border-t border-gray-100">
              <div className="flex flex-col gap-3">
                <Link
                  to="/"
                  className="px-6 py-3 transition text-center rounded-lg"
                  style={{ color: "#545A50" }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Home
                </Link>
                <Link
                  to="/login"
                  className="px-6 py-3 transition text-center rounded-lg"
                  style={{ color: "#545A50" }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="px-6 py-3 text-white transition text-center rounded-lg font-semibold"
                  style={{ backgroundColor: "#545A50" }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign Up
                </Link>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="space-y-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Help & Resources</h1>
            <p className="text-muted-foreground mt-2">
              Learn how to use Bramble with our video tutorials and frequently asked questions
            </p>
          </div>

          <VideoLibrary />

          <FAQSection />
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <img src="/bramble.png" alt="Bramble" className="h-10 w-10" />
              <span
                className="text-xl font-bold"
                style={{
                  fontFamily: "'Averia Serif Libre', serif",
                  color: "#545A50",
                }}
              >
                Bramble
              </span>
            </div>
            <div className="flex gap-6">
              <Link
                to="/login"
                className="transition"
                style={{ color: "#393E41" }}
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="transition"
                style={{ color: "#393E41" }}
              >
                Sign Up
              </Link>
            </div>
          </div>
          <div
            className="text-center mt-8 text-sm"
            style={{ color: "#BCB6AD" }}
          >
            © {new Date().getFullYear()} Bramble. Built for wildlife rehabbers,
            with love from{" "}
            <a
              href="https://heron.studio"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:underline"
              style={{ color: "#BCB6AD" }}
            >
              Heron Studio
            </a>
            .
          </div>
        </div>
      </footer>
    </div>
  );
}
