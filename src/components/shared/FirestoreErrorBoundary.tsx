import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class FirestoreErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let display = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(display);
      if (parsed && typeof parsed.error === 'string') {
        display = parsed.error.includes('permission') || parsed.error.includes('insufficient')
          ? 'Database access permission check failed. Please sign in with your verified Admin Google account or refresh the session.'
          : parsed.error;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, errorMessage: display };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7fc] p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#d6e0f0] shadow-xl p-7 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#fef3c7] text-[#b45309] flex items-center justify-center">
            <AlertTriangle size={28} />
          </div>
          <h2 className="text-xl font-extrabold text-[#0b1b3d] mb-2">Something Needed a Refresh</h2>
          <p className="text-sm text-[#4a6484] mb-5 leading-relaxed">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: '' });
              window.location.reload();
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b1b3d] text-white font-bold text-sm hover:bg-[#13294f] transition cursor-pointer"
          >
            <RotateCw size={16} />
            Reload Academy
          </button>
        </div>
      </div>
    );
  }
}
