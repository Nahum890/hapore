// Al terminar un momento: qué se logró, en una frase, y un solo paso siguiente.
import { contentById, nextContentId } from '../curriculum/route.js';
import { pickLang } from '../curriculum/topics/index.js';
import { getSteps } from '../curriculum/steps.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Button, Icono } from '../ui/kit.jsx';
import { siguientePaso } from './momentos.js';

export default function MomentoHecho({ contentId, momento, logro, children }) {
  const { t, language } = useTranslation();
  const paso = siguientePaso(momento, getSteps(contentId));
  const otro = paso ? null : nextContentId(contentId);
  return <div className="st-hecho">
    <Icono name="bien" size={30} />
    <div className="st-hecho-cuerpo">
      <p className="st-hecho-logro" role="status">{logro}</p>
      <div className="st-hecho-botones">
        {paso && <Button to={['camino', contentId, paso]} iconEnd="seguir">{t('st.seguirCon', { name: t(`st.momento.${paso}`) })}</Button>}
        {otro && <Button to={['camino', otro]} iconEnd="seguir">{t('st.seguirCon', { name: pickLang(contentById(otro).short, language) })}</Button>}
        {/* Lo propio de cada momento (hacer otra vez, por ejemplo), después del paso principal. */}
        {children}
        <Button kind={paso || otro ? 'quiet' : 'primary'} to={['camino']}>{t('st.volverCamino')}</Button>
      </div>
    </div>
  </div>;
}
