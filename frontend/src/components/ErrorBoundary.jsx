import { Component } from 'react';
import ErrorState from './states/ErrorState.jsx';

// App-level boundary: a crash in any page shows a recoverable error (with the nav still
// intact) instead of a blank screen.
export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { if (import.meta.env.DEV) console.error(error, info); }
  render() {
    if (this.state.error) {
      return (
        <div className="py-10">
          <ErrorState error={{ message: 'This view hit an unexpected error.' }} onRetry={() => this.setState({ error: null })} />
        </div>
      );
    }
    return this.props.children;
  }
}
