const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Database connection config
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://user:password@db:5432/bookit'
});

// Database initialization logic
const initDb = async () => {
    let retries = 5;
    while (retries > 0) {
        try {
            await pool.query('SELECT 1');
            console.log('Connected to database');
            break;
        } catch (err) {
            console.error(`Database connection failed. Retries left: ${retries - 1}`, err.message);
            retries -= 1;
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }

    if (retries === 0) {
        console.error('Could not connect to database. Exiting.');
        process.exit(1);
    }

    try {
        // Create services table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS services (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                description TEXT NOT NULL,
                duration INT NOT NULL
            )
        `);

        // Create appointments table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS appointments (
                id SERIAL PRIMARY KEY,
                client_name VARCHAR(100) NOT NULL,
                client_email VARCHAR(100) NOT NULL,
                date DATE NOT NULL,
                time TIME NOT NULL,
                status VARCHAR(20) DEFAULT 'PENDING',
                service_id INT REFERENCES services(id),
                CONSTRAINT valid_status CHECK (status IN ('PENDING', 'DONE', 'CANCELLED'))
            )
        `);

        // Seed initial services if table is empty
        const servicesCount = await pool.query('SELECT COUNT(*) FROM services');
        if (parseInt(servicesCount.rows[0].count) === 0) {
            const initialServices = [
                ['Corte de cabello', 'Corte moderno para todos los estilos', 30],
                ['Asesoría académica', 'Orientación avanzada en temas universitarios', 45],
                ['Consulta técnica', 'Soporte técnico para dispositivos electrónicos', 60],
                ['Tutoría', 'Clases particulares personalizadas', 60]
            ];
            for (const service of initialServices) {
                await pool.query('INSERT INTO services (name, description, duration) VALUES ($1, $2, $3)', service);
            }
            console.log('Initial services seeded successfully');
        }
    } catch (err) {
        console.error('Error during database initialization:', err);
    }
};

// --- API Endpoints ---

// Healthcheck
app.get('/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.status(200).json({ status: 'ok', database: 'connected' });
    } catch (err) {
        res.status(500).json({ status: 'error', database: 'disconnected', error: err.message });
    }
});

// GET /services
app.get('/services', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM services ORDER BY id');
        res.status(200).json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /appointments
app.get('/appointments', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT a.*, s.name as service_name 
            FROM appointments a 
            JOIN services s ON a.service_id = s.id 
            ORDER BY a.id DESC
        `);
        res.status(200).json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /appointments
app.post('/appointments', async (req, res) => {
    const { client_name, client_email, date, time, service_id } = req.body;

    if (!client_name || !client_email || !date || !time || !service_id) {
        return res.status(400).json({ error: 'Todos los campos son obligatorios' });
    }

    try {
        const result = await pool.query(
            'INSERT INTO appointments (client_name, client_email, date, time, service_id, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [client_name, client_email, date, time, service_id, 'PENDING']
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /appointments/:id/status
app.patch('/appointments/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!['DONE', 'CANCELLED'].includes(status)) {
        return res.status(400).json({ error: 'Estado no válido' });
    }

    try {
        // Fetch current status
        const currentRes = await pool.query('SELECT status FROM appointments WHERE id = $1', [id]);
        if (currentRes.rows.length === 0) {
            return res.status(404).json({ error: 'Cita no encontrada' });
        }

        const currentStatus = currentRes.rows[0].status;

        // Business rules:
        // - CANCELLED cannot become DONE
        if (currentStatus === 'CANCELLED' && status === 'DONE') {
            return res.status(400).json({ error: 'Una cita cancelada no puede marcarse como atendida' });
        }
        // - DONE cannot become CANCELLED
        if (currentStatus === 'DONE' && status === 'CANCELLED') {
            return res.status(400).json({ error: 'Una cita atendida no puede cancelarse' });
        }

        const result = await pool.query(
            'UPDATE appointments SET status = $1 WHERE id = $2 RETURNING *',
            [status, id]
        );
        res.status(200).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /appointments/:id
app.delete('/appointments/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM appointments WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Cita no encontrada' });
        }
        res.status(200).json({ message: 'Cita eliminada correctamente' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Start server and initialize database
app.listen(port, async () => {
    console.log(`Backend listening at http://localhost:${port}`);
    await initDb();
});
