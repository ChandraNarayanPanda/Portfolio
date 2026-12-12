import { Component } from "react";

/* Decorative extras (like the 3D shapes) must never take the page down
   if WebGL is unavailable or their file fails to load. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
