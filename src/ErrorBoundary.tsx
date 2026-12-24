import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('JARVIS X interface rendering failed.', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <main className="fatal-screen" role="alert">
          <div className="fatal-panel">
            <span className="tiny-label">INTERFACE RECOVERY</span>
            <h1>System interrupted.</h1>
            <p>The interface encountered an unexpected rendering error. Reload to try again.</p>
            <button className="button button-primary" onClick={() => window.location.reload()}>
              RELOAD INTERFACE <span>↻</span>
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
