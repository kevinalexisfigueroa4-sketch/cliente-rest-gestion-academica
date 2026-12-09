# Sistema de Gestión Académica — Cliente REST (`json-server`)

Aplicación web desarrollada en la **Capa de Cliente (Frontend)** con tecnologías estándar (**HTML5, CSS3 y JavaScript**), conectada a una API REST local simulada con **`json-server`** y persistencia en `server/db.json`.

El proyecto aplica estrictamente el principio de **separación de capas**, validaciones completas en cliente y servidor, y manejo explícito de peticiones HTTP y códigos de estado (`200 OK`, `201 Created`, `404 Not Found`).

---

## 1. Estructura y Arquitectura del Proyecto

```text
Sistema/
├── .gitignore                # Exclusión de node_modules y archivos temporales
├── README.md                 # Documentación, guía de ejecución y evidencias
├── server/
│   ├── db.json               # Capa de persistencia (6 colecciones REST)
│   └── package.json          # Configuración y script de json-server
└── front-end/
    ├── index.html            # Capa de Vista (estructura HTML semántica pura)
    ├── styles.css            # Capa de Presentación (hoja de estilos CSS)
    ├── api.js                # Capa de Servicios HTTP (exclusivamente fetch)
    ├── ui.js                 # Capa de Renderizado DOM y alertas HTTP
    └── app.js                # Capa de Lógica de Aplicación y validaciones
```

### Colecciones en `server/db.json`
1. `programas` — Programas de formación con código, nivel y duración en meses.
2. `aprendices` — Datos personales, ciudad y estado (`Activo` / `Inactivo`).
3. `instructores` — Docentes asignados a los cursos.
4. `cursos` — Cursos disponibles con descripción, intensidad horaria (`horas`) e instructor.
5. `matriculas` — Relación entre aprendices y cursos con fecha y estado.
6. `calificaciones` — Notas asociadas a matrículas con observación y fecha.

---

## 2. Requerimientos Funcionales Implementados

### Fase 1 — Entorno y Arquitectura Modular
- Servidor `json-server` configurado en el puerto `3000` en modo primer plano para monitorear cada petición HTTP en consola.
- Separación estricta de responsabilidades: `api.js` gestiona únicamente el consumo `fetch`, `ui.js` renderiza el DOM y `app.js` coordina eventos y reglas de negocio.

### Fase 2 — Módulos de la Interfaz de Cliente
- **Gestión de Aprendices (`GET`)**: tabla con documento, nombre completo, ciudad, estado actual y buscador en tiempo real.
- **Registro de Aprendices (`POST`)**: formulario con validaciones por campo (documento numérico de 6 a 15 dígitos, nombres/apellidos/ciudad alfabéticos, correo válido y único, teléfono numérico de 7 a 15 dígitos, fecha de nacimiento válida) y **validación previa contra el servidor** para impedir documentos duplicados antes de enviar `POST`.
- **Actualización de Estado (`PATCH`)**: botón por fila para alternar el estado del aprendiz entre `Activo` e `Inactivo`.
- **Eliminación de Registros (`DELETE`)**: botón por fila con modal de confirmación previo antes de borrar el registro.
- **Oferta Académica (`GET`)**: visualización de programas (duración) y cursos (intensidad horaria e instructor).
- **Proceso de Matrícula (`POST` / `GET`)**: listas desplegables alimentadas dinámicamente desde `aprendices` y `cursos`, validando que el aprendiz esté `Activo` y no tenga matrícula duplicada en el mismo curso.
- **Historial de Notas (`GET`)**: listado de calificaciones y observaciones **resaltando visualmente las notas inferiores a 3.0**.

### Fase 3 — Protocolo HTTP y Manejo de Errores
- **Retroalimentación visual dinámica**: banner superior y panel de registro HTTP en vivo indicando el método, endpoint y código devuelto por el servidor (`200 OK`, `201 Created`, `404 Not Found`).
- **Simulación controlada de error `404 Not Found`**: módulo dedicado para consultar un ID inexistente (por defecto `GET /aprendices/999999`), capturando el error con una alerta amigable sin bloquear la aplicación.

---

## 3. Instrucciones de Ejecución

### Requisitos previos
- [Node.js](https://nodejs.org/) (v18 o superior) y `npm`.

### Paso 1: Instalar dependencias del servidor
```bash
cd server
npm install
```

### Paso 2: Iniciar `json-server` en modo primer plano (puerto 3000)
```bash
npm start
```
Esto ejecutará `json-server --watch db.json --port 3000` y mostrará en consola cada petición `GET`, `POST`, `PATCH`, `DELETE` y su código HTTP.

> **Alternativa (servidor + frontend integrado):**  
> Si desea servir también la interfaz web desde el mismo puerto, ejecute:
> ```bash
> npm run start:static
> ```
> y abra `http://localhost:3000` en su navegador.

### Paso 3: Abrir el cliente web
- Si usó `npm start`, abra `front-end/index.html` directamente en su navegador (o usando la extensión **Live Server** en VS Code).
- Si usó `npm run start:static`, ingrese a `http://localhost:3000`.

---

## 4. Evidencias de Ejecución Integral

> *(Agregue aquí las capturas de pantalla antes de la entrega final para evidenciar el funcionamiento simultáneo del navegador, la consola de `json-server` y la persistencia en `server/db.json`.)*

1. **Cliente web + consola de `json-server` en ejecución simultánea (`200 OK` / `201 Created`)**:
   - `![Evidencia ejecución integral](evidencias/ejecucion-integral.png)`
2. **Validación de documento duplicado y operaciones `PATCH` / `DELETE`**:
   - `![Evidencia CRUD aprendices](evidencias/crud-aprendices.png)`
3. **Historial de calificaciones con resaltado de notas `< 3.0` y prueba controlada `404 Not Found`**:
   - `![Evidencia notas y 404](evidencias/notas-y-404.png)`
