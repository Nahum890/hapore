/** Elige el texto de un dato bilingüe { es, gn }. Va en un archivo aparte para
 * que la portada no tenga que bajar todo el catálogo de temas. */
export const pickLang = (value, language) => {
  if (value == null) return '';
  if (typeof value === 'string' || Array.isArray(value)) return value;
  return language === 'es' ? (value.es ?? value.gn ?? '') : (value.gn ?? value.es ?? '');
};
