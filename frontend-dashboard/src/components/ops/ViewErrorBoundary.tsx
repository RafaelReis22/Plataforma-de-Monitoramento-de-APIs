import React from 'react';
import { ErrorPanel } from './StatePanel';

interface Props {
  children: React.ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Isola falhas de renderização de uma view: sem isto, uma exceção em qualquer aba
 * desmonta o app inteiro (tela preta, sem header). Use com `key` da aba ativa para
 * que trocar de aba limpe o erro.
 */
export class ViewErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Falha ao renderizar a view', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <ErrorPanel
          title="Esta seção não conseguiu exibir os dados recebidos."
          detail={this.state.error.message}
          onRetry={() => this.setState({ error: null })}
        />
      );
    }
    return this.props.children;
  }
}
