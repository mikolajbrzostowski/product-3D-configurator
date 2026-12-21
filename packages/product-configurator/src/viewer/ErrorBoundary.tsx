import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  /** Rendered instead of `children` after an error. */
  fallback?: ReactNode;
  /** Called once per caught error. */
  onError?: (error: Error) => void;
  /** Changing this value clears the error and retries rendering `children`. */
  resetKey?: unknown;
  children?: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
  resetKey: unknown;
}

/**
 * Minimal error boundary used around product models and asset loaders so a failed asset never
 * takes down the whole page. Works both in the DOM tree and inside a React Three Fiber canvas.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
    return Object.is(props.resetKey, state.resetKey) ? null : { error: null, resetKey: props.resetKey };
  }

  override componentDidCatch(error: Error, _info: ErrorInfo): void {
    if (this.props.onError) this.props.onError(error);
    else console.error('[product-configurator]', error);
  }

  override render(): ReactNode {
    return this.state.error ? (this.props.fallback ?? null) : this.props.children;
  }
}
