import { Component, type ReactNode } from "react";
import ErrorFallback from "./ErrorFallback.tsx";

type Props = { children: ReactNode };
type State = { hasError: boolean };

/** Last safety net for render errors that happen outside the router. */
export default class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? <ErrorFallback isPageRoot /> : this.props.children;
  }
}