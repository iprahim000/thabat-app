import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  autoRetrying?: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, autoRetrying: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const isDynamicImportError =
      error?.message &&
      (error.message.includes('dynamically imported module') ||
        error.message.includes('Failed to fetch'));

    if (isDynamicImportError && !this.state.autoRetrying) {
      this.setState({ autoRetrying: true });
      this.retryTimer = setTimeout(() => {
        this.setState({ hasError: false, error: null });
      }, 500);
      return;
    }

    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  componentWillUnmount() {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
    }
  }

  handleRetry = () => {
    if (
      typeof window !== 'undefined' &&
      this.state.error?.message &&
      (this.state.error.message.includes('dynamically imported module') ||
        this.state.error.message.includes('Failed to fetch'))
    ) {
      window.location.reload();
      return;
    }
    this.setState({ hasError: false, error: null, autoRetrying: false });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 my-4 mx-auto max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[var(--warning-soft)] text-[var(--warning)] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <h3 className="font-amiri font-bold text-lg text-[var(--text)]">
              {this.props.fallbackTitle || 'حدث خطأ أثناء تحميل هذا القسم'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-tajawal leading-relaxed">
              تعذر تحميل بعض الملفات المطلوبة. يرجى المحاولة مرة أخرى أو التحقق من الاتصال.
            </p>
          </div>

          <button
            type="button"
            onClick={this.handleRetry}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-2 shadow-xs"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة المحاولة / Retry</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
