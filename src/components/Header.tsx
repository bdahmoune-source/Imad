interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Header({ currentPath, onNavigate }: HeaderProps) {
  const isRecipientView = currentPath.startsWith("/m/");

  function handleHowItWorks(e: React.MouseEvent) {
    e.preventDefault();
    if (currentPath !== "/") {
      onNavigate("/");
      setTimeout(() => {
        document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    } else {
      document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <header className="relative z-30 border-b border-[#e2be8a]/12 bg-[#120d0b]/70 backdrop-blur-md">
      <div
        className={`max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center gap-8 ${
          isRecipientView ? "justify-center" : "justify-between"
        }`}
      >
        {/* Zone 1: Single-element Brand Wordmark */}
        {isRecipientView ? (
          <span className="font-amiri text-2xl font-bold tracking-tight text-[#f4ecdf] select-none whitespace-nowrap shrink-0">
            مِرسَال
          </span>
        ) : (
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/");
            }}
            className="font-amiri text-2xl font-bold tracking-tight text-[#f4ecdf] hover:text-[#e2be8a] transition-colors whitespace-nowrap shrink-0"
          >
            مِرسَال
          </a>
        )}

        {!isRecipientView && (
          <>
            {/* Zone 2: Clean single-line navigation links */}
            <nav className="hidden md:flex items-center gap-7 text-sm text-[#c7b6a4]">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate("/");
                }}
                className={`transition-colors whitespace-nowrap shrink-0 hover:text-[#f4ecdf] ${
                  currentPath === "/" ? "text-[#f4ecdf] font-semibold" : ""
                }`}
              >
                اصنع رسالة
              </a>
              <a
                href="/archive"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate("/archive");
                }}
                className={`transition-colors whitespace-nowrap shrink-0 hover:text-[#f4ecdf] ${
                  currentPath === "/archive" ? "text-[#f4ecdf] font-semibold" : ""
                }`}
              >
                رسائلي
              </a>
              <a
                href="#how-it-works"
                onClick={handleHowItWorks}
                className="transition-colors whitespace-nowrap shrink-0 hover:text-[#f4ecdf]"
              >
                كيف تعمل
              </a>
            </nav>

            {/* Zone 3: Single Primary Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => onNavigate("/")}
                className="px-4 py-2 rounded-lg bg-[#e2be8a] text-[#18110e] text-xs font-bold hover:bg-[#ebd0a6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                رسالة جديدة
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
