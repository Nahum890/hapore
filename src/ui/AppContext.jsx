// Lo que toda pantalla necesita saber de la app (quién entró, dónde está, su
// avance, su clase). Lo arma App.jsx; las pantallas lo leen con useApp().
import { createContext, useContext } from 'react';

export const AppContext = createContext(null);

export function useApp() {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp debe usarse dentro de App');
  return app;
}
