// Desafío en el aula: el reto de cada simulador, para proyectarlo y pensarlo
// entre todos. Sin puntajes ni turnos.
import { CHALLENGES } from '../../curriculum/challenges.js';
import { contentById, ROUTE_IDS, stationOf } from '../../curriculum/route.js';
import { pickLang, topicById } from '../../curriculum/topics/recorrido.js';
import { useTranslation } from '../../i18n/LanguageProvider.jsx';
import { useApp } from '../../ui/AppContext.jsx';
import { Button, Plate } from '../../ui/kit.jsx';
import { pedir } from '../pedido.js';
import { useTiposDeSimulador } from '../useSimDisponible.js';

export default function Desafio() {
  const { t, language } = useTranslation();
  const { go } = useApp();
  const tipos = useTiposDeSimulador();
  if (!tipos) return <p className="pf-cargando" role="status">{t('common.loading')}</p>;
  const retos = ROUTE_IDS.filter(id => CHALLENGES[id] && tipos.has(topicById(id)?.sim?.type));
  const proyectar = id => { pedir('paso', 'reto'); go('proyectar', id); };

  return <ul className="te-desafios">
    {retos.map(id => {
      const name = pickLang(contentById(id).short, language);
      return <li key={id} data-tono={stationOf(id).tone}>
        <Plate station={stationOf(id)} />
        <h2>{name}</h2>
        <p>{pickLang(CHALLENGES[id].text, language)}</p>
        <Button kind="secondary" icon="proyectar" aria-label={t('te.desafio.proyectar', { name })} onClick={() => proyectar(id)}>{t('te.desafio.boton')}</Button>
      </li>;
    })}
  </ul>;
}
