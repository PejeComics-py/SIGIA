//* ---------- 1. Datos de apoyo ---------- */
 
/* Texto visible de cada estado de tarea (el mismo que usa loteDetalle.js) */
const TEXTO_DE_ESTADO_DE_TAREA = {
    progreso: 'En progreso',
    completada: 'Completada',
    retrasada: 'Retrasada'
};
 
const CLASE_CSS_POR_ESTADO = {
    progreso: 'progress',
    completada: 'completed',
    retrasada: 'delayed'
};
 
/* Ícono de Bootstrap Icons para cada tipo de tarea */
const ICONO_POR_TIPO_DE_TAREA = {
    'Preparar terreno': 'bi-clipboard-check',
    'Sembrar': 'bi-flower2',
    'Regar': 'bi-droplet-fill',
    'Fertilizar': 'bi-flower1',
    'Podar': 'bi-scissors',
    'Cosechar': 'bi-basket2-fill'
};
const ICONO_POR_DEFECTO = 'bi-check2-square';
 
/* Nombres de los días, en el orden que usa Date.getDay() (0 = domingo) */
/* Sin tilde a propósito: así los escribe el diseño de Figma */
const NOMBRES_DE_LOS_DIAS = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
 
/* Cuántos días se muestran en el carrusel de arriba: hoy y los 4 siguientes */
const CANTIDAD_DE_DIAS_EN_EL_CARRUSEL = 5;
 
 
/* ---------- 2. Elementos de la página ---------- */
 
const contenedorCarruselDias = document.getElementById('carruselDias');
const contenedorListaMisTareas = document.getElementById('listaMisTareas');
const mensajeSinTareas = document.getElementById('sinTareas');
 
 
/* ---------- 3. Estado de la página ---------- */
 
/* Todas las tareas que llegaron del servidor, sin filtrar */
let todasLasTareas = [];
 
/* null = sin filtro (se muestran todas las tareas). Al hacer clic en un día
 * del carrusel, aquí se guarda ese día y la lista se filtra a esa fecha. */
let fechaSeleccionada = null;
 
 
/* ---------- 4. Sesión ---------- */
 
function obtenerToken() {
    return localStorage.getItem('token');
};
 
/* Esta página vive en frontend/, y el login está en la raíz del proyecto */
function redirigirAlLogin() {
    window.location.href = '../index.html';
};
 
 
/* ---------- 5. Utilidades de fecha y texto ---------- */
 
function escaparHtml(texto) {
    let textoSeguro = String(texto);
 
    textoSeguro = textoSeguro.replaceAll('&', '&amp;');
    textoSeguro = textoSeguro.replaceAll('<', '&lt;');
    textoSeguro = textoSeguro.replaceAll('>', '&gt;');
    textoSeguro = textoSeguro.replaceAll('"', '&quot;');
    textoSeguro = textoSeguro.replaceAll("'", '&#39;');
 
    return textoSeguro;
};
 
/* Devuelve la fecha de "hoy + cantidadDeDias" como objeto Date.
 * Con 0 devuelve hoy, con 1 devuelve mañana, etc. */
function obtenerFechaMasAdelante(cantidadDeDias) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + cantidadDeDias);
    return fecha;
};
 
/* Indica si una fecha (en formato "aaaa-mm-dd") es la de hoy */
function esLaFechaDeHoy(fechaIso) {
    return fechaIso === formatearFechaComoIso(obtenerFechaMasAdelante(0));
};
 
/* Convierte un objeto Date en texto "aaaa-mm-dd" */
function formatearFechaComoIso(fecha) {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
 
    return `${anio}-${mes}-${dia}`;
};
 
/* Si la fecha es la de hoy o la de ayer, devuelve esas palabras;
 * si no, devuelve la fecha como "dd-mm-aaaa" */
