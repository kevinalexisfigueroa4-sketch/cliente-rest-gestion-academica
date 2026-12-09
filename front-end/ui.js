/**
 * Capa de Presentación Dinámica (Renderizado DOM y Retroalimentación Visual)
 * Responsabilidad única: manipular el DOM y mostrar estados/alertas al usuario.
 * No realiza peticiones HTTP directas.
 */
const UI = (() => {
  const MAX_LOGS = 25;
  const httpLogs = [];
  let toastTimer = null;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getFullName(persona) {
    if (!persona) return "Desconocido";
    return `${persona.nombres || ""} ${persona.apellidos || ""}`.trim() || "Sin nombre";
  }

  function setTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");

    const btn = document.getElementById("btn-theme-toggle");
    const icon = document.getElementById("theme-toggle-icon");
    const label = document.getElementById("theme-toggle-label");

    if (btn) {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.title = isDark ? "Cambiar a modo claro" : "Activar modo nocturno";
    }
    if (icon) icon.textContent = isDark ? "☀️" : "🌙";
    if (label) label.textContent = isDark ? "Modo claro" : "Modo oscuro";
  }

  function setServerStatus(isOnline) {
    const pill = document.getElementById("server-status");
    const text = document.getElementById("server-status-text");
    pill.classList.remove("server-pill--checking", "server-pill--online", "server-pill--offline");

    if (isOnline) {
      pill.classList.add("server-pill--online");
      text.textContent = "json-server conectado (:3000)";
    } else {
      pill.classList.add("server-pill--offline");
      text.textContent = "Servidor sin conexión (:3000)";
    }
  }

  function hideHttpToast() {
    const toast = document.getElementById("http-feedback-banner");
    if (toast) toast.classList.add("hidden");
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
  }

  function showHttpFeedback(res, customMessage) {
    const banner = document.getElementById("http-feedback-banner");
    const badge = document.getElementById("http-feedback-badge");
    const title = document.getElementById("http-feedback-title");
    const message = document.getElementById("http-feedback-message");
    const meta = document.getElementById("http-feedback-meta");

    banner.className = "http-toast";
    badge.className = "http-badge";

    let variant = "info";
    const statusCodeText = res.networkError ? "ERR" : `${res.status} ${res.statusText}`;

    if (res.networkError) {
      variant = "error";
      title.textContent = "Sin conexión con el servidor";
      message.textContent =
        customMessage ||
        "No se pudo conectar con http://localhost:3000. Verifique que json-server esté activo.";
    } else if (res.status === 201) {
      variant = "created";
      title.textContent = "Registro creado (201 Created)";
      message.textContent = customMessage || "Guardado en server/db.json.";
    } else if (res.status >= 200 && res.status < 300) {
      variant = "success";
      title.textContent = `Operación exitosa (${res.status} ${res.statusText})`;
      message.textContent = customMessage || "Petición procesada correctamente.";
    } else if (res.status === 404) {
      variant = "warning";
      title.textContent = "No encontrado (404 Not Found)";
      message.textContent =
        customMessage || `El recurso ${res.endpoint} no existe.`;
    } else {
      variant = "error";
      title.textContent = `Error HTTP (${res.status} ${res.statusText})`;
      message.textContent = customMessage || "Error al procesar la solicitud.";
    }

    banner.classList.add(`http-banner--${variant}`);
    badge.classList.add(`http-badge--${variant}`);
    badge.textContent = statusCodeText;
    meta.textContent = `${res.method} ${res.endpoint} • ${res.timestamp}`;

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      banner.classList.add("hidden");
    }, 5500);

    addHttpLog({
      method: res.method,
      endpoint: res.endpoint,
      statusText: statusCodeText,
      variant,
      timestamp: res.timestamp
    });
  }

  function setMatriculaFormOpen(isOpen) {
    const panel = document.getElementById("matricula-form-panel");
    const btn = document.getElementById("btn-toggle-matricula-form");
    if (panel) panel.classList.toggle("hidden", !isOpen);
    if (btn) {
      btn.setAttribute("aria-expanded", String(isOpen));
      btn.textContent = isOpen ? "− Ocultar formulario" : "+ Nueva matrícula";
    }
  }

  function setAprendizFormOpen(isOpen) {
    const panel = document.getElementById("aprendiz-form-panel");
    const btn = document.getElementById("btn-toggle-aprendiz-form");
    if (panel) panel.classList.toggle("hidden", !isOpen);
    if (btn) {
      btn.setAttribute("aria-expanded", String(isOpen));
      btn.textContent = isOpen ? "− Ocultar formulario" : "+ Añadir aprendiz";
    }
  }

  function addHttpLog(entry) {
    httpLogs.unshift(entry);
    if (httpLogs.length > MAX_LOGS) {
      httpLogs.pop();
    }
    renderHttpLogs();
  }

  function clearHttpLogs() {
    httpLogs.length = 0;
    renderHttpLogs();
  }

  function renderHttpLogs() {
    const list = document.getElementById("http-log-list");
    if (!httpLogs.length) {
      list.innerHTML = `<li class="http-log-empty">Aún no se han registrado peticiones.</li>`;
      return;
    }

    list.innerHTML = httpLogs
      .map((item) => {
        const methodClass = `method-tag--${item.method.toLowerCase()}`;
        return `
          <li class="http-log-item">
            <div class="http-log-item__left">
              <span class="method-tag ${methodClass}">${escapeHtml(item.method)}</span>
              <span class="http-log-item__endpoint">${escapeHtml(item.endpoint)}</span>
              <span class="http-badge http-badge--${item.variant}">${escapeHtml(item.statusText)}</span>
            </div>
            <span class="http-log-item__time">${escapeHtml(item.timestamp)}</span>
          </li>
        `;
      })
      .join("");
  }

  function showInlineAlert(elementId, message, type = "error") {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message;
    el.className = `inline-alert inline-alert--${type}`;
  }

  function hideInlineAlert(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.classList.add("hidden");
    el.textContent = "";
  }

  function setFieldError(inputId, message) {
    const input = document.getElementById(inputId);
    const errorEl = document.querySelector(`[data-error-for="${inputId}"]`);
    if (input) {
      input.classList.toggle("is-invalid", Boolean(message));
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }
    if (errorEl) {
      errorEl.textContent = message || "";
    }
  }

  function clearFormErrors(formElement) {
    if (!formElement) return;
    formElement.querySelectorAll(".is-invalid").forEach((el) => {
      el.classList.remove("is-invalid");
      el.setAttribute("aria-invalid", "false");
    });
    formElement.querySelectorAll(".field-error").forEach((el) => {
      el.textContent = "";
    });
  }

  function updateStats({ aprendices, programas, cursos, matriculas, calificaciones }) {
    const activos = aprendices.filter((a) => a.estado === "Activo").length;
    const notasBajas = calificaciones.filter((c) => Number(c.nota) < 3.0).length;

    document.getElementById("stat-aprendices").textContent = aprendices.length;
    document.getElementById("stat-aprendices-sub").textContent =
      `${activos} activos • ${aprendices.length - activos} inactivos`;

    document.getElementById("stat-cursos").textContent = cursos.length;
    document.getElementById("stat-programas-sub").textContent = `${programas.length} programas disponibles`;

    document.getElementById("stat-matriculas").textContent = matriculas.length;

    document.getElementById("stat-notas-bajas").textContent = notasBajas;
    document.getElementById("stat-notas-sub").textContent = `de ${calificaciones.length} calificaciones`;
  }

  function renderAprendices(aprendices) {
    const tbody = document.getElementById("tbody-aprendices");

    if (!aprendices.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-cell">No hay aprendices que coincidan con el criterio.</td></tr>`;
      return;
    }

    tbody.innerHTML = aprendices
      .map((aprendiz) => {
        const isActive = aprendiz.estado === "Activo";
        const badgeClass = isActive ? "status-badge--active" : "status-badge--inactive";
        const nextActionLabel = isActive ? "Desactivar" : "Activar";

        return `
          <tr class="expandable-row">
            <td data-label="Documento">${escapeHtml(aprendiz.documento)}</td>
            <td data-label="Nombre completo" class="card-summary-main"><strong>${escapeHtml(getFullName(aprendiz))}</strong></td>
            <td data-label="Ciudad">${escapeHtml(aprendiz.ciudad)}</td>
            <td data-label="Estado actual" class="card-summary-badge">
              <span class="status-badge ${badgeClass}">${escapeHtml(aprendiz.estado)}</span>
            </td>
            <td data-label="Acciones" class="col-actions">
              <div class="action-group">
                <button
                  class="btn btn--secondary btn--sm"
                  type="button"
                  data-action="toggle-estado"
                  data-id="${escapeHtml(aprendiz.id)}"
                  title="Alternar estado entre Activo e Inactivo"
                >
                  ${nextActionLabel}
                </button>
                <button
                  class="btn btn--outline-danger btn--sm"
                  type="button"
                  data-action="delete-aprendiz"
                  data-id="${escapeHtml(aprendiz.id)}"
                  title="Eliminar aprendiz"
                >
                  Eliminar
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderOfertaAcademica(programas, cursos, instructores) {
    const gridProgramas = document.getElementById("grid-programas");
    const tbodyCursos = document.getElementById("tbody-cursos");

    const instructorMap = new Map(instructores.map((i) => [String(i.id), i]));

    if (!programas.length) {
      gridProgramas.innerHTML = `<p class="empty-cell">No se encontraron programas registrados.</p>`;
    } else {
      gridProgramas.innerHTML = programas
        .map(
          (prog) => `
          <div class="program-card">
            <div class="program-card__top">
              <span class="program-card__code">${escapeHtml(prog.codigo)}</span>
              <span class="program-card__level">${escapeHtml(prog.nivel)}</span>
            </div>
            <h3>${escapeHtml(prog.nombre)}</h3>
            <div class="program-card__meta">
              <span>Duración: ${escapeHtml(prog.duracion)} meses</span>
              <span class="status-badge ${prog.estado ? "status-badge--active" : "status-badge--inactive"}">
                ${prog.estado ? "Activo" : "Inactivo"}
              </span>
            </div>
          </div>
        `
        )
        .join("");
    }

    if (!cursos.length) {
      tbodyCursos.innerHTML = `<tr><td colspan="5" class="empty-cell">No se encontraron cursos registrados.</td></tr>`;
    } else {
      tbodyCursos.innerHTML = cursos
        .map((curso) => {
          const instructor = instructorMap.get(String(curso.instructorId));

          return `
            <tr class="expandable-row">
              <td data-label="Curso" class="card-summary-main"><strong>${escapeHtml(curso.nombre)}</strong></td>
              <td data-label="Descripción">${escapeHtml(curso.descripcion)}</td>
              <td data-label="Instructor">${escapeHtml(instructor ? getFullName(instructor) : "Por definir")}</td>
              <td data-label="Intensidad horaria" class="card-summary-badge"><strong>${escapeHtml(curso.horas)} horas</strong></td>
              <td data-label="Estado"><span class="status-badge status-badge--active">${escapeHtml(curso.estado || "Disponible")}</span></td>
            </tr>
          `;
        })
        .join("");
    }
  }

  function populateMatriculaSelects(aprendices, cursos) {
    const selectAprendiz = document.getElementById("matricula-aprendiz");
    const selectCurso = document.getElementById("matricula-curso");

    const currentAprendiz = selectAprendiz.value;
    const currentCurso = selectCurso.value;

    selectAprendiz.innerHTML =
      `<option value="">-- Seleccione un aprendiz --</option>` +
      aprendices
        .map(
          (a) =>
            `<option value="${escapeHtml(a.id)}">${escapeHtml(getFullName(a))} (Doc: ${escapeHtml(a.documento)} • ${escapeHtml(a.estado)})</option>`
        )
        .join("");

    selectCurso.innerHTML =
      `<option value="">-- Seleccione un curso --</option>` +
      cursos
        .map(
          (c) =>
            `<option value="${escapeHtml(c.id)}">${escapeHtml(c.nombre)} (${escapeHtml(c.horas)} horas)</option>`
        )
        .join("");

    if (currentAprendiz) selectAprendiz.value = currentAprendiz;
    if (currentCurso) selectCurso.value = currentCurso;
  }

  function renderMatriculas(matriculas, aprendices, cursos) {
    const tbody = document.getElementById("tbody-matriculas");
    const aprendizMap = new Map(aprendices.map((a) => [String(a.id), a]));
    const cursoMap = new Map(cursos.map((c) => [String(c.id), c]));

    if (!matriculas.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-cell">Aún no hay matrículas registradas.</td></tr>`;
      return;
    }

    tbody.innerHTML = matriculas
      .map((m) => {
        const aprendiz = aprendizMap.get(String(m.aprendizId));
        const curso = cursoMap.get(String(m.cursoId));
        const estadoBadge =
          m.estado === "Retirado" ? "status-badge--inactive" : "status-badge--confirmed";

        return `
          <tr class="expandable-row">
            <td data-label="ID">#${escapeHtml(m.id)}</td>
            <td data-label="Aprendiz" class="card-summary-main"><strong>${escapeHtml(aprendiz ? getFullName(aprendiz) : `Aprendiz #${m.aprendizId}`)}</strong></td>
            <td data-label="Curso">${escapeHtml(curso ? curso.nombre : `Curso #${m.cursoId}`)}</td>
            <td data-label="Fecha">${escapeHtml(m.fechaMatricula)}</td>
            <td data-label="Estado" class="card-summary-badge"><span class="status-badge ${estadoBadge}">${escapeHtml(m.estado || "Matriculado")}</span></td>
          </tr>
        `;
      })
      .join("");
  }

  function renderCalificaciones(calificaciones, matriculas, aprendices, cursos) {
    const tbody = document.getElementById("tbody-calificaciones");
    const matriculaMap = new Map(matriculas.map((m) => [String(m.id), m]));
    const aprendizMap = new Map(aprendices.map((a) => [String(a.id), a]));
    const cursoMap = new Map(cursos.map((c) => [String(c.id), c]));

    if (!calificaciones.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">No hay calificaciones registradas.</td></tr>`;
      return;
    }

    tbody.innerHTML = calificaciones
      .map((cal) => {
        const matricula = matriculaMap.get(String(cal.matriculaId));
        const aprendiz = matricula ? aprendizMap.get(String(matricula.aprendizId)) : null;
        const curso = matricula ? cursoMap.get(String(matricula.cursoId)) : null;

        const notaNum = Number(cal.nota);
        const isLow = notaNum < 3.0;

        return `
          <tr class="expandable-row ${isLow ? "row--grade-low" : ""}">
            <td data-label="Matrícula">#${escapeHtml(cal.matriculaId)}</td>
            <td data-label="Aprendiz" class="card-summary-main"><strong>${escapeHtml(aprendiz ? getFullName(aprendiz) : "Sin aprendiz")}</strong></td>
            <td data-label="Curso">${escapeHtml(curso ? curso.nombre : "Sin curso")}</td>
            <td data-label="Nota" class="card-summary-badge">
              <span class="grade-value ${isLow ? "grade-value--low" : "grade-value--ok"}">
                ${notaNum.toFixed(1)}
              </span>
            </td>
            <td data-label="Resultado">
              <span class="grade-tag ${isLow ? "grade-tag--low" : "grade-tag--ok"}">
                ${isLow ? "Bajo rendimiento (< 3.0)" : "Aprobado"}
              </span>
            </td>
            <td data-label="Observación">${escapeHtml(cal.observacion || "-")}</td>
            <td data-label="Fecha">${escapeHtml(cal.fecha || "-")}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderError404Result(res) {
    const box = document.getElementById("test404-result");
    box.classList.remove("hidden");

    if (res.networkError) {
      box.innerHTML = `
        <h3>Error de red capturado de forma segura</h3>
        <p>No se pudo contactar al servidor en <strong>${escapeHtml(ApiService.BASE_URL)}</strong>. La aplicación continúa operativa.</p>
      `;
      return;
    }

    if (res.status === 404) {
      box.innerHTML = `
        <h3>Código ${res.status} ${escapeHtml(res.statusText)} capturado correctamente</h3>
        <p>
          Se consultó <code>${escapeHtml(res.method)} ${escapeHtml(res.endpoint)}</code> y el servidor respondió que el recurso no existe.
          El error fue controlado con una alerta amigable y la aplicación sigue funcionando normalmente sin bloquearse.
        </p>
      `;
      return;
    }

    box.innerHTML = `
      <h3>Respuesta recibida: ${res.status} ${escapeHtml(res.statusText)}</h3>
      <p>
        El recurso <code>${escapeHtml(res.endpoint)}</code> sí existe en el servidor. Intente con un ID inexistente como <strong>999999</strong> para provocar el código 404.
      </p>
    `;
  }

  function setActiveViewTitle(title) {
    const el = document.getElementById("current-view-title");
    if (el && title) {
      el.textContent = title;
    }
  }

  function setSidebarOpen(isOpen) {
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    const menuBtn = document.getElementById("btn-menu-toggle");
    const isDesktop = window.innerWidth > 960;

    if (isDesktop) {
      document.body.classList.toggle("sidebar-collapsed", !isOpen);
      if (sidebar) sidebar.classList.remove("is-open");
      if (backdrop) backdrop.classList.add("hidden");
    } else {
      document.body.classList.remove("sidebar-collapsed");
      if (sidebar) sidebar.classList.toggle("is-open", isOpen);
      if (backdrop) backdrop.classList.toggle("hidden", !isOpen);
    }

    if (menuBtn) menuBtn.setAttribute("aria-expanded", String(isOpen));
  }

  function openDeleteModal(aprendiz) {
    const modal = document.getElementById("delete-modal");
    const msg = document.getElementById("delete-modal-message");
    msg.textContent = `¿Está seguro de eliminar al aprendiz "${getFullName(aprendiz)}" (Documento: ${aprendiz.documento})? Esta acción actualizará el archivo server/db.json.`;
    modal.classList.remove("hidden");
  }

  function closeDeleteModal() {
    const modal = document.getElementById("delete-modal");
    modal.classList.add("hidden");
  }

  return {
    getFullName,
    setTheme,
    setServerStatus,
    showHttpFeedback,
    hideHttpToast,
    setAprendizFormOpen,
    setMatriculaFormOpen,
    clearHttpLogs,
    showInlineAlert,
    hideInlineAlert,
    setFieldError,
    clearFormErrors,
    updateStats,
    renderAprendices,
    renderOfertaAcademica,
    populateMatriculaSelects,
    renderMatriculas,
    renderCalificaciones,
    renderError404Result,
    setActiveViewTitle,
    setSidebarOpen,
    openDeleteModal,
    closeDeleteModal
  };
})();
