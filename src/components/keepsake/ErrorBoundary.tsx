import React from "react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };
  declare props: Readonly<ErrorBoundaryProps>;

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error("Application error boundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#ECE4D6] text-[#211D1A] px-6">
          <div className="max-w-md w-full cotton-sheet border border-[#D5C9B6] p-8 text-center">
            <h1 className="font-serif text-3xl font-medium mb-3">
              Something paused quietly
            </h1>
            <p className="text-sm text-[#564C44] leading-relaxed mb-6">
              Please reload the page to reopen your keepsake note.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
