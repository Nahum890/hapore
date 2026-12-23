import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import MESSAGES from '../src/i18n/messages.js';
import { PAGES } from '../src/utils/appRoute.js';
import { ENTRY_MESSAGES } from '../src/i18n/entryMessages.js';
import { STUDENT_MESSAGES } from '../src/i18n/studentMessages.js';
import { TEACHER_MESSAGES } from '../src/i18n/teacherMessages.js';
import { UI_MESSAGES } from '../src/i18n/uiMessages.js';

const GROUPS = { 'en.': ENTRY_MESSAGES, 'st.': STUDENT_MESSAGES, 'te.': TEACHER_MESSAGES, 'ui.': UI_MESSAGES };
const variables = text => [...String(text).matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();

for (const [prefix, group] of Object.entries(GROUPS)) {
  test(`${prefix} tiene los mismos textos en castellano y en jopara`, () => {
    const es = group.es; const gn = group['gn-jopara'];
    assert.deepEqual(Object.keys(gn).sort(), Object.keys(es).sort());
    for (const key of Object.keys(es)) {
      assert.ok(key.startsWith(prefix), `${key} no lleva el prefijo ${prefix}`);
      assert.ok(String(es[key]).trim() && String(gn[key]).trim(), `${key} está vacío`);
      assert.deepEqual(variables(gn[key]), variables(es[key]), `${key} usa otros datos en jopara`);
    }
  });

  test(`${prefix} no asusta, no compite y no habla de otra materia`, () => {
    for (const texts of [group.es, group['gn-jopara']]) {
      for (const [key, text] of Object.entries(texts)) {
        assert.doesNotMatch(text, /incorrect|fallaste|perdiste|mal hecho|ranking|racha|vidas restantes|matem[aá]tica|Kyre.?[yỹ] F[ií]s/i, key);
      }
    }
  });
}

const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const path = join(dir, entry.name);
  if (entry.isDirectory()) return files(path);
  return /\.jsx?$/.test(entry.name) ? [path] : [];
});

test('cada texto que piden las pantallas existe en los dos idiomas', () => {
  const missing = [];
  for (const dir of ['entry', 'landing', 'student', 'teacher', 'ui', 'legacy']) {
    for (const file of files(new URL(`../src/${dir}`, import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/, '').replaceAll('%20', ' '))) {
      for (const [, key] of readFileSync(file, 'utf8').matchAll(/\bt\(\s*'([^']+)'\s*[,)]/g)) {
        for (const language of ['es', 'gn-jopara']) if (!(key in MESSAGES[language])) missing.push(`${file}: ${key} (${language})`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('cada pantalla tiene un título para la pestaña en los dos idiomas', () => {
  for (const page of PAGES) for (const group of [UI_MESSAGES.es, UI_MESSAGES['gn-jopara']]) assert.ok(group[`ui.nav.${page}`], page);
});
