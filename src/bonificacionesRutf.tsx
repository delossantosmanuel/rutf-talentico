"use client";
import React, { useState, useEffect } from "react";
import { Gift, Rocket, CheckCircle2, Clock, ShieldCheck, X, Sparkles, Globe, DollarSign } from "lucide-react";

const DEFAULT_CFG = { bonoRapido: 2, bonoCompleto: 10, restringidos: ["CU", "VE", "KP", "IR", "SY", "RU", "BY", "AF"] };

export function useConfigBonos(supabase: any) {
  const [cfg, setCfg] = useState(DEFAULT_CFG);
  useEffect(() => {
    try { const l = localStorage.getItem("rutf_cfg_bonos"); if (l) setCfg({ ...DEFAULT_CFG, ...JSON.parse(l) }); } catch {}
    supabase?.from("notificaciones").select("*").eq("destinatario_username", "rutf_config_bonos").order("creado_en", { ascending: false }).limit(1).then(({ data }: any) => {
      if (data?.[0]?.mensaje) { try { setCfg({ ...DEFAULT_CFG, ...JSON.parse(data[0].mensaje) }); } catch {} }
    });
  }, [supabase]);
  return cfg;
}

export function BloqueBonificacionesUsuario({ supabase, usuario, vistasCalificadas, cumpleRequisitos, esAdminOficial }: any) {
  const cfg = useConfigBonos(supabase);
  const [modalTipo, setModalTipo] = useState<"rapido" | "completo" | null>(null);
  const [nombreTitular, setNombreTitular] = useState("");
  const [correoPaypal, setCorreoPaypal] = useState("");
  const [pais, setPais] = useState("DO");
  const [aceptoTerminos, setAceptoTerminos] = useState(false);
  const [estadoRapido, setEstadoRapido] = useState<"disponible" | "revision" | "pagado">("disponible");
  const [enviando, setEnviando] = useState(false);
  const [celebracion, setCelebracion] = useState(false);

  const uName = String(usuario?.username || "").replace(/^@+/, "").trim();
  const paisBloqueado = cfg.restringidos.includes(pais.toUpperCase());
  const puedeReclamarRapido = !esAdminOficial && Number(vistasCalificadas || 0) >= 1000 && !paisBloqueado;

  useEffect(() => {
    if (!uName || esAdminOficial || Number(vistasCalificadas || 0) < 1000) return;
    const key = "rutf_felicitado_1k_" + uName;
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, "1");
      try {
        supabase.from("notificaciones").insert({
          destinatario_username: uName,
          actor_username: "RUTF Talentico",
          tipo: "monetizacion",
          mensaje: `🎉 ¡Felicidades @${uName}! Alcanzaste 1,000 vistas calificadas (+16s) y desbloqueaste tu Bono Rápido de $${cfg.bonoRapido.toFixed(2)} USD. Entra a Monetización para reclamarlo.`,
          leida: false,
        });
      } catch {}
    }
  }, [uName, esAdminOficial, vistasCalificadas, cfg.bonoRapido, supabase]);

  useEffect(() => {
    if (!uName || esAdminOficial) return;
    const cargarEstado = () => {
      supabase?.from("solicitudes_monetizacion").select("*").ilike("username", uName).then(({ data }: any) => {
        const bonoSol = (data || []).find((s: any) => String(s.notas || s.paypal_email || "").includes("BONO_RAPIDO"));
        if (bonoSol) {
          const st = String(bonoSol.estado || "").toLowerCase();
          setEstadoRapido(st.includes("pagado") || st.includes("aprob") ? "pagado" : "revision");
        }
      });
    };
    cargarEstado();
    const ch = supabase?.channel("bono-estado-" + uName).on("postgres_changes", { event: "*", schema: "public", table: "solicitudes_monetizacion" }, cargarEstado).subscribe();
    return () => { try { supabase?.removeChannel(ch); } catch {} };
  }, [uName, esAdminOficial, supabase]);

  const enviarSolicitudBono = async () => {
    if (!nombreTitular.trim() || !correoPaypal.trim() || !aceptoTerminos || paisBloqueado) return;
    setEnviando(true);
    const monto = modalTipo === "rapido" ? cfg.bonoRapido : cfg.bonoCompleto;
    const tag = modalTipo === "rapido" ? `BONO_RAPIDO ($${monto.toFixed(2)} USD)` : `BONO_COMPLETO ($${monto.toFixed(2)} USD)`;
    try {
      await supabase.from("retiros_rutf").insert({
        usuario_id: usuario?.id || null,
        username: uName || "creador",
        email_paypal: `${correoPaypal.trim()} [${tag} • ${nombreTitular.trim()} • País:${pais.toUpperCase()}]`,
        monto_usd: monto,
        estado: "en_revision",
      });
    } catch {}
    try {
      await supabase.from("solicitudes_monetizacion").insert({
        username: uName || "creador",
        paypal_email: `${correoPaypal.trim()} | [${tag} • ${nombreTitular.trim()} • País:${pais.toUpperCase()}]`,
        estado: "pendiente",
      });
      await supabase.from("notificaciones").insert({
        destinatario_username: "rutf_admin",
        actor_username: uName || "creador",
        tipo: "reporte",
        mensaje: `[SOLICITUD ${tag}] @${uName} (${nombreTitular.trim()}) • PayPal: ${correoPaypal.trim()} • País: ${pais.toUpperCase()}`,
        leida: false,
      });
    } catch {}
    const cuerpo = `Creador: @${uName} | Titular PayPal: ${nombreTitular.trim()} | Correo PayPal: ${correoPaypal.trim()} | País: ${pais.toUpperCase()} | Vistas (+16s): ${vistasCalificadas} | Concepto: ${tag}`;
    window.location.href = "mailto:delossantosmanuel892@://gmail.com" + encodeURIComponent("[" + tag + "] Solicitud de @" + uName) + "&body=" + encodeURIComponent(cuerpo);
    if (modalTipo === "rapido") setEstadoRapido("revision");
    setEnviando(false);
    setModalTipo(null);
    setCelebracion(true);
    setTimeout(() => setCelebracion(false), 4500);
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#172554] to-[#0B1120] border border-amber-400/50 p-3.5 text-white shadow-md">
          <div className="flex items-center justify-between mb-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-300 uppercase tracking-wide"><Gift className="w-4 h-4 text-amber-400 animate-bounce" /> Bono Rápido (Solo Vistas)</span>
            <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
          </div>
          <div className="text-base font-black text-white">Gana ${cfg.bonoRapido.toFixed(2)} USD</div>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">Al lograr 1,000 vistas calificadas (+16s), sin esperar a tener 100 fans.</p>
          {!esAdminOficial && (
            <div className="mt-2.5">
              {estadoRapido === "pagado" ? (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[11px] font-black"><CheckCircle2 className="w-3.5 h-3.5" /> Bono ${cfg.bonoRapido.toFixed(2)} Pagado</span>
              ) : estadoRapido === "revision" ? (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[11px] font-black"><Clock className="w-3.5 h-3.5" /> Solicitud en Revisión</span>
              ) : paisBloqueado ? (
                <span className="text-[10px] text-rose-300 font-bold">Las bonificaciones promocionales no están disponibles en tu región actualmente.</span>
              ) : (
                <button type="button" disabled={!puedeReclamarRapido} onClick={() => { setAceptoTerminos(false); setModalTipo("rapido"); }} className={`w-full py-2 px-3 rounded-xl text-xs font-black transition ${puedeReclamarRapido ? "bg-gradient-to-r from-emerald-500 to-amber-500 text-slate-950 shadow-lg hover:brightness-110 cursor-pointer" : "bg-slate-800/80 text-slate-400 cursor-not-allowed"}`}>
                  {puedeReclamarRapido ? `¡Lo lograste! Reclamar Bono $${cfg.bonoRapido.toFixed(2)} USD →` : `Faltan ${Math.max(0, 1000 - Number(vistasCalificadas || 0))} vistas (+16s)`}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0B1120] border border-[#38BDF8]/50 p-3.5 text-white shadow-md">
          <div className="flex items-center justify-between mb-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-[#38BDF8] uppercase tracking-wide"><Rocket className="w-4 h-4 text-[#38BDF8] animate-pulse" /> Monetización Completa</span>
            <Sparkles className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <div className="text-base font-black text-white">Bono de ${cfg.bonoCompleto.toFixed(2)} USD + Anuncios</div>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">Al completar los 3 requisitos + pagos mensuales continuos por los anuncios generados en tus videos.</p>
          {!esAdminOficial && cumpleRequisitos && !paisBloqueado && (
            <button type="button" onClick={() => { setAceptoTerminos(false); setModalTipo("completo"); }} className="mt-2.5 w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#38BDF8] text-white text-xs font-black shadow-lg cursor-pointer">
              Reclamar Bono Completo ${cfg.bonoCompleto.toFixed(2)} USD →
            </button>
          )}
        </div>
      </div>
      <p className="text-[10px] text-slate-500 text-center">Disponible en países habilitados por PayPal (no disponible en regiones restringidas: {cfg.restringidos.join(", ")}).</p>

      {celebracion && (
        <div className="p-3.5 rounded-2xl bg-emerald-600 text-white text-xs font-black flex items-center gap-2 shadow-lg">
          <span className="text-lg animate-bounce">🎉✨🎊</span>
          <span>¡Felicidades! Solicitud enviada al Panel Oficial y correo del fundador. Verificaremos tu canal en 24–72h.</span>
        </div>
      )}

      {modalTipo && (
        <div onClick={() => setModalTipo(null)} className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 text-left">
<div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#0F172A] to-[#162032] border border-amber-400/50 p-6 text-white shadow-2xl space-y-4">
<div className="flex items-center justify-between border-b border-slate-800 pb-3"><div className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-amber-400" /><h3 className="text-sm font-black">Reclamar {modalTipo === "rapido" ? `Bono Rápido ($${cfg.bonoRapido.toFixed(2)} USD)` : `Bono Completo ($${cfg.bonoCompleto.toFixed(2)} USD)`}</h3></div><button onClick={() => setModalTipo(null)} className="p-1.5 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"><X className="w-4 h-4" /></button></div>
<div className="space-y-2.5"><input value={nombreTitular} onChange={(e) => setNombreTitular(e.target.value)} placeholder="Nombre y Apellido completo (titular de PayPal)" className="w-full bg-[#0B1120] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white" /><input type="email" value={correoPaypal} onChange={(e) => setCorreoPaypal(e.target.value)} placeholder="Correo electrónico de tu cuenta PayPal" className="w-full bg-[#0B1120] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white" /><div className="flex items-center gap-2"><Globe className="w-4 h-4 text-[#38BDF8] shrink-0" /><select value={pais} onChange={(e) => setPais(e.target.value)} className="w-full bg-[#0B1120] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"><option value="DO">República Dominicana (DO)</option><option value="US">Estados Unidos (US)</option><option value="MX">México (MX)</option><option value="CO">Colombia (CO)</option><option value="ES">España (ES)</option><option value="AR">Argentina (AR)</option><option value="CL">Chile (CL)</option><option value="PE">Perú (PE)</option><option value="EC">Ecuador (EC)</option><option value="CR">Costa Rica (CR)</option><option value="PA">Panamá (PA)</option><option value="GT">Guatemala (GT)</option><option value="SV">El Salvador (SV)</option><option value="HN">Honduras (HN)</option><option value="UY">Uruguay (UY)</option><option value="BR">Brasil (BR)</option><option value="CA">Canadá (CA)</option><option value="GB">Reino Unido (GB)</option></select></div></div>
<div className="p-3 rounded-2xl bg-[#0B1120] border border-slate-800 text-[11px] text-slate-300 space-y-1.5 max-h-36 overflow-y-auto leading-relaxed"><p><strong className="text-white">1. Elegibilidad y Contenido 100% Original:</strong> El creador garantiza que todos sus videos son de autoría original, sin material con derechos de autor de terceros.</p><p><strong className="text-white">2. Vistas Calificadas (+16s) y Anti-Fraude:</strong> Solo cuentan reproducciones orgánicas reales mayores a 16 segundos. El uso de bots, multicuentas o VPN anula bonos y suspende la cuenta.</p><p><strong className="text-white">3. Bonificaciones Únicas y Pagos por Anuncios:</strong> Los bonos ($2.00 y $10.00 USD) son recompensas únicas de bienvenida sujetas a revisión manual. Tras aprobar monetización completa, generas pagos mensuales variables por los anuncios en tu contenido.</p><p><strong className="text-white">4. Procesamiento PayPal y Restricciones:</strong> Pagos vía PayPal en 24–72h hábiles. Las tarifas estándar de recepción de PayPal corren por cuenta del destinatario. No disponible en países restringidos ({cfg.restringidos.join(", ")}).</p></div>
<label className="flex items-start gap-2 text-xs text-slate-200 cursor-pointer"><input type="checkbox" checked={aceptoTerminos} onChange={(e) => setAceptoTerminos(e.target.checked)} className="mt-0.5" /><span>He leído y acepto los Términos de Monetización, Políticas de Contenido Original y Privacidad de RUTF TALENTICO.</span></label>
<button disabled={enviando || !nombreTitular.trim() || !correoPaypal.trim() || !aceptoTerminos} onClick={enviarSolicitudBono} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#38BDF8] disabled:opacity-40 text-white text-xs font-black shadow-lg cursor-pointer">{enviando ? "Enviando solicitud..." : "Enviar Solicitud de Bonificación"}</button>
</div></div>)}</div>);
}
export function PanelAdminBonosConfig({ supabase }: { supabase: any }) {
  const cfgActual = useConfigBonos(supabase);
  const [rapido, setRapido] = useState(String(cfgActual.bonoRapido));
  const [completo, setCompleto] = useState(String(cfgActual.bonoCompleto));
  const [paises, setPaises] = useState(cfgActual.restringidos.join(", "));
  const [guardado, setGuardado] = useState(false);
  useEffect(() => { setRapido(String(cfgActual.bonoRapido)); setCompleto(String(cfgActual.bonoCompleto)); setPaises(cfgActual.restringidos.join(", ")); }, [cfgActual]);
  const guardarCfg = async () => {
    const nueva = { bonoRapido: Math.max(0.5, Number(rapido) || 2), bonoCompleto: Math.max(1, Number(completo) || 10), restringidos: paises.split(",").map((x) => x.trim().toUpperCase()).filter(Boolean) };
    localStorage.setItem("rutf_cfg_bonos", JSON.stringify(nueva));
    try { await supabase.from("notificaciones").insert({ destinatario_username: "rutf_config_bonos", actor_username: "rutf_admin", tipo: "config", mensaje: JSON.stringify(nueva), leida: true }); } catch {}
    setGuardado(true); setTimeout(() => setGuardado(false), 2500);
  };
  return (
    <div className="p-4 rounded-2xl bg-slate-900 text-white border border-amber-400/40 space-y-3 mb-4">
      <div className="flex items-center justify-between"><span className="text-xs font-black text-amber-300 uppercase flex items-center gap-1.5"><DollarSign className="w-4 h-4" /> Configuración en Vivo de Bonos y Países (Solo Fundador)</span>{guardado && <span className="text-xs font-bold text-emerald-400">✓ Guardado</span>}</div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div><label className="text-slate-400 block mb-1">Bono Rápido ($ USD):</label><input type="number" step="0.5" value={rapido} onChange={(e) => setRapido(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" /></div>
        <div><label className="text-slate-400 block mb-1">Bono Completo ($ USD):</label><input type="number" step="1" value={completo} onChange={(e) => setCompleto(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" /></div>
        <div><label className="text-slate-400 block mb-1">Países restringidos (ISO):</label><input value={paises} onChange={(e) => setPaises(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" /></div>
      </div>
      <button type="button" onClick={guardarCfg} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer">Guardar Configuración de Bonos</button>
    </div>
  );
}

