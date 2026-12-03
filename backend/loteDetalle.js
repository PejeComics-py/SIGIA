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
const textoLoteNoDisponible = containerLoteNoDisponible.querySelector('p');
const detalleLote = document.getElementById('detalle');

/* Encabezado de lote */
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
    }

    if (fecha.getDate() - 1  === obtenerFechaHoy().getDate - 1 ) {
        return 'Ayer';
    }

    const [year, mes, dia ] = fecha.split('-');
    return `${dia}-${mes}-${year}`;
};

/* LOTE */



/*--MAIN SCRIPT--*/

