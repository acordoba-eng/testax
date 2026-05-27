const ARCHIVO_CREDENCIALES = "credenciales.env";

const KIRO_PROMPT = `Quiero conectarme en SOLO LECTURA a PostgreSQL (AWS RDS) con perfiles de pozo procesados desde archivos .las.

## Credenciales — IMPORTANTE
- El usuario guardó "${ARCHIVO_CREDENCIALES}" en la CARPETA RAÍZ del proyecto abierto en Cursor/Kiro (misma carpeta que el código, no Descargas ni subcarpetas).
- También debe existir "global-bundle.pem" en esa misma carpeta (junto a ${ARCHIVO_CREDENCIALES}).
- Leé TODA la conexión desde "${ARCHIVO_CREDENCIALES}": DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, DB_SSLMODE, DB_SSLROOTCERT.
- Usá python-dotenv o pydantic-settings apuntando a "${ARCHIVO_CREDENCIALES}" en el directorio de trabajo actual.
- Si no encontrás el archivo, indicá la ruta exacta donde lo buscaste y pedí al usuario que lo mueva a la carpeta del proyecto. NO pidas la contraseña en el chat.

## Reglas (no negociables)
- Solo SELECT (y WITH ... SELECT). Prohibido INSERT, UPDATE, DELETE, DROP, TRUNCATE, ALTER, CREATE, GRANT, COPY a tablas.
- Si falla la conexión, explicar el error y detenerse. No inventar datos.

## Esquema (cómo se guardó el .las)
| Tabla | Contenido |
|-------|-----------|
| well_info | Metadatos ~WELL por archivo .las (id, well, file_name, strt/stop/step, null_value, etc.) |
| curve_info | ~CURVE (well_info_id, mnem, unit, description) |
| parameters | ~PARAMETER |
| other_info | ~OTHER (líneas de texto) |
| curve_data | Perfil en formato largo: well_info_id, depth, curve_name, value |

La profundidad está en la columna depth, no en los valores de la curva DEPT.

## Objetivo
Reconstruir la visualización como un archivo LAS original:
- Encabezado estilo LAS (~WELL, ~CURVE, ~PARAMETER)
- Gráfico multi-curva vs profundidad (eje Y invertido)
- Filtros: pozo/archivo, rango de profundidad, selección de curvas
- Respetar null_value de well_info (ej. -999.25) como faltantes

## Archivos en la carpeta del proyecto (descargados de la guía web)
- global-bundle.pem (raíz)
- docs/KIRO_INTEGRACION.md
- docs/MODELO_LAS.md
- docs/ERD_LAS.mmd
- docs/QUERIES_LAS.sql
- credenciales.env (privado, lo agrega el usuario — leer desde ahí)

Leé primero esos archivos de docs/ y después implementá.

## Consultas de referencia
-- Verificar conexión
SELECT COUNT(*) AS archivos FROM well_info;

-- Listar archivos recientes
SELECT id, well, file_name, strt_value, stop_value, strt_unit
FROM well_info ORDER BY processed_timestamp DESC LIMIT 20;

-- Datos para graficar (submuestrear si hay muchos puntos)
SELECT depth, curve_name, value FROM curve_data
WHERE well_info_id = :id AND depth BETWEEN :dmin AND :dmax
  AND curve_name = ANY(:curvas) ORDER BY depth, curve_name;

## Entregable
App o script local que cargue "${ARCHIVO_CREDENCIALES}", liste pozos, muestre metadatos LAS y grafique curvas. Código en español. Solo lectura.

Empezá leyendo "${ARCHIVO_CREDENCIALES}", conectando con SSL y ejecutando SELECT COUNT(*) FROM well_info.`;

function $(id) {
  return document.getElementById(id);
}

async function copyText(text, btn, okLabel) {
  try {
    await navigator.clipboard.writeText(text);
    const prev = btn.textContent;
    btn.textContent = okLabel;
    setTimeout(() => (btn.textContent = prev), 2000);
  } catch {
    alert("No se pudo copiar. Seleccioná el texto y usá Cmd+C.");
  }
}

async function loadStats() {
  try {
    const res = await fetch(new URL("api/las/stats", window.location.origin));
    const data = await res.json();
    const fmt = (n) => new Intl.NumberFormat("es-AR").format(n);
    $("statsLine").textContent =
      `Hoy hay ${fmt(data.totalFiles)} archivos LAS y ${fmt(data.distinctWells)} pozos únicos.`;
    $("statsChip").textContent = `${fmt(data.totalFiles)} archivos`;
    $("statsChip").className = "chip chip-ok";
  } catch {
    $("statsLine").textContent = "No se pudieron cargar los totales.";
  }
}

$("kiroPrompt").textContent = KIRO_PROMPT;

$("copyPrompt").addEventListener("click", () =>
  copyText(KIRO_PROMPT, $("copyPrompt"), "✓ Copiado")
);

loadStats();
