/*-- ELEMENTOS --*/
/* Dictionary para estado de lote */
const ESTADO_LOTE = {
    riesgo:   { label: 'Riesgo',   icono: 'bi-exclamation-triangle' },
    optimo:   { label: 'Óptimo',   icono: 'bi-check-circle' },
    atencion: { label: 'Atención', icono: 'bi-slash-circle' }
};

/* Dictionary para estados de tarea*/
const ESTADO_TAREA = {
    pendiente: 'Pendiente',
    completada: 'Completada',
    progeso: 'En progreso',
    retrasada: 'Retrasada'
}; 
/* Mensaje de lote no encontrado */
const containerLoteNoDisponible = document.getElementById('noEncontrado');

/* Encabezado de lote */
const detalleLote = document.getElementById('detalle');
const tituloNombreLote = document.getElementById('nombreLote');
const textoFechaActualización = document.getElementById('fechaLote');
const botonEstadoLote = document.getElementById('btnEstado');
const formCambiarEstado = document.getElementById('panelEstado');

/* Lista de tareas */
const containerListaTareas = document.getElementById('listaTareas');
const avisoTareaAgregada = document.getElementById('avisoTarea');

/* Ventana de eliminar lote */
const textoNombreEliminar = document.getElementById('nombreEliminar');
const botonEliminarLote = document.getElementById('btnConfirmarEliminar');

/* Formulario para agregar tarea */ 
const ventanaAgregarTarea = document.getElementById('modalAgregarTarea');
const controlVentanaAgregarTarea = bootstrap.Modal.getOrCreateInstance(ventanaAgregarTarea);
const formAgregarTarea = document.getElementById('formTarea');
const campoTipoTarea = document.getElementById('tareaTipo');
const campoLoteDeLaTarea = document.getElementById('tareaLote');
const campoResponsable = document.getElementById('tareaResp');
const campoFechaDeLaTarea = document.getElementById('tareaFecha');
const campoInstrucciones = document.getElementById('tareaInstr');
const mensajeErrorTareaForm = document.getElementById('errorTarea');
const textoContarCaracteres = document.getElementById('contadorInstr');

/* Estado Actual pagina */

/* Lote que se está mostrando*/
let loteActual = null;

/* tareas asociadas al lote */
let tareasDelLote = [];

/* Posicion de la tarea expandida */
let indiceTareaAbierta = null; 

/* Variable mutable para temporizador de aviso para agrega tarea */
let temporizadorDeAgregarTarea; 

/*--FUNCIONES--*/
/* HORA */

