// Si una pantalla falla, el resto de la app sigue: se explica qué hacer y no se
// pierde nada. Al cambiar de pantalla se vuelve a intentar.
import { Component } from 'react';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Button, Empty } from './kit.jsx';

function Failed({ onRetry }) {
  const { t } = useTranslation();
  return <div className="pf-wrap"><Empty title={t('ui.fallo')} action={<div className="pf-fila"><Button onClick={onRetry}>{t('ui.falloOtraVez')}</Button><Button kind="secondary" href="#/">{t('ui.falloInicio')}</Button></div>}>
    <p>{t('ui.falloTexto')}</p>
  </Empty></div>;
}

export default class ScreenBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error) { console.error('Pantalla con error:', this.props.screen, error); }

  componentDidUpdate(previous) {
    if (previous.screen !== this.props.screen && this.state.failed) this.setState({ failed: false });
  }

  render() {
    // Recargar trae de nuevo un archivo que no llegó a bajar por falta de señal.
    return this.state.failed ? <Failed onRetry={() => window.location.reload()} /> : this.props.children;
  }
}
