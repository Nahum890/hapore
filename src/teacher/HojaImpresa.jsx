// La hoja de un contenido para dar la clase sin proyector ni internet: la
// pregunta, el caso y para comprobar, con lugar para escribir. Las respuestas
// para el docente van en una página aparte.
import { Formula, MathText } from '../components/MathText.jsx';
import { CASES } from '../curriculum/cases.js';
import { contentDetail } from '../curriculum/content.js';
import { pickLang } from '../curriculum/topics/recorrido.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { planDe } from './planes.js';

const letra = index => String.fromCharCode(97 + index);

export default function HojaImpresa({ contentId, conRespuestas = false }) {
  const { t, language } = useTranslation();
  const texto = valor => pickLang(valor, language);
  const content = contentDetail(contentId);
  const { topic, station } = content;
  const caso = CASES[content.id];
  const plan = planDe(content.id);
  // En la app, las explicaciones salen después de contestar. En papel van con las
  // respuestas: a la vista darían la solución.
  const pasos = caso?.steps ?? [];
  const primera = pasos.findIndex(paso => paso.ask);
  const planteo = primera < 0 ? pasos : pasos.slice(0, primera);
  const preguntasDelCaso = pasos.flatMap((paso, index) => {
    if (!paso.ask) return [];
    const siguiente = pasos.findIndex((otro, i) => i > index && otro.ask);
    return [{ ...paso, despues: pasos.slice(index + 1, siguiente < 0 ? pasos.length : siguiente) }];
  });
  const cabeza = <p className="te-hoja-cabeza"><b>{t('te.hoja.pie')}</b><span>{station.n} · {texto(station.name)}</span></p>;
  return <article className="te-hoja" lang={language === 'es' ? 'es' : 'gn'}>
    {cabeza}
    <p className="te-hoja-datos"><span>{t('te.hoja.nombre')}</span><span>{t('te.hoja.fecha')}</span></p>
    <h1>{texto(content.short)}</h1>
    <section>
      <h2>{t('te.hoja.pregunta')}</h2>
      <p>{texto(content.question)}</p>
      <div className="te-hoja-renglones" aria-hidden="true"><span /><span /></div>
    </section>
    {caso && <section>
      <h2>{t('te.hoja.caso')}: {texto(caso.title)}</h2>
      {planteo.map((paso, index) => <p key={index}><MathText text={texto(paso.text)} /></p>)}
      <ol>
        {preguntasDelCaso.map((paso, index) => <li key={index}>
          <MathText text={texto(paso.text)} />
          <p><b>{texto(paso.ask.q)}</b></p>
          <ol className="te-hoja-opciones">{paso.ask.options.map((opcion, i) => <li key={i}>{texto(opcion)}</li>)}</ol>
        </li>)}
      </ol>
    </section>}
    {topic?.formulas?.length > 0 && <section>
      <h2>{t('te.hoja.formulas')}</h2>
      <p className="te-hoja-formulas">{topic.formulas.map(item => <Formula key={item.f} text={item.f} />)}</p>
    </section>}
    {topic?.quiz?.length > 0 && <section>
      <h2>{t('te.hoja.comprobar')}</h2>
      <ol>
        {topic.quiz.map((item, index) => <li key={index}>
          <MathText text={texto(item.q)} />
          <ol className="te-hoja-opciones">{item.options.map((opcion, i) => <li key={i}>{texto(opcion)}</li>)}</ol>
        </li>)}
      </ol>
    </section>}
    {conRespuestas && <section className="te-hoja-respuestas">
      {cabeza}
      <h2>{t('te.hoja.respuestas')}: {texto(content.short)}</h2>
      {plan && <p><b>{t('te.hoja.pregunta')}:</b> {texto(plan.respuesta)}</p>}
      {preguntasDelCaso.length > 0 && <>
        <h3>{t('te.hoja.caso')}</h3>
        <ol>{preguntasDelCaso.map((paso, index) => <li key={index}>
          {letra(paso.ask.a)}) {texto(paso.ask.options[paso.ask.a])}. {texto(paso.ask.yes)}
          {paso.despues.map((otro, i) => <p key={i}><MathText text={texto(otro.text)} /></p>)}
        </li>)}</ol>
      </>}
      {caso?.closing && <p>{texto(caso.closing)}</p>}
      {topic?.quiz?.length > 0 && <>
        <h3>{t('te.hoja.comprobar')}</h3>
        <ol>{topic.quiz.map((item, index) => <li key={index}>{letra(item.a)}) {texto(item.options[item.a])}. {texto(item.why)}</li>)}</ol>
      </>}
    </section>}
  </article>;
}
