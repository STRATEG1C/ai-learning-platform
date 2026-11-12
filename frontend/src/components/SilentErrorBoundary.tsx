import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

/**
 * Hides a decoration that failed (for example the XP chip when the course can't load),
 * so it can't take the whole page down. The page itself shows the real error.
 */
export class SilentErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
