import { Component } from "react";
import { Button } from "../components/ui/Button.jsx";

export class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, errorInfo) {
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = () => {
    this.props.onRetry?.();
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <main className="grid min-h-svh place-items-center bg-background px-6 py-12 text-foreground">
        <section
          className="w-full max-w-lg rounded-3xl border border-border bg-surface p-8 text-center shadow-soft"
          role="alert"
        >
          <div className="mx-auto mb-5 grid size-12 place-items-center rounded-2xl bg-danger-soft text-xl font-semibold text-danger">
            !
          </div>
          <p className="text-label text-danger">Unexpected error</p>
          <h1 className="mt-2 text-page-title">Focus Forest needs a moment</h1>
          <p className="mt-3 text-body text-muted">
            Something went wrong while displaying this page. Your technical details have not been exposed.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={this.handleRetry}>Try again</Button>
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Reload page
            </Button>
          </div>
        </section>
      </main>
    );
  }
}
