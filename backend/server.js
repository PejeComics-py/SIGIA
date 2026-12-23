/* Initialize packages */
const express = require("express"); // Manage web server 
const mysql = require("mysql2/promise"); // Manage database 
const bcrypt = require("bcryptjs"); // Encrypt using hash 
const cors = require("cors"); // Prevent html from blocking contact with scrypt
const nodemailer = require("nodemailer");
const crypto = require('crypto')
const database = require('./database.js');
const path = require("path");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json()); // Allow retrieval of JSON forms 
app.use(cors()); // Initilalize cors
app.use(express.static(path.join(__dirname, '../')))

/* Dictionary of entries to access database*/
const dbCredentials = {
	//localhost@root
    host: "localhost", 
	user: "root",
	password: "1111",
	database: "sigia"
};
const CLAVE_SECRETA_JWT = "1111"; 

let connect_db;

function convertirEnIdValido(textoDelId) {
    const id = Number(textoDelId);
    const esUnNumeroEntero = Number.isInteger(id);
    const mayorQueCero = id > 0;

    if (esUnNumeroEntero && mayorQueCero) {
        return id;
    }
    return null;
}

/* Return an empty string if valor is not a string */
function convertirEnTextoLimpio(valor) {
    if (typeof valor !== "string") {
        return "";
    };
    return valor.trim();
};

/* Verificar si la fecha es real con el formato aaaa-mm-dd */
function fechaValida(textofecha) {
    /* Una fecha de aaaa-mm-dd */
    if (textofecha.length !== 10) {
        return false
    };

    const fecha = new Date(textofecha + "T00:00:00Z");
    const fechaEsNumero = !Number.isNaN(fecha.getTime());

    if (!fechaEsNumero) {
        return false;
    };

    const fechaConvertidaDeVuelta = fecha.toISOString().slice(0,10);

    return fechaConvertidaDeVuelta === textofecha; 
};

/* Una horade un <input type="time> siempre lelga como HH:MM"*/
function horaValida(textoHora) {
    if (textoHora.length !== 5) {
        return false;
    };
 
    const partes = textoHora.split(':');
 
    if (partes.length !== 2 || partes[0].length !== 2 || partes[1].length !== 2) {
        return false;
    };
 
    const horas = Number(partes[0]);
    const minutos = Number(partes[1]);
 
    if (!Number.isInteger(horas) || !Number.isInteger(minutos)) {
        return false;
    };
 
    if (horas < 0 || horas > 23) {
        return false;
    };
 
    if (minutos < 0 || minutos > 59) {
        return false;
    };
 
    return true;
};

function escaparComodinesDeLike(texto) {
    let textoEscapado = texto;
 
    /* La barra invertida va primero para no duplicar las que se agregan después */
    textoEscapado = textoEscapado.replaceAll("\\", "\\\\");
    textoEscapado = textoEscapado.replaceAll("%", "\\%");
    textoEscapado = textoEscapado.replaceAll("_", "\\_");
 
    return textoEscapado;
}
/* Funcion para verificar token*/
function verificarToken(req, res, next) {
    const cabeceraAuth = req.headers.authorization;
 
    if (!cabeceraAuth || !cabeceraAuth.startsWith("Bearer ")) {
        return res.status(401).json({ mensaje: "Debes iniciar sesión." });
    };
 
    const token = cabeceraAuth.slice("Bearer ".length);
 
    try {
        const datos = jwt.verify(token, CLAVE_SECRETA_JWT);
        req.usuario_id = datos.usuario_id;
        next();
    } catch (error) {
        res.status(401).json({ mensaje: "Tu sesión expiró. Inicia sesión de nuevo." });
    };
};

async function actualizarTareasRetrasadas(conexion) {
    await conexion.execute(
        `UPDATE tarea
         SET estado_tarea = 'retrasada'
         WHERE LOWER(TRIM(estado_tarea)) NOT IN ('completada', 'retrasada')
           AND fecha_tarea < NOW()`
    );
};


