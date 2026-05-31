import { Component, type ReactNode } from 'react';
import { WaitlistPage } from './waitlist/WaitlistPage';

interface Props { children: ReactNode; }
interface State { crashed: boolean; }

// Catches any JS error that bubbles up through the React tree and shows
// the waitlist page instead of a blank white screen.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(error: Error) {
    console.error('[Logek] Uncaught error:', error);
  }

  render() {
    if (this.state.crashed) return <WaitlistPage />;
    return this.props.children;
  }
}
