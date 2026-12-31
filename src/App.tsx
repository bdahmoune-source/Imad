import { useCallback, useEffect, useState } from "react";
import { Header } from "@/src/components/Header";
import { ComposerPage } from "@/src/pages/ComposerPage";
import { MessagePage } from "@/src/pages/MessagePage";
import { EditorPage } from "@/src/pages/EditorPage";
import { ArchivePage } from "@/src/pages/ArchivePage";
import { ASSETS } from "@/src/types";

function parseRoute(pathname: string) {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/archive") {
    return { view: "archive" as const };
  }
  const msgMatch = clean.match(/^\/m\/([^/]+)$/);
  if (msgMatch) {
    return { view: "message" as const, id: decodeURIComponent(msgMatch[1]) };
  }
  const editorMatch = clean.match(/^\/editor\/([^/]+)$/);
  if (editorMatch) {
    return { view: "editor" as const, editToken: decodeURIComponent(editorMatch[1]) };
  }
  return { view: "composer" as const };
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [bgError, setBgError] = useState(false);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname === nextPath) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    window.history.pushState({}, "", nextPath);
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const route = parseRoute(pathname);

  return (
    <div className="min-h-screen flex flex-col relative text-[#f4ecdf]">
      {/* Candlelit walnut desk atmospheric backdrop */}
      {!bgError && (
        <img
          src={ASSETS.deskBackdrop}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBgError(true)}
          className="desk-backdrop-img"
        />
      )}
      <div className="desk-backdrop" aria-hidden="true" />

      <Header currentPath={pathname} onNavigate={navigate} />

      <main className="flex-1">
        {route.view === "composer" && <ComposerPage onNavigate={navigate} />}
        {route.view === "message" && <MessagePage messageId={route.id} />}
        {route.view === "editor" && (
          <EditorPage editToken={route.editToken} onNavigate={navigate} />
        )}
        {route.view === "archive" && <ArchivePage onNavigate={navigate} />}
      </main>

      <footer className="relative z-10 border-t border-[#e2be8a]/10 py-6 px-5 sm:px-8">
        <div
          className={`max-w-6xl mx-auto flex flex-wrap items-center gap-4 text-xs text-[#9c8b7b] ${
            route.view === "message" ? "justify-center" : "justify-between"
          }`}
        >
          <span>مِرسَال — رسائل مختومة بالشمع، صلاحية 90 يومًا</span>
          {route.view !== "message" && (
            <div className="flex items-center gap-5">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/");
                }}
                className="hover:text-[#e2be8a] transition-colors"
              >
                رسالة جديدة
              </a>
              <a
                href="/archive"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/archive");
                }}
                className="hover:text-[#e2be8a] transition-colors"
              >
                رسائلي
              </a>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
