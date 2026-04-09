import React, { useState, useEffect } from 'react';
import * as api from './api';
import './App.css';

function App() {
  const [services, setServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [formData, setFormData] = useState({
    client_name: '',
    client_email: '',
    date: '',
    time: '',
    service_id: ''
  });
  const [message, setMessage] = useState({ text: '', type: '' });
  const [backendStatus, setBackendStatus] = useState('Checking...');

  useEffect(() => {
    fetchInitialData();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchInitialData = async () => {
    try {
      const [servicesRes, appointmentsRes] = await Promise.all([
        api.getServices(),
        api.getAppointments()
      ]);
      setServices(servicesRes.data);
      setAppointments(appointmentsRes.data);
      checkHealth();
    } catch (err) {
      console.error('Error fetching data:', err);
      showMessage('Error al conectar con el servidor', 'error');
    }
  };

  const checkHealth = async () => {
    try {
      await api.checkHealth();
      setBackendStatus('En línea');
    } catch (err) {
      setBackendStatus('Desconectado');
    }
  };

  const showMessage = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.client_name || !formData.client_email || !formData.date || !formData.time || !formData.service_id) {
      return showMessage('Por favor completa todos los campos', 'error');
    }

    try {
      await api.createAppointment(formData);
      showMessage('Cita registrada correctamente', 'success');
      setFormData({ client_name: '', client_email: '', date: '', time: '', service_id: '' });
      const res = await api.getAppointments();
      setAppointments(res.data);
    } catch (err) {
      showMessage('Error al registrar la cita', 'error');
    }
  };

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      await api.updateAppointmentStatus(id, newStatus);
      const res = await api.getAppointments();
      setAppointments(res.data);
      showMessage('Estado actualizado', 'success');
    } catch (err) {
      showMessage(err.response?.data?.error || 'Error al actualizar estado', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar esta cita?')) return;
    try {
      await api.deleteAppointment(id);
      const res = await api.getAppointments();
      setAppointments(res.data);
      showMessage('Cita eliminada', 'success');
    } catch (err) {
      showMessage('Error al eliminar cita', 'error');
    }
  };

  const filteredAppointments = appointments.filter(app => 
    filter === 'ALL' ? true : app.status === filter
  );

  return (
    <div className="container">
      <header>
        <div className="logo-container">
          <svg viewBox="0 0 24 24" width="48" height="48" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="logo-icon">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
          <h1>BookIt</h1>
        </div>
        <p className="status">
          <span className={`dot ${backendStatus === 'En línea' ? 'online' : 'offline'}`}></span>
          Servidor: <strong>{backendStatus}</strong>
        </p>
      </header>

      {message.text && (
        <div className={`alert ${message.type}`}>
          {message.text}
        </div>
      )}

      <main>
        <section className="booking-section">
          <h2>Nueva Cita</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Cliente</label>
                <input type="text" name="client_name" value={formData.client_name} onChange={handleChange} placeholder="Nombre completo" required />
              </div>
              <div className="form-group">
                <label>Correo Electrónico</label>
                <input type="email" name="client_email" value={formData.client_email} onChange={handleChange} placeholder="ejemplo@correo.com" required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Fecha</label>
                <input type="date" name="date" value={formData.date} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Hora</label>
                <input type="time" name="time" value={formData.time} onChange={handleChange} required />
              </div>
            </div>
            <div className="form-group">
              <label>Servicio</label>
              <select name="service_id" value={formData.service_id} onChange={handleChange} required>
                <option value="">Selecciona un servicio</option>
                {services.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.duration} min)</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn-primary">Confirmar Reserva</button>
          </form>
        </section>

        <section className="list-section">
          <div className="list-header">
            <h2>Citas Registradas</h2>
            <div className="filters">
              <button className={filter === 'ALL' ? 'active' : ''} onClick={() => setFilter('ALL')}>Todas</button>
              <button className={filter === 'PENDING' ? 'active' : ''} onClick={() => setFilter('PENDING')}>Pendientes</button>
              <button className={filter === 'DONE' ? 'active' : ''} onClick={() => setFilter('DONE')}>Atendidas</button>
              <button className={filter === 'CANCELLED' ? 'active' : ''} onClick={() => setFilter('CANCELLED')}>Canceladas</button>
            </div>
          </div>

          <div className="appointments-grid">
            {filteredAppointments.length === 0 ? (
              <p className="no-data">No hay citas registradas</p>
            ) : (
              filteredAppointments.map(app => (
                <div key={app.id} className={`card ${app.status.toLowerCase()}`}>
                  <div className="card-header">
                    <h3>{app.client_name}</h3>
                    <span className={`badge ${app.status.toLowerCase()}`}>{app.status}</span>
                  </div>
                  <div className="card-body">
                    <p><span>Servicio</span> <strong>{app.service_name}</strong></p>
                    <p><span>Correo</span> <strong>{app.client_email}</strong></p>
                    <p><span>Fecha</span> <strong>{new Date(app.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</strong></p>
                    <p><span>Hora</span> <strong>{app.time.substring(0, 5)}</strong></p>
                  </div>
                  <div className="card-footer">
                    {app.status === 'PENDING' && (
                      <>
                        <button className="btn-done" onClick={() => handleStatusUpdate(app.id, 'DONE')}>Atender</button>
                        <button className="btn-cancel" onClick={() => handleStatusUpdate(app.id, 'CANCELLED')}>Cancelar</button>
                      </>
                    )}
                    {(app.status === 'DONE' || app.status === 'CANCELLED') && (
                      <span className="status-fixed">Cita Finalizada</span>
                    )}
                    <button className="btn-delete" onClick={() => handleDelete(app.id)}>Eliminar</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