/*Formatea una fecha en formato español*/
function formatearFecha(fecha) {
    return new Date(fecha).toLocaleDateString('es-CO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
};

function escaparHtml(texto) {
    let textoSeguro = String(texto);
    
    textoSeguro = textoSeguro.replaceAll('&', '&amp;');
    textoSeguro = textoSeguro.replaceAll('<', '&lt;');
    textoSeguro = textoSeguro.replaceAll('>', '&gt;');

    return textoSeguro; 
};

/*Obtener la fecha de hoy y retornar un string en formato ISO*/
function obtenerFechaHoy() {
    const hoy = new Date();
    const year = hoy.getFullYear();
    const mes = String(hoy.getMonth()+1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2,'0');

    return `${year}-${mes}-${dia}`;
};

/*Verifica si la fecha insertada es la misma de hoy o ayer y devuelve un string*/
/* Si no, devuelve la fecha en formato dia/mes/año */
function obtenerTextoCuandoFecha(fecha){
    if (fecha === obtenerFechaHoy()) {
        return 'Hoy';
    };

    if (fecha.getDate() - 1  === obtenerFechaHoy().getDate - 1 ) {
        return 'Ayer';
    };

    const [year, mes, dia ] = fecha.split('-');
    return `${dia}-${mes}-${year}`;
};

/* LOTE */
/*Leer la URL y devuelve el valor asociado al key lote*/
function obtenerIdDelLoteDesdeLaURL() {
    const idEnURL = new URLSearchParams(location.search).get('lote');

    if (idEnURL === null) {
        return null
    };

    return idEnURL;
};

/*Pedir lote al servidor (GET)*/
async function pedirLoteAlServidor(id) {
    const respuesta = await fetch('/lotes/' + id);

    if (!respuesta.ok) {
        throw new Error('Error en el request ' + respuesta.status);
    };

    return await respuesta.json();
};

/*Mostrar mensaje de no disponible*/
function mostarLoteNoDisponible() {
    containerLoteNoDisponible.hidden = false;
    detalleLote.hidden = true; 
};

/*Mostrar datos que llegaron del servidor*/
function mostrarDatosDeLote() {
    document.title = 'SIGIA' + loteActual.nombre_lote;
    tituloNombreLote.textContent = loteActual.nombre_lote;
    textoFechaActualización.textContent = formatearFecha(loteActual.fecha_actualizacion);
    textoNombreEliminar.textContent = loteActual.nombre_lote;
};

/* Cambiar estado de lote */
/* Obtener el estado actual y mostrarlo en el panel */
function pintarEstadoDelLote() {
    /* Verificar que el panel esta abierto y asigna el boolean a variable */
    const panelEstaAbierto = !formCambiarEstado.hidden
    const estadoActualLote = loteActual.estado_lote;
    let informacionLote = ESTADO_LOTE[estadoActualLote];

    /* Apuntar flecha hacia arriba o hacia abajo */
    let direccionFlecha = 'right';
    if (panelEstaAbierto) {
        direccionFlecha = 'down';
    }; 

    botonEstadoLote.className = 'estado-btn estado-'.concat(estadoActualLote);
    botonEstadoLote.innerHTML = `<i class="${informacionLote.icono}"></i> ` + informacionLote.label.concat(`<i class="bi bi-chevron-${direccionFlecha} ms-1"></i>`);
    botonEstadoLote.setAttribute('aria-label','Estado del lote: '.concat(informacionLote.label));
    botonEstadoLote.setAttribute('aria-expanded',panelEstaAbierto);

    formCambiarEstado.querySelectorAll('input[name=\"estadoLote\"]').forEach(function (option) {
        option.checked = option.value === estadoActualLote;
    });
};

/*Abrir panel de estado*/
function abrirOCerrarPanelDeEstado(debeAbrirse) {
    formCambiarEstado.hidden = !debeAbrirse;
    pintarEstadoDelLote();
};

/* Enviar al servidor el nuevo estado y actualiza la fecha */
async function guardarNuevoEstadoEnElServidor(nuevoEstado) {
    try {
        const respuesta = await fetch('/lotes/' + loteActual.lote_id, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({estado: nuevoEstado})
        });
        const resultado = await respuesta.json();

        if(!respuesta.ok) {
            throw new Error(resultado.mensaje);
        }
        /* Lista con todos los parametros del lote */
        loteActual = resultado; 
        textoFechaActualización.textContent = formatearFecha(loteActual.fecha_actualizacion); 
    } catch(error) {
        console.error('No se pudo cambiar el estado del lote', error);
        
    } finally {
        abrirOCerrarPanelDeEstado(false);
    }
};

/* Clic en el boton abre o cierra el panel */
function manejarClicEnElBotonEstado(evento) {
    evento.stopPropagation();
    abrirOCerrarPanelDeEstado(formCambiarEstado.hidden);
}

/* Cerra panel si se hace click afuera o si se presiona escape */
function cerrarPanelClickAfuera(evento) {
    const panelEstaAbierto = !formCambiarEstado.hidden;
    const clickDentroDelPanel = formCambiarEstado.contains(evento.target);

    if (panelEstaAbierto && !clickDentroDelPanel) {
        abrirOCerrarPanelDeEstado(false);
    };

    if (evento.key === 'Escape' && panelEstaAbierto) {
        abrirOCerrarPanelDeEstado(false);
        botonEstadoLote.focus();
    };
};

/* Guardar estado seleccionado por el usuario en el servidor */
function manejarCambioEstado(evento) {
    const opcionElegida = evento.target;
    if (opcionElegida.name !== 'estadoLote') {
        return
    };
    guardarNuevoEstadoEnElServidor(opcionElegida.value);
};

/* TAREAS */
/* Construye el html de los detalles de una tarea */
function construirHTMLDetalleTarea(tarea,indice) {
    return `
        <div>
            <dl class=\"task-detail mb-3\">
                <dt>Tipo de tarea</dt>
                <dd>${escaparHtml(tarea.tipo)}</dd>
                <dt>Instrucciones</dt>
                <dd>${escaparHtml(tarea.instruccion) || 'Sin instrucciones'}</dd>
                <dt>Responsable</dt>
                <dd>${escaparHtml(tarea.responsable) || 'Sin asignar'}</dd>
            </dl>
            <div class=\"task-actions d-flex justify-content-center gap-2\">
                <button type=\"button\" class=\"btn-sigia-outline\" data-accion=\"editar\" data-i=\"${indice}\"><i class=\"bi bi-pencil-square me-1\"></i>Editar</button>
                <button type=\"button\" class=\"btn-sigia-danger\" data-accion=\"elimnar\" data-i=\"${indice}\"><i class=\"bi bi-trash me-1\"></i>Eliminar</button>
            </div>
        </div>
    `; 
};

