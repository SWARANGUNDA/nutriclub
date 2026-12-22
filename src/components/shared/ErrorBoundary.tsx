import * as React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Global React Error Boundary.
 * Security invariant: Never logs customer health records or stack payloads to external trackers.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(): void {
    // Deliberately avoid printing potentially sensitive component state or PHI to console logs.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-[#F5C2C7] bg-surface p-6 text-center shadow-card">
            <AlertTriangle className="mx-auto h-10 w-10 text-semantic-error" />
            <h1 className="mt-3 text-lg font-semibold text-ink">Something went wrong</h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              This screen hit an unexpected error. Your saved records remain safe.
            </p>
            <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-xs text-ink-subtle">
              {this.state.message}
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.href = '/';
                }}
              >
                Go Home
              </Button>
              <Button onClick={() => window.location.reload()}>
                <RefreshCw className="h-4 w-4" />
                Reload Page
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
