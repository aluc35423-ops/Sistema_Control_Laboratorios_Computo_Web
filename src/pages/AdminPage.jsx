import React, { useState, useEffect, useCallback } from 'react';
import TopHeader from '../components/TopHeader';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';

const ADMIN_ENDPOINTS = {
  computers: '/api/labs/computers',
  updateComputer: (id) => `/api/labs/computers/${id}`,
  peripherals: '/api/labs/equipment',
  updatePeripheral: (id) => `/api/labs/equipment/${id}`,
  assignments: '/api/labs/assignments',
  forceRelease: (id) => `/api/labs/assignments/${id}/release`,
  users: '/api/users',
  updateUserRole: (id) => `/api/users/${id}/role`,
  updateUserStatus: (id) => `/api/users/${id}/status`,
};

const LAB_OPTIONS = ['Lab-A', 'Lab-B', 'Redes'];
const OS_OPTIONS = ['Windows 11', 'Windows 10', 'Ubuntu 22.04', 'macOS'];
const PERIPHERAL_TYPES = ['Proyector', 'Impresora', 'Switch', 'Router', 'Regulador', 'Webcam'];
const INCLUDED_PERIPHERALS = ['Monitor', 'Teclado', 'Mouse'];
const STATUS_ORDER = { MANTENIMIENTO: 0, DISPONIBLE: 1, OCUPADA: 2 };

const padTwo = (num) => String(num).padStart(2, '0');

const normalizePeripherals = (val) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

const withCurrentOption = (options, current) =>
  current && !options.includes(current) ? [current, ...options] : options;

const formatHorario = (assignment) => {
  if (!assignment?.inicio) return 'Sin horario';
  const start = new Date(assignment.inicio);
  if (Number.isNaN(start.getTime())) return String(assignment.inicio);
  const hours = Number(assignment.horasUso) || 2;
  const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
  const fmt = (d) => `${padTwo(d.getHours())}:${padTwo(d.getMinutes())}`;
  return `${fmt(start)} – ${fmt(end)}`;
};