/* Construye el html de una tarea (no detalle)*/
function construirHtmlDeTarea(tarea,indice) {
    /*NOTE: How this one work*/
    const estaAbierta = indiceTareaAbierta === indice;

    let direccionFlecha = 'right';
    let detalleExpandido = '';

    if (estaAbierta) {
        direccionFlecha = 'up';
        detalleExpandido = construirHTMLDetalleTarea(tarea,indice);
    };

    return `
        <div class=\"task-item\">
            <button type=\"button\" class=\"task-toggle\" data-i=\"${indice}\" aria-expanded=\"${estaAbierta}\" aria-controls=\"detalleTarea${indice}\">
                <span>
                    <span class=\"d-block fw-bold\">${escaparHtml(tarea.tipo)}</span>
                    <span class=\"d-block small fw-semibold my-1\">${escaparHtml(tarea.cuando)}</span>
                    <span class=\"task-badge badge-${tarea.estado}\">• ${ESTADO_TAREA[tarea.estado]}</span>
                </span>
                <i class=\"bi bi-chevron-${direccionFlecha}\" fs-5></i>
            </button>
            ${detalleExpandido}
        </div>
    `;
};

/* Dibujar todas las tareas o un mensaje si no hay ninguna*/
function pintarListaTareas(){
    if (tareasDelLote.length === 0) {
        containerListaTareas.innerHTML = "<p class=\"text-center text-secondary small\">Este lote aún no tiene tareas.</p>"
        return;
    }; 

    let htmlTareas = "";

    tareasDelLote.forEach(function (tarea,indice) {
        htmlTareas.concat(construirHtmlDeTarea(tarea,indice));
    });

    containerListaTareas.innerHTML = htmlTareas;
};

/* Clic en un a tarea la expande o contrae */
function manejarClicEnLaListaTareas(evento) {
    const botonDeLaTarea = evento.target.closest('.task-toggle');

    /* Se detiene si no se activa el evento en algunos de los elementos con clase .task-toggle*/
    if(!botonDeLaTarea) {
        return;
    };

    const indiceClicado = Number(botonDeLaTarea.dataset.i);
    const tareaYaEstabaAbierta = indiceTareaAbierta === indiceClicado;

    if (tareaYaEstabaAbierta) {
        indiceTareaAbierta = null;
    } else {
        indiceTareaAbierta = indiceClicado;
    };
    pintarListaTareas();
    document.querySelector(`.task-toggle[data-i=\"${indiceClicado}\"]`).focus();
};

/* AGREGAR TAREA */
/*Llena los elementos con el lote en memoria(actual)*/
function llenarSelectorDeLoteConLoteActual() {
    const optionLoteActual = document.createElement('option');
    
    optionLoteActual.value = loteActual.lote_id; 
    optionLoteActual.textContent = loteActual.nombre_lote;

    campoLoteDeLaTarea.innerHTML = '';
    campoLoteDeLaTarea.appendChild(optionLoteActual);
};

/* Actualizar contador de 0/500 palabras (instrucciones) */
function actualizarContadorCaracteres() {
    textoContarCaracteres.textContent = campoInstrucciones.value.length + '/500';
};

/* Quita el borde rojo de un campo cuando el usuario vuelve a editar */
function quitaErrorCampo(evento) {
    evento.target.classList.remove('is-invalid');
};

/* Al abrirse el modal, deja seleccionado el lote actual */
function preseleccionarElLoteActualFormulario() {
    campoLoteDeLaTarea.value = String(loteActual.lote_id);
};

/* Al cerrarse el formulario se quitan los error y valores */
function limpiarFormularioTarea() {
    formAgregarTarea.reset();
    formAgregarTarea.querySelectorAll('.is-invalid').forEach(function (campo) {
        campo.classList.remove('is-invalid');
    });
    mensajeErrorTareaForm.hidden = true;
    actualizarContadorCaracteres();
};
/* Muestra menasje de tarea agregada por 3 segundos */
function mostrarAvisoTareaAgregada() {
    avisoTareaAgregada.textContent =  `Tarea agregada a ${loteActual.nombre_lote}`;
    avisoTareaAgregada.hidden = false;

    clearTimeout(temporizadorDeAgregarTarea);
    temporizadorDeAgregarTarea = setTimeout(function () {
        avisoTareaAgregada.hidden = true;
    }, 3000);
};

