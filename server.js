const { AUTH_USER, AUTH_PASS } = process.env;
const variablesFaltantes = ['AUTH_USER', 'AUTH_PASS'].filter(nombre => !process.env[nombre]?.trim());
if (variablesFaltantes.length > 0) {
    console.error('Configura las variables de entorno requeridas: ' + variablesFaltantes.join(', '));
    process.exit(1);
}

const express = require('express');
const cors = require('cors');
const basicAuth = require('express-basic-auth');
const { ErrorProcesamiento, procesarDesdeEnlaceWeb } = require('./procesador');

const app = express();
app.use(cors());
app.use(express.json());

app.use(basicAuth({
    users: { [AUTH_USER]: AUTH_PASS },
    challenge: true, // Fuerza al navegador a mostrar la ventana de login nativa
    unauthorizedResponse: 'Acceso denegado. Credenciales incorrectas o ausentes.'
}));

// 2. RUTAS PROTEGIDAS
// Al estar debajo de basicAuth, nadie puede ver la web ni usar la API sin login
app.use(express.static('public'));

app.post('/api/procesar', async (req, res) => {
    const { url } = req.body ?? {};
    
    if (!url) {
        return res.status(400).json({ error: 'URL requerida' });
    }

    try {
        const imagenBuffer = await procesarDesdeEnlaceWeb(url);
        
        res.set('Content-Type', 'image/jpeg');
        res.set('Content-Disposition', 'attachment; filename="imagen_limpia.jpg"');
        res.send(imagenBuffer);
        
    } catch (error) {
        if (error instanceof ErrorProcesamiento) {
            console.warn('Error en el pipeline:', error.status, error.message);
            return res.status(error.status).json({ error: error.message });
        }
        console.error('Error en el pipeline:', error.message);
        return res.status(500).json({ error: 'No se pudo aplicar la edición a la imagen.' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor montado en http://localhost:${PORT}`);
});
