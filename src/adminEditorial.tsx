"use client";
import React, { useState, useEffect, useMemo } from "react";
import { ArrowLeft, Search, Flame, Bell, Sparkles, Clock, RefreshCw } from "lucide-react";
import { CORREO_ADMIN_OFICIAL } from "./adminPagos";
import { notificarEventoEnTelefono } from "./notificacionesNativas";

type Props = { supabase: any; usuario: { id: string; username: string; email?: string }; onVolver: () => void; };

export default function PanelEditorialFundador({ supabase, usuario, onVolver }: Props) {
  const esAdmin = Boolean(usuario?.email) && usuario!.email!.trim().toLowerCase() === CORREO_ADMIN_OFICIAL;
  const [videos, setVideos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizandoLento, setActualizandoLento] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"recientes" | "rendimiento" | "largos" | "shorts">("recientes");
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [rondasPorVideo, setRondasPorVideo] = useState<Record<string, number>>({});
  const [estadoMsg, setEstadoMsg] = useState<string | null>(null);

  const cargarTodo = async (pausa6s = false, termino = "") => {
    if (pausa6s) setActualizandoLento(true);
    setCargando(true);
    try {
      const q = termino.trim();
      let query = supabase.from("videos").select("*").order("creado_en", { ascending: false }).limit(200);
      if (q) query = query.or(`titulo.ilike.%${q}%,creador.ilike.%${q}%`);
      const [{ data }] = await Promise.all([query, pausa6s ? new Promise((r) => setTimeout(r, 6000)) : Promise.resolve()]);
      const lista = data || [];
      setVideos(lista);
      if (lista.length > 0) {
        const { data: notifs } = await supabase.from("notificaciones").select("mensaje").eq("tipo", "recomendado").limit(1000);
        const conteo: Record<string, number> = {};
        for (const v of lista) {
          const r2 = (notifs || []).some((n: any) => (n.mensaje || "").includes(`[RT-${v.id}-R2]`));
          const r1 = (notifs || []).some((n: any) => (n.mensaje || "").includes(`[RT-${v.id}-R1]`));
          conteo[v.id] = r2 ? 2 : r1 ? 1 : 0;
        }
        setRondasPorVideo(conteo);
      }
    } finally { setCargando(false); setActualizandoLento(false); }
  };

  useEffect(() => { if (esAdmin) cargarTodo(false, ""); }, [esAdmin]);
  useEffect(() => {
    if (!esAdmin) return;
    const t = setTimeout(() => cargarTodo(false, busqueda), 350);
    return () => clearTimeout(t);
  }, [busqueda, esAdmin]);
  if (!esAdmin) return null;
  const listaFiltrada = useMemo(() => {
    let arr = [...videos];
    if (filtro === "largos") arr = arr.filter((v) => v.tipo !== "short");
    if (filtro === "shorts") arr = arr.filter((v) => v.tipo === "short");
    if (filtro === "rendimiento") arr.sort((a, b) => ((b.vistas || 0) * 2 + (b.likes || 0) * 5) - ((a.vistas || 0) * 2 + (a.likes || 0) * 5));
    else arr.sort((a, b) => new Date(b.creado_en || 0).getTime() - new Date(a.creado_en || 0).getTime());
    return arr;
  }, [videos, filtro]);

  const aplicarImpulso = async (v: any, horas: number) => {
    const vence = horas > 0 ? new Date(Date.now() + horas * 3600000).toISOString() : null;
    const etiquetasLimpias = (v.etiquetas || "").replace(/\s*\|IMPULSO:[^|]+/g, "").trim();
    const nuevasEtiquetas = vence ? `${etiquetasLimpias} |IMPULSO:${vence}`.trim() : etiquetasLimpias;
    const { error } = await supabase.from("videos").update({ etiquetas: nuevasEtiquetas }).eq("id", v.id);
    if (!error) {
      setEstadoMsg(horas > 0 ? `✓ Impulso editorial activado por ${horas}h para "${v.titulo}"` : `✓ Impulso retirado de "${v.titulo}"`);
      cargarTodo(false, busqueda);
    }
  };

  const notificarComunidadDoble = async (v: any) => {
    const rondaActual = rondasPorVideo[v.id] || 0;
    if (enviandoId || rondaActual >= 2) return;
    const siguienteRonda = rondaActual + 1;
    setEnviandoId(v.id); setEstadoMsg(null);
    try {
      const marca = `[RT-${v.id}-R${siguienteRonda}]`;
      const [{ data: perfiles }, { data: yaNotificados }] = await Promise.all([
        supabase.from("perfiles").select("username"),
        supabase.from("notificaciones").select("destinatario_username").ilike("mensaje", `%${marca}%`)
      ]);
      const enviadosSet = new Set((yaNotificados || []).map((n: any) => (n.destinatario_username || "").toLowerCase()));
      const pendientes = (perfiles || []).map((p: any) => p.username).filter((u: string) => u && !enviadosSet.has(u.toLowerCase()));
      const mensaje = `🔥 Talento recomendado en RUTF Talentico: "${v.titulo}" de @${v.creador} ${marca}`;
      for (let i = 0; i < pendientes.length; i += 250) {
        const lote = pendientes.slice(i, i + 250).map((dest: string) => ({ destinatario_username: dest, actor_username: v.creador || "RUTFTalentico", tipo: "recomendado", mensaje }));
        await supabase.from("notificaciones").insert(lote);
      }
      await notificarEventoEnTelefono(`🔥 Talento recomendado: @${v.creador}`, v.titulo, v.id);
      setRondasPorVideo((prev) => ({ ...prev, [v.id]: siguienteRonda }));
      setEstadoMsg(`✓ Envío ${siguienteRonda}/2 completado (campanita + alerta en teléfono) para "${v.titulo}".`);
    } finally { setEnviandoId(null); }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5 text-[#F8FAFC]">
      <div className="flex items-center justify-between gap-3 bg-[#0F172A] border border-amber-400/40 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onVolver} className="p-2 rounded-full bg-[#1E293B] hover:bg-[#2563EB]"><ArrowLeft className="w-4 h-4" /></button>
          <div><span className="text-[10px] font-black uppercase tracking-wider text-amber-400">Consola Privada del Fundador</span><h2 className="text-base sm:text-lg font-black">Impulso Editorial y Difusión ({videos.length})</h2></div>
        </div>
        <button type="button" disabled={actualizandoLento} onClick={() => cargarTodo(true, busqueda)} className="px-3.5 py-2 rounded-full bg-[#1E293B] hover:bg-[#2563EB] text-xs font-black text-[#38BDF8] flex items-center gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${actualizandoLento ? "animate-spin" : ""}`} /><span>{actualizandoLento ? "Sincronizando (6s)..." : "Actualizar"}</span>
        </button>
      </div>
      {estadoMsg && <div className="bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 text-xs font-extrabold px-4 py-3 rounded-xl">{estadoMsg}</div>}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1"><Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-3" /><input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar entre millones por título o @creador..." className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#162032] border border-[#2A3A54] text-xs font-bold outline-none" /></div>
        <div className="flex flex-wrap gap-1.5">
          {([["recientes", "Más recientes"], ["rendimiento", "Mejor rendimiento"], ["largos", "Escenario 16:9"], ["shorts", "Verticales 9:16"]] as const).map(([k, lbl]) => (
            <button key={k} type="button" onClick={() => setFiltro(k)} className={`px-3 py-2 rounded-xl text-[11px] font-extrabold border ${filtro === k ? "bg-amber-400 text-slate-950 border-amber-400" : "bg-[#162032] border-[#2A3A54] text-[#CBD5E1]"}`}>{lbl}</button>
          ))}
        </div>
      </div>
      {cargando ? <p className="text-xs text-[#38BDF8] font-bold">Consultando base de datos en tiempo real...</p> : listaFiltrada.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#162032] border border-[#2A3A54] text-center space-y-1"><p className="text-sm font-black">Aún no se ha subido contenido en esta sección</p><p className="text-xs text-[#94A3B8]">En cuanto se publique un video aquí aparecerá automáticamente.</p></div>
      ) : (
        <div className="space-y-3">
          {listaFiltrada.map((v) => {
            const mImp = (v.etiquetas || "").match(/\|IMPULSO:([^\s|]+)/);
            const activo = mImp && new Date(mImp).getTime() > Date.now();
            const rondas = rondasPorVideo[v.id] || 0;
            return (
              <div key={v.id} className={`p-3.5 rounded-2xl border bg-[#162032] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${activo ? "border-amber-400/70" : "border-[#2A3A54]"}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-24 aspect-video rounded-xl overflow-hidden bg-[#0B1120] shrink-0">{v.miniatura_url ? <img src={v.miniatura_url} alt={v.titulo} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-[10px] text-[#94A3B8]">{v.tipo === "short" ? "9:16" : "16:9"}</div>}</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5"><span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#2563EB]/25 text-[#38BDF8]">{v.tipo === "short" ? "Vertical" : "Escenario"}</span>{activo && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 flex items-center gap-1"><Flame className="w-3 h-3" /> En primera fila</span>}</div>
                    <p className="font-extrabold text-xs sm:text-sm truncate mt-1">{v.titulo}</p><p className="text-[11px] text-[#94A3B8]">@{v.creador} • {v.vistas || 0} vistas • {v.likes || 0} likes</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => aplicarImpulso(v, 24)} className="px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-amber-400 hover:text-slate-950 border border-[#2A3A54] text-[11px] font-extrabold flex items-center gap-1"><Clock className="w-3 h-3" /> 24h</button>
                  <button type="button" onClick={() => aplicarImpulso(v, 72)} className="px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-amber-400 hover:text-slate-950 border border-[#2A3A54] text-[11px] font-extrabold flex items-center gap-1"><Sparkles className="w-3 h-3" /> 3 días</button>
                  {activo && <button type="button" onClick={() => aplicarImpulso(v, 0)} className="px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-300 border border-red-500/40 text-[11px] font-extrabold">Quitar</button>}
                  <button type="button" disabled={enviandoId === v.id || rondas >= 2} onClick={() => notificarComunidadDoble(v)} className={`px-3 py-1.5 rounded-lg text-[11px] font-black flex items-center gap-1 shadow ${rondas >= 2 ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-gradient-to-r from-[#2563EB] to-[#FF6B00] text-white"}`}><Bell className="w-3 h-3" /> {enviandoId === v.id ? "Enviando..." : rondas >= 2 ? "Notificado (2/2)" : `Notificar (${rondas}/2)`}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
