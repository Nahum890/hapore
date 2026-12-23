// Las clases del docente desde la nube. Se guarda una copia sin teléfonos ni
// correos para verla sin señal (y al instante mientras llega la nueva).
import { useCallback, useEffect, useState } from 'react';
import { listTeacherClasses } from '../../cloud/classCloud.js';
import { readJSON, writeJSON } from '../../utils/storage.js';
import { copiaSinContacto } from '../logica.js';

const COPIA = 'pyfis:teacherClassesCopy';

export default function useClases(activo) {
  const [estado, setEstado] = useState(() => {
    const copia = activo ? readJSON(COPIA, null) : null;
    return { cargando: activo, clases: copia?.clases ?? null, deCopia: copia?.at ?? null, error: null };
  });

  const cargar = useCallback(async () => {
    if (!activo) return;
    setEstado(previo => ({ ...previo, cargando: true, error: null }));
    try {
      const clases = await listTeacherClasses();
      writeJSON(COPIA, { at: new Date().toISOString(), clases: copiaSinContacto(clases) });
      setEstado({ cargando: false, clases, deCopia: null, error: null });
    } catch (failure) {
      setEstado(previo => ({ ...previo, cargando: false, error: failure.offline ? 'offline' : failure.message }));
    }
  }, [activo]);

  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => {
    if (!activo) return undefined;
    window.addEventListener('online', cargar);
    window.addEventListener('teacher-classes-changed', cargar);
    return () => {
      window.removeEventListener('online', cargar);
      window.removeEventListener('teacher-classes-changed', cargar);
    };
  }, [activo, cargar]);

  return { ...estado, cargar };
}
