// Quién hizo la web y dónde encontrarlo. Lo usan la portada y «Acerca de».
import { REDES } from '../config/redes.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';

const LOGOS = {
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5.2" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.1" cy="6.9" r="1.2" fill="currentColor" stroke="none" /></>,
  youtube: <path fill="currentColor" stroke="none" fillRule="evenodd" d="M22.5 7.2a2.8 2.8 0 0 0-2-2C18.8 4.7 12 4.7 12 4.7s-6.8 0-8.5.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1 12a29 29 0 0 0 .5 4.8 2.8 2.8 0 0 0 2 2c1.7.5 8.5.5 8.5.5s6.8 0 8.5-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 23 12a29 29 0 0 0-.5-4.8zM9.8 15.3V8.7l5.7 3.3z" />,
};

export default function Equipo() {
  const { t } = useTranslation();
  return <div className="pf-equipo">
    <p>{t('en.acerca.equipo')}</p>
    <ul aria-label={t('en.acerca.redes')}>
      {REDES.map(red => <li key={red.id}><a href={red.url} target="_blank" rel="noopener noreferrer">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">{LOGOS[red.id]}</svg>
        <span><span className="pf-oculto">{red.nombre}: </span>{red.usuario}</span>
      </a></li>)}
    </ul>
  </div>;
}
