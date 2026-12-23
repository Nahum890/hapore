// Elige modo claro u oscuro antes de pintar, para que no haya un destello.
// Va aparte porque la política de seguridad no permite código dentro de la página.
(function () {
  var elegido = null;
  try { elegido = localStorage.getItem('pyfis:tema'); } catch (error) { elegido = null; }
  var aparato = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  var oscuro = elegido === 'oscuro' || (elegido !== 'claro' && aparato);
  document.documentElement.setAttribute('data-tema', oscuro ? 'oscuro' : 'claro');
})();
