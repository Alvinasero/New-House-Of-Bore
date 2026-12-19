import React from 'react';

export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="error-recovery" role="alert"><p className="eyebrow">HOUSE OF BORE</p><h1>Something went wrong.</h1><p>Refresh the page or return to the collection.</p><button className="button button--outline" type="button" onClick={() => window.location.reload()}>Refresh page</button> <a className="button button--primary" href="/">Return home</a></main>;
  }
}
