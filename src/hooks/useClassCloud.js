// La clase del estudiante: la que bajó de la nube (con lo que eligió su
// docente, disponible sin internet) o la que activó con un código local.
// También sube su avance: cada cambio deja una foto pendiente que se envía
// ahora o cuando vuelva la señal. Un invitado no envía ni recibe nada.
import { useEffect, useMemo, useState } from 'react';
import { isCloudConfigured } from '../cloud/cloudClient.js';
import { downloadClass, flushProgress, getClassPackage, getPendingProgress, leaveCloudClass, progressSnapshot, queueProgress, syncMyProfile } from '../cloud/classCloud.js';
import { startTeacherSync } from '../cloud/teacherContent.js';
import { getTeacherTopics } from '../curriculum/progress.js';
import { decodeClassConfig, encodeClassConfig } from '../utils/classCode.js';
import { joinClass, leaveClass } from '../utils/classroom.js';
import { readJSON, writeJSON } from '../utils/storage.js';

const CLASS_CODE = 'guarania:classCode';
const PROFILE_PENDING = 'guarania:profileSyncPending';

export default function useClassCloud(user, learning) {
  const cloudEnabled = isCloudConfigured() && !user.guest;
  const student = user.role === 'alumno';
  const [localConfig, setLocalConfig] = useState(() => decodeClassConfig(readJSON(CLASS_CODE, null)));
  const [pkg, setPkg] = useState(getClassPackage);
  const [syncState, setSyncState] = useState(() => ({ status: getPendingProgress() ? 'pending' : 'idle', at: null }));

  // Docente: respaldo en la nube de sus presentaciones y ejercicios propios.
  useEffect(() => (!student && !user.guest ? startTeacherSync() : undefined), [student, user.guest, user.id]);

  const snapshotKey = JSON.stringify(progressSnapshot(learning));
  useEffect(() => {
    if (!student || !pkg || !cloudEnabled) return undefined;
    queueProgress(JSON.parse(snapshotKey));
    setSyncState(state => ({ ...state, status: 'pending' }));
    const timer = setTimeout(async () => setSyncState(await flushProgress()), 1500);
    return () => clearTimeout(timer);
  }, [snapshotKey, pkg, student, cloudEnabled]);
  useEffect(() => {
    if (!student || !cloudEnabled) return undefined;
    const retry = async () => { if (getPendingProgress()) setSyncState(await flushProgress()); };
    window.addEventListener('online', retry);
    retry();
    return () => window.removeEventListener('online', retry);
  }, [student, cloudEnabled]);

  // Si cambia la foto o el contacto, se actualiza en todas sus clases. Sin
  // conexión queda pendiente y se reintenta al volver la señal.
  const syncProfile = async account => {
    if (!cloudEnabled) return;
    try { await syncMyProfile(account); writeJSON(PROFILE_PENDING, false); }
    catch { writeJSON(PROFILE_PENDING, true); }
  };
  useEffect(() => {
    const retry = () => { if (readJSON(PROFILE_PENDING, false)) syncProfile(user); };
    window.addEventListener('online', retry);
    retry();
    return () => window.removeEventListener('online', retry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const download = async code => {
    const next = await downloadClass({ code, displayName: user.name, avatar: user.avatar, phone: user.phone, email: user.email });
    setPkg(next);
    queueProgress(progressSnapshot(learning));
    setSyncState(await flushProgress());
    return next;
  };
  const leave = async () => {
    await leaveCloudClass();
    setPkg(null);
    setSyncState({ status: 'idle', at: null });
  };
  const joinLocal = (config, code) => {
    writeJSON(CLASS_CODE, config ? encodeClassConfig(config) : null);
    setLocalConfig(config);
    if (!student || user.guest) return;
    if (config) joinClass({ studentId: user.id, code: code ?? encodeClassConfig(config) });
    else leaveClass(user.id);
  };

  const config = pkg?.content?.config ?? localConfig;
  // Contenidos que eligió el docente: llegan con la clase (estudiante) o
  // quedan guardados en este aparato (docente).
  const topics = useMemo(() => (student ? (Array.isArray(config?.topics) ? config.topics : []) : getTeacherTopics()), [student, config]);
  return { pkg, localConfig, config, topics, syncState, cloudEnabled, download, leave, joinLocal, syncProfile };
}
