// Tarjetas de repaso del docente: formulario para crear una y elección de las
// que viajan con un grupo.
import { useState } from 'react';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { createCustomFlashcard } from '../utils/customFlashcards.js';

// `principal`: cuando guardar la tarjeta es la acción de la pantalla.
export function CustomCardForm({ onCreated, principal = false }) {
  const { t } = useTranslation();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [formula, setFormula] = useState('');
  const [error, setError] = useState('');
  const save = () => {
    try {
      const card = createCustomFlashcard({ front, back, formula });
      setFront(''); setBack(''); setFormula(''); setError('');
      onCreated(card);
    } catch (failure) { setError(failure.message); }
  };
  return <div className="teacher-block custom-card-form" role="group" aria-label={t('teacher.customCardTitle')}>
    <h4>{t('teacher.customCardTitle')}</h4>
    <label className="teacher-field">{t('teacher.customCardQuestion')}<input className="quiz-input" value={front} onChange={event => setFront(event.target.value)} maxLength={300} placeholder={t('teacher.customCardQuestionPh')} /></label>
    <label className="teacher-field">{t('teacher.customCardAnswer')}<textarea className="quiz-input" rows={2} value={back} onChange={event => setBack(event.target.value)} maxLength={600} placeholder={t('teacher.customCardAnswerPh')} /></label>
    <label className="teacher-field">{t('teacher.customCardFormula')}<input className="quiz-input" value={formula} onChange={event => setFormula(event.target.value)} maxLength={160} placeholder={t('teacher.customCardFormulaPh')} /></label>
    {error && <p className="field-error" role="alert">{error}</p>}
    <button type="button" className={`btn ${principal ? 'btn-primary' : 'btn-secondary'}`} onClick={save} disabled={!front.trim() || !back.trim()}>{t('teacher.customCardSave')}</button>
  </div>;
}

export function CardPicker({ cards, selected, onChange, customIds, onDeleteCustom }) {
  const { t } = useTranslation();
  const toggle = id => onChange(selected.includes(id) ? selected.filter(item => item !== id) : [...selected, id]);
  return <fieldset className="card-picker">
    <legend>{t('teacher.cloudCardsSelected', { selected: selected.length, total: cards.length })}</legend>
    <div className="card-picker-actions">
      <button type="button" className="btn btn-secondary" onClick={() => onChange(cards.map(card => card.id))}>{t('teacher.cloudSelectAll')}</button>
      <button type="button" className="btn btn-secondary" onClick={() => onChange([])}>{t('teacher.cloudSelectNone')}</button>
    </div>
    <ul className="card-picker-list">{cards.map(card => {
      const front = card.frente_es ?? card.front ?? '';
      const back = card.dorso_concepto ?? card.back ?? '';
      return <li key={card.id}>
        <label><input type="checkbox" checked={selected.includes(card.id)} onChange={() => toggle(card.id)} />
          <span><strong>{front}</strong>{customIds.has(card.id) && <em className="chip">{t('teacher.customCardOwn')}</em>}<small>{back}</small></span>
        </label>
        {customIds.has(card.id) && <button type="button" className="card-picker-delete" aria-label={t('teacher.customCardDelete', { name: front })} onClick={() => onDeleteCustom(card.id)}>×</button>}
      </li>;
    })}</ul>
  </fieldset>;
}
