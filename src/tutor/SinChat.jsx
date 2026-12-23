// En los iPhone con iOS anterior a 16.4 el chat no puede funcionar: el motor que lee
// los enunciados usa expresiones que ese navegador no entiende. Se dice con todas
// las letras y se ofrece lo que sí anda.
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Empty } from '../ui/kit.jsx';

/** ¿Este navegador entiende las expresiones que usa el motor? */
export function puedeChatear() {
  try { return new RegExp('(?<=a)b').test('ab'); } catch { return false; }
}

export default function SinChat() {
  const { t } = useTranslation();
  const { teacher } = useApp();
  return <Empty title={t('ui.sinChat')} action={<Button to={[teacher ? 'biblioteca' : 'camino']}>{t('ui.sinChatIr')}</Button>}>
    <p>{t('ui.sinChatTexto')}</p>
  </Empty>;
}
