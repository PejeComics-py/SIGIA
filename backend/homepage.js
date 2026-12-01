/*Global variables*/
const latitud = 4.8143;
const longitud = -75.6949;
const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitud}&longitude=${longitud}&current=temperature_2m,relative_humidity_2m,precipitation_probability`;
const listaLotes = document.getElementById('listaLotes');
const nombres = { todos: 'Todos', riesgo: 'Riesgos', atencion: 'Atención', optimo: 'Óptimo' };
/*Diccionario de estados para actualizarlos de los lotes*/
const ESTADOS = {
    riesgo:   { label: 'Riesgo',   icono: 'bi-exclamation-triangle' },
    optimo:   { label: 'Óptimo',   icono: 'bi-check-circle' },
    atencion: { label: 'Atención', icono: 'bi-slash-circle' }
};

/*--- FUNCTIONS ---*/
/*Función que devuelve una lista o arreglo desde un nodelist*/
function obtenerTarjetasDeLotes() {
    return [...listaLotes.querySelectorAll('.lote-card')];
};
/*Get Time*/
function obtenerHoraActual(fecha) {
    const hora = new Date(fecha).toLocaleDateString('es-CO', {
        weekday: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });
    return hora;
};

/* Ocultar tarjetas que no cumplan el filtro*/
function verificarSiHayDatos() {
    let cantidadDeTarjetasVisibles = 0;
    /* Traversar a traves del array */
    const tarjetasLista = obtenerTarjetasDeLotes();
    for (let index = 0; index < tarjetasLista.length; index++) {
        cantidadDeTarjetasVisibles += 1;
    }

    /* Show message of no results*/
    if(cantidadDeTarjetasVisibles === 0) {
        sinResultados.hidden = !(cantidadDeTarjetasVisibles === 0);
    } else {
        sinResultados.hidden = true;
    };
};

function crearTarjetaLote(lote) {
    /*Guarda la hora actual*/
    const horaActual = obtenerHoraActual(lote.fecha_actualizacion);
    /*Guarda los valores asociados al estado*/
    const estadoAtual = ESTADOS[lote.estado_lote];

    /*Crear una tarjeta temporal*/
    const tarjetaTemporal = document.createElement('a');
    tarjetaTemporal.className = `lote-card estado-${lote.estado_lote}`;
    tarjetaTemporal.dataset.estado = lote.estado_lote; 
    tarjetaTemporal.href = 'sigiaLoteDetalle.html?lote='.concat(encodeURIComponent(lote.lote_id));

    tarjetaTemporal.innerHTML = `
        <div class="lote-title"></div>
        <div class="lote-body">
            <div class="lote-next"> Siguiente tarea: Sin asginar</div>
            <div class="d-flex justify-content-between align-items-end mt-3">
                <span class="fw-bold fs-6"><i class="bi ${estadoAtual.icono} me-1"></i>${estadoAtual.label}</span>
                <span class="lote-update">Actualización: ${horaActual}</span>
            </div>
        </div>
    `
    const tituloTarjeta = tarjetaTemporal.querySelector('.lote-title');
    tituloTarjeta.textContent = lote.nombre_lote; 

    return tarjetaTemporal;
};

/*Cargar los lotes recibidos en el metodo GET*/
async function cargarLotesBaseDeDatos(){
    try {
        const respuesta = await fetch('/homepage');
        if(!respuesta.ok) {
            const resultado = await respuesta.json()
            throw new Error(resultado.mensaje);
        };
        const lotes = await respuesta.json();
        listaLotes.innerHTML = "";
        lotes.forEach(function (lote) {
            try {
                listaLotes.appendChild(crearTarjetaLote(lote));
            } catch (error) {
                console.error("No se pudo dibujar el lote: ",lote,error)
            };
        });
    } catch(error) {
        console.error(error);
    } finally {
        verificarSiHayDatos();
    }
};

/*Obtener datos desde una api para datos meteorologicos*/
async function obtenerVariables() {
    try {
        const respuesta = await fetch(url);
        if(!respuesta.ok) throw new Error("Error para solicitud del clima")
                
        // Obteniendo los datos de la respuesta en json
        const datos = await respuesta.json();

        //Obteniendo cada variable para el clima
        const temperatura = datos.current.temperature_2m;
        const humedad = datos.current.relative_humidity_2m;
        const prec = datos.current.precipitation_probability;
        document.getElementById("temp").textContent = `${temperatura}°C`;
        document.getElementById("humedad").textContent = `${humedad}%`;
        document.getElementById("prec").textContent = `${prec}%`;
    } catch (error){
        console.error("ERROR: No se pudo obtener el clima",error);
    }
}

/*--- MAIN SCRIPT ---*/
obtenerVariables();
cargarLotesBaseDeDatos();

