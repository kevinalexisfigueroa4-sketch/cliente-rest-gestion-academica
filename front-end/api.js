/**
 * Capa de Servicios / Consumo HTTP (API REST)
 * Responsabilidad única: ejecutar peticiones fetch contra json-server
 * y retornar respuestas estructuradas con su código de estado HTTP.
 * No manipula el DOM ni contiene lógica de interfaz.
 */
const ApiService = (() => {
  const BASE_URL = "http://localhost:3000";

  const STATUS_TEXT_MAP = {
    200: "OK",
    201: "Created",
    204: "No Content",
    400: "Bad Request",
    404: "Not Found",
    500: "Internal Server Error"
  };

  function getStatusLabel(status, statusText) {
    if (statusText && statusText.trim()) {
      return statusText.trim();
    }
    return STATUS_TEXT_MAP[status] || "Respuesta HTTP";
  }

  async function request(endpoint, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const config = {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    };

    if (options.body !== undefined) {
      config.body = JSON.stringify(options.body);
    }

    const timestamp = new Date().toLocaleTimeString("es-CO", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, config);
      let data = null;

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        try {
          data = await response.json();
        } catch {
          data = null;
        }
      }

      return {
        ok: response.ok,
        status: response.status,
        statusText: getStatusLabel(response.status, response.statusText),
        method,
        endpoint,
        data,
        networkError: false,
        timestamp
      };
    } catch (error) {
      return {
        ok: false,
        status: 0,
        statusText: "Network Error",
        method,
        endpoint,
        data: null,
        networkError: true,
        errorMessage: error.message || "No se pudo establecer conexión con http://localhost:3000",
        timestamp
      };
    }
  }

  return {
    BASE_URL,

    // Colección: aprendices
    getAprendices() {
      return request("/aprendices");
    },

    getAprendizByDocumento(documento) {
      const encoded = encodeURIComponent(documento.trim());
      return request(`/aprendices?documento=${encoded}`);
    },

    createAprendiz(aprendiz) {
      return request("/aprendices", {
        method: "POST",
        body: aprendiz
      });
    },

    updateAprendizEstado(id, estado) {
      return request(`/aprendices/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { estado }
      });
    },

    deleteAprendiz(id) {
      return request(`/aprendices/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
    },

    // Colección: programas
    getProgramas() {
      return request("/programas");
    },

    // Colección: instructores
    getInstructores() {
      return request("/instructores");
    },

    // Colección: cursos
    getCursos() {
      return request("/cursos");
    },

    // Colección: matriculas
    getMatriculas() {
      return request("/matriculas");
    },

    createMatricula(matricula) {
      return request("/matriculas", {
        method: "POST",
        body: matricula
      });
    },

    // Colección: calificaciones
    getCalificaciones() {
      return request("/calificaciones");
    },

    // Prueba controlada de error 404 Not Found
    getRecursoPorId(coleccion, id) {
      return request(`/${encodeURIComponent(coleccion)}/${encodeURIComponent(id)}`);
    }
  };
})();
