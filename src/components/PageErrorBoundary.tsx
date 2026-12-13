import { Component, type ReactNode } from "react";

/**
 * Catches render errors and failed page-chunk downloads (flaky networks), so the user
 * sees a way out instead of a blank screen.
 */
export default class PageErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("[page] crashed:", error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const chunk = /dynamically imported module|Loading chunk|Failed to fetch/i.test(this.state.error.message);
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <div className="max-w-md text-center">
          <h1 className="text-3xl font-bold">{chunk ? "This page didn't load" : "Something went wrong"}</h1>
          <p className="mt-3 text-muted-foreground">
            {chunk
              ? "The connection dropped while loading this page. Your work is saved in this browser."
              : "An unexpected error stopped this page. Your work is saved in this browser."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button className="h-10 px-5 rounded-md bg-primary text-primary-foreground font-medium" onClick={() => window.location.reload()}>
              Reload
            </button>
            <a href="/" className="h-10 px-5 rounded-md border border-border inline-flex items-center font-medium">
              Home
            </a>
          </div>
        </div>
      </div>
    );
  }
}
