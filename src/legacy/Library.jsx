// Biblioteca de consulta: conceptos, ejemplos resueltos, errores comunes,
// glosario y fuentes (movida desde App.jsx).
import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Formula, MathText } from '../components/MathText.jsx';
import {
  concepts as conceptsData, errors as errorsData, exercises as exercisesData, glossary as glossaryData,
  localizeCatalogItem, scienceSources,
} from '../data/catalogs.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';

const RESOURCE_VALUE_UNITS = { v0: 'm/s', vx: 'm/s', angle: '°', angleA: '°', angleB: '°', gravity: 'm/s²', t: 's', targetDistance: 'm' };

function ResourceLibrary({ concepts, errors, examples, glossary, sources }) {
  const { language, t } = useTranslation();
  const [category, setCategory] = useState('conceptos');
  const [query, setQuery] = useState('');
  const categories = [
    { id: 'conceptos', items: concepts },
    { id: 'ejemplos', items: examples },
    { id: 'errores', items: errors },
    { id: 'glosario', items: glossary },
    { id: 'fuentes', items: sources },
  ];
  const selected = categories.find(item => item.id === category) ?? categories[0];
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleItems = selected.items.filter(item => JSON.stringify(item).toLocaleLowerCase().includes(normalizedQuery));

  return <section className="resource-section" aria-label={t('library.label')}>
    <div className="resource-heading"><div><span className="panel-eyebrow">{t('library.eyebrow')}</span><h2>{t('library.title')}</h2><p>{t('library.lead')}</p></div>
      <div className="resource-summary">{t('library.summary', { c: concepts.length, e: examples.length, r: errors.length, g: glossary.length, s: sources.length })}</div>
    </div>
    <div className="resource-filters" role="group" aria-label={t('library.filterLabel')}>
      {categories.map(item => <button key={item.id} type="button" aria-pressed={category === item.id} className={category === item.id ? 'is-active' : ''} onClick={() => { setCategory(item.id); setQuery(''); }}>{t(`library.cat.${item.id}`)}<span>{item.items.length}</span></button>)}
    </div>
    <label className="resource-search">{t('library.search', { cat: t(`library.cat.${selected.id}`).toLocaleLowerCase() })}<input type="search" className="quiz-input" value={query} onChange={event => setQuery(event.target.value)} placeholder={t('library.searchPlaceholder')} /></label>
    {visibleItems.length ? <div className="resource-card-grid">
      {visibleItems.map(item => category === 'conceptos' ? <article className="resource-card" key={item.id}>
        <span className="resource-card-label">{t('library.keyIdea')}</span><h3>{item.name}</h3><p>{item.definition}</p>{item.formula && <code className="resource-formula"><Formula text={item.formula} /></code>}
      </article> : category === 'errores' ? <article className="resource-card" key={item.id}>
        <span className="resource-card-label">{t('library.toReview')}</span><h3>{item.name}</h3><p>{item.description}</p>{item.example && <div className="resource-example"><strong>{t('library.howToFix')}</strong><MathText as="p" text={item.example} /></div>}
      </article> : category === 'ejemplos' ? <article className="resource-card resource-worked-example" key={item.id}>
        <span className="resource-card-label">{item.topic} · {item.difficulty}</span><MathText as="h3" text={item.question} />
        <div className="resource-given-values">{Object.entries(item.values ?? {}).map(([key, value]) => <span key={key}><small>{t(`value.${key}`)}</small><strong>{String(value).replace('.', ',')}{RESOURCE_VALUE_UNITS[key] ? ` ${RESOURCE_VALUE_UNITS[key]}` : ''}</strong></span>)}</div>
        <details><summary>{t('library.solution')}</summary><p className="resource-answer">{String(item.correctAnswer).replace('.', ',')} {item.unit}</p><ol>{(item.hints ?? []).map((hint, index) => <li key={`${item.id}-${index}`}><MathText text={hint} /></li>)}</ol></details>
      </article> : category === 'glosario' ? <article className="resource-card" key={item.id}>
        <span className="resource-card-label">{t('library.term')}</span><h3>{item.term}</h3><p>{item.definition}</p>{language !== 'es' && item.ejemploJopara && <div className="resource-example"><strong>{t('library.example')}</strong><p>{item.ejemploJopara}</p></div>}
      </article> : <article className="resource-card resource-source-card" key={item.id}>
        <span className="resource-card-label">{item.institution}</span><h3>{item.title}</h3><p>{(language === 'es' ? item.supports : (item.supportsJopara ?? item.supports))?.join(' · ')}</p><p className="resource-source-note">{language === 'es' ? item.assumptions : (item.assumptionsJopara ?? item.assumptions)}</p><small>{item.publicationYear}{item.authors?.length ? ` · ${item.authors.join(', ')}` : ''}{item.license ? ` · ${item.license}` : ''}</small><a href={item.url} target="_blank" rel="noreferrer">{t('library.openSource')} <Icon name="arrow" size={16} /></a>
      </article>)}
    </div> : <p className="resource-empty">{t('library.empty')}</p>}
  </section>;
}

export default function Library() {
  const { language } = useTranslation();
  const [concepts, errors, examples, glossary] = useMemo(
    () => [conceptsData, errorsData, exercisesData, glossaryData].map(list => list.map(item => localizeCatalogItem(item, language))),
    [language],
  );
  return <ResourceLibrary concepts={concepts} errors={errors} examples={examples} glossary={glossary} sources={scienceSources} />;
}