function obtenerTextoDeCuando(fechaIso) {
    const fechaDeHoy = formatearFechaComoIso(obtenerFechaMasAdelante(0));
    const fechaDeAyer = formatearFechaComoIso(obtenerFechaMasAdelante(-1));
 
    if (fechaIso === fechaDeHoy) {
        return 'Hoy';
    };
 
    if (fechaIso === fechaDeAyer) {
        return 'Ayer';
    };
 
    const partesDeLaFecha = fechaIso.split('-');
    const anio = partesDeLaFecha[0];
    const mes = partesDeLaFecha[1];
    const dia = partesDeLaFecha[2];
 
    return `${dia}-${mes}-${anio}`;
};

function obtenerClaveEstadoTarea(tarea) {
    const origen = (tarea && (tarea.estado_visual || tarea.estado)) || '';
    const clave = String(origen).trim().toLowerCase().replaceAll(' ', '_');

    if (clave === 'completada' || clave === 'completado') {
        return 'completada';
    }
    if (clave === 'retrasada' || clave === 'retrasado') {
        return 'retrasada';
    }
    if (clave === 'progreso' || clave === 'en_progreso') {
        return 'progreso';
    }
    return 'progreso';
}
 
/* Convierte una hora de 24 horas ("09:05") al formato de 12 horas ("09:05 a.m") */
function formatearHora(hora) {
    if (!hora || typeof hora !== 'string') {
        return '--:--';
    }

    const partes = hora.split(':');
    const minutos = partes[1] || '00';
    let horas = Number(partes[0]);

    if (Number.isNaN(horas)) {
        return '--:--';
    }

    let periodo = 'a.m';
    if (horas >= 12) {
        periodo = 'p.m';
    }

    horas = horas % 12;
    if (horas === 0) {
        horas = 12;
    }

    const horasConCero = String(horas).padStart(2, '0');

    return `${horasConCero}:${minutos} ${periodo}`;
};
 
 
/* ---------- 6. Carrusel de días ---------- */
 
function construirColumnaDelDia(fecha, esElDiaSeleccionado) {
    const columna = document.createElement('div');
 
    if (esElDiaSeleccionado) {
        columna.className = 'day-column active';
    } else {
        columna.className = 'day-column text-secondary opacity-50';
    };
 
    columna.dataset.fecha = formatearFechaComoIso(fecha);
 
    const nombreDelDia = NOMBRES_DE_LOS_DIAS[fecha.getDay()];
    const numeroDelDia = fecha.getDate();
 
    columna.innerHTML = `
        <div class="mb-1">${nombreDelDia}</div>
        <div class="fw-bold fs-5 mb-1">${numeroDelDia}</div>
        <span class="day-dot"></span>`;
 
    return columna;
};
 
function pintarCarruselDeDias() {
    contenedorCarruselDias.innerHTML = '';
 
    for (let indice = 0; indice < CANTIDAD_DE_DIAS_EN_EL_CARRUSEL; indice++) {
        const fechaDeLaColumna = obtenerFechaMasAdelante(indice);
        const fechaDeLaColumnaComoIso = formatearFechaComoIso(fechaDeLaColumna);
        let estaResaltada;
        if (fechaSeleccionada === null) {
            estaResaltada = esLaFechaDeHoy(fechaDeLaColumnaComoIso);
        } else {
            estaResaltada = fechaDeLaColumnaComoIso === fechaSeleccionada;
        };
 
        const columnaNueva = construirColumnaDelDia(fechaDeLaColumna, estaResaltada);
        contenedorCarruselDias.appendChild(columnaNueva);
    };
};
 
/* Clic en un día: filtra la lista a ese día. Si se hace clic en el día que
 * ya estaba elegido, se vuelve a mostrar la lista completa. */
function manejarClicEnElCarrusel(evento) {
    const columnaClicada = evento.target.closest('.day-column');
 
    if (!columnaClicada) {
        return;
    };
 
    const fechaClicada = columnaClicada.dataset.fecha;
 
    if (fechaSeleccionada === fechaClicada) {
        fechaSeleccionada = null;
    } else {
        fechaSeleccionada = fechaClicada;
    };
 
    pintarCarruselDeDias();
    pintarListaDeTareas();
};
 
 
/* ---------- 7. Lista de tareas ---------- */
 
