import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";

const NotFound = () => {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-ink text-paper flex flex-col">
      <header className="px-4 sm:px-6 h-16 flex items-center">
        <Logo tone="light" />
      </header>
      <main className="flex-1 flex items-center px-4 sm:px-6">
        <div className="max-w-2xl mx-auto w-full py-16">
          <p className="font-mono text-sm tracking-[.2em] uppercase text-cobalt-light">Error 404 · No such page</p>
          <h1 className="mt-4 font-display font-black text-[clamp(2.8rem,9vw,6rem)] leading-[0.92] tracking-[-0.03em]" style={{ fontVariationSettings: '"opsz" 144' }}>
            This tender isn't on file.
          </h1>
          <p className="mt-6 text-lg text-paper/70 leading-relaxed">
            Nothing lives at <code className="font-mono text-paper break-all">{pathname}</code>. It may have moved, or the link was mistyped.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row gap-3">
            <Button asChild size="lg" className="bg-cobalt hover:bg-cobalt-light text-white h-12 px-6">
              <Link to="/">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to home
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 bg-transparent border-ink-600 text-paper hover:bg-ink-700 hover:text-paper">
              <Link to="/dashboard">Open the bid desk</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