/* ENDPOINT LOGEAR */
app.post("/login", async (req,res) => {
    // Get list of email and ṕassword from the http request and verify it
    const { email, password } = req.body;
 
    try {
        connect_db = await mysql.createConnection(dbCredentials);
 
        const respuesta = await connect_db.execute(
            "SELECT * FROM usuario WHERE correo = ?", [email]
        );
        const filas = respuesta[0];
 
        if (filas.length === 0) {
            return res.status(401).json({ mensaje: "Usuario o contraseña incorrectos" });
        }
 
        const usuario = filas[0];
        const contraseñaEsCorrecta = await bcrypt.compare(password, usuario.contraseña);
 
        if (!contraseñaEsCorrecta) {
            return res.status(401).json({ mensaje: "Usuario o contraseña incorrectos" });
        }
 
        /* El token lleva solo el usuario_id. Cualquiera puede LEER este dato
         * (no está cifrado, solo codificado), pero nadie puede MODIFICARLO
         * sin la clave secreta, porque la firma dejaría de coincidir. */
        const token = jwt.sign(
            { usuario_id: usuario.usuario_id },
            CLAVE_SECRETA_JWT,
            { expiresIn: "2h" }
        );
 
        res.json({
            mensaje: "¡Inicio exitoso!",
            token: token,
            usuario_id: usuario.usuario_id,
            nombres: usuario.nombres
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: "Error en el server" });
    } finally {
        if (connect_db) {
            await connect_db.end();
        }
    }
});
/*--- ENDPOINT REGISTRAR ---*/ 
app.post("/register", async (req,res) => {
    // Save data send to end point into database
    
    const {nombres, apellidos, email, password} = req.body;
    try {
        connect_db = await mysql.createConnection(dbCredentials)

        const temporal_password = await bcrypt.hash(password,10)

        const [resultado] = await connect_db.execute(
            "INSERT INTO usuario (nombres, apellidos, correo, contraseña) VALUES(?,?,?,?)",[nombres,apellidos,email,temporal_password]
        );
        if (resultado.affectedRows > 0) {
            res.json({mensaje: "¡Registro Exitoso!"});
        } 
    } catch(error){
        console.error(error)
        res.status(500).json({ mensaje: "Error en el server"});
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});
/*---ENDPOINT HOMEPAGE---*/
app.get("/homepage", async (req,res) => {
    /*When the page is load, sends information in json format*/
    try {
        connect_db = await mysql.createConnection(dbCredentials)
        const [lotes] = await connect_db.query(`SELECT
            lote_id,
            nombre_lote,
            estado_lote,
            fecha_actualizacion
            FROM lote 
            ORDER BY lote_id
        `);

        if (lotes.length === 0) {
            res.status(404).json({ mensaje: 'No hay lotes registrados en la base datos.'});
            return 
        };
        res.json(lotes);
    } catch(error) {
        console.error(error)
        res.status(500).json({ mensaje: "Error en el server"});
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});

/*--- ENDPOINT RECUPERAR CONTRASEÑA ---*/
app.post('/recuperar-password', async(req,res) => {
    const {email} = req.body;

    try {
        connect_db = await mysql.createConnection(dbCredentials)
        
        const[usuarios] = await connect_db.query('SELECT * FROM usuario WHERE correo = ?', [email]) 

        if (usuarios.length === 0) {
            res.status(404).json({ mensaje: 'No sé encontro correo.'});
            return 
        };
        
        const usuario = usuarios[0]

        /* Generar token aleatorio para enlace de recuperación */
        const token = crypto.randomBytes(32).toString('hex');

        /* Expirar luego de 15 minutos */
        const expire = new Date(Date.now() + 15 * 60 * 1000);

        /*Guardar token y expiration date en la base de datos*/
        await connect_db.query("UPDATE usuario SET reset_token = ?, reset_expires = ? WHERE usuario_id = ?", [token, expire, usuario.usuario_id]
        );


        /* Crear un Transport object con los datos del correo de SIGIA*/
        const sigia_correo = nodemailer.createTransport({
            // Can't do anything, google is ds
            service: 'Gmail',
            auth: {
                user: 'williamsgzgames@gmail.com',
                pass: 'rjmfccjibhycxqzg'
            }
        })

        const temporal_link = `http://localhost:3002/frontend/resetPassword.html?token=${token}`

        const correo = {
            from: 'williamsgzgames@gmail.com',
            to: usuario.correo,
            subject: 'Recuperación de contraseña - SIGIA',
            html: `
                <div style="font-family: Arial, sans-serif;">
                    <h2>¿Olvidaste tu contraseña?</h2>
                    <p>Hola, <strong>${usuario.nombres}</strong>. Has solicitado restablecer tu contraseña en el sistema SIGIA.</p>
                    <p>Haz clic en el siguiente botón para continuar (este enlace expira en 15 minutos):</p>
                    <div>
                        <a href="${temporal_link}">Restablecer contraseña</a>
                    </div>
                    <p>Si tú no solicitaste este cambio, puedes ignorar este mensaje de forma segura.</p>
                </div>
            `
        };

        /* Enviar el correo */
        await sigia_correo.sendMail(correo);

        res.status(200).json({ mensaje: 'Recibíras un enlace de recuperación a tu correo.'});

    } catch(error) {
        console.error(error)
        res.status(500).json({ mensaje: "Error en el server"});
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});

/*--- ENDPOINT LOTES ---*/
app.get("/lotes", async (req,res) => {
    /*When the page is load, sends information in json format*/
    try {
        connect_db = await mysql.createConnection(dbCredentials)
        const [lotes] = await connect_db.query(`SELECT
            lote_id,
            nombre_lote,
            estado_lote,
            fecha_actualizacion
            FROM lote 
            ORDER BY lote_id
        `);

        if (lotes.length === 0) {
            res.status(404).json({ mensaje: 'No hay lotes registrados en la base datos.'});
            return 
        };
        res.json(lotes);
    } catch(error) {
        console.error(error)
        res.status(500).json({ mensaje: "Error en el server"});
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});
app.post("/lotes", async (req,res)=> {
    try {
        /*Add new lote to database*/
        connect_db = await mysql.createConnection(dbCredentials);

        const {nombre,estado} = req.body;
        const nombreLote = String(nombre).trim().replace("/\s+/g", " ");

        const [resultado] = await connect_db.execute(`INSERT INTO lote(
            nombre_lote,estado_lote) VALUES (?,?) 
        `, [nombreLote,estado]);

        if (resultado.affectedRows > 0) {
            res.json({mensaje: "¡Registro de lote Exitoso!"});
        } 
    } catch (error) {
        console.log(error)
        res.status(500).json({mensaje: "No se pudo guardar el lote."});
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});

/* Get method para cada lote */
app.get("/lotes/:id", async(req,res) => {
    const idLote = convertirEnIdValido(req.params.id);

    if (idLote === null) {
        return res.status(400).json({mensaje:"Id del lote no es valido."});
    };

    try {
        connect_db = await mysql.createConnection(dbCredentials);

        const resultadoConsulta = await connect_db.execute(`
            SELECT lote_id, nombre_lote, estado_lote, fecha_actualizacion FROM lote WHERE lote_id = ?
        `, [idLote]);

        const filas = resultadoConsulta[0];

        if (filas.length === 0) {
            return res.status(404).json({ mensaje: "No se encontro el lote."});
        };

        res.json(filas[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: "Error en el server. "})
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});

app.patch("/lotes/:id", async (req,res) => {
    if (!req.body) {
        return res.status(400).json({ mensaje: "La petición no pudo traer datos."});
    };

    const idLote = convertirEnIdValido(req.params.id);
    const nuevoEstado = req.body.estado;

    const idEsValido = idLote !== null;
    const estaoEsValido = ["riesgo", "optimo", "atencion"].includes(nuevoEstado);

    if (!idEsValido || !estaoEsValido) {
        return res.status(400).json({ mensaje: "Datos de lote inválidos. "});
    };

    try {
        connect_db = await mysql.createConnection(dbCredentials);

        await connect_db.execute("UPDATE lote SET estado_lote = ? WHERE lote_id = ?", [nuevoEstado, idLote]); 

        const resultadoConsulta = await connect_db.execute(`
            SELECT lote_id, nombre_lote, estado_lote, fecha_actualizacion FROM lote WHERE lote_id = ?
        `, [idLote]);

        const filas = resultadoConsulta[0];

        if(filas.length === 0) {
            return res.status(404).json({mensaje: "No se encontró el lote."});
        };

        res.json(filas[0]);
    } catch (error){ 
        console.error(error);
        res.status(500).json({ mensaje: "No se pudo cambiar el estado del lote."});
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});

app.delete("/lotes/:id", async(req,res) => {
    const idLote = convertirEnIdValido(req.params.id)

    if (idLote === null) {
        return res.status(400).json({mensaje:"Id del lote no es válido"});
    };

    try {
        connect_db = await mysql.createConnection(dbCredentials);

        const consulta = await connect_db.execute(`DELETE FROM lote WHERE lote_id = ?`, [idLote]);

        const resultado = consulta[0];

        if(resultado.affectedRows === 0) {
            return res.status(404).json({mensaje: "No se encontró el lote."});
        };

        res.json({ mensaje: "Lote eliminado."});
    } catch (error){ 
        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                mensaje: "No se puede eliminar un lote que tiene tareas asociadas."
            });
        };
        console.error(error);
        res.status(500).json({ mensaje: "No se pudo eliminar el lote."});
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});

/* ENDPOINT PARA USUARIOS */
app.get("/usuarios", async (req,res) => {
    /* Devuelve maximo 8 usuarios cuyo nobmre completo contenga el texto ingresado */
    const textoBuscado = convertirEnTextoLimpio(req.query.busqueda);

    if(textoBuscado === "") {
        return res.json([]);
    };
    /* Retornar res 400 si el texto ingresado es mayor de 50 caracteres */
    if(textoBuscado.length > 50) {
        return res.status(400).json({ mensaje: "El texto de búsqueda es demasiado largo."});
    };

    const patronDeBusqueda = "%" + escaparComodinesDeLike(textoBuscado) + "%";

    try {
        connect_db = await mysql.createConnection(dbCredentials);

        const consulta = await connect_db.execute(`SELECT usuario_id, CONCAT(nombres, \' \', apellidos) AS nombre_completo FROM usuario WHERE CONCAT(nombres, \' \', apellidos) LIKE ? ORDER BY nombres,apellidos LIMIT 8`, [patronDeBusqueda]);

        const usuarios = consulta[0];
        
        res.json(usuarios);
    } catch (error){ 
        console.error(error);
        res.status(500).json({ mensaje: "No se pudo cargar los usuarios."});
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});

/* ENDPOINT PARA TAREAS */
app.post('/lotes/:id/tareas', async (req,res) => {
    /* Constantes que se utilizan para guardar la tarea */
    const ESTADO_INICIAL_DE_TAREA = "progreso";
    const TIPOS_DE_TAREA_VALIDOS = ["Preparar terreno", "Sembrar", "Regar", "Fertilizar", "Podar", "Cosechar"];
 
    if (!req.body) {
        return res.status(400).json({ mensaje: "La petición no trae datos."});
    };
 
    const idLote = convertirEnIdValido(req.params.id);
 
    if (idLote === null) {
        return res.status(400).json({mensaje:"Id del lote no es válido"});
    };
    /* Convertirmos en texto limpio si existe una variable que no sea un a string  */
    const tipoDeTarea = convertirEnTextoLimpio(req.body.tipo);
    const idResponsable = convertirEnIdValido(req.body.usuario_id);
    const fechaDeLaTarea = convertirEnTextoLimpio(req.body.fecha);
    const horaDeLaTarea = convertirEnTextoLimpio(req.body.hora);
    const instruccion = convertirEnTextoLimpio(req.body.instruccion);
 
    const tipoEsValido = TIPOS_DE_TAREA_VALIDOS.includes(tipoDeTarea);
    const responsableEsValido = idResponsable !== null;
    const esFechasValida = fechaValida(fechaDeLaTarea);
    const esHoraValida = horaValida(horaDeLaTarea);
    const instruccionEsValida = instruccion !== "" && instruccion.length <= 500;
 
    if (!tipoEsValido || !responsableEsValido || !esFechasValida || !esHoraValida || !instruccionEsValida) {
        return res.status(400).json({ mensaje: "Datos de tarea inválidos."});
    };
 
    /* La columna fecha_tarea ahora es DATETIME: se guarda la fecha y la hora juntas,
     * como "2026-12-15 09:30:00" */
    const fechaYHoraDeLaTarea = fechaDeLaTarea + ' ' + horaDeLaTarea + ':00';
 
    try {
        connect_db = await mysql.createConnection(dbCredentials);
        
        actualizarTareasRetrasadas(connect_db);
 
        const respuestaDelUsuario = await connect_db.execute("SELECT CONCAT(nombres, ' ', apellidos) AS nombre_completo FROM usuario WHERE usuario_id = ?", [idResponsable])
 
        const filasDelUsuario = respuestaDelUsuario[0];
 
        if(filasDelUsuario.length === 0) {
            return res.status(400).json({mensaje: "El usuario no existe"});
        };
 
        const nombreDelResponsable = filasDelUsuario[0].nombre_completo;
 
        const respuestaDelInsert = await connect_db.execute("INSERT INTO tarea(tipo_tarea, instruccion, usuario_id, fecha_tarea, estado_tarea, lote_id) VALUES (?,?,?,?,?,?)", [tipoDeTarea, instruccion, idResponsable, fechaYHoraDeLaTarea, ESTADO_INICIAL_DE_TAREA, idLote]);
 
        const resultado = respuestaDelInsert[0];
 
        res.status(201).json({
            tarea_id: resultado.insertId,
            tipo: tipoDeTarea,
            usuario_id: idResponsable,
            responsable: nombreDelResponsable,
            fecha: fechaDeLaTarea,
            hora: horaDeLaTarea,
            instruccion: instruccion,
            estado: ESTADO_INICIAL_DE_TAREA,
        });
 
    } catch (error){
        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(404).json({ mensaje: "No se encontró el lote." });
        };
 
        console.error(error);
        res.status(500).json({ mensaje: "No se pudo guardar la tarea."});
    } finally {
        if (connect_db) {
            await connect_db.end();
        };
    };

});

app.get("/lotes/:id/tareas", async (req,res) => {
    const idLote = convertirEnIdValido(req.params.id);

    if (idLote === null) {
        return res.status(400).json({ mensaje: "El id del lote no es valido."})
    };

    try {
        connect_db = await mysql.createConnection(dbCredentials);

        const respuestaDeLaBaseDeDatos = await connect_db.execute(`
            SELECT t.tarea_id, 
            t.tipo_tarea AS tipo, 
            t.instruccion,
            DATE_FORMAT(t.fecha_tarea, \'%Y-%m-%d\') AS fecha,
            DATE_FORMAT(t.fecha_tarea, \'%H:%i\') AS hora,
            CASE 
               WHEN LOWER(TRIM(t.estado_tarea)) <> 'completada' AND t.fecha_tarea < NOW()
                    THEN 'retrasada'
                ELSE LOWER(TRIM(t.estado_tarea)) 
            END AS estado,
            t.usuario_id,
            CONCAT(u.nombres, \' \', u.apellidos) AS responsable
            FROM tarea t LEFT JOIN usuario u ON u.usuario_id = t.usuario_id WHERE t.lote_id = ? ORDER BY t.fecha_tarea, t.tarea_id`, [idLote]);

        const tareas = respuestaDeLaBaseDeDatos[0];

        res.json(tareas);
    } catch (error){
        console.log(error)
        res.status(500).json({ mensaje: "No se pudieron cargar las tareas."})
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});

app.delete("/tareas/:id", async (req,res) => {
    const idTarea = convertirEnIdValido(req.params.id);

    if (idTarea === null) {
        return res.status(400).json({ mensaje: "Id de tarea no es valido."});
    };

    try {
        connect_db = await mysql.createConnection(dbCredentials);

        const consulta = await connect_db.execute("DELETE FROM tarea WHERE tarea_id = ?", [idTarea]);

        const resultado = consulta[0];

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: "No se encontró la tarea."});
        };

        res.json({ mensaje: "Tarea eliminada."});
    } catch (error){
        console.error(error);
        res.status(500).json({ mensaje: "No se pudo eliminar la tarea."});
    } finally {
        if (connect_db){
            await connect_db.end();
        };
    };
});

app.patch("/tareas/:id", async (req, res) => {
    const TIPOS_DE_TAREA_VALIDOS = ["Preparar terreno", "Sembrar", "Regar", "Fertilizar", "Podar", "Cosechar"];
 
    if (!req.body) {
        return res.status(400).json({ mensaje: "La petición no trae datos." });
    };
 
    const idTarea = convertirEnIdValido(req.params.id);
    const tipoDeTarea = convertirEnTextoLimpio(req.body.tipo);
    const idResponsable = convertirEnIdValido(req.body.usuario_id);
    const instruccion = convertirEnTextoLimpio(req.body.instruccion);
 
    const idEsValido = idTarea !== null;
    const tipoEsValido = TIPOS_DE_TAREA_VALIDOS.includes(tipoDeTarea);
    const responsableEsValido = idResponsable !== null;
    const instruccionEsValida = instruccion !== "" && instruccion.length <= 500;
 
    if (!idEsValido || !tipoEsValido || !responsableEsValido || !instruccionEsValida) {
        return res.status(400).json({ mensaje: "Datos de tarea inválidos." });
    };
 
    try {
        connect_db = await mysql.createConnection(dbCredentials);
 
        const respuestaDelUsuario = await connect_db.execute(
            "SELECT CONCAT(nombres, ' ', apellidos) AS nombre_completo FROM usuario WHERE usuario_id = ?",
            [idResponsable]
        );
        const filasDelUsuario = respuestaDelUsuario[0];
 
        if (filasDelUsuario.length === 0) {
            return res.status(400).json({ mensaje: "El usuario no existe" });
        };
 
        const nombreDelResponsable = filasDelUsuario[0].nombre_completo;
 
        const respuestaDelUpdate = await connect_db.execute(
            "UPDATE tarea SET tipo_tarea = ?, usuario_id = ?, instruccion = ? WHERE tarea_id = ?",
            [tipoDeTarea, idResponsable, instruccion, idTarea]
        );
        const resultado = respuestaDelUpdate[0];
 
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: "No se encontró la tarea." });
        };
 
        res.json({
            tarea_id: idTarea,
            tipo: tipoDeTarea,
            usuario_id: idResponsable,
            responsable: nombreDelResponsable,
            instruccion: instruccion
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: "No se pudo guardar los cambios." });
    } finally {
        if (connect_db) {
            await connect_db.end();
        };
    };
});

