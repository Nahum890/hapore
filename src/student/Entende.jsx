// «Entendé»: una idea por vez. Cada pantalla se puede escuchar.
import { useEffect, useRef, useState } from 'react';
import { Formula } from '../components/MathText.jsx';
import { markStep } from '../curriculum/steps.js';
import { pickLang } from '../curriculum/topics/index.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Button, Listen, Notice } from '../ui/kit.jsx';
import { formulaEnPalabras, leerTodo } from './lectura.js';
import MomentoHecho from './MomentoHecho.jsx';
import SegunMec from './SegunMec.jsx';
import Texto from './Texto.jsx';
import Tramo from './Tramo.jsx';

function ideas(topic, language, t) {
  const texto = valor => pickLang(valor, language);
  const resumen = texto(topic.summary);
  const para = texto(topic.why);
  const mas = texto(topic.more) || [];
  const letras = topic.symbols ?? [];
  const formulas = topic.formulas ?? [];
  return [
    Array.isArray(resumen) && resumen.length > 0 && {
      id: 'idea', corto: t('st.entende.idea'), titulo: t('st.entende.ideaTitulo'),
      leer: leerTodo([para, ...resumen]),
      cuerpo: <>
        {para && <p className="st-para"><Texto>{para}</Texto></p>}
        <ul className="st-ideas">{resumen.map(linea => <li key={linea}><Texto>{linea}</Texto></li>)}</ul>
        {mas.length > 0 && <details className="st-mec">
          <summary>{t('st.entende.mas')}</summary>
          <div className="st-mec-cuerpo"><ul>{mas.map(linea => <li key={linea}><span><Texto>{linea}</Texto></span></li>)}</ul></div>
        </details>}
      </>,
    },
    formulas.length > 0 && {
      id: 'formula', corto: t('st.entende.formula'), titulo: t('st.entende.formulaTitulo'),
      leer: leerTodo([...formulas.map(item => `${formulaEnPalabras(item.f)}. ${texto(item)}`), ...letras.map(letra => `${formulaEnPalabras(letra.sym)}, ${texto(letra)}`)]),
      cuerpo: <>
        <div className="st-formulas">{formulas.map(item => <p key={item.f} className="st-formula"><Formula text={item.f} /><span>{texto(item)}</span></p>)}</div>
        {letras.length > 0 && <>
          <h3 className="pf-h3">{t('st.entende.letras')}</h3>
          <dl className="st-letras">{letras.map(letra => <div key={letra.sym}>
            <dt><Formula text={letra.sym} /></dt>
            <dd>{texto(letra)}</dd>
            <dd className="st-unidad">{letra.unit}</dd>
          </div>)}</dl>
        </>}
      </>,
    },
    topic.example && {
      id: 'ejemplo', corto: t('st.entende.ejemplo'), titulo: t('st.entende.ejemploTitulo'),
      leer: texto(topic.example),
      cuerpo: <p className="st-texto"><Texto>{texto(topic.example)}</Texto></p>,
    },
    topic.mistake && {
      id: 'error', corto: t('st.entende.error'), titulo: t('st.entende.errorTitulo'),
      leer: texto(topic.mistake),
      cuerpo: <Notice tone="casi" icon="aviso"><Texto>{texto(topic.mistake)}</Texto></Notice>,
    },
  ].filter(Boolean);
}

export default function Entende({ contentId, topic }) {
  const { t, language } = useTranslation();
  const [paso, setPaso] = useState(0);
  const titulo = useRef(null);
  const primera = useRef(true);
  const lista = ideas(topic, language, t);
  const final = paso >= lista.length;
  const actual = lista[paso];

  useEffect(() => { if (final && lista.length) markStep(contentId, 'entende'); }, [final, lista.length, contentId]);
  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    titulo.current?.focus();
  }, [paso]);

  return <div className="pf-wrap">
    <div className="st-columna">
      <Tramo className="is-chico" label={t('st.entende.ideas')} items={lista.map((idea, index) => ({
        id: idea.id, label: idea.corto, soloMarca: true, done: index < paso, current: index === paso, onClick: () => setPaso(index),
      }))} />
      {!final ? <section className="st-idea" aria-labelledby="st-idea-titulo">
        <header className="pf-pila" style={{ '--pila': '4px' }}>
          <p className="pf-rotulo">{t('st.pasoDe', { n: paso + 1, total: lista.length })}</p>
          <h2 id="st-idea-titulo" className="pf-h2" tabIndex={-1} ref={titulo}>{actual.titulo}</h2>
        </header>
        {actual.cuerpo}
        <div><Listen id={`${contentId}-${actual.id}`} text={actual.leer} /></div>
        <div className="st-botones">
          <Button iconEnd="seguir" onClick={() => setPaso(paso + 1)}>{lista[paso + 1] ? t('st.seguirCon', { name: lista[paso + 1].corto }) : t('st.entende.listo')}</Button>
          {paso > 0 && <Button kind="quiet" onClick={() => setPaso(paso - 1)}>{t('st.anterior')}</Button>}
        </div>
      </section> : <section className="st-idea">
        <h2 className="pf-h2" tabIndex={-1} ref={titulo}>{t('st.entende.finTitulo')}</h2>
        <MomentoHecho contentId={contentId} momento="entende" logro={t('st.entende.logro')}>
          <Button kind="quiet" onClick={() => setPaso(0)}>{t('st.entende.otraVez')}</Button>
        </MomentoHecho>
      </section>}
      <SegunMec contentId={contentId} />
    </div>
  </div>;
}