/* Valida campos y agrega tarea */
/* TODO: Mostrar usuarios registrador y buscar de acuerdo a los tipeado */
async function manejarEnvioDelFormularioDeTarea(evento) {
    evento.preventDefault();

    const camposDelFormulario = [
        { elemento: campoTipoTarea, valor: campoTipoTarea.value},
        { elemento: campoLoteDeLaTarea, valor: campoLoteDeLaTarea.value},
        { elemento: campoResponsable, valor: campoResponsable.value.trim()},
        { elemento: campoFechaDeLaTarea, valor: campoFechaDeLaTarea.value()}, 
        { elemento: campoInstrucciones, valor: campoInstrucciones.value.trim()}
    ];

    camposDelFormulario.forEach(function (campo) {
        const campoEstaVacio = campo.valor === '';
        campo.elemento.classList.toggle('is-invalid', campoEstaVacio);
    });
    /* Retornar True si los campos que no tienen un empty string */
    const todosLosCamposEstanCompletos = camposDelFormulario.every(function (campo) {
        return campo.valor !== '';
    });
    mensajeErrorTareaForm.hidden = todosLosCamposEstanCompletos; 

    /* Detener function si la variable devuelve false */
    if (!todosLosCamposEstanCompletos) {
        return; 
    };

    const tareaNueva = {
        tipo: campoTipoTarea.value,
        cuando: obtenerTextoCuandoFecha(campoFechaDeLaTarea.value),
        estado: 'pendiente',
        responsable: campoResponsable.value.trim(),
        instruccion: campoInstrucciones.value.trim(),
        fecha: campoFechaDeLaTarea.value
    };
    // TODO: guardar en el backend
    try {
        const respuesta = await fetch(`/lotes/${loteActual.lote_id}/tareas`,{
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(tareaNueva)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje);
        }
 
        tareasDelLote.push(tareaNueva);

        pintarListaTareas();
        mostrarAvisoTareaAgregada();
        controlVentanaAgregarTarea.hide();
    } catch(error) {
        console.error(error);
        return;
    }; 
};

/* Eliminar Lote */ 
async function eliminarLoteEnElServer() {
    try {
        const respuesta = await fetch('/lotes/' + loteActual.lote_id, { method: 'DELETE'});
        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje);
        };
    } catch(error) {
        console.log(error);
        return;
    };

    location.href = 'sigiaLotes.html';
}; 
/* ARRANQUE DE LA PAGINA */
function registrarEventosDeLaPagina() {
    // Eventos para documento
    botonEstadoLote.addEventListener('click', manejarClicEnElBotonEstado);
    document.addEventListener('click' , cerrarPanelClickAfuera);
    document.addEventListener('keydown', cerrarPanelClickAfuera);
    formCambiarEstado.addEventListener('change', manejarCambioEstado);

    containerListaTareas.addEventListener('click',manejarClicEnLaListaTareas);

    // Eventos para form de agregar tarea 
    campoInstrucciones.addEventListener('input', actualizarContadorCaracteres);
    formAgregarTarea.addEventListener('input', quitaErrorCampo);
    formAgregarTarea.addEventListener('change',quitaErrorCampo);
    formAgregarTarea.addEventListener('submit', manejarEnvioDelFormularioDeTarea);

    // Eventos para agregar tarea
    ventanaAgregarTarea.addEventListener('show.bs.modal', preseleccionarElLoteActualFormulario);
    ventanaAgregarTarea.addEventListener('hidden.bs.modal', limpiarFormularioTarea);

    botonEliminarLote.addEventListener('click', eliminarLoteEnElServer);
};

/* Carga el lote de la URL y arma la pagina */
async function iniciarPaginaDetalle() {
    const idLote = obtenerIdDelLoteDesdeLaURL();

    if (idLote === null) {
        mostarLoteNoDisponible('No encontramos este lote.');
        return;
    };

    try {
        loteActual = await pedirLoteAlServidor(idLote);
    } catch (error) {
        console.error(error);
        mostarLoteNoDisponible("No se pudo cargar el lote. Intenta de nuevo más tarde.");
        return;
    };

    if (loteActual === null) {
        mostarLoteNoDisponible("No encontramos este lote.");
        return;
    };

    detalleLote.hidden = false;
    mostrarDatosDeLote();
    pintarEstadoDelLote();
    llenarSelectorDeLoteConLoteActual();
    pintarListaTareas();
    actualizarContadorCaracteres();
    registrarEventosDeLaPagina();
};

/*--MAIN SCRIPT--*/
iniciarPaginaDetalle();