app.get("/tareas", verificarToken, async (req, res) => {
    try {
        connect_db = await mysql.createConnection(dbCredentials);

        actualizarTareasRetrasadas(connect_db);
 
        const respuestaDeLaBase = await connect_db.execute(
           "SELECT t.tarea_id, t.tipo_tarea AS tipo, t.instruccion, " +
            "       DATE_FORMAT(t.fecha_tarea, '%Y-%m-%d') AS fecha, " +
            "       DATE_FORMAT(t.fecha_tarea, '%H:%i') AS hora, " +
            "       LOWER(TRIM(t.estado_tarea)) AS estado, " +
            "       t.lote_id, l.nombre_lote, " +
            "       CASE " +
            "           WHEN LOWER(TRIM(t.estado_tarea)) <> 'completada' AND t.fecha_tarea < NOW() " +
            "               THEN 'retrasada' " +
            "           ELSE LOWER(TRIM(t.estado_tarea)) " +
            "       END AS estado_visual " +
            "FROM tarea t " +
            "LEFT JOIN lote l ON l.lote_id = t.lote_id " +
            "WHERE t.usuario_id = ? " +
            "ORDER BY t.fecha_tarea",
            [req.usuario_id]
        );
        const tareas = respuestaDeLaBase[0];
 
        res.json(tareas);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: "No se pudieron cargar las tareas." });
    } finally {
        if (connect_db) {
            await connect_db.end();
        }
    }
});

(async () => {
    await database.verificarBaseDeDatos();
    app.listen(3000, async () => {
        console.log("Servidor escuchando en http://localhost:3000");
    });
})();
