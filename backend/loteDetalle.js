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
const modalEliminarTareaEl = document.getElementById('modalEliminarTarea');
const controlModalEliminarTarea = bootstrap.Modal.getOrCreateInstance(modalEliminarTareaEl);
const textoTipoTareaEliminar = document.getElementById('tipoTareaEliminar');
const botonEliminarTarea = document.getElementById('btnConfirmarEliminarTarea');

/* Ventana de editar tarea */
const ventanaEditarTarea = document.getElementById('modalEditarTarea');
const controlVentanaEditarTarea = bootstrap.Modal.getOrCreateInstance(ventanaEditarTarea);
const formEditarTarea = document.getElementById('formEditarTarea');
const campoEditarTipo = document.getElementById('editarTipo');
const campoEditarResp = document.getElementById('editarResp');
const campoEditarInstr = document.getElementById('editarInstr');
const contadorEditarInstr = document.getElementById('contadorEditarInstr');
const errorEditarTareaForm = document.getElementById('errorEditarTarea');
const menuDeResponsableEditar = document.getElementById('menuEditarResponsables');
 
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
const menuDeResponsable = document.getElementById('menuResponsables');
const campoHoraDeLaTarea = document.getElementById('tareaHora');



/* Lote que se está mostrando*/
let loteActual = null;

/* tareas asociadas al lote */
let tareasDelLote = [];

/* Posicion de la tarea expandida */
let indiceTareaAbierta = null; 
let indiceTareaAEliminar = null;
let idTareaAEliminar = null;

/* Variables para modal de editar tarea */
let indiceTareaEditando = null;
let idTareaEditando = null;
let indiceUsuarioResaltadoEditar = -1;
let responsableSeleccionadoEditar = null;
let usuariosEncontradosEditar = [];
let temporizadorDeBusquedaResponsableEditar;
let numeroDeUltimaBusquedaEditar = 0;

/* Variable mutable para temporizador de aviso para agrega tarea */
let temporizadorDeAgregarTarea; 

/* Milisegundos que se espera despues de la ultima tecla antes de buscar en el servidor para el menu desplegable */
const MILISEGUNDOS_AL_ESCRIBIR = 250;
/* Textos de error para el formulario de tarea */
const TEXTO_ERROR_CAMPOS_OBLIGATORIOS = 'Completa todos los campos obligatorios.';
const TEXTO_ERROR_RESPONSABLE_SIN_ELEGIR = 'Elige un responsable de la lista de resultados.';

/* Posición del usuario resaltado con el teclado dentro del menu (-1=ninguno)*/
let indiceUsuarioResaltado = -1;

/* Responsable seleccionado */
let responsableSeleccionado = null;

/* Usuarios que devolvió la utlima busqueda */
let usuariosEncontrados = [];

/* Temporizador que esperar a que el usuario deje de escribir antes de buscar */
let temporizadorDeBusquedaResponsable;

/* Número de la ultima busqueda enviada */
let numeroDeUltimaBusqueda = 0;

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

