import React, { useState, useEffect } from 'react';
import { Send, Link as LinkIcon, CheckCircle, ShieldAlert, Globe, Server, Wallet, RefreshCw, Terminal, CloudLightning } from 'lucide-react';

export default function App() {
  // --- CONFIGURACIÓN ---
  const API_KEY = "A*oD(trY@xnol@N7Q)gx";
  const SERVICE_ID = "8623";
  // URL base real del panel
  const REAL_API_URL = "https://www.smmraja.com/api/v3";
  
  // --- ESTADOS ---
  const [link, setLink] = useState('');
  const [quantity, setQuantity] = useState(10);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null); 
  const [responseMsg, setResponseMsg] = useState('');
  const [logs, setLogs] = useState([]);

  const [balance, setBalance] = useState(null);
  const [currency, setCurrency] = useState('USD');
  
  // Tipos de conexión: 'direct' (PC), 'server' (Render/Netlify), 'proxy' (Test)
  const [connectionType, setConnectionType] = useState('direct'); 

  // Detectar entorno automáticamente
  useEffect(() => {
    const hostname = window.location.hostname;
    // Si estamos en Render, Netlify o cualquier dominio web real
    if (hostname.includes('onrender.com') || hostname.includes('netlify.app')) {
      setConnectionType('server');
      addLog(`Entorno detectado: ${hostname}. Activando Modo Servidor.`, "success");
    }
  }, []);

  const addLog = (msg, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${msg}`, ...prev]);
  };

  // --- API CALLER ---
  const callSmmApi = async (paramsObj) => {
    const params = new URLSearchParams();
    params.append('key', API_KEY);
    Object.keys(paramsObj).forEach(key => params.append(key, paramsObj[key]));

    let targetUrl = REAL_API_URL;

    // --- SELECCIÓN DE RUTA ---
    if (connectionType === 'proxy') {
      targetUrl = `https://thingproxy.freeboard.io/fetch/${REAL_API_URL}`;
    } 
    else if (connectionType === 'server') {
      // Esta ruta '/api-proxy' será manejada por nuestro servidor server.js
      targetUrl = "/api-proxy"; 
    }

    addLog(`Enviando a: ${connectionType.toUpperCase()} (${targetUrl})`);

    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/x-www-form-urlencoded' 
        },
        body: params,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const rawText = await response.text();
      
      try {
        const json = JSON.parse(rawText);
        return json;
      } catch (e) {
        if (rawText.includes("Cloudflare") || rawText.includes("Access denied")) {
          throw new Error("Bloqueo de seguridad del Panel (Cloudflare).");
        }
        if (connectionType === 'server' && rawText.includes("<!doctype html>")) {
             throw new Error("El servidor proxy no está respondiendo. Verifica que server.js esté corriendo.");
        }
        throw new Error("Respuesta no válida del servidor.");
      }
    } catch (error) {
      if (error.message.includes("Failed to fetch") && connectionType === 'direct') {
        throw new Error("BLOQUEO CORS: Instala la extensión 'Allow CORS' en tu navegador.");
      }
      throw error;
    }
  };

  // --- ACCIONES ---
  const fetchBalance = async () => {
    setLoading(true);
    setStatus(null);
    setLogs([]); 
    addLog("Consultando saldo...");
    
    try {
      const data = await callSmmApi({ action: 'balance' });
      
      if (data.balance) {
        setBalance(data.balance);
        setCurrency(data.currency || 'USD');
        setStatus('success');
        setResponseMsg('Conectado correctamente.');
        addLog(`Saldo: ${data.balance} ${data.currency}`, "success");
      } else if (data.error) {
        setStatus('error');
        setResponseMsg(data.error);
        addLog(`Error API: ${data.error}`, "error");
      }
    } catch (error) {
      setStatus('error');
      setResponseMsg(error.message);
      addLog(`Error: ${error.message}`, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    setLogs([]);
    addLog("Enviando orden...");

    if (quantity > 50) return addLog("Error: Cantidad excede 50", "error");

    setLoading(true);

    try {
      const data = await callSmmApi({
        action: 'add',
        service: SERVICE_ID,
        link: link,
        quantity: quantity
      });

      if (data.order) {
        setStatus('success');
        setResponseMsg(`Orden Enviada: ID ${data.order}`);
        addLog(`ÉXITO - Orden ID: ${data.order}`, "success");
        setLink(''); 
        fetchBalance();
      } else if (data.error) {
        setStatus('error');
        setResponseMsg(data.error);
        addLog(`Rechazado por panel: ${data.error}`, "error");
      }
    } catch (error) {
      setStatus('error');
      setResponseMsg(error.message);
      addLog(`Fallo crítico: ${error.message}`, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col items-center justify-center p-4 font-sans selection:bg-red-500 selection:text-white">
      
      <div className="max-w-md w-full bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden relative mb-4">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 via-orange-500 to-red-600"></div>
        
        {/* Header */}
        <div className="bg-gray-800/30 p-5 border-b border-gray-800 flex justify-between items-center">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-700 rounded-full flex items-center justify-center shadow-lg shadow-red-900/40">
                    <span className="text-xl" role="img" aria-label="Angry">😡</span>
                </div>
                <div>
                    <h1 className="text-lg font-bold text-white leading-none">Angry Sender</h1>
                    <span className="text-[10px] text-gray-500 font-mono">ID: {SERVICE_ID}</span>
                </div>
            </div>
            <div className="text-right">
                <div className="text-[10px] text-gray-400 uppercase tracking-wider">Saldo</div>
                <div className="font-mono font-bold text-green-400">
                    {balance !== null ? `${balance} ${currency}` : '---'}
                </div>
            </div>
        </div>

        {/* Selector de Conexión */}
        <div className="bg-gray-950/50 p-2 border-b border-gray-800 grid grid-cols-3 gap-1">
            <button onClick={() => setConnectionType('direct')}
              className={`py-2 rounded text-[9px] font-bold uppercase flex flex-col items-center gap-1 ${connectionType === 'direct' ? 'bg-red-600 text-white' : 'text-gray-500'}`}>
              <Globe size={12} /> Directo (PC)
            </button>
            <button onClick={() => setConnectionType('server')}
              className={`py-2 rounded text-[9px] font-bold uppercase flex flex-col items-center gap-1 ${connectionType === 'server' ? 'bg-indigo-600 text-white' : 'text-gray-500'}`}>
              <CloudLightning size={12} /> Render (Web)
            </button>
            <button onClick={() => setConnectionType('proxy')}
              className={`py-2 rounded text-[9px] font-bold uppercase flex flex-col items-center gap-1 ${connectionType === 'proxy' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}>
              <Server size={12} /> Proxy (Test)
            </button>
        </div>

        {/* Formulario */}
        <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-400 flex items-center gap-1.5 uppercase">
                <LinkIcon size={12} /> Enlace
              </label>
              <input
                type="url"
                placeholder="https://facebook.com/posts/..."
                value={link}
                onChange={(e) => setLink(e.target.value)}
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:border-red-500 focus:outline-none placeholder-gray-700"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium text-gray-400">
                <span>Cantidad</span>
                <span className={quantity === 50 ? "text-red-500 font-bold" : "text-white"}>{quantity}</span>
              </div>
              <input
                type="range" min="1" max="50" step="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-red-500"
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
                <button
                    type="button"
                    onClick={fetchBalance}
                    disabled={loading}
                    className="col-span-1 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl flex items-center justify-center transition-colors"
                >
                    <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                </button>
                <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className={`col-span-3 py-3.5 rounded-xl font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all
                        ${loading 
                        ? 'bg-gray-700 text-gray-400' 
                        : 'bg-gradient-to-r from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 text-white'
                        }`}
                >
                    {loading ? "Enviando..." : <><Send size={16} /> ENVIAR</>}
                </button>
            </div>

            {/* Mensajes de estado */}
            {status && (
              <div className={`p-3 rounded-lg flex items-start gap-2 text-xs border ${status === 'success' ? 'bg-green-900/20 border-green-800 text-green-400' : 'bg-red-900/20 border-red-800 text-red-400'}`}>
                {status === 'success' ? <CheckCircle size={14} className="mt-0.5" /> : <ShieldAlert size={14} className="mt-0.5" />}
                <div>{responseMsg}</div>
              </div>
            )}
        </div>
      </div>

      {/* Consola */}
      <div className="max-w-md w-full bg-black/80 font-mono text-[10px] p-4 rounded-xl border border-gray-800 h-32 overflow-y-auto">
        <div className="flex items-center gap-2 text-gray-400 mb-2 border-b border-gray-800 pb-1">
            <Terminal size={10} /> <span className="uppercase font-bold">Logs del Sistema</span>
        </div>
        {logs.map((log, i) => (
            <div key={i} className={`mb-1 ${log.includes("Error") || log.includes("Fallo") ? "text-red-400" : log.includes("ÉXITO") || log.includes("Saldo") ? "text-green-400" : "text-gray-400"}`}>
                {log}
            </div>
        ))}
      </div>
    </div>
  );
}