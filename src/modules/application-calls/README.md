# Módulo `application-calls` (Convocatorias)

Contrato de datos y acceso a `POST/GET /application-call/` del backend
(`gestion-vinculacion-backend`, módulo `app/modules/application_call/`).

## Endpoints usados (reales)

| Método | Ruta | Rol | Uso |
|---|---|---|---|
| `POST` | `/application-call/` | coordinador | Abrir convocatoria (`{ activity_id, degree_ids }`; `degree_ids: []`/`null` = todas las carreras). `409` si la actividad ya tiene convocatoria. |
| `GET` | `/application-call/` | coordinador | Listado con `counts` por estado (Fase 2: badge en el detalle del calendario). |
| `POST` | `/application-call/{id}/applications` | laborante | Responder `{ status: "aceptada" \| "rechazada" }`. `403` perfil no aprobado / carrera no convocada, `409` convocatoria cerrada, `404` inexistente. |
| `GET` | `/application-call/{id}/applications` | coordinador | Postulaciones ordenadas por `responded_at ASC` (modal de gestión). |
| `PATCH` | `/application-call/{id}/applications` | coordinador | Selección masiva `{ selected_ids }` (IDs de postulación) → cierra la convocatoria. `409` si ya estaba cerrada. |
| `PATCH` | `/application-call/{id}/applications/{application_id}` | coordinador | Cambia el estado de una postulación (`{ status }`, ver diagrama en el plan). `400` transición inválida, `404` inexistente, `409` ya en `activity_staff` / convocatoria cerrada. |
| `GET` | `/application-call/available` | laborante | **Aún no entregado por backend** (ver contrato abajo). |

`activity_id` es el **string** de Google Calendar (`activities.id_activity`);
el backend ya lo acepta como `str` (el viejo `hashActivityId()` ya no aplica).

## Contrato a confirmar: `GET /application-call/available`

Escrito en `application-calls.api.ts` y listo para usarse; mientras backend no
lo entregue, la ruta cae en la dinámica `GET /{call_id}`: el
`coordinator_guard` corre antes de validar el id, así que un laborante recibe
**403** con el detail "Acceso denegado: requiere rol de coordinador." (un
coordinador recibiría 422 al parsear el id). La capa API distingue ambos
casos por el `detail` y muestra "Endpoint de convocatorias no disponible aún."
en vez de culpar al perfil; un 403 legítimo de perfil (con "perfil" en el
detail) sí muestra "Tu perfil de laborante debe estar aprobado." Hasta que el
endpoint exista se puede correr con `NEXT_PUBLIC_USE_MOCK_API=true`.

Se espera que devuelva `ApplicationCallResponse` **con inline**:

```jsonc
[
  {
    "id_call": 12,
    "activity_id": "abc123…",            // string de Google Calendar
    "call_status": "abierta",
    "call_created_at": "2026-10-26T12:00:00Z",
    "degree_ids": [21, 28],              // vacío = todas las carreras
    "counts": { "aceptada": 3, "rechazada": 1, "seleccionada": 0, "en_espera": 0 },
    "activity_summary": {                // ← nuevo: evita un GET /activities/ por carta
      "id_activity": "abc123…",
      "title": "Taller Vocacional …",
      "start_datetime": "2026-11-03T10:00:00Z",
      "end_datetime": "2026-11-03T12:00:00Z",
      "location": "Liceo …, Temuco",
      "activity_payment": 20000
    },
    "my_application_status": "aceptada"  // ← nuevo: null si aún no respondió
  }
]
```

Además se espera que el endpoint **ya filtre por perfil** (solo convocatorias
aplicables al laborante autenticado: carrera habilitada y con perfil aprobado).

## Respuestas del laborante: `localStorage`

Hoy no hay endpoint para que el laborante consulte su propia postulación fuera
de `/available`. Cada respuesta se persiste en
`localStorage["vct.application-calls.responses"]`
(`idCall → estado`, ver `lib/call-responses.storage.ts`) y se fusiona con
`myApplicationStatus` cuando el backend lo traiga (**manda el backend**).

> **Nunca** re-enviar el `POST .../applications` automáticamente solo para
> "verificar" el estado: el backend usa `responded_at` para el orden de
> llegada y re-postular borra la posición en la lista de espera.

## Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` todo el módulo corre contra
`application-calls.mock.ts` (semillas ligadas a `activities.mock.ts`, grados
de `MOCK_DEGREES`, estados de respuesta variados, `409` en duplicado).

Simulación de `403` (perfil no aprobado): guardar en consola

```js
localStorage.setItem("vct.mock.calls.force-403", "true")  // activar
localStorage.removeItem("vct.mock.calls.force-403")       // desactivar
```

## Dependencias

`application-calls` puede importar de `activities` y `academics`; jamás al
revés. La UI (calendario, `/invitaciones`) consume este módulo, no sus DTOs.
