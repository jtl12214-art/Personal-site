import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

type State = {
  error: Error | null;
};

/** HOME 애니메이션 훅 실패 시에도 정적 마크업은 유지 (RootLayout Header/Footer 포함) */
export class HomePageErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[RV HOME] HomePage render failed', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="home">
          <div className="home-container" style={{ padding: '4rem 0' }}>
            <p role="alert">
              HOME 화면을 불러오는 중 오류가 발생했습니다. 개발자 도구 콘솔의 [RV HOME] 로그를 확인한 뒤
              새로고침해 주세요.
            </p>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}