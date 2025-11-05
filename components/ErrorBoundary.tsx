import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  // FIX: Replaced the constructor with a class property to initialize state.
  // This resolves errors where `this.state` and `this.props` were not found on the component instance.
  state: State = { hasError: false };

  static getDerivedStateFromError(_: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center text-center px-4">
            <div className="max-w-md w-full p-8 rounded-2xl premium-card">
                <div className="text-7xl mb-4">😵</div>
                <h1 className="text-3xl font-bold text-slate-100 mb-2">Oops! Something went wrong.</h1>
                <p className="text-slate-400 mb-6">
                    Our application ran into an unexpected problem. Please try reloading the page.
                    If the problem persists, our team has been notified.
                </p>
                <button
                    onClick={() => window.location.reload()}
                    className="futuristic-button px-8 py-3 text-base font-medium rounded-full text-white"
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

export default ErrorBoundary;