/* Recordems que el formato que traemos es HH:MM */
function formatearHora(hora) {
    const partes = hora.split(':');
    let horas = Number(partes[1]);
    const minutos = partes[0];

    let periodo;

    if (horas >= 12) {
        periodo = 'p.m';
    } else {
        periodo = 'a.m';
    }

    horas = horas % 12; 

    if (horas === 0) {
        horas = 12;
    }

    const horasConCero = String(horas).padStart(2,'0');

    return `${horasConCero}:${minutos} ${periodo}`;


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

/* Obterner fecha de ayer */
function obtenerFechaAyer() {
    const ayer = new Date();

    ayer.setDate(ayer.getDate() -1);

    const year = ayer.getFullYear();
    const mes = String(ayer.getMonth()+1).padStart(2,'0');
    const dia = String(ayer.getDate()).padStart(2,'0');

    return `${year}-${mes}-${dia}`;
};

/*Verifica si la fecha insertada es la misma de hoy o ayer y devuelve un string*/
/* Si no, devuelve la fecha en formato dia/mes/año */
function obtenerTextoCuandoFecha(fecha){
    if (fecha === obtenerFechaHoy()) {
        return 'Hoy';
    };

    if (fecha === obtenerFechaAyer()) {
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
                <button type="button" class="btn-sigia-outline" data-accion="editar" data-i="${indice}" data-bs-toggle="modal" data-bs-target="#modalEditarTarea"><i class="bi bi-pencil-square me-1"></i>Editar</button>
                <button type=\"button\" class=\"btn-sigia-danger\" data-accion=\"eliminar\" data-i=\"${indice}\" data-bs-toggle=\"modal\" data-bs-target=\"#modalEliminarTarea\"><i class=\"bi bi-trash me-1\"></i>Eliminar</button>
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
                    <span class=\"d-block small fw-semibold my-1\">${escaparHtml(tarea.cuando)} · ${escaparHtml(formatearHora(tarea.hora))}</span>
                    <span class=\"task-badge badge-${tarea.estado}\">• ${ESTADO_TAREA[tarea.estado]}</span>
                </span>
                <i class=\"bi bi-chevron-${direccionFlecha}\" fs-5></i>
            </button>
            ${detalleExpandido}
        </div>
    `;
};

/* Pide al servidor las tareas ya guardaradas para el lote */
async function cargarTareasDelLoteDesdeServidor() {
    try {
        const respuesta = await fetch(`/lotes/${loteActual.lote_id}/tareas`);

        if (!respuesta.ok) {
            throw new Error(respuesta.mensaje);
        };
        const tareas = await respuesta.json();

        tareas.forEach(function (tarea) {
            tarea.cuando = obtenerTextoCuandoFecha(tarea.fecha);
        });

        tareasDelLote = tareas;
        /* Retornarmos true para que la funcion iniciar paginaDetalle sepa si se debe dibujar la lista o mostrar un mensaje de error */
        return true;
    } catch (error) {
        console.error(error)
        containerListaTareas.innerHTML = "<p class=\"text-center text-secondary small\">No se pudieron cargar las tareas. Intenta recargar la pagina.</p>";
        return false;
    };
};

/* Dibujar todas las tareas o un mensaje si no hay ninguna*/
function pintarListaTareas(){
    if (tareasDelLote.length === 0) {
        containerListaTareas.innerHTML = "<p class=\"text-center text-secondary small\">Este lote aún no tiene tareas.</p>"
        return;
    }; 

    let htmlTareas = "";

    tareasDelLote.forEach(function (tarea,indice) {
        htmlTareas += construirHtmlDeTarea(tarea,indice);
    });

    containerListaTareas.innerHTML = htmlTareas;
};

async function eliminarTareaEnElServer() {
    try {
        const respuesta = await fetch('/tareas/' + idTareaAEliminar, { method: 'DELETE'});
        const resultado = await respuesta.json();

        if(!respuesta.ok) {
            throw new Error(resultado.mensaje);
        };
    } catch (error) {
        console.error(error);
        return;
    };
    tareasDelLote.splice(indiceTareaAEliminar,1);
    indiceTareaAbierta = null;
    pintarListaTareas();
    controlModalEliminarTarea.hide();
};

/* Clic en un a tarea la expande o contrae */
function manejarClicEnLaListaTareas(evento) {
    const botonEditar = evento.target.closest('[data-accion="editar"]');
 
    if (botonEditar) {
        const indiceDeLaTarea = Number(botonEditar.dataset.i);
        const tarea = tareasDelLote[indiceDeLaTarea];
 
        indiceTareaEditando = indiceDeLaTarea;
        idTareaEditando = tarea.tarea_id;
 
        /* Se precargan los tres campos con los valores actuales de la tarea */
        campoEditarTipo.value = tarea.tipo;
        campoEditarResp.value = tarea.responsable;
        campoEditarInstr.value = tarea.instruccion;
        actualizarContadorCaracteresEditar();
 
        /* Se marca como "ya elegido", porque ya es un responsable válido:
        * no hace falta que el usuario lo vuelva a buscar si no quiere cambiarlo */
        responsableSeleccionadoEditar = { usuario_id: tarea.usuario_id, nombre_completo: tarea.responsable };
        return;
    };

    const botonEliminar = evento.target.closest('[data-accion="eliminar"]');

    if (botonEliminar) {
         const indiceDeLaTarea = Number(botonEliminar.dataset.i);
        const tarea = tareasDelLote[indiceDeLaTarea];

        indiceTareaAEliminar = indiceDeLaTarea;
        idTareaAEliminar = tarea.tarea_id;
        textoTipoTareaEliminar.textContent = tarea.tipo;
        return;
    };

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
    limpiarBusquedaResponsable();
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

function mostrarErrorDelFormularioDeTarea(mensaje) {
    mensajeErrorTareaForm.textContent = mensaje;
    mensajeErrorTareaForm.hidden = false;
}

/* Valida campos y agrega tarea */
async function manejarEnvioDelFormularioDeTarea(evento) {
    evento.preventDefault();

    const seEligioUnResponsable = responsableSeleccionado !== null;
    let valorResponsable = '';

    if (seEligioUnResponsable) {
        valorResponsable = String(responsableSeleccionado.usuario_id);
    };

    const camposDelFormulario = [
        { elemento: campoTipoTarea, valor: campoTipoTarea.value},
        { elemento: campoLoteDeLaTarea, valor: campoLoteDeLaTarea.value},
        { elemento: campoResponsable, valor: valorResponsable},
        { elemento: campoFechaDeLaTarea, valor: campoFechaDeLaTarea.value}, 
        { elemento: campoHoraDeLaTarea, valor: campoHoraDeLaTarea.value},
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

    /* Detener function si la variable devuelve false */
    if (!todosLosCamposEstanCompletos) {
        const textoEscritoEnResponsable = campoResponsable.value.trim();
        const escribioUnNombreSinElegirlo = textoEscritoEnResponsable !== '' && !seEligioUnResponsable; 

        if(escribioUnNombreSinElegirlo) {
            mostrarErrorDelFormularioDeTarea(TEXTO_ERROR_RESPONSABLE_SIN_ELEGIR);
        } else {
            mostrarErrorDelFormularioDeTarea(TEXTO_ERROR_CAMPOS_OBLIGATORIOS);
        };
        return; 
    };

    mensajeErrorTareaForm.hidden = true; 


    const datosDeLaTarea = {
        tipo: campoTipoTarea.value,
        usuario_id : responsableSeleccionado.usuario_id, 
        fecha: campoFechaDeLaTarea.value,
        hora: campoHoraDeLaTarea.value,
        instruccion: campoInstrucciones.value.trim(),
    };

    /* Mostramos error si el servidor responde */
    let mensajeDeError = 'No se pudo conectar con el servidor'; 

    try {
        const respuesta = await fetch(`/lotes/${loteActual.lote_id}/tareas`,{
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datosDeLaTarea)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            mensajeDeError = resultado.mensaje;
            throw new Error(resultado.mensaje);
        }
        const tareaGuardada = resultado;

        tareaGuardada.cuando = obtenerTextoCuandoFecha(tareaGuardada.fecha);
        tareasDelLote.push(tareaGuardada);

        pintarListaTareas();
        mostrarAvisoTareaAgregada();
        controlVentanaAgregarTarea.hide();
    } catch(error) {
        console.error(error);
        mostrarErrorDelFormularioDeTarea(mensajeDeError);
        return;
    }; 
};


/* MENU DESPLEGABLE DE RESPONSABLES */
/* Oculta el menú y quita la opción resltada con el teclado*/
function ocultarMenuResponsable() {
    menuDeResponsable.hidden = true;
    menuDeResponsable.innerHTML = "";
    indiceUsuarioResaltado = -1;

    campoResponsable.setAttribute("aria-expanded","false");
    campoResponsable.removeAttribute("aria-activedescendant");
};

/* Dibuja los usuarios encontrados, si no hay ninguno muestra un aviso. */
function pintarMenuDeResponsable(mensaje) {
    menuDeResponsable.innerHTML = "";
    indiceUsuarioResaltado = -1;

    if(usuariosEncontrados.length === 0) {
        const avisoSinUsuarios = document.createElement('li');
        avisoSinUsuarios.className = 'list-group-item small text-secondary';
        avisoSinUsuarios.textContent = mensaje;
        menuDeResponsable.appendChild(avisoSinUsuarios);
    } else {
        usuariosEncontrados.forEach(function (usuario,indice) {
            const opcionMenu = document.createElement('li');
            opcionMenu.className = 'list-group-item list-group-item-action small';
            opcionMenu.id = 'opcionResponsable' + indice;
            opcionMenu.setAttribute('role', 'option');
            opcionMenu.dataset.indice = indice;
            opcionMenu.style.cursor = 'pointer'; 

            opcionMenu.textContent = usuario.nombre_completo;
            menuDeResponsable.appendChild(opcionMenu);
        });
    };

    menuDeResponsable.hidden = false;
    campoResponsable.setAttribute('aria-expanded', "true");
};

/* Resalta una opcion del menu al moverse*/
function resaltarUsuarioDelMenu(nuevoIndice) {
    const opcionesMenu = menuDeResponsable.querySelectorAll("[role=\'option\']");

    opcionesMenu.forEach(function (opcion) {
        opcion.classList.remove('active');
    });

    indiceUsuarioResaltado = nuevoIndice;

    if(nuevoIndice < 0) {
        campoResponsable.removeAttribute('aria-activedescendant');
        return
    };

    const opcionResaltada = opcionesMenu[nuevoIndice];
    opcionResaltada.classList.add('active');
    campoResponsable.setAttribute('aria-activedescendant', opcionResaltada.id);

    /* Si la opción quedo fuera de la vista, desplaza el menu hasta ella */
    opcionResaltada.scrollIntoView({ block: 'nearest' });
};

/* Si usuario eligió a alguien del menú, se guarda y se escribe su nombre en el campo */

function elegirResponsable(usuario) {
    responsableSeleccionado = usuario;
    campoResponsable.value = usuario.nombre_completo;
    campoResponsable.classList.remove('is-invalid');
    ocultarMenuResponsable();
};

/* Busca en el servidor los usuarios cuyo nombre contiene el texto escrito */

async function buscarResponsableEnElServidor(textoBuscado) {
    numeroDeUltimaBusqueda++;
    const numeroDeEstaBusqueda = numeroDeUltimaBusqueda; 

    let usuariosDeLaRespuesta = [];
    let mensajeSiNohayUsuarios = "No se encontraron usuarios";

    try {
        const respuesta = await fetch('/usuarios?busqueda=' + encodeURIComponent(textoBuscado));

        if(!respuesta.ok) {
            throw new Error(respuesta.status);
        };

        usuariosDeLaRespuesta = await respuesta.json();
    } catch (error) {
        console.error(error);
        mensajeSiNohayUsuarios = "No se pudo buscar usuarios. Intenta nuevamente."
    };

    /* Si el usuario sigue escribiendo, se ignora */
    const hayUnaBusquedaNueva = numeroDeEstaBusqueda !== numeroDeUltimaBusqueda;

    if (hayUnaBusquedaNueva) {
        return;
    };

    usuariosEncontrados = usuariosDeLaRespuesta;
    pintarMenuDeResponsable(mensajeSiNohayUsuarios);
};

/* Cada vez que se escribe en el campo del Responsable */
function manejarEscrituraEnCampoResponsable() {
    responsableSeleccionado = null;

    clearTimeout(temporizadorDeBusquedaResponsable);

    const textoEscrito = campoResponsable.value.trim();

    if(textoEscrito === "") {
        numeroDeUltimaBusqueda++;
        usuariosEncontrados = [];
        ocultarMenuResponsable();
        return;
    };

    temporizadorDeBusquedaResponsable = setTimeout(function () {
        buscarResponsableEnElServidor(textoEscrito)
    }, MILISEGUNDOS_AL_ESCRIBIR);
};

/* Manejar eventos tipo teclas de responsable */
function manejarTeclasEnCampoResponsable(evento) {
    const menuEstaAbierto = !menuDeResponsable.hidden;

    if(!menuEstaAbierto){
        return;
    };

    const cantidadDeUsuarios = usuariosEncontrados.length;

    if (evento.key === 'ArrowDown' && cantidadDeUsuarios > 0) {
        evento.preventDefault();

        let siguienteIndice = indiceUsuarioResaltado + 1;
        if (siguienteIndice >= cantidadDeUsuarios) {
            siguienteIndice = 0;
        };
        resaltarUsuarioDelMenu(siguienteIndice);
    };

    if (evento.key === 'ArrowUp' && cantidadDeUsuarios > 0) {
        evento.preventDefault();

        let  anteriorIndice = indiceUsuarioResaltado - 1;
        if ( anteriorIndice < 0) {
            anteriorIndice = cantidadDeUsuarios - 1;
        };
        resaltarUsuarioDelMenu(anteriorIndice);
    };

    if (evento.key === 'Enter') {
        evento.preventDefault();

        const hayUsuarioResaltado = indiceUsuarioResaltado >= 0;

        if (hayUsuarioResaltado) {
            elegirResponsable(usuariosEncontrados[indiceUsuarioResaltado]);
        };
    };

    if(evento.key === 'Escape') {
        evento.stopPropagation();
        ocultarMenuResponsable();
    };
};

/* Manejar clic del menu responsable */
function manejarClicEnMenuResponsable(evento) {
    evento.preventDefault();

    const opcionClicada = evento.target.closest('[role=\"option\"]');

    if (!opcionClicada) {
        return;
    };

    const indiceClicado = Number(opcionClicada.dataset.indice);

    elegirResponsable(usuariosEncontrados[indiceClicado]);
};

function limpiarBusquedaResponsable() {
    clearTimeout(temporizadorDeBusquedaResponsable);
    numeroDeUltimaBusqueda++;

    responsableSeleccionado = null;
    usuariosEncontrados = [];
    ocultarMenuResponsable();
};

/* ---------- BUSCADOR DE RESPONSABLE (modal de Editar tarea) ---------- */
function ocultarMenuResponsableEditar() {
    menuDeResponsableEditar.hidden = true;
    menuDeResponsableEditar.innerHTML = "";
    indiceUsuarioResaltadoEditar = -1;
 
    campoEditarResp.setAttribute("aria-expanded", "false");
    campoEditarResp.removeAttribute("aria-activedescendant");
};
 
function pintarMenuDeResponsableEditar(mensaje) {
    menuDeResponsableEditar.innerHTML = "";
    indiceUsuarioResaltadoEditar = -1;
 
    if (usuariosEncontradosEditar.length === 0) {
        const avisoSinUsuarios = document.createElement('li');
        avisoSinUsuarios.className = 'list-group-item small text-secondary';
        avisoSinUsuarios.textContent = mensaje;
        menuDeResponsableEditar.appendChild(avisoSinUsuarios);
    } else {
        usuariosEncontradosEditar.forEach(function (usuario, indice) {
            const opcionMenu = document.createElement('li');
            opcionMenu.className = 'list-group-item list-group-item-action small';
            opcionMenu.id = 'opcionResponsableEditar' + indice;
            opcionMenu.setAttribute('role', 'option');
            opcionMenu.dataset.indice = indice;
            opcionMenu.style.cursor = 'pointer';
 
            opcionMenu.textContent = usuario.nombre_completo;
            menuDeResponsableEditar.appendChild(opcionMenu);
        });
    };
 
    menuDeResponsableEditar.hidden = false;
    campoEditarResp.setAttribute('aria-expanded', "true");
};
 
function resaltarUsuarioDelMenuEditar(nuevoIndice) {
    const opcionesMenu = menuDeResponsableEditar.querySelectorAll("[role='option']");
 
    opcionesMenu.forEach(function (opcion) {
        opcion.classList.remove('active');
    });
 
    indiceUsuarioResaltadoEditar = nuevoIndice;
 
    if (nuevoIndice < 0) {
        campoEditarResp.removeAttribute('aria-activedescendant');
        return;
    };
 
    const opcionResaltada = opcionesMenu[nuevoIndice];
    opcionResaltada.classList.add('active');
    campoEditarResp.setAttribute('aria-activedescendant', opcionResaltada.id);
    opcionResaltada.scrollIntoView({ block: 'nearest' });
};
 
function elegirResponsableEditar(usuario) {
    responsableSeleccionadoEditar = usuario;
    campoEditarResp.value = usuario.nombre_completo;
    campoEditarResp.classList.remove('is-invalid');
    ocultarMenuResponsableEditar();
};
 
async function buscarResponsableEnElServidorEditar(textoBuscado) {
    numeroDeUltimaBusquedaEditar++;
    const numeroDeEstaBusqueda = numeroDeUltimaBusquedaEditar;
 
    let usuariosDeLaRespuesta = [];
    let mensajeSiNoHayUsuarios = "No se encontraron usuarios";
 
    try {
        const respuesta = await fetch('/usuarios?busqueda=' + encodeURIComponent(textoBuscado));
 
        if (!respuesta.ok) {
            throw new Error(respuesta.status);
        };
 
        usuariosDeLaRespuesta = await respuesta.json();
    } catch (error) {
        console.error(error);
        mensajeSiNoHayUsuarios = "No se pudo buscar usuarios. Intenta nuevamente.";
    };
 
    const hayUnaBusquedaNueva = numeroDeEstaBusqueda !== numeroDeUltimaBusquedaEditar;
 
    if (hayUnaBusquedaNueva) {
        return;
    };
 
    usuariosEncontradosEditar = usuariosDeLaRespuesta;
    pintarMenuDeResponsableEditar(mensajeSiNoHayUsuarios);
};
 
function manejarEscrituraEnCampoResponsableEditar() {
    responsableSeleccionadoEditar = null;
 
    clearTimeout(temporizadorDeBusquedaResponsableEditar);
 
    const textoEscrito = campoEditarResp.value.trim();
 
    if (textoEscrito === "") {
        numeroDeUltimaBusquedaEditar++;
        usuariosEncontradosEditar = [];
        ocultarMenuResponsableEditar();
        return;
    };
 
    temporizadorDeBusquedaResponsableEditar = setTimeout(function () {
        buscarResponsableEnElServidorEditar(textoEscrito);
    }, MILISEGUNDOS_AL_ESCRIBIR);
};
 
function manejarTeclasEnCampoResponsableEditar(evento) {
    const menuEstaAbierto = !menuDeResponsableEditar.hidden;
 
    if (!menuEstaAbierto) {
        return;
    };
 
    const cantidadDeUsuarios = usuariosEncontradosEditar.length;
 
    if (evento.key === 'ArrowDown' && cantidadDeUsuarios > 0) {
        evento.preventDefault();
 
        let siguienteIndice = indiceUsuarioResaltadoEditar + 1;
        if (siguienteIndice >= cantidadDeUsuarios) {
            siguienteIndice = 0;
        };
        resaltarUsuarioDelMenuEditar(siguienteIndice);
    };
 
    if (evento.key === 'ArrowUp' && cantidadDeUsuarios > 0) {
        evento.preventDefault();
 
        let anteriorIndice = indiceUsuarioResaltadoEditar - 1;
        if (anteriorIndice < 0) {
            anteriorIndice = cantidadDeUsuarios - 1;
        };
        resaltarUsuarioDelMenuEditar(anteriorIndice);
    };
 
    if (evento.key === 'Enter') {
        evento.preventDefault();
 
        const hayUsuarioResaltado = indiceUsuarioResaltadoEditar >= 0;
 
        if (hayUsuarioResaltado) {
            elegirResponsableEditar(usuariosEncontradosEditar[indiceUsuarioResaltadoEditar]);
        };
    };
 
    if (evento.key === 'Escape') {
        evento.stopPropagation();
        ocultarMenuResponsableEditar();
    };
};
 
function manejarClicEnMenuResponsableEditar(evento) {
    evento.preventDefault();
 
    const opcionClicada = evento.target.closest('[role="option"]');
 
    if (!opcionClicada) {
        return;
    };
 
    const indiceClicado = Number(opcionClicada.dataset.indice);
 
    elegirResponsableEditar(usuariosEncontradosEditar[indiceClicado]);
};
 
function limpiarBusquedaResponsableEditar() {
    clearTimeout(temporizadorDeBusquedaResponsableEditar);
    numeroDeUltimaBusquedaEditar++;
 
    responsableSeleccionadoEditar = null;
    usuariosEncontradosEditar = [];
    ocultarMenuResponsableEditar();
};
 
/* ---------- FORMULARIO DE EDITAR TAREA ---------- */
 
function actualizarContadorCaracteresEditar() {
    contadorEditarInstr.textContent = campoEditarInstr.value.length + '/500';
};
 
/* Vacía el modal de editar y olvida la tarea que se estaba editando */
function limpiarFormularioEditar() {
    formEditarTarea.reset();
    formEditarTarea.querySelectorAll('.is-invalid').forEach(function (campo) {
        campo.classList.remove('is-invalid');
    });
    errorEditarTareaForm.hidden = true;
    limpiarBusquedaResponsableEditar();
    actualizarContadorCaracteresEditar();
};
 
/* Valida los 3 campos y envía el PATCH con los cambios */
async function manejarEnvioDelFormularioDeEditarTarea(evento) {
    evento.preventDefault();
 
    const seEligioUnResponsable = responsableSeleccionadoEditar !== null;
    let valorResponsable = '';
 
    if (seEligioUnResponsable) {
        valorResponsable = String(responsableSeleccionadoEditar.usuario_id);
    };
 
    const camposDelFormulario = [
        { elemento: campoEditarTipo, valor: campoEditarTipo.value },
        { elemento: campoEditarResp, valor: valorResponsable },
        { elemento: campoEditarInstr, valor: campoEditarInstr.value.trim() }
    ];
 
    camposDelFormulario.forEach(function (campo) {
        const campoEstaVacio = campo.valor === '';
        campo.elemento.classList.toggle('is-invalid', campoEstaVacio);
    });
 
    const todosLosCamposEstanCompletos = camposDelFormulario.every(function (campo) {
        return campo.valor !== '';
    });
 
    if (!todosLosCamposEstanCompletos) {
        const textoEscritoEnResponsable = campoEditarResp.value.trim();
        const escribioUnNombreSinElegirlo = textoEscritoEnResponsable !== '' && !seEligioUnResponsable;
 
        errorEditarTareaForm.hidden = false;
        if (escribioUnNombreSinElegirlo) {
            errorEditarTareaForm.textContent = TEXTO_ERROR_RESPONSABLE_SIN_ELEGIR;
        } else {
            errorEditarTareaForm.textContent = TEXTO_ERROR_CAMPOS_OBLIGATORIOS;
        };
        return;
    };
 
    errorEditarTareaForm.hidden = true;
 
    const datosEditados = {
        tipo: campoEditarTipo.value,
        usuario_id: responsableSeleccionadoEditar.usuario_id,
        instruccion: campoEditarInstr.value.trim()
    };
 
    try {
        const respuesta = await fetch('/tareas/' + idTareaEditando, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datosEditados)
        });
 
        const resultado = await respuesta.json();
 
        if (!respuesta.ok) {
            throw new Error(resultado.mensaje);
        };
 
        /* Se actualiza la tarea en memoria con lo que confirmó el servidor */
        const tareaActualizada = tareasDelLote[indiceTareaEditando];
        tareaActualizada.tipo = resultado.tipo;
        tareaActualizada.usuario_id = resultado.usuario_id;
        tareaActualizada.responsable = resultado.responsable;
        tareaActualizada.instruccion = resultado.instruccion;
 
        pintarListaTareas();
        controlVentanaEditarTarea.hide();
    } catch (error) {
        console.error(error);
        errorEditarTareaForm.hidden = false;
        errorEditarTareaForm.textContent = error.message || 'No se pudo guardar los cambios.';
    };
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

    // Eventos para buscar responsable 
    campoResponsable.addEventListener('input',manejarEscrituraEnCampoResponsable);
    campoResponsable.addEventListener('keydown',manejarTeclasEnCampoResponsable);
    campoResponsable.addEventListener('blur',ocultarMenuResponsable);
    menuDeResponsable.addEventListener('mousedown',manejarClicEnMenuResponsable);

    // Eventos para agregar tarea
    ventanaAgregarTarea.addEventListener('show.bs.modal', preseleccionarElLoteActualFormulario);
    ventanaAgregarTarea.addEventListener('hidden.bs.modal', limpiarFormularioTarea);

    botonEliminarLote.addEventListener('click', eliminarLoteEnElServer);
    botonEliminarTarea.addEventListener('click', eliminarTareaEnElServer);

    // Eventos para el modal de editar tarea
    campoEditarInstr.addEventListener('input', actualizarContadorCaracteresEditar);
    formEditarTarea.addEventListener('input', quitaErrorCampo);
    formEditarTarea.addEventListener('change', quitaErrorCampo);
    formEditarTarea.addEventListener('submit', manejarEnvioDelFormularioDeEditarTarea);
 
    campoEditarResp.addEventListener('input', manejarEscrituraEnCampoResponsableEditar);
    campoEditarResp.addEventListener('keydown', manejarTeclasEnCampoResponsableEditar);
    campoEditarResp.addEventListener('blur', ocultarMenuResponsableEditar);
    menuDeResponsableEditar.addEventListener('mousedown', manejarClicEnMenuResponsableEditar);
    ventanaEditarTarea.addEventListener('hidden.bs.modal', limpiarFormularioEditar);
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
    const lasTareasSeCargaronBien = await cargarTareasDelLoteDesdeServidor();
    if(lasTareasSeCargaronBien) {
        pintarListaTareas();
    };
    actualizarContadorCaracteres();
    registrarEventosDeLaPagina();
};

/*--MAIN SCRIPT--*/
iniciarPaginaDetalle();

