/**
 * Capa de Lógica de Aplicación / Controlador
 * Responsabilidad única: coordinar eventos de usuario, validaciones de negocio,
 * invocación a ApiService y actualización de la interfaz mediante UI.
 */
const App = (() => {
  const state = {
    aprendices: [],
    programas: [],
    instructores: [],
    cursos: [],
    matriculas: [],
    calificaciones: [],
    searchQuery: "",
    pendingDeleteId: null
  };

  function setDefaultMatriculaDate() {
    const dateInput = document.getElementById("matricula-fecha");
    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().split("T")[0];
    }
  }

  function getFilteredAprendices() {
    const q = state.searchQuery.trim().toLowerCase();
    if (!q) return state.aprendices;

    return state.aprendices.filter(
      (a) =>
        String(a.documento).toLowerCase().includes(q) ||
        UI.getFullName(a).toLowerCase().includes(q) ||
        String(a.ciudad).toLowerCase().includes(q) ||
        String(a.estado).toLowerCase().includes(q)
    );
  }

  function syncViews() {
    UI.updateStats(state);
    UI.renderAprendices(getFilteredAprendices());
    UI.renderOfertaAcademica(state.programas, state.cursos, state.instructores);
    UI.populateMatriculaSelects(state.aprendices, state.cursos);
    UI.renderMatriculas(state.matriculas, state.aprendices, state.cursos);
    UI.renderCalificaciones(
      state.calificaciones,
      state.matriculas,
      state.aprendices,
      state.cursos
    );
  }

  async function loadAllData() {
    const [
      resAprendices,
      resProgramas,
      resInstructores,
      resCursos,
      resMatriculas,
      resCalificaciones
    ] = await Promise.all([
      ApiService.getAprendices(),
      ApiService.getProgramas(),
      ApiService.getInstructores(),
      ApiService.getCursos(),
      ApiService.getMatriculas(),
      ApiService.getCalificaciones()
    ]);

    const responses = [
      resAprendices,
      resProgramas,
      resInstructores,
      resCursos,
      resMatriculas,
      resCalificaciones
    ];

    const anyNetworkError = responses.some((r) => r.networkError);
    UI.setServerStatus(!anyNetworkError);

    if (anyNetworkError) {
      const firstErr = responses.find((r) => r.networkError);
      UI.showHttpFeedback(
        firstErr,
        "No se pudo conectar con json-server en http://localhost:3000. Ejecute 'cd server && npm start' en la terminal."
      );
      return;
    }

    state.aprendices = Array.isArray(resAprendices.data) ? resAprendices.data : [];
    state.programas = Array.isArray(resProgramas.data) ? resProgramas.data : [];
    state.instructores = Array.isArray(resInstructores.data) ? resInstructores.data : [];
    state.cursos = Array.isArray(resCursos.data) ? resCursos.data : [];
    state.matriculas = Array.isArray(resMatriculas.data) ? resMatriculas.data : [];
    state.calificaciones = Array.isArray(resCalificaciones.data) ? resCalificaciones.data : [];

    syncViews();

    UI.showHttpFeedback(
      resAprendices,
      `Datos sincronizados desde json-server (${state.aprendices.length} aprendices, ${state.cursos.length} cursos, ${state.matriculas.length} matrículas y ${state.calificaciones.length} calificaciones).`
    );
  }

  const REGEX_SOLO_DIGITOS = /^\d+$/;
  const REGEX_SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]{2,60}$/;
  const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validateAprendizData(data) {
    const errors = {};

    if (!data.documento) {
      errors["aprendiz-documento"] = "El número de documento es obligatorio.";
    } else if (!REGEX_SOLO_DIGITOS.test(data.documento) || data.documento.length < 6 || data.documento.length > 15) {
      errors["aprendiz-documento"] = "Ingrese solo dígitos (entre 6 y 15 números).";
    }

    if (!data.nombres) {
      errors["aprendiz-nombres"] = "Los nombres son obligatorios.";
    } else if (!REGEX_SOLO_LETRAS.test(data.nombres)) {
      errors["aprendiz-nombres"] = "Use solo letras y espacios (mínimo 2 caracteres).";
    }

    if (!data.apellidos) {
      errors["aprendiz-apellidos"] = "Los apellidos son obligatorios.";
    } else if (!REGEX_SOLO_LETRAS.test(data.apellidos)) {
      errors["aprendiz-apellidos"] = "Use solo letras y espacios (mínimo 2 caracteres).";
    }

    if (!data.correo) {
      errors["aprendiz-correo"] = "El correo electrónico es obligatorio.";
    } else if (!REGEX_EMAIL.test(data.correo)) {
      errors["aprendiz-correo"] = "Ingrese un correo electrónico válido (ej. nombre@dominio.com).";
    } else if (state.aprendices.some((a) => String(a.correo).toLowerCase() === data.correo.toLowerCase())) {
      errors["aprendiz-correo"] = "Este correo ya está asociado a otro aprendiz.";
    }

    if (!data.telefono) {
      errors["aprendiz-telefono"] = "El teléfono es obligatorio.";
    } else if (!REGEX_SOLO_DIGITOS.test(data.telefono) || data.telefono.length < 7 || data.telefono.length > 15) {
      errors["aprendiz-telefono"] = "Ingrese solo dígitos (entre 7 y 15 números).";
    }

    if (!data.fechaNacimiento) {
      errors["aprendiz-fecha"] = "La fecha de nacimiento es obligatoria.";
    } else {
      const birthDate = new Date(`${data.fechaNacimiento}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const minDate = new Date("1920-01-01T00:00:00");
      const minAgeDate = new Date(today.getFullYear() - 12, today.getMonth(), today.getDate());

      if (Number.isNaN(birthDate.getTime()) || birthDate < minDate) {
        errors["aprendiz-fecha"] = "Ingrese una fecha de nacimiento válida.";
      } else if (birthDate > today) {
        errors["aprendiz-fecha"] = "La fecha de nacimiento no puede ser futura.";
      } else if (birthDate > minAgeDate) {
        errors["aprendiz-fecha"] = "El aprendiz debe tener al menos 12 años.";
      }
    }

    if (!data.ciudad) {
      errors["aprendiz-ciudad"] = "La ciudad es obligatoria.";
    } else if (!REGEX_SOLO_LETRAS.test(data.ciudad)) {
      errors["aprendiz-ciudad"] = "Use solo letras y espacios (mínimo 2 caracteres).";
    }

    if (!["Activo", "Inactivo"].includes(data.estado)) {
      errors["aprendiz-estado"] = "Seleccione un estado válido (Activo o Inactivo).";
    }

    return errors;
  }

  async function handleCreateAprendiz(event) {
    event.preventDefault();
    const form = event.target;
    UI.hideInlineAlert("aprendiz-form-alert");
    UI.clearFormErrors(form);

    const nuevoAprendiz = {
      documento: form.documento.value.trim(),
      nombres: form.nombres.value.trim(),
      apellidos: form.apellidos.value.trim(),
      correo: form.correo.value.trim(),
      telefono: form.telefono.value.trim(),
      fechaNacimiento: form.fechaNacimiento.value,
      ciudad: form.ciudad.value.trim(),
      estado: form.estado.value
    };

    const errors = validateAprendizData(nuevoAprendiz);
    const errorKeys = Object.keys(errors);
    if (errorKeys.length > 0) {
      errorKeys.forEach((fieldId) => UI.setFieldError(fieldId, errors[fieldId]));
      UI.showInlineAlert(
        "aprendiz-form-alert",
        "Corrija los campos marcados en rojo antes de registrar el aprendiz.",
        "error"
      );
      return;
    }

    // Validación previa contra el servidor para evitar documentos duplicados antes del POST
    const checkRes = await ApiService.getAprendizByDocumento(nuevoAprendiz.documento);
    if (checkRes.networkError) {
      UI.setServerStatus(false);
      UI.showHttpFeedback(checkRes);
      return;
    }

    const existeEnServidor = Array.isArray(checkRes.data) && checkRes.data.length > 0;
    if (existeEnServidor) {
      UI.setFieldError(
        "aprendiz-documento",
        `El documento ${nuevoAprendiz.documento} ya está registrado.`
      );
      UI.showInlineAlert(
        "aprendiz-form-alert",
        `El documento "${nuevoAprendiz.documento}" ya se encuentra registrado. No se envió la petición POST.`,
        "error"
      );
      UI.showHttpFeedback(
        checkRes,
        `Validación preventiva: el documento ${nuevoAprendiz.documento} ya existe en server/db.json.`
      );
      return;
    }

    const createRes = await ApiService.createAprendiz(nuevoAprendiz);
    UI.showHttpFeedback(
      createRes,
      createRes.ok
        ? `Aprendiz "${nuevoAprendiz.nombres} ${nuevoAprendiz.apellidos}" registrado exitosamente en server/db.json.`
        : "No fue posible registrar el aprendiz."
    );

    if (createRes.ok && createRes.data) {
      state.aprendices.push(createRes.data);
      syncViews();
      form.reset();
      UI.clearFormErrors(form);
      UI.hideInlineAlert("aprendiz-form-alert");
      UI.setAprendizFormOpen(false);
    }
  }

  async function handleToggleEstado(id) {
    const aprendiz = state.aprendices.find((a) => String(a.id) === String(id));
    if (!aprendiz) return;

    const nuevoEstado = aprendiz.estado === "Activo" ? "Inactivo" : "Activo";
    const res = await ApiService.updateAprendizEstado(aprendiz.id, nuevoEstado);

    UI.showHttpFeedback(
      res,
      res.ok
        ? `Estado de "${UI.getFullName(aprendiz)}" actualizado a ${nuevoEstado}.`
        : `No se pudo actualizar el estado del aprendiz #${aprendiz.id}.`
    );

    if (res.ok) {
      aprendiz.estado = nuevoEstado;
      syncViews();
    }
  }

  function handleRequestDelete(id) {
    const aprendiz = state.aprendices.find((a) => String(a.id) === String(id));
    if (!aprendiz) return;

    state.pendingDeleteId = aprendiz.id;
    UI.openDeleteModal(aprendiz);
  }

  async function handleConfirmDelete() {
    if (state.pendingDeleteId === null) return;

    const idToDelete = state.pendingDeleteId;
    const aprendiz = state.aprendices.find((a) => String(a.id) === String(idToDelete));
    UI.closeDeleteModal();
    state.pendingDeleteId = null;

    const res = await ApiService.deleteAprendiz(idToDelete);
    UI.showHttpFeedback(
      res,
      res.ok
        ? `Aprendiz "${aprendiz ? UI.getFullName(aprendiz) : `#${idToDelete}`}" eliminado de server/db.json.`
        : `No se pudo eliminar el aprendiz #${idToDelete}.`
    );

    if (res.ok) {
      state.aprendices = state.aprendices.filter((a) => String(a.id) !== String(idToDelete));
      syncViews();
    }
  }

  async function handleCreateMatricula(event) {
    event.preventDefault();
    const form = event.target;
    UI.hideInlineAlert("matricula-form-alert");
    UI.clearFormErrors(form);

    const aprendizIdRaw = form.aprendizId.value;
    const cursoIdRaw = form.cursoId.value;
    const fechaMatricula = form.fechaMatricula.value;

    let hasErrors = false;
    if (!aprendizIdRaw) {
      UI.setFieldError("matricula-aprendiz", "Debe seleccionar un aprendiz.");
      hasErrors = true;
    }
    if (!cursoIdRaw) {
      UI.setFieldError("matricula-curso", "Debe seleccionar un curso.");
      hasErrors = true;
    }
    if (!fechaMatricula) {
      UI.setFieldError("matricula-fecha", "Debe indicar la fecha de matrícula.");
      hasErrors = true;
    }

    if (hasErrors) {
      UI.showInlineAlert(
        "matricula-form-alert",
        "Complete todos los campos obligatorios para registrar la matrícula.",
        "error"
      );
      return;
    }

    const aprendizId = Number(aprendizIdRaw) || aprendizIdRaw;
    const cursoId = Number(cursoIdRaw) || cursoIdRaw;

    const aprendizSeleccionado = state.aprendices.find((a) => String(a.id) === String(aprendizId));
    if (aprendizSeleccionado && aprendizSeleccionado.estado !== "Activo") {
      UI.setFieldError(
        "matricula-aprendiz",
        "Solo se pueden matricular aprendices con estado Activo."
      );
      UI.showInlineAlert(
        "matricula-form-alert",
        `El aprendiz "${UI.getFullName(aprendizSeleccionado)}" está Inactivo. Actívelo antes de matricularlo.`,
        "error"
      );
      return;
    }

    const duplicada = state.matriculas.some(
      (m) => String(m.aprendizId) === String(aprendizId) && String(m.cursoId) === String(cursoId)
    );

    if (duplicada) {
      UI.setFieldError("matricula-curso", "El aprendiz ya está matriculado en este curso.");
      UI.showInlineAlert(
        "matricula-form-alert",
        "Este aprendiz ya se encuentra matriculado en el curso seleccionado.",
        "error"
      );
      return;
    }

    const nuevaMatricula = {
      aprendizId,
      cursoId,
      fechaMatricula,
      estado: "Matriculado"
    };

    const res = await ApiService.createMatricula(nuevaMatricula);
    UI.showHttpFeedback(
      res,
      res.ok
        ? "Matrícula registrada y guardada en server/db.json."
        : "No fue posible registrar la matrícula."
    );

    if (res.ok && res.data) {
      state.matriculas.push(res.data);
      syncViews();
      form.reset();
      setDefaultMatriculaDate();
      UI.clearFormErrors(form);
      UI.hideInlineAlert("matricula-form-alert");
      UI.setMatriculaFormOpen(false);
    }
  }

  async function handleTest404(event) {
    event.preventDefault();
    const coleccion = document.getElementById("test404-coleccion").value;
    const id = document.getElementById("test404-id").value.trim() || "999999";

    const res = await ApiService.getRecursoPorId(coleccion, id);
    UI.showHttpFeedback(
      res,
      res.status === 404
        ? `Prueba controlada exitosa: el servidor respondió 404 Not Found para /${coleccion}/${id} sin bloquear la aplicación.`
        : `Respuesta recibida para /${coleccion}/${id}: ${res.status} ${res.statusText}.`
    );
    UI.renderError404Result(res);
  }

  function navigateToTab(target) {
    const buttons = document.querySelectorAll(".tab-btn");
    const panels = document.querySelectorAll(".tab-panel");
    const targetBtn = document.querySelector(`.tab-btn[data-tab="${target}"]`);

    buttons.forEach((b) => b.classList.toggle("is-active", b.dataset.tab === target));
    panels.forEach((p) => p.classList.toggle("is-active", p.id === `tab-${target}`));

    if (targetBtn) {
      UI.setActiveViewTitle(targetBtn.dataset.title || targetBtn.textContent.trim());
    }
    if (window.innerWidth <= 960) {
      UI.setSidebarOpen(false);
    }
  }

  function setupTabs() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => navigateToTab(btn.dataset.tab));
    });

    // Tarjetas interactivas del apartado de Inicio
    document.querySelectorAll("[data-go-tab]").forEach((card) => {
      card.addEventListener("click", () => navigateToTab(card.dataset.goTab));
    });
  }

  function setupSidebar() {
    const menuBtn = document.getElementById("btn-menu-toggle");
    const closeBtn = document.getElementById("btn-sidebar-close");
    const backdrop = document.getElementById("sidebar-backdrop");

    if (menuBtn) {
      menuBtn.addEventListener("click", () => {
        if (window.innerWidth > 960) {
          const isCollapsed = document.body.classList.contains("sidebar-collapsed");
          UI.setSidebarOpen(isCollapsed);
        } else {
          const sidebar = document.getElementById("sidebar");
          const willOpen = sidebar ? !sidebar.classList.contains("is-open") : true;
          UI.setSidebarOpen(willOpen);
        }
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", () => UI.setSidebarOpen(false));
    }
    if (backdrop) {
      backdrop.addEventListener("click", () => UI.setSidebarOpen(false));
    }
  }

  const THEME_STORAGE_KEY = "gestion_academica_theme";

  function initTheme() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    const theme = saved === "dark" ? "dark" : "light";
    UI.setTheme(theme);
  }

  function handleToggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    UI.setTheme(next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
  }

  function bindEvents() {
    setupTabs();
    setupSidebar();

    document.getElementById("btn-theme-toggle").addEventListener("click", handleToggleTheme);
    document.getElementById("btn-refresh-all").addEventListener("click", loadAllData);
    document.getElementById("btn-close-toast").addEventListener("click", UI.hideHttpToast);

    // Menú/panel desplegable para añadir aprendiz
    const btnToggleAprendiz = document.getElementById("btn-toggle-aprendiz-form");
    const btnCloseAprendiz = document.getElementById("btn-close-aprendiz-form");
    const btnCancelAprendiz = document.getElementById("btn-cancel-aprendiz-form");
    const formAprendiz = document.getElementById("form-aprendiz");

    if (btnToggleAprendiz) {
      btnToggleAprendiz.addEventListener("click", () => {
        const panel = document.getElementById("aprendiz-form-panel");
        const willOpen = panel ? panel.classList.contains("hidden") : true;
        UI.setAprendizFormOpen(willOpen);
        if (willOpen) {
          document.getElementById("aprendiz-documento")?.focus();
        }
      });
    }

    [btnCloseAprendiz, btnCancelAprendiz].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener("click", () => {
        UI.setAprendizFormOpen(false);
        UI.hideInlineAlert("aprendiz-form-alert");
        UI.clearFormErrors(formAprendiz);
      });
    });

    formAprendiz.addEventListener("submit", handleCreateAprendiz);

    // Menú/panel desplegable para registrar matrícula
    const btnToggleMatricula = document.getElementById("btn-toggle-matricula-form");
    const btnCloseMatricula = document.getElementById("btn-close-matricula-form");
    const btnCancelMatricula = document.getElementById("btn-cancel-matricula-form");
    const formMatricula = document.getElementById("form-matricula");

    if (btnToggleMatricula) {
      btnToggleMatricula.addEventListener("click", () => {
        const panel = document.getElementById("matricula-form-panel");
        const willOpen = panel ? panel.classList.contains("hidden") : true;
        UI.setMatriculaFormOpen(willOpen);
      });
    }

    [btnCloseMatricula, btnCancelMatricula].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener("click", () => {
        UI.setMatriculaFormOpen(false);
        UI.hideInlineAlert("matricula-form-alert");
        UI.clearFormErrors(formMatricula);
      });
    });

    formMatricula.addEventListener("submit", handleCreateMatricula);
    document.getElementById("form-test-404").addEventListener("submit", handleTest404);
    document.getElementById("btn-clear-logs").addEventListener("click", UI.clearHttpLogs);

    // Limpiar error visual del campo apenas el usuario corrige el dato
    ["form-aprendiz", "form-matricula"].forEach((formId) => {
      const formEl = document.getElementById(formId);
      formEl.addEventListener("input", (event) => {
        if (event.target.id) UI.setFieldError(event.target.id, "");
      });
      formEl.addEventListener("change", (event) => {
        if (event.target.id) UI.setFieldError(event.target.id, "");
      });
    });

    document.getElementById("search-aprendices").addEventListener("input", (event) => {
      state.searchQuery = event.target.value;
      UI.renderAprendices(getFilteredAprendices());
    });

    // Delegación para expandir/contraer tarjetas reducidas en vista móvil (<= 768px)
    document.querySelectorAll(".data-table tbody").forEach((tbody) => {
      tbody.addEventListener("click", (event) => {
        if (event.target.closest("button, a, input, select")) return;
        const row = event.target.closest("tr.expandable-row");
        if (!row) return;
        row.classList.toggle("is-expanded");
      });
    });

    // Delegación de eventos para acciones de la tabla de aprendices (PATCH y DELETE)
    document.getElementById("tbody-aprendices").addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-action]");
      if (!btn) return;

      const { action, id } = btn.dataset;
      if (action === "toggle-estado") {
        handleToggleEstado(id);
      } else if (action === "delete-aprendiz") {
        handleRequestDelete(id);
      }
    });

    // Eventos del modal de confirmación de eliminación
    document.getElementById("btn-confirm-delete").addEventListener("click", handleConfirmDelete);
    document.getElementById("btn-cancel-delete").addEventListener("click", () => {
      state.pendingDeleteId = null;
      UI.closeDeleteModal();
    });
    document.querySelector("[data-close-modal='true']").addEventListener("click", () => {
      state.pendingDeleteId = null;
      UI.closeDeleteModal();
    });
  }

  function init() {
    initTheme();
    setDefaultMatriculaDate();
    bindEvents();
    loadAllData();
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", App.init);
