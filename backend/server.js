/* Initialize packages */
const express = require("express"); // Manage web server 
const mysql = require("mysql2/promise"); // Manage database 
const bcrypt = require("bcryptjs"); // Encrypt using hash 
const cors = require("cors"); // Prevent html from blocking contact with scrypt
const nodemailer = require("nodemailer");
const crypto = require('crypto')
const database = require('./database.js');
const path = require("path");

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

/* ENDPOINT LOGEAR */
app.post("/login", async (req,res) => {
    // Get list of email and ṕassword from the http request and verify it
	
    const {email, password} = req.body;
	try {
        connect_db = await mysql.createConnection(dbCredentials)
		const [filas] = await connect_db.execute(
			"SELECT * FROM usuario WHERE correo = ?", [email]
		);

		if(filas.length === 0) {
			return res.status(401).json({ mensaje: "Usuario o contraseña incorrectos"});
		}

		const usuario = filas[0];
   
		const validar = await bcrypt.compare(password, usuario.contraseña);

		if (validar) {
			res.json({ mensaje: "¡Inicio exitoso!"});
		} else {
			res.status(401).json({ mensaje: "Usuario o contraseña incorrectos"});
		} 
	} catch (error){
		console.error(error);
		res.status(500).json({ mensaje: "Error en el server"});
	} finally {  
        if (connect_db){
            await connect_db.end();
        };
    };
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

        await connect_db.execute("UPDATE lote SET estado_lote = ? WHERE lote_id = ?", [nuevoEstado, idLote]); 

        const consulta = await connect_db.execute(`DELETE FROM lote WHERE lote_id = ?`, [idLote]);

        const resultado = consulta[0];

        if(filas.affectedRows === 0) {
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

app.post('/lotes/:id/tareas', async (req,res) => {
    const loteId = convertirEnIdValido(req.params.id);
    const { tipo, cuando, estado, responsable, instruccion, fecha } = req.body 

    if (idLote === null) {
        return res.status(400).json({mensaje:"Id del lote no es válido"});
    };

    const estadosValidos = ['pendiente','completada', 'progreso','retrasada'];
});

(async () => {
    await database.verificarBaseDeDatos();
    app.listen(3000, async () => {
        console.log("Servidor escuchando en http://localhost:3000");
    });
})();