function construirTarjetaDeTarea(tarea) {
    const claveEstado = obtenerClaveEstadoTarea(tarea);

    let claseCss = CLASE_CSS_POR_ESTADO[claveEstado];
    if (claseCss === undefined) {
        claseCss = 'progress';
    };

    let textoDelEstado = TEXTO_DE_ESTADO_DE_TAREA[claveEstado];
    if (textoDelEstado === undefined) {
        textoDelEstado = tarea.estado;
    };

    let icono = ICONO_POR_TIPO_DE_TAREA[tarea.tipo];
    if (icono === undefined) {
        icono = ICONO_POR_DEFECTO;
    };

    let nombreDelLote = 'Sin lote asignado';
    if (tarea.nombre_lote !== null && tarea.nombre_lote !== undefined) {
        nombreDelLote = tarea.nombre_lote;
    };

    const textoDeCuando = obtenerTextoDeCuando(tarea.fecha);
    const textoDeLaHora = formatearHora(tarea.hora);

    const bloqueDeLaTarea = document.createElement('div');
    bloqueDeLaTarea.className = 'd-flex align-items-start gap-3 mb-4';

    bloqueDeLaTarea.innerHTML = `
        <div class="timeline-node node-${escaparHtml(claseCss)} shadow-sm"></div>
        <div class="card task-card task-card-${escaparHtml(claseCss)} w-100 shadow-sm">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <h3 class="fs-5 fw-bold mb-0">${escaparHtml(tarea.tipo)} - ${escaparHtml(nombreDelLote)}</h3>
                <i class="bi ${escaparHtml(icono)} fs-4"></i>
            </div>
            <p class="mb-2 text-white-50" style="font-size: 0.75rem;">${escaparHtml(tarea.instruccion)}</p>
            <div class="d-flex justify-content-between align-items-center small opacity-90">
                <span class="fw-bold">${escaparHtml(textoDelEstado)}</span>
                <span>${escaparHtml(textoDeCuando)} - ${escaparHtml(textoDeLaHora)}</span>
            </div>
        </div>`;

    return bloqueDeLaTarea;
};
 
function pintarListaDeTareas() {
    let tareasAMostrar = todasLasTareas;
 
    if (fechaSeleccionada !== null) {
        tareasAMostrar = todasLasTareas.filter(function (tarea) {
            return tarea.fecha === fechaSeleccionada;
        });
    };
 
    contenedorListaMisTareas.innerHTML = '';
 
    if (tareasAMostrar.length === 0) {
        mensajeSinTareas.hidden = false;
        return;
    };
 
    mensajeSinTareas.hidden = true;
 
    tareasAMostrar.forEach(function (tarea) {
        contenedorListaMisTareas.appendChild(construirTarjetaDeTarea(tarea));
    });
};
 
 
/* ---------- 8. Carga de las tareas ---------- */
 
async function cargarMisTareas() {
    try {
        const respuesta = await fetch('/tareas', {
            headers: { Authorization: 'Bearer ' + obtenerToken() }
        });
 
        if (respuesta.status === 401) {
            redirigirAlLogin();
            return;
        };
 
        if (!respuesta.ok) {
            throw new Error('El servidor respondió ' + respuesta.status);
        };
 
        todasLasTareas = await respuesta.json();
        pintarCarruselDeDias();
        pintarListaDeTareas();
    } catch (error) {
        console.error('No se pudieron cargar las tareas:', error);
        contenedorListaMisTareas.innerHTML =
            '<p class="text-center text-secondary small">No se pudieron cargar las tareas. Intenta recargar la página.</p>';
    };
};
 
 
/* ---------- 9. Arranque de la página ---------- */
 
const tokenGuardado = obtenerToken();
 
if (tokenGuardado === null) {
    redirigirAlLogin();
} else {
    contenedorCarruselDias.addEventListener('click', manejarClicEnElCarrusel);
    cargarMisTareas();
};
