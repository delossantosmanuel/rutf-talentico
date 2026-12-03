"use client";
import React, { useEffect, useState } from "react";
import { Gift, Rocket, CheckCircle2, Clock, X, Sparkles, Globe, DollarSign, Upload, AlertCircle } from "lucide-react";
export const PAISES_ISO_CATALOGO = [
  { code: "KP", name: "Corea del Norte", flag: "🇰🇵" },
  { code: "IR", name: "Irán", flag: "🇮🇷" },
  { code: "SY", name: "Siria", flag: "🇸🇾" },
  { code: "RU", name: "Rusia", flag: "🇷🇺" },
  { code: "BY", name: "Bielorrusia", flag: "🇧🇾" },
  { code: "AF", name: "Afganistán", flag: "🇦🇫" },
  { code: "VE", name: "Venezuela", flag: "🇻🇪" },
  { code: "CU", name: "Cuba", flag: "🇨🇺" },
  { code: "UA", name: "Ucrania", flag: "🇺🇦" },
  { code: "MM", name: "Myanmar", flag: "🇲🇲" },
  { code: "SD", name: "Sudán", flag: "🇸🇩" },
  { code: "SO", name: "Somalia", flag: "🇸🇴" },
  { code: "YE", name: "Yemen", flag: "🇾🇪" },
  { code: "IQ", name: "Irak", flag: "🇮🇶" },
  { code: "LY", name: "Libia", flag: "🇱🇾" },
  { code: "NI", name: "Nicaragua", flag: "🇳🇮" },
  { code: "HT", name: "Haití", flag: "🇭🇹" },
];
const DEFAULT_CFG = { bonoRapido: 2, bonoCompleto: 10, restringidos: [] as string[] };
export function useConfigBonos(supabase: any) {
  const [cfg, setCfg] = useState(DEFAULT_CFG);
  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      try { const local = localStorage.getItem("rutf_cfg_bonos"); if (local && activo) setCfg({ ...DEFAULT_CFG, ...JSON.parse(local) }); } catch {}
      try {
        const { data } = await supabase.from("notificaciones").select("*").eq("destinatario_username", "rutf_config_bonos").order("creado_en", { ascending: false }).limit(1);
        if (data?.[0]?.mensaje && activo) {
          const parsed = { ...DEFAULT_CFG, ...JSON.parse(data[0].mensaje) };
          setCfg(parsed);
          localStorage.setItem("rutf_cfg_bonos", JSON.stringify(parsed));
        }
      } catch {}
    };
    cargar();
    window.addEventListener("rutf-bonos-updated", cargar);
    return () => { activo = false; window.removeEventListener("rutf-bonos-updated", cargar); };
  }, [supabase]);
  return cfg;
}export function BloqueBonificacionesUsuario({ supabase, usuario, vistasCalificadas, cumpleRequisitos, esAdminOficial }: any) {
  const cfg = useConfigBonos(supabase);
  const [modalTipo, setModalTipo] = useState<"rapido" | "completo" | null>(null);
  const [nombreTitular, setNombreTitular] = useState("");
  const [correoPaypal, setCorreoPaypal] = useState("");
  const [pais, setPais] = useState("DO");
  const [aceptoTerminos, setAceptoTerminos] = useState(false);
  const [archivoVerificacion, setArchivoVerificacion] = useState<File | null>(null);
  const [estadoRapido, setEstadoRapido] = useState<"disponible" | "revision" | "pagado">("disponible");
  const [enviando, setEnviando] = useState(false);
  const [errorForm, setErrorForm] = useState("");
  const [celebracion, setCelebracion] = useState(false);
  const uName = String(usuario?.username || "").replace(/^@/, "").trim();
  const paisBloqueado = cfg.restringidos.includes(pais.toUpperCase());
  const puedeReclamarRapido = !esAdminOficial && Number(vistasCalificadas || 0) >= 1000 && !paisBloqueado;
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correoPaypal.trim());  useEffect(() => {
    if (!esAdminOficial || Number(vistasCalificadas || 0) < 1000) return;
    const key = `rutf_meta1000_admin_${uName}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    try { supabase.from("notificaciones").insert({ destinatario_username: uName, actor_username: "RUTF Talentico", tipo: "monetizacion", mensaje: `🎉 ¡Felicidades @${uName}! Alcanzaste 1,000 vistas calificadas (+16s) y desbloqueaste tu Bono Rápido de $${Number(cfg.bonoRapido).toFixed(2)} USD. Entra a Monetización para reclamarlo.`, leida: false }); } catch {}
  }, [esAdminOficial, vistasCalificadas, cfg.bonoRapido, supabase, uName]);
  useEffect(() => {
    if (!uName) return;
    const cargarEstado = async () => {
      try {
        const { data } = await supabase.from("solicitudes_monetizacion").select("*").ilike("username", uName);
        const bonoSol = (data || []).find((x: any) => String(x.notas || x.paypal_email || "").includes("BONO_RAPIDO"));
        if (bonoSol) { const st = String(bonoSol.estado || "").toLowerCase(); setEstadoRapido(st.includes("aprob") || st.includes("pagad") ? "pagado" : "revision"); }
      } catch {}
    };
    cargarEstado();
    const canal = supabase.channel(`bonos-estado-${uName}`).on("postgres_changes", { event: "*", schema: "public", table: "solicitudes_monetizacion" }, cargarEstado).subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [uName, esAdminOficial, supabase]);  const enviarSolicitudBono = async () => {
    setErrorForm("");
    if (!nombreTitular.trim() || nombreTitular.trim().length < 3) { setErrorForm("Escribe el nombre y apellido completo del titular de la cuenta PayPal."); return; }
    if (!emailValido) { setErrorForm("Ingresa un correo electrónico de PayPal válido y completo (ej. tunombre@gmail.com)."); return; }
    if (paisBloqueado) { setErrorForm("Tu país seleccionado se encuentra temporalmente restringido por políticas financieras."); return; }
    if (!aceptoTerminos) { setErrorForm("Debes marcar la casilla obligatoria aceptando los Términos, Políticas y Declaración Fiscal."); return; } setEnviando(true); const tagCheck = modalTipo === "rapido" ? "BONO_RAPIDO" : "BONO_COMPLETO"; const mailNorm = correoPaypal.trim().toLowerCase(); const [{ data: prevSol }, { data: prevRet }] = await Promise.all([supabase.from("solicitudes_monetizacion").select("*"), supabase.from("retiros_rutf").select("*")]); const yaReclamo = [...(prevSol || []), ...(prevRet || [])].some((x: any) => { const txt = JSON.stringify(x || {}).toLowerCase(); const mismoUser = String(x?.username || "").toLowerCase() === uName.toLowerCase(); const mismoMail = mailNorm && txt.includes(mailNorm); const mismoTipo = txt.includes(tagCheck.toLowerCase()) || txt.includes(modalTipo === "rapido" ? "bono rápido" : "bono completo"); return (mismoUser || mismoMail) && mismoTipo; }); if (yaReclamo) { setEnviando(false); setErrorForm("Este bono promocional es único (1 sola vez por creador y cuenta PayPal). Ya existe una solicitud o pago registrado con estos datos."); return; }
    setEnviando(true);
    const monto = modalTipo === "rapido" ? cfg.bonoRapido : cfg.bonoCompleto;
    const tag = modalTipo === "rapido" ? "BONO_RAPIDO" : "BONO_COMPLETO";
    const etiquetaVisible = modalTipo === "rapido" ? `[BONO RÁPIDO $${Number(monto).toFixed(2)} USD]` : `[BONO COMPLETO $${Number(monto).toFixed(2)} USD]`;
    let urlAdjunto = "";
    try {
      if (archivoVerificacion) {
        const rutaArchivo = `verificaciones/${uName}_${Date.now()}.${archivoVerificacion.name.split(".").pop() || "jpg"}`;
        const { error: upErr } = await supabase.storage.from("videos").upload(rutaArchivo, archivoVerificacion, { upsert: true });
        if (!upErr) { const { data: pubUrl } = supabase.storage.from("videos").getPublicUrl(rutaArchivo); urlAdjunto = pubUrl?.publicUrl || ""; }
      }
      try { await supabase.from("retiros_rutf").insert({ usuario_id: usuario?.id || null, username: uName, email_paypal: `${correoPaypal.trim()} | ${etiquetaVisible} | Titular: ${nombreTitular.trim()} | País: ${pais.toUpperCase()}${urlAdjunto ? ` | Adjunto: ${urlAdjunto}` : ""}`, monto_usd: monto, estado: "en_revision" }); } catch {}
      try { await supabase.from("solicitudes_monetizacion").insert({ username: uName, paypal_email: `${correoPaypal.trim()} [${tag}] (${nombreTitular.trim()} - ${pais.toUpperCase()})${urlAdjunto ? ` [Doc: ${urlAdjunto}]` : ""}`, estado: "pendiente" }); } catch {}
      try { await supabase.from("notificaciones").insert({ destinatario_username: "rutf_admin", actor_username: uName, tipo: "reporte", mensaje: `${etiquetaVisible} Solicitud oficial de @${uName} (${nombreTitular.trim()}) • PayPal: ${correoPaypal.trim()} • País: ${pais.toUpperCase()}${urlAdjunto ? ` • Documento adjunto: ${urlAdjunto}` : ""}`, leida: false }); } catch {}
      window.location.href = "mailto:delossantosmanuel01@://gmail.com" + encodeURIComponent(etiquetaVisible + " Solicitud Oficial de Pago - @" + uName) + "&body=" + encodeURIComponent("Creador: @" + uName + "\nTitular: " + nombreTitular.trim() + "\nPayPal: " + correoPaypal.trim() + "\nPais: " + pais.toUpperCase() + "\nAdjunto: " + (urlAdjunto || "Ninguno"));
      if (modalTipo === "rapido") setEstadoRapido("revision");
      setModalTipo(null); setArchivoVerificacion(null); setCelebracion(true); setTimeout(() => setCelebracion(false), 5000);
    } finally { setEnviando(false); }
  };  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#312e81] border border-amber-400/50 p-3.5 text-white shadow-md">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300 uppercase tracking-wider"><Gift className="w-3.5 h-3.5" /> Bono Rápido (Solo Vistas)</span>
            <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
          </div>
          <p className="text-lg font-black text-white">Gana ${Number(cfg.bonoRapido).toFixed(2)} USD</p>
          <p className="text-[11px] text-indigo-100/90 mt-0.5 leading-snug">Al lograr 1,000 vistas calificadas (+16s), sin esperar a tener 100 fans.</p>
          <div className="mt-2.5">
            {estadoRapido === "pagado" ? (<span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-black"><CheckCircle2 className="w-3.5 h-3.5" /> Bono ${Number(cfg.bonoRapido).toFixed(2)} Pagado ✓</span>) : estadoRapido === "revision" ? (<span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 text-xs font-black"><Clock className="w-3.5 h-3.5" /> Solicitud en Revisión ⏳</span>) : paisBloqueado ? (<span className="text-[11px] font-bold text-rose-300">Las bonificaciones promocionales no están disponibles en tu región actualmente.</span>) : (<button type="button" disabled={!puedeReclamarRapido} onClick={() => { setErrorForm(""); setAceptoTerminos(false); setModalTipo("rapido"); }} className={`w-full py-2 px-3 rounded-xl text-xs font-black transition-all ${puedeReclamarRapido ? "bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-lg hover:brightness-110 cursor-pointer" : "bg-white/10 text-slate-300 cursor-not-allowed"}`}>{puedeReclamarRapido ? `Reclamar Bono $${Number(cfg.bonoRapido).toFixed(2)} USD →` : `Faltan ${Math.max(0, 1000 - Number(vistasCalificadas || 0))} vistas (+16s)`}</button>)}
          </div>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#047857] border border-emerald-400/50 p-3.5 text-white shadow-md">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-200 uppercase tracking-wider"><Rocket className="w-3.5 h-3.5" /> Monetización Completa</span>
            <Sparkles className="w-4 h-4 text-emerald-200 animate-pulse" />
          </div>
          <p className="text-lg font-black text-white">Bono de ${Number(cfg.bonoCompleto).toFixed(2)} USD + Anuncios</p>
          <p className="text-[11px] text-emerald-100/90 mt-0.5 leading-snug">Al completar los 3 requisitos + pagos mensuales continuos por los anuncios generados en tus videos.</p>
          <div className="mt-2.5"><button type="button" onClick={() => { setErrorForm(""); setAceptoTerminos(false); setModalTipo("completo"); }} disabled={!cumpleRequisitos || paisBloqueado} className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#16A34A] to-emerald-600 text-white text-xs font-black shadow-lg cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed">Reclamar Bono Completo (${Number(cfg.bonoCompleto).toFixed(2)} USD) →</button></div>
        </div>
      </div>
      <p className="text-[10px] text-slate-500 text-center">Disponible a nivel global en países habilitados por PayPal • Bonos promocionales limitados a 1 por creador.</p>
      {celebracion && (<div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-black flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /><span>¡Solicitud enviada al Panel Oficial y correo del fundador! Verificaremos tu canal en 24–72 horas hábiles.</span></div>)}      {modalTipo && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModalTipo(null)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 text-white space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-black text-amber-300">{modalTipo === "rapido" ? `Bono Rápido ($${Number(cfg.bonoRapido).toFixed(2)} USD)` : `Bono Completo ($${Number(cfg.bonoCompleto).toFixed(2)} USD)`}</h3>
              <button type="button" onClick={() => setModalTipo(null)} className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <input type="text" placeholder="Nombre y Apellido completo (Titular de PayPal)" value={nombreTitular} onChange={(e) => setNombreTitular(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <div>
              <input type="email" placeholder="Correo electrónico de tu cuenta PayPal (ej. nombre@gmail.com)" value={correoPaypal} onChange={(e) => setCorreoPaypal(e.target.value)} className={`w-full bg-slate-950 border rounded-xl px-3 py-2 text-xs text-white ${correoPaypal && !emailValido ? "border-rose-500" : "border-slate-700"}`} />
              {correoPaypal && !emailValido && (<p className="text-[11px] text-rose-400 font-bold mt-1 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5 shrink-0" />Escribe un correo electrónico completo y válido para habilitar el envío.</p>)}
            </div>
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-slate-400 shrink-0" />
              <select value={pais} onChange={(e) => setPais(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                <option value="DO">🇩🇴 República Dominicana (DO)</option><option value="CU">🇨🇺 Cuba (CU)</option><option value="US">🇺🇸 Estados Unidos (US)</option><option value="MX">🇲🇽 México (MX)</option><option value="CO">🇨🇴 Colombia (CO)</option><option value="ES">🇪🇸 España (ES)</option><option value="AR">🇦🇷 Argentina (AR)</option><option value="CL">🇨🇱 Chile (CL)</option><option value="PE">🇵🇪 Perú (PE)</option><option value="EC">🇪🇨 Ecuador (EC)</option><option value="PR">🇵🇷 Puerto Rico (PR)</option><option value="PA">🇵🇦 Panamá (PA)</option><option value="CR">🇨🇷 Costa Rica (CR)</option><option value="GT">🇬🇹 Guatemala (GT)</option><option value="HN">🇭🇳 Honduras (HN)</option><option value="SV">🇸🇻 El Salvador (SV)</option><option value="BO">🇧🇴 Bolivia (BO)</option><option value="PY">🇵🇾 Paraguay (PY)</option><option value="UY">🇺🇾 Uruguay (UY)</option><option value="BR">🇧🇷 Brasil (BR)</option><option value="CA">🇨🇦 Canadá (CA)</option><option value="GB">🇬🇧 Reino Unido (GB)</option>
              </select>
            </div>
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300 cursor-pointer">
                <span className="inline-flex items-center gap-1.5 font-bold"><Upload className="w-3.5 h-3.5 text-amber-300 shrink-0" />{archivoVerificacion ? `Imagen lista: ${archivoVerificacion.name}` : "Adjuntar foto de verificación o captura (Opcional)"}</span>
                <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-[10px] font-black text-amber-300">Subir foto</span>
                <input type="file" accept="image/*" onChange={(e) => setArchivoVerificacion(e.target.files?.[0] || null)} className="hidden" />
              </label>
              <p className="font-black text-white">CONTRATO DE PAGOS, BONIFICACIONES Y DECLARACIÓN FISCAL — RUTF TALENTICO</p>
              <p><strong>1. Elegibilidad y Contenido 100% Original:</strong> Declaras ser mayor de 18 años (o contar con autorización de tu representante legal) y titular exclusivo de los derechos de autor de tus videos. Queda prohibido material con copyright de terceros.</p>
              <p><strong>2. Vistas Calificadas (+16s) y Anti-Fraude:</strong> Solo cuentan reproducciones orgánicas de usuarios reales superiores a 16 segundos. El uso de bots, multicuentas o VPN anula el saldo y suspende la cuenta.</p>
              <p><strong>3. Declaración Fiscal Internacional (EE. UU. / W-8BEN / W-9):</strong> {pais === "US" ? "Como residente o contribuyente en Estados Unidos (US), aceptas proporcionar el formulario IRS W-9 antes de alcanzar $600.00 USD acumulados en el año calendario." : "Certificas bajo gravedad de juramento que no eres ciudadano ni residente fiscal de Estados Unidos (Declaración W-8BEN) y que tu contenido se produce fuera de territorio estadounidense, asumiendo tus impuestos locales."}</p>
              <p><strong>4. Procesamiento PayPal y Comisiones:</strong> Los pagos se envían vía PayPal en 24–72 horas hábiles tras revisión. Las tarifas de recepción de PayPal corren por cuenta del destinatario según su país. Sujeto a disponibilidad de PayPal en el país del titular y a 1 bono promocional único por creador.</p>
            <label className="flex items-start gap-2 text-xs text-slate-200 cursor-pointer"><input type="checkbox" checked={aceptoTerminos} onChange={(e) => setAceptoTerminos(e.target.checked)} className="mt-0.5 rounded" /><span>He leído y acepto los Términos de Monetización, Políticas de Contenido Original, Comisiones PayPal y Declaración Fiscal.</span></label>
            {errorForm && <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-[11px] font-bold">{errorForm}</div>}
            <button type="button" disabled={enviando || !nombreTitular.trim() || !emailValido || !aceptoTerminos} onClick={enviarSolicitudBono} className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black disabled:opacity-45 cursor-pointer">{enviando ? "Enviando solicitud oficial..." : "Enviar Solicitud de Bonificación"}</button>
          </div>
        </div>
      )}
    </div>
  );
}export function PanelAdminBonosConfig({ supabase }: { supabase: any }) {
  const cfgActual = useConfigBonos(supabase);
  const [rapido, setRapido] = useState(String(cfgActual.bonoRapido));
  const [completo, setCompleto] = useState(String(cfgActual.bonoCompleto));
  const [listaRestringidos, setListaRestringidos] = useState<string[]>(cfgActual.restringidos);
  const paisesDisponibles = PAISES_ISO_CATALOGO.filter((p) => !listaRestringidos.includes(p.code)); const [paisSeleccionado, setPaisSeleccionado] = useState("DO");
  const [guardando, setGuardando] = useState(false);
  const [guardadoOk, setGuardadoOk] = useState(false);
  useEffect(() => { setRapido(String(cfgActual.bonoRapido)); setCompleto(String(cfgActual.bonoCompleto)); setListaRestringidos(cfgActual.restringidos); }, [cfgActual.bonoRapido, cfgActual.bonoCompleto, cfgActual.restringidos]);
  const agregarPaisRestringido = (codigo: string) => { const target = paisesDisponibles.some((p) => p.code === codigo) ? codigo : (paisesDisponibles[0]?.code || ""); if (!target || listaRestringidos.includes(target)) return; const sig = [...listaRestringidos, target]; setListaRestringidos(sig); const prox = PAISES_ISO_CATALOGO.find((p) => !sig.includes(p.code)); if (prox) setPaisSeleccionado(prox.code); };
  const quitarPaisRestringido = (codigo: string) => { setListaRestringidos((prev) => prev.filter((c) => c !== codigo)); };
  const guardar = async () => {
    setGuardando(true); setGuardadoOk(false);
    const nueva = { bonoRapido: Math.max(0.5, Number(rapido) || 2), bonoCompleto: Math.max(1, Number(completo) || 10), restringidos: listaRestringidos };
    try {
      localStorage.setItem("rutf_cfg_bonos", JSON.stringify(nueva));
      await supabase.from("notificaciones").insert({ destinatario_username: "rutf_config_bonos", actor_username: "rutf_admin", tipo: "sistema", mensaje: JSON.stringify(nueva), leida: true });
      window.dispatchEvent(new Event("rutf-bonos-updated"));
      await new Promise((r) => setTimeout(r, 1100)); setGuardadoOk(true); setTimeout(() => setGuardadoOk(false), 5000);
    } finally { setGuardando(false); }
  };
  return (
    <div className="p-4 rounded-2xl bg-slate-900 border border-amber-400/40 space-y-3.5 text-white shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5"><DollarSign className="w-4 h-4" /> Configuración en Vivo de Bonos y Países (Solo Fundador)</span>
        {guardadoOk && (<span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-black"><CheckCircle2 className="w-3.5 h-3.5" /> Guardado en tiempo real ✓</span>)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><label className="text-[11px] font-bold text-slate-300 block mb-1">Bono Rápido ($ USD):</label><input type="number" step="0.5" min="0.5" value={rapido} onChange={(e) => setRapido(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-bold" /></div>
        <div><label className="text-[11px] font-bold text-slate-300 block mb-1">Bono Completo ($ USD):</label><input type="number" step="1" min="1" value={completo} onChange={(e) => setCompleto(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-bold" /></div>
        <div>
          <label className="text-[11px] font-bold text-slate-300 block mb-1">Agregar País Restringido (ISO-3166):</label>
          <div className="flex gap-1.5">
            <select value={paisesDisponibles.some((p) => p.code === paisSeleccionado) ? paisSeleccionado : (paisesDisponibles[0]?.code || "")} onChange={(e) => setPaisSeleccionado(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white">{paisesDisponibles.map((p) => (<option key={p.code} value={p.code}>{p.flag} {p.name} ({p.code})</option>))}</select>
            <button type="button" onClick={() => agregarPaisRestringido(paisSeleccionado)} className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black text-amber-300 shrink-0 cursor-pointer">+ Agregar</button>
          </div>
        </div>
      </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5"><p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">Países Bloqueados Activos ({listaRestringidos.length}) — Haz clic en × para habilitar un país:</p>
        <div className="flex flex-wrap gap-1.5">{listaRestringidos.length === 0 ? (<span className="text-xs text-slate-400">Ningún país restringido actualmente.</span>) : (listaRestringidos.map((code) => { const info = PAISES_ISO_CATALOGO.find((x) => x.code === code); return (<span key={code} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-400/40 text-rose-200 text-[11px] font-black"><span>{info?.flag || "🌐"}</span><span>{info ? `${info.name} (${code})` : code}</span><button type="button" onClick={() => quitarPaisRestringido(code)} title="Quitar restricción" className="ml-0.5 hover:text-white cursor-pointer">×</button></span>); }))}</div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={guardar} disabled={guardando} className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50 shadow-md">{guardando ? "⏳ Guardando en la nube..." : "Guardar Configuración de Bonos"}</button>
        <span className="text-[11px] text-slate-400">Se sincroniza en vivo con la app de todos los creadores al guardar.</span>
      </div>
    </div>
  );
}





