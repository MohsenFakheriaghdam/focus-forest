import { ErrorState, LoadingState } from "../../../components/ui/AsyncStates.jsx";

export function AuthLoadingState() {
  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md">
        <LoadingState label="Checking your session…" />
      </div>
    </main>
  );
}

export function AuthErrorState({ onRetry }) {
  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 text-foreground">
      <div className="w-full max-w-lg">
        <ErrorState
          description="Focus Forest could not verify your session. No protected content has been displayed."
          onRetry={onRetry}
          title="We could not check your session"
        />
      </div>
    </main>
  );
}
