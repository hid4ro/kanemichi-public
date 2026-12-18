import React, { Component, ErrorInfo, ReactNode } from 'react';

declare const __BUILD_TIME__: string;

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  private getBuildTimeString(): string {
    try {
      if (typeof __BUILD_TIME__ !== 'undefined') {
        const time = new Date(__BUILD_TIME__);
        return new Intl.DateTimeFormat('ja-JP', {
          timeZone: 'Asia/Tokyo',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).format(time).replace(/\//g, '').replace(/:/g, '').replace(/ /g, '-');
      }
    } catch (e) {
      // ignore
    }
    return 'UNKNOWN_BUILD';
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <section className="kane-card" role="alert">
          <p>画面を表示できませんでした。</p>
          <button onClick={() => location.reload()}>再読み込み</button>
        </section>
      );
    }

    return this.props.children;
  }
}