const AdminPage = () => {
  const { user: currentUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Datos desde la API
  const [computers, setComputers] = useState([]);
  const [peripherals, setPeripherals] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [users, setUsers] = useState([]);
  const [usersError, setUsersError] = useState('');

  // 01 / Registrar Computadora + Control de estatus + Edición
  const [pcForm, setPcForm] = useState({
    numeroInventario: '',
    laboratorio: 'Lab-A',
    especificaciones: '',
    sistemaOperativo: 'Windows 11',
    perifericosIncluidos: ['Monitor', 'Teclado', 'Mouse'],
  });
  const [savingPc, setSavingPc] = useState(false);
  const [pcQuery, setPcQuery] = useState('');
  const [pcStatusFilter, setPcStatusFilter] = useState('TODAS');
  const [togglingPcId, setTogglingPcId] = useState(null);

  const [editPcTarget, setEditPcTarget] = useState(null);
  const [editPcForm, setEditPcForm] = useState({
    numeroInventario: '',
    laboratorio: 'Lab-A',
    especificaciones: '',
    sistemaOperativo: 'Windows 11',
    perifericosIncluidos: [],
  });
  const [savingEditPc, setSavingEditPc] = useState(false);

  // 02 / Registrar Periférico + Buscador + Edición
  const [periphForm, setPeriphForm] = useState({
    tipo: 'Proyector',
    numeroSerie: '',
    laboratorio: 'Lab-A',
    marcaModelo: '',
  });
  const [savingPeriph, setSavingPeriph] = useState(false);
  const [periphQuery, setPeriphQuery] = useState('');

  const [editPeriphTarget, setEditPeriphTarget] = useState(null);
  const [editPeriphForm, setEditPeriphForm] = useState({
    tipo: 'Proyector',
    numeroSerie: '',
    laboratorio: 'Lab-A',
    marcaModelo: '',
  });
  const [savingEditPeriph, setSavingEditPeriph] = useState(false);

  // 03 / Monitor de asignaciones + Modal liberación forzada
  const [assignQuery, setAssignQuery] = useState('');
  const [assignStatusFilter, setAssignStatusFilter] = useState('ASIGNADA');
  const [releaseTarget, setReleaseTarget] = useState(null);
  const [releaseMotivo, setReleaseMotivo] = useState('');
  const [releasingId, setReleasingId] = useState(null);

  // 04 / Usuarios del laboratorio, roles y alta/baja de cuentas
  const [userQuery, setUserQuery] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('Todos');
  const [pendingRoles, setPendingRoles] = useState({});
  const [savingRoles, setSavingRoles] = useState(false);
  const [togglingUserId, setTogglingUserId] = useState(null);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isCurrentUser = (u) => {
    const uid = String(u?.id || u?._id || '');
    const myId = String(currentUser?.id || currentUser?._id || '');
    if (uid && myId && uid === myId) return true;
    if (
      u?.email &&
      currentUser?.email &&
      u.email.toLowerCase() === currentUser.email.toLowerCase()
    ) {
      return true;
    }
    return false;
  };

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setUsersError('');
    try {
      const [compRes, periphRes, assignRes, usersRes] = await Promise.allSettled([
        apiFetch(ADMIN_ENDPOINTS.computers),
        apiFetch(ADMIN_ENDPOINTS.peripherals),
        apiFetch(ADMIN_ENDPOINTS.assignments),
        apiFetch(ADMIN_ENDPOINTS.users),
      ]);

      if (compRes.status === 'fulfilled') {
        const d = compRes.value;
        setComputers(Array.isArray(d) ? d : d?.computers || d?.data || []);
      }

      if (periphRes.status === 'fulfilled') {
        const d = periphRes.value;
        setPeripherals(Array.isArray(d) ? d : d?.equipment || d?.peripherals || d?.data || []);
      }

      if (assignRes.status === 'fulfilled') {
        const d = assignRes.value;
        setAssignments(Array.isArray(d) ? d : d?.assignments || d?.data || []);
      }

      if (usersRes.status === 'fulfilled') {
        const d = usersRes.value;
        setUsers(Array.isArray(d) ? d : d?.users || d?.data || []);
      } else {
        setUsersError(usersRes.reason?.message || 'No se pudo cargar la lista de usuarios.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  // KPIs
  const totalEquipos = computers.length;
  const disponibles = computers.filter((c) => c.estatus === 'DISPONIBLE').length;
  const ocupadas = computers.filter((c) => c.estatus === 'OCUPADA').length;
  const mantto = computers.filter((c) => c.estatus === 'MANTENIMIENTO').length;

  // Toggle checkboxes periféricos incluidos (alta)
  const toggleIncludedPeripheral = (item) => {
    setPcForm((prev) => {
      const exists = prev.perifericosIncluidos.includes(item);
      return {
        ...prev,
        perifericosIncluidos: exists
          ? prev.perifericosIncluidos.filter((p) => p !== item)
          : [...prev.perifericosIncluidos, item],
      };
    });
  };

  // Toggle checkboxes periféricos incluidos (edición)
  const toggleEditIncludedPeripheral = (item) => {
    setEditPcForm((prev) => {
      const exists = prev.perifericosIncluidos.includes(item);
      return {
        ...prev,
        perifericosIncluidos: exists
          ? prev.perifericosIncluidos.filter((p) => p !== item)
          : [...prev.perifericosIncluidos, item],
      };
    });
  };

  // 01 / Registrar computadora
  const handleCreateComputer = async (e) => {
    e.preventDefault();
    if (!pcForm.numeroInventario.trim() || !pcForm.especificaciones.trim()) {
      showFeedback('error', 'Ingresa el número de inventario y las especificaciones técnicas.');
      return;
    }

    setSavingPc(true);
    try {
      await apiFetch(ADMIN_ENDPOINTS.computers, {
        method: 'POST',
        body: JSON.stringify({
          numeroInventario: pcForm.numeroInventario.trim(),
          laboratorio: pcForm.laboratorio,
          especificaciones: pcForm.especificaciones.trim(),
          sistemaOperativo: pcForm.sistemaOperativo,
          perifericosIncluidos: pcForm.perifericosIncluidos,
        }),
      });

      showFeedback('success', `Computadora ${pcForm.numeroInventario.trim()} registrada.`);
      setPcForm({
        numeroInventario: '',
        laboratorio: pcForm.laboratorio,
        especificaciones: '',
        sistemaOperativo: 'Windows 11',
        perifericosIncluidos: ['Monitor', 'Teclado', 'Mouse'],
      });
      loadAdminData();
    } catch (error) {
      showFeedback('error', `Error al registrar computadora: ${error.message}`);
    } finally {
      setSavingPc(false);
    }
  };

  // Abrir modal editar computadora
  const openEditComputer = (pc) => {
    setEditPcTarget(pc);
    setEditPcForm({
      numeroInventario: pc.numeroInventario || '',
      laboratorio: pc.laboratorio || 'Lab-A',
      especificaciones: pc.especificaciones || '',
      sistemaOperativo: pc.sistemaOperativo || 'Windows 11',
      perifericosIncluidos: normalizePeripherals(pc.perifericosIncluidos),
    });
  };

  // Guardar edición de computadora (PATCH /api/labs/computers/{id})
  const handleSaveEditComputer = async (e) => {
    e.preventDefault();
    if (!editPcTarget) return;
    if (!editPcForm.numeroInventario.trim() || !editPcForm.especificaciones.trim()) {
      showFeedback('error', 'Ingresa el número de inventario y las especificaciones técnicas.');
      return;
    }

    const pcId = editPcTarget.id || editPcTarget._id;
    setSavingEditPc(true);
    try {
      await apiFetch(ADMIN_ENDPOINTS.updateComputer(pcId), {
        method: 'PATCH',
        body: JSON.stringify({
          numeroInventario: editPcForm.numeroInventario.trim(),
          laboratorio: editPcForm.laboratorio,
          especificaciones: editPcForm.especificaciones.trim(),
          sistemaOperativo: editPcForm.sistemaOperativo,
          perifericosIncluidos: editPcForm.perifericosIncluidos,
        }),
      });

      showFeedback('success', `Computadora ${editPcForm.numeroInventario.trim()} actualizada.`);
      setEditPcTarget(null);
      loadAdminData();
    } catch (error) {
      showFeedback('error', `Error al editar computadora: ${error.message}`);
    } finally {
      setSavingEditPc(false);
    }
  };

  // Cambiar estatus de PC entre MANTENIMIENTO y DISPONIBLE
  const handleToggleComputerStatus = async (computer) => {
    const pcId = computer.id || computer._id;
    const isInMaintenance = computer.estatus === 'MANTENIMIENTO';
    const nextStatus = isInMaintenance ? 'DISPONIBLE' : 'MANTENIMIENTO';
    const pcLabel = computer.numeroInventario || `PC #${pcId}`;

    const confirmed = window.confirm(
      isInMaintenance
        ? `¿Pasar ${pcLabel} de MANTENIMIENTO a DISPONIBLE?`
        : `¿Enviar ${pcLabel} a MANTENIMIENTO? Los estudiantes no podrán asignarla.`
    );
    if (!confirmed) return;

    setTogglingPcId(pcId);
    try {
      await apiFetch(ADMIN_ENDPOINTS.updateComputer(pcId), {
        method: 'PATCH',
        body: JSON.stringify({ estatus: nextStatus }),
      });
      showFeedback('success', `${pcLabel} cambió a ${nextStatus}.`);
      loadAdminData();
    } catch (error) {
      showFeedback('error', `Error al actualizar estatus: ${error.message}`);
    } finally {
      setTogglingPcId(null);
    }
  };

  // 02 / Registrar periférico
  const handleCreatePeripheral = async (e) => {
    e.preventDefault();
    if (!periphForm.numeroSerie.trim() || !periphForm.marcaModelo.trim()) {
      showFeedback('error', 'Ingresa el número de serie y la marca/modelo del periférico.');
      return;
    }

    setSavingPeriph(true);
    try {
      await apiFetch(ADMIN_ENDPOINTS.peripherals, {
        method: 'POST',
        body: JSON.stringify({
          tipo: periphForm.tipo,
          numeroSerie: periphForm.numeroSerie.trim(),
          laboratorio: periphForm.laboratorio,
          marcaModelo: periphForm.marcaModelo.trim(),
        }),
      });

      showFeedback('success', `${periphForm.tipo} registrado correctamente.`);
      setPeriphForm({
        tipo: periphForm.tipo,
        numeroSerie: '',
        laboratorio: periphForm.laboratorio,
        marcaModelo: '',
      });
      loadAdminData();
    } catch (error) {
      showFeedback('error', `Error al registrar periférico: ${error.message}`);
    } finally {
      setSavingPeriph(false);
    }
  };

  // Abrir modal editar periférico
  const openEditPeripheral = (item) => {
    setEditPeriphTarget(item);
    setEditPeriphForm({
      tipo: item.tipo || item.nombre || 'Proyector',
      numeroSerie: item.numeroSerie || item.serie || '',
      laboratorio: item.laboratorio || 'Lab-A',
      marcaModelo: item.marcaModelo || item.modelo || '',
    });
  };

  // Guardar edición de periférico (PATCH /api/labs/equipment/{id})
  const handleSaveEditPeripheral = async (e) => {
    e.preventDefault();
    if (!editPeriphTarget) return;
    if (!editPeriphForm.numeroSerie.trim() || !editPeriphForm.marcaModelo.trim()) {
      showFeedback('error', 'Ingresa el número de serie y la marca/modelo del periférico.');
      return;
    }

    const eqId = editPeriphTarget.id || editPeriphTarget._id;
    setSavingEditPeriph(true);
    try {
      await apiFetch(ADMIN_ENDPOINTS.updatePeripheral(eqId), {
        method: 'PATCH',
        body: JSON.stringify({
          tipo: editPeriphForm.tipo,
          numeroSerie: editPeriphForm.numeroSerie.trim(),
          laboratorio: editPeriphForm.laboratorio,
          marcaModelo: editPeriphForm.marcaModelo.trim(),
        }),
      });

      showFeedback('success', `${editPeriphForm.tipo} actualizado correctamente.`);
      setEditPeriphTarget(null);
      loadAdminData();
    } catch (error) {
      showFeedback('error', `Error al editar periférico: ${error.message}`);
    } finally {
      setSavingEditPeriph(false);
    }
  };

  // 03 / Confirmar liberación forzada
  const handleConfirmForceRelease = async (e) => {
    e.preventDefault();
    if (!releaseTarget) return;
    if (!releaseMotivo.trim()) {
      showFeedback('error', 'Debes escribir el motivo de la liberación forzada.');
      return;
    }

    const assignmentId = releaseTarget.assignmentId || releaseTarget.id || releaseTarget._id;
    setReleasingId(assignmentId);

    try {
      await apiFetch(ADMIN_ENDPOINTS.forceRelease(assignmentId), {
        method: 'PATCH',
        body: JSON.stringify({
          reporteFalla: false,
          forzada: true,
          motivo: releaseMotivo.trim(),
          descripcionFalla: `Liberación forzada por TI: ${releaseMotivo.trim()}`,
        }),
      });

      showFeedback('success', 'Sesión finalizada y equipo liberado por administración.');
      setReleaseTarget(null);
      setReleaseMotivo('');
      loadAdminData();
    } catch (error) {
      showFeedback('error', `Error al liberar equipo: ${error.message}`);
    } finally {
      setReleasingId(null);
    }
  };

  // 04 / Selección y guardado de roles
  const handleRoleSelect = (userId, currentRol, newRol) => {
    setPendingRoles((prev) => {
      const next = { ...prev };
      if (newRol === currentRol) {
        delete next[userId];
      } else {
        next[userId] = newRol;
      }
      return next;
    });
  };

  const handleSaveRoles = async () => {
    const entries = Object.entries(pendingRoles);
    if (entries.length === 0) return;

    setSavingRoles(true);
    try {
      await Promise.all(
        entries.map(([userId, rol]) =>
          apiFetch(ADMIN_ENDPOINTS.updateUserRole(userId), {
            method: 'PATCH',
            body: JSON.stringify({ rol }),
          })
        )
      );

      showFeedback('success', 'Los cambios de roles se guardaron correctamente.');
      setPendingRoles({});
      loadAdminData();
    } catch (error) {
      showFeedback('error', `Error al actualizar roles: ${error.message}`);
    } finally {
      setSavingRoles(false);
    }
  };

  // 04 / Activar o dar de baja usuario (PATCH /api/users/{id}/status)
  const handleToggleUserStatus = async (u) => {
    const uid = String(u.id || u._id);
    const isActive = u.activo !== false && u.estatus !== 'Inactivo';
    const nextActive = !isActive;

    const confirmed = window.confirm(
      isActive
        ? `¿Dar de baja la cuenta de ${u.nombre || u.email}? Ya no podrá iniciar sesión.`
        : `¿Reactivar la cuenta de ${u.nombre || u.email}?`
    );
    if (!confirmed) return;

    setTogglingUserId(uid);
    try {
      await apiFetch(ADMIN_ENDPOINTS.updateUserStatus(uid), {
        method: 'PATCH',
        body: JSON.stringify({ activo: nextActive }),
      });
      showFeedback(
        'success',
        `Cuenta de ${u.nombre || u.email} ${nextActive ? 'reactivada' : 'dada de baja'}.`
      );
      loadAdminData();
    } catch (error) {
      showFeedback('error', `Error al actualizar estatus del usuario: ${error.message}`);
    } finally {
      setTogglingUserId(null);
    }
  };

  // Filtros en memoria
  const filteredComputers = [...computers]
    .filter((pc) => {
      const matchesStatus =
        pcStatusFilter === 'TODAS' || pc.estatus === pcStatusFilter;
      const q = pcQuery.trim().toLowerCase();
      if (!q) return matchesStatus;

      const text = [
        pc.numeroInventario,
        pc.laboratorio,
        pc.especificaciones,
        pc.estatus,
        pc.sistemaOperativo,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return matchesStatus && text.includes(q);
    })
    .sort((a, b) => (STATUS_ORDER[a.estatus] ?? 9) - (STATUS_ORDER[b.estatus] ?? 9));

  const filteredPeripherals = peripherals.filter((item) => {
    const q = periphQuery.trim().toLowerCase();
    if (!q) return true;

    const text = [
      item.tipo,
      item.nombre,
      item.marcaModelo,
      item.marca,
      item.modelo,
      item.numeroSerie,
      item.serie,
      item.laboratorio,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return text.includes(q);
  });

  const filteredAssignments = assignments.filter((item) => {
    const matchesStatus =
      assignStatusFilter === 'TODAS' || item.estatus === assignStatusFilter;
    const q = assignQuery.trim().toLowerCase();
    if (!q) return matchesStatus;

    const text = [
      item.pc,
      item.laboratorio,
      item.usuario,
      item.matricula,
      item.materia,
      item.numeroInventario,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return matchesStatus && text.includes(q);
  });

  const filteredUsers = users.filter((u) => {
    const isActive = u.activo !== false && u.estatus !== 'Inactivo';
    const matchesStatus =
      userStatusFilter === 'Todos' ||
      (userStatusFilter === 'Activo' && isActive) ||
      (userStatusFilter === 'Inactivo' && !isActive);

    const q = userQuery.trim().toLowerCase();
    if (!q) return matchesStatus;

    const text = [u.nombre, u.email, u.matricula, u.rol]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return matchesStatus && text.includes(q);
  });

  const pendingCount = Object.keys(pendingRoles).length;

  return (
    <div className="adm-page">
      <TopHeader />

      <main className="adm-container">
        {/* Encabezado de página */}
        <div className="adm-header-row">
          <div>
            <span className="adm-eyebrow">PANEL ADMINISTRACIÓN TI</span>
            <h1 className="adm-title">Control de Laboratorio</h1>
          </div>
          <button
            type="button"
            className="adm-btn-refresh"
            onClick={loadAdminData}
            disabled={loading}
          >
            {loading ? 'Actualizando...' : 'Actualizar datos'}
          </button>
        </div>

        {/* Banner de notificaciones */}
        {feedback ? (
          <div className={`adm-alert adm-alert-${feedback.type}`}>
            <span>{feedback.text}</span>
            <button
              type="button"
              className="adm-alert-close"
              onClick={() => setFeedback(null)}
            >
              ×
            </button>
          </div>
        ) : null}

        {/* 4 KPIs */}
        <section className="adm-kpi-grid">
          <div className="adm-kpi-card">
            <span className="adm-kpi-num adm-num-slate">{padTwo(totalEquipos)}</span>
            <span className="adm-kpi-label">Total equipos</span>
          </div>
          <div className="adm-kpi-card">
            <span className="adm-kpi-num adm-num-green">{padTwo(disponibles)}</span>
            <span className="adm-kpi-label">Disponibles</span>
          </div>
          <div className="adm-kpi-card">
            <span className="adm-kpi-num adm-num-red">{padTwo(ocupadas)}</span>
            <span className="adm-kpi-label">Ocupadas</span>
          </div>
          <div className="adm-kpi-card">
            <span className="adm-kpi-num adm-num-amber">{padTwo(mantto)}</span>
            <span className="adm-kpi-label">En mantenimiento</span>
          </div>
        </section>

        {/* Layout principal de 2 columnas */}
        <div className="adm-layout">
          {/* COLUMNA IZQUIERDA */}
          <div className="adm-col-main">
            {/* Formularios 01 y 02 lado a lado */}
            <div className="adm-forms-grid">
              {/* 01 / REGISTRAR COMPUTADORA */}
              <section className="adm-card">
                <h2 className="adm-card-eyebrow">01 / REGISTRAR COMPUTADORA</h2>
                <form onSubmit={handleCreateComputer} className="adm-form">
                  <label className="adm-label">
                    Número de inventario *
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Ej. CMP-1013"
                      value={pcForm.numeroInventario}
                      onChange={(e) =>
                        setPcForm((prev) => ({
                          ...prev,
                          numeroInventario: e.target.value.toUpperCase(),
                        }))
                      }
                      required
                    />
                  </label>

                  <div className="adm-form-row">
                    <label className="adm-label">
                      Laboratorio *
                      <select
                        className="adm-input"
                        value={pcForm.laboratorio}
                        onChange={(e) =>
                          setPcForm((prev) => ({ ...prev, laboratorio: e.target.value }))
                        }
                      >
                        {LAB_OPTIONS.map((lab) => (
                          <option key={lab} value={lab}>
                            {lab}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="adm-label">
                      Sistema operativo
                      <select
                        className="adm-input"
                        value={pcForm.sistemaOperativo}
                        onChange={(e) =>
                          setPcForm((prev) => ({
                            ...prev,
                            sistemaOperativo: e.target.value,
                          }))
                        }
                      >
                        {OS_OPTIONS.map((os) => (
                          <option key={os} value={os}>
                            {os}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="adm-label">
                    Especificaciones técnicas *
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Intel Core i5 · 16 GB RAM · SSD 512 GB"
                      value={pcForm.especificaciones}
                      onChange={(e) =>
                        setPcForm((prev) => ({
                          ...prev,
                          especificaciones: e.target.value,
                        }))
                      }
                      required
                    />
                  </label>

                  <div className="adm-label">
                    Periféricos incluidos
                    <div className="adm-checkbox-row">
                      {INCLUDED_PERIPHERALS.map((item) => (
                        <label key={item} className="adm-checkbox-item">
                          <input
                            type="checkbox"
                            checked={pcForm.perifericosIncluidos.includes(item)}
                            onChange={() => toggleIncludedPeripheral(item)}
                          />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="adm-btn-primary"
                    disabled={savingPc}
                  >
                    {savingPc ? 'Guardando...' : '+ Registrar computadora'}
                  </button>
                </form>
              </section>

              {/* 02 / REGISTRAR EQUIPO PERIFÉRICO */}
              <section className="adm-card">
                <h2 className="adm-card-eyebrow">02 / REGISTRAR EQUIPO PERIFÉRICO</h2>
                <form onSubmit={handleCreatePeripheral} className="adm-form">
                  <div className="adm-form-row">
                    <label className="adm-label">
                      Tipo de equipo *
                      <select
                        className="adm-input"
                        value={periphForm.tipo}
                        onChange={(e) =>
                          setPeriphForm((prev) => ({ ...prev, tipo: e.target.value }))
                        }
                      >
                        {PERIPHERAL_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="adm-label">
                      Laboratorio *
                      <select
                        className="adm-input"
                        value={periphForm.laboratorio}
                        onChange={(e) =>
                          setPeriphForm((prev) => ({
                            ...prev,
                            laboratorio: e.target.value,
                          }))
                        }
                      >
                        {LAB_OPTIONS.map((lab) => (
                          <option key={lab} value={lab}>
                            {lab}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="adm-label">
                    Número de serie *
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Ej. EP-X49-00281"
                      value={periphForm.numeroSerie}
                      onChange={(e) =>
                        setPeriphForm((prev) => ({
                          ...prev,
                          numeroSerie: e.target.value.toUpperCase(),
                        }))
                      }
                      required
                    />
                  </label>

                  <label className="adm-label">
                    Marca y modelo *
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Ej. Epson PowerLite X49"
                      value={periphForm.marcaModelo}
                      onChange={(e) =>
                        setPeriphForm((prev) => ({
                          ...prev,
                          marcaModelo: e.target.value,
                        }))
                      }
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className="adm-btn-primary"
                    disabled={savingPeriph}
                  >
                    {savingPeriph ? 'Guardando...' : '+ Registrar periférico'}
                  </button>
                </form>

                {/* Listado con buscador y botón Editar de periféricos */}
                <div className="adm-subblock">
                  <h3 className="adm-card-eyebrow">
                    PERIFÉRICOS REGISTRADOS ({filteredPeripherals.length}
                    {periphQuery.trim() ? ` de ${peripherals.length}` : ''})
                  </h3>
                  <div className="adm-search-wrap">
                    <input
                      type="search"
                      className="adm-search-input"
                      placeholder="Buscar tipo, serie, marca o laboratorio..."
                      value={periphQuery}
                      onChange={(e) => setPeriphQuery(e.target.value)}
                    />
                  </div>

                  <div className="adm-scroll-list">
                    {filteredPeripherals.length === 0 ? (
                      <p className="adm-empty">
                        {periphQuery.trim()
                          ? `Sin resultados para "${periphQuery}".`
                          : 'No hay periféricos registrados.'}
                      </p>
                    ) : (
                      filteredPeripherals.map((item, idx) => (
                        <div key={String(item.id || item._id || idx)} className="adm-mini-item">
                          <div>
                            <strong>
                              {item.tipo || item.nombre || 'Periférico'}
                              {item.marcaModelo || item.modelo
                                ? ` · ${item.marcaModelo || item.modelo}`
                                : ''}
                            </strong>
                            <span className="adm-subtext">
                              Serie: {item.numeroSerie || item.serie || '---'}
                            </span>
                          </div>
                          <div className="adm-mini-right">
                            <span className="adm-lab-tag">{item.laboratorio || '---'}</span>
                            <button
                              type="button"
                              className="adm-btn-edit"
                              onClick={() => openEditPeripheral(item)}
                            >
                              Editar
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* CONTROL DE ESTATUS Y EDICIÓN DE COMPUTADORAS */}
            <section className="adm-card">
              <div className="adm-section-head">
                <h2 className="adm-card-eyebrow">
                  CONTROL Y EDICIÓN DE COMPUTADORAS ({filteredComputers.length})
                </h2>
                <div className="adm-chips">
                  {[
                    { key: 'TODAS', label: 'Todas' },
                    { key: 'MANTENIMIENTO', label: `Mantto. (${mantto})` },
                    { key: 'DISPONIBLE', label: `Disponibles (${disponibles})` },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className={`adm-chip ${pcStatusFilter === f.key ? 'active' : ''}`}
                      onClick={() => setPcStatusFilter(f.key)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="adm-search-wrap">
                <input
                  type="search"
                  className="adm-search-input"
                  placeholder="Buscar por inventario, laboratorio o especificaciones..."
                  value={pcQuery}
                  onChange={(e) => setPcQuery(e.target.value)}
                />
              </div>

              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Equipo</th>
                      <th>Laboratorio</th>
                      <th>Especificaciones</th>
                      <th>Estatus</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredComputers.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="adm-empty">
                          No hay computadoras que coincidan con el filtro.
                        </td>
                      </tr>
                    ) : (
                      filteredComputers.map((pc) => {
                        const pcId = pc.id || pc._id;
                        const isMantto = pc.estatus === 'MANTENIMIENTO';
                        const isDisp = pc.estatus === 'DISPONIBLE';
                        const isBusy = togglingPcId === pcId;

                        return (
                          <tr key={String(pcId)} className={isMantto ? 'adm-row-warn' : ''}>
                            <td>
                              <strong>{pc.numeroInventario || `PC #${pcId}`}</strong>
                              {pc.sistemaOperativo ? (
                                <span className="adm-subtext">{pc.sistemaOperativo}</span>
                              ) : null}
                            </td>
                            <td>{pc.laboratorio || '---'}</td>
                            <td className="adm-specs-cell">{pc.especificaciones || '---'}</td>
                            <td>
                              <span
                                className={`adm-pill ${
                                  isDisp
                                    ? 'adm-pill-green'
                                    : isMantto
                                    ? 'adm-pill-amber'
                                    : 'adm-pill-red'
                                }`}
                              >
                                {pc.estatus}
                              </span>
                            </td>
                            <td>
                              <div className="adm-action-group">
                                <button
                                  type="button"
                                  className="adm-btn-edit"
                                  onClick={() => openEditComputer(pc)}
                                >
                                  Editar
                                </button>
                                {isMantto || isDisp ? (
                                  <button
                                    type="button"
                                    className={
                                      isMantto ? 'adm-btn-green' : 'adm-btn-amber-outline'
                                    }
                                    disabled={isBusy}
                                    onClick={() => handleToggleComputerStatus(pc)}
                                  >
                                    {isBusy
                                      ? 'Guardando...'
                                      : isMantto
                                      ? 'Pasar a DISPONIBLE'
                                      : 'A MANTENIMIENTO'}
                                  </button>
                                ) : (
                                  <span className="adm-subtext">Libera en Monitor</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 03 / MONITOR DE ASIGNACIONES */}
            <section className="adm-card">
              <div className="adm-section-head">
                <h2 className="adm-card-eyebrow">03 / MONITOR DE ASIGNACIONES</h2>
                <div className="adm-chips">
                  {[
                    { key: 'ASIGNADA', label: 'Estado: Ocupadas' },
                    { key: 'TODAS', label: 'Todas' },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className={`adm-chip ${assignStatusFilter === f.key ? 'active' : ''}`}
                      onClick={() => setAssignStatusFilter(f.key)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="adm-search-wrap">
                <input
                  type="search"
                  className="adm-search-input"
                  placeholder="Buscar usuario, matrícula, materia o inventario..."
                  value={assignQuery}
                  onChange={(e) => setAssignQuery(e.target.value)}
                />
              </div>

              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Equipo</th>
                      <th>Usuario</th>
                      <th>Materia</th>
                      <th>Horario</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssignments.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="adm-empty">
                          No hay asignaciones que coincidan con el filtro.
                        </td>
                      </tr>
                    ) : (
                      filteredAssignments.map((item) => {
                        const id = item.assignmentId || item.id || item._id;
                        const isActive = item.estatus === 'ASIGNADA';
                        return (
                          <tr key={String(id)}>
                            <td>
                              <strong>
                                {item.pc || item.numeroInventario || `PC #${item.computerId}`}
                              </strong>
                              <span className="adm-subtext">
                                {item.laboratorio || 'Laboratorio UTR'}
                              </span>
                            </td>
                            <td>
                              <strong>{item.usuario || 'Estudiante'}</strong>
                              {item.matricula ? (
                                <span className="adm-subtext">{item.matricula}</span>
                              ) : null}
                            </td>
                            <td>{item.materia || 'Sin materia'}</td>
                            <td className="adm-schedule">{formatHorario(item)}</td>
                            <td>
                              {isActive ? (
                                <button
                                  type="button"
                                  className="adm-btn-red-outline"
                                  onClick={() => {
                                    setReleaseTarget(item);
                                    setReleaseMotivo('');
                                  }}
                                >
                                  Forzar liberación
                                </button>
                              ) : (
                                <span className="adm-subtext">Finalizada</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="adm-warn-banner">
                La liberación forzada requiere confirmar el motivo y finaliza de inmediato la
                sesión activa del estudiante.
              </div>
            </section>
          </div>

          {/* COLUMNA DERECHA: USUARIOS DEL LABORATORIO, ROLES Y ALTA/BAJA */}
          <aside className="adm-col-side">
            <section className="adm-card adm-sticky">
              <h2 className="adm-card-eyebrow">USUARIOS DEL LABORATORIO</h2>

              <div className="adm-search-wrap">
                <input
                  type="search"
                  className="adm-search-input"
                  placeholder="Buscar por nombre, correo o matrícula..."
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                />
              </div>

              <div className="adm-chips" style={{ marginBottom: '12px' }}>
                {['Todos', 'Activo', 'Inactivo'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`adm-chip ${userStatusFilter === st ? 'active' : ''}`}
                    onClick={() => setUserStatusFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {usersError ? (
                <div className="adm-warn-banner" style={{ marginBottom: '12px' }}>
                  {usersError}
                </div>
              ) : null}

              <div className="adm-users-list">
                {filteredUsers.length === 0 ? (
                  <p className="adm-empty">No se encontraron usuarios.</p>
                ) : (
                  filteredUsers.map((u) => {
                    const uid = String(u.id || u._id);
                    const originalRol = u.rol || 'USER';
                    const displayedRol = pendingRoles[uid] || originalRol;
                    const isActive = u.activo !== false && u.estatus !== 'Inactivo';
                    const hasChanged = Boolean(pendingRoles[uid]);
                    const isSelf = isCurrentUser(u);

                    return (
                      <div
                        key={uid}
                        className={`adm-user-item ${hasChanged ? 'changed' : ''}`}
                      >
                        <div className="adm-user-top">
                          <div>
                            <strong>
                              {u.nombre || 'Sin nombre'}
                              {isSelf ? ' (Tú)' : ''}
                            </strong>
                            <span className="adm-subtext">{u.email}</span>
                            <span className="adm-subtext">
                              Matrícula: {u.matricula || '---'}
                            </span>
                          </div>
                          <span
                            className={`adm-pill ${
                              isActive ? 'adm-pill-green' : 'adm-pill-gray'
                            }`}
                          >
                            {isActive ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>

                        <div className="adm-role-row">
                          <span className="adm-role-label">Rol:</span>
                          <select
                            className={`adm-role-select ${
                              displayedRol === 'ADMIN' ? 'is-admin' : 'is-user'
                            }`}
                            value={displayedRol}
                            disabled={isSelf}
                            onChange={(e) =>
                              handleRoleSelect(uid, originalRol, e.target.value)
                            }
                          >
                            <option value="USER">USER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </div>

                        {!isSelf ? (
                          <button
                            type="button"
                            className={isActive ? 'adm-btn-user-off' : 'adm-btn-user-on'}
                            disabled={togglingUserId === uid}
                            onClick={() => handleToggleUserStatus(u)}
                          >
                            {togglingUserId === uid
                              ? 'Guardando...'
                              : isActive
                              ? 'Dar de baja cuenta'
                              : 'Reactivar cuenta'}
                          </button>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>

              <button
                type="button"
                className="adm-btn-primary"
                style={{ marginTop: '14px' }}
                disabled={savingRoles || pendingCount === 0}
                onClick={handleSaveRoles}
              >
                {savingRoles
                  ? 'Guardando roles...'
                  : pendingCount > 0
                  ? `Guardar cambios de roles (${pendingCount})`
                  : 'Guardar cambios de roles'}
              </button>
            </section>
          </aside>
        </div>
      </main>

      {/* Modal Editar Computadora */}
      {editPcTarget ? (
        <div
          className="adm-modal-backdrop"
          onClick={() => setEditPcTarget(null)}
        >
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="adm-modal-title">Editar computadora</h3>
            <form onSubmit={handleSaveEditComputer} className="adm-form">
              <label className="adm-label">
                Número de inventario *
                <input
                  type="text"
                  className="adm-input"
                  value={editPcForm.numeroInventario}
                  onChange={(e) =>
                    setEditPcForm((prev) => ({
                      ...prev,
                      numeroInventario: e.target.value.toUpperCase(),
                    }))
                  }
                  required
                />
              </label>

              <div className="adm-form-row">
                <label className="adm-label">
                  Laboratorio *
                  <select
                    className="adm-input"
                    value={editPcForm.laboratorio}
                    onChange={(e) =>
                      setEditPcForm((prev) => ({
                        ...prev,
                        laboratorio: e.target.value,
                      }))
                    }
                  >
                    {withCurrentOption(LAB_OPTIONS, editPcForm.laboratorio).map((lab) => (
                      <option key={lab} value={lab}>
                        {lab}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="adm-label">
                  Sistema operativo
                  <select
                    className="adm-input"
                    value={editPcForm.sistemaOperativo}
                    onChange={(e) =>
                      setEditPcForm((prev) => ({
                        ...prev,
                        sistemaOperativo: e.target.value,
                      }))
                    }
                  >
                    {withCurrentOption(OS_OPTIONS, editPcForm.sistemaOperativo).map((os) => (
                      <option key={os} value={os}>
                        {os}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="adm-label">
                Especificaciones técnicas *
                <input
                  type="text"
                  className="adm-input"
                  value={editPcForm.especificaciones}
                  onChange={(e) =>
                    setEditPcForm((prev) => ({
                      ...prev,
                      especificaciones: e.target.value,
                    }))
                  }
                  required
                />
              </label>

              <div className="adm-label">
                Periféricos incluidos
                <div className="adm-checkbox-row">
                  {INCLUDED_PERIPHERALS.map((item) => (
                    <label key={item} className="adm-checkbox-item">
                      <input
                        type="checkbox"
                        checked={editPcForm.perifericosIncluidos.includes(item)}
                        onChange={() => toggleEditIncludedPeripheral(item)}
                      />
                      <span>{item}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="adm-modal-actions">
                <button
                  type="button"
                  className="adm-btn-cancel"
                  onClick={() => setEditPcTarget(null)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="adm-btn-primary"
                  disabled={savingEditPc}
                >
                  {savingEditPc ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Editar Periférico */}
      {editPeriphTarget ? (
        <div
          className="adm-modal-backdrop"
          onClick={() => setEditPeriphTarget(null)}
        >
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="adm-modal-title">Editar equipo periférico</h3>
            <form onSubmit={handleSaveEditPeripheral} className="adm-form">
              <div className="adm-form-row">
                <label className="adm-label">
                  Tipo de equipo *
                  <select
                    className="adm-input"
                    value={editPeriphForm.tipo}
                    onChange={(e) =>
                      setEditPeriphForm((prev) => ({
                        ...prev,
                        tipo: e.target.value,
                      }))
                    }
                  >
                    {withCurrentOption(PERIPHERAL_TYPES, editPeriphForm.tipo).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="adm-label">
                  Laboratorio *
                  <select
                    className="adm-input"
                    value={editPeriphForm.laboratorio}
                    onChange={(e) =>
                      setEditPeriphForm((prev) => ({
                        ...prev,
                        laboratorio: e.target.value,
                      }))
                    }
                  >
                    {withCurrentOption(LAB_OPTIONS, editPeriphForm.laboratorio).map((lab) => (
                      <option key={lab} value={lab}>
                        {lab}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="adm-label">
                Número de serie *
                <input
                  type="text"
                  className="adm-input"
                  value={editPeriphForm.numeroSerie}
                  onChange={(e) =>
                    setEditPeriphForm((prev) => ({
                      ...prev,
                      numeroSerie: e.target.value.toUpperCase(),
                    }))
                  }
                  required
                />
              </label>

              <label className="adm-label">
                Marca y modelo *
                <input
                  type="text"
                  className="adm-input"
                  value={editPeriphForm.marcaModelo}
                  onChange={(e) =>
                    setEditPeriphForm((prev) => ({
                      ...prev,
                      marcaModelo: e.target.value,
                    }))
                  }
                  required
                />
              </label>

              <div className="adm-modal-actions">
                <button
                  type="button"
                  className="adm-btn-cancel"
                  onClick={() => setEditPeriphTarget(null)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="adm-btn-primary"
                  disabled={savingEditPeriph}
                >
                  {savingEditPeriph ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal de confirmación de liberación forzada */}
      {releaseTarget ? (
        <div
          className="adm-modal-backdrop"
          onClick={() => setReleaseTarget(null)}
        >
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="adm-modal-title">Confirmar liberación forzada</h3>
            <p className="adm-modal-sub">
              Finalizarás la sesión activa de{' '}
              <strong>{releaseTarget.usuario || 'este usuario'}</strong> en{' '}
              <strong>
                {releaseTarget.pc || releaseTarget.numeroInventario || 'la estación'}
              </strong>
              .
            </p>

            <form onSubmit={handleConfirmForceRelease}>
              <label className="adm-label">
                Motivo de la liberación *
                <textarea
                  className="adm-input adm-textarea"
                  rows={3}
                  placeholder="Ej. Usuario se retiró sin liberar o mantenimiento urgente..."
                  value={releaseMotivo}
                  onChange={(e) => setReleaseMotivo(e.target.value)}
                  required
                />
              </label>

              <div className="adm-modal-actions">
                <button
                  type="button"
                  className="adm-btn-cancel"
                  onClick={() => setReleaseTarget(null)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="adm-btn-primary"
                  disabled={Boolean(releasingId)}
                >
                  {releasingId ? 'Liberando...' : 'Confirmar liberación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AdminPage;