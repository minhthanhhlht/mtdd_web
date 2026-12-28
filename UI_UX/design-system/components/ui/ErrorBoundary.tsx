import * as React from "react";
import { Button } from "./Button";

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackDescription?: string;
  onError?: (error: Error, info: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.props.onError?.(error, info);
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        role="alert"
        className="mx-auto my-8 max-w-md rounded-2xl border border-border bg-surface p-6 text-center shadow-pop"
      >
        <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-xl bg-danger-soft text-danger-fg text-lg font-bold">
          !
        </div>
        <h2 className="text-base font-semibold text-fg">
          {this.props.fallbackTitle || "Đã xảy ra lỗi hiển thị"}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">
          {this.props.fallbackDescription ||
            this.state.error?.message ||
            "Vui lòng thử tải lại khu vực này hoặc làm mới trang."}
        </p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <Button size="sm" variant="secondary" onClick={this.reset}>
            Thử lại
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => window.location.reload()}
          >
            Tải lại trang
          </Button>
        </div>
      </div>
    );
  }
}
