import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { readonly children: ReactNode }
interface State { readonly error: Error | null }

/** Contains rendering failures to one section so the rest of the app keeps working. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('MathLab view crashed', error.message, info.componentStack);
  }
  render(): ReactNode {
    if (this.state.error) {
      return (
        <div role="alert" className="rounded-lg border border-red-500 bg-red-50 p-4 text-red-900 dark:bg-red-950 dark:text-red-100">
          <p className="font-semibold">Something went wrong in this section.</p>
          <p className="text-sm">{this.state.error.message}</p>
          <button type="button" className="mt-2 rounded border px-3 py-1" onClick={() => this.setState({ error: null })}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}
