"use client";
import React, { useState, useEffect, useMemo } from "react";
import { ArrowLeft, Search, Flame, Bell, CheckCircle2, Sparkles, Clock } from "lucide-react";
import { CORREO_ADMIN_OFICIAL } from "./adminPagos";

type Props = { supabase: any; usuario: { id: string; username: string; email?: string }; onVolver: () => void; };

export default function PanelEditorialFundador({ supabase, usuario, onVolver }: Props) {
  const esAdmin = Boolean(usuario?.email) && usuario!.email!.trim().toLowerCase() === CORREO_ADMIN_OFICIAL;
  const [videos, setVideos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"recientes" | "rendimiento" | "largos" | "shorts">("recientes");
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [estadoMsg, setEstadoMsg] = useState<string | null>(null);

  const cargarTodo = async () => {
    setCargando(true);
    const { data } = await supabase.from("videos").select("*").order("creado_en", { ascending: false }).limit(500);
    setVideos(data || []);
    setCargando(false);
  };

  useEffect(() => { if (esAdmin) cargarTodo(); }, [esAdmin]);
  if (!esAdmin) return null;

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    let arr = videos.filter((v) => !q || (v.titulo || "").toLowerCase().includes(q) || (v.creador || "").toLowerCase().includes(q));
    if (filtro === "largos") arr = arr.filter((v) => v.tipo !== "short");
    if (filtro === "shorts") arr = arr.filter((v) => v.tipo === "short");
    if (filtro === "rendimiento") arr = [...arr].sort((a, b) => ((b.vistas || 0) * 2 + (b.likes || 0) * 5) - ((a.vistas || 0) * 2 + (a.likes || 0) * 5));
    return arr;
  }, [videos, busqueda, filtro]);

  const aplicarImpulso = async (v: any, horas: number) => {
    const vence = horas > 0 ? new Date(Date.now() + horas * 3600000).toISOString() : null;
    const etiquetasLimpias = (v.etiquetas || "").replace(/\s*\|IMPULSO:[^|]+/g, "").trim();
    const nuevasEtiquetas = vence ? `${etiquetasLimpias} |IMPULSO:${vence}`.trim() : etiquetasLimpias;
    const { error } = await supabase.from("videos").update({ etiquetas: nuevasEtiquetas }).eq("id", v.id);
    if (!error) {
      setEstadoMsg(horas > 0 ? `✓ Impulso editorial activado por ${horas}h para "${v.titulo}"` : `✓ Impulso retirado de "${v.titulo}"`);
      cargarTodo();
    }
  };

  const notificarComunidadUnica = async (v: any) => {
    if (enviandoId) return;
    setEnviandoId(v.id); setEstadoMsg(null);
    try {
      const marca = `[RT-${v.id}]`;
      const [{ data: perfiles }, { data: yaNotificados }] = await Promise.all([
        supabase.from("perfiles").select("username"),
        supabase.from("notificaciones").select("destinatario_username").ilike("mensaje", `%${marca}%`)
      ]);
      const enviadosSet = new Set((yaNotificados || []).map((n: any) => (n.destinatario_username || "").toLowerCase()));
      const pendientes = (perfiles || [])
        .map((p: any) => p.username)
        .filter((u: string) => u && !enviadosSet.has(u.toLowerCase()));
      if (pendientes.length === 0) {
        setEstadoMsg(`✓ Todos los usuarios activos ya recibieron esta recomendación una vez.`);
        return;
      }
      const mensaje = `🔥 Talento recomendado en RUTF Talentico: "${v.titulo}" de @${v.creador} ${marca}`;
      for (let i = 0; i < pendientes.length; i += 250) {
        const lote = pendientes.slice(i, i + 250).map((dest: string) => ({
          destinatario_username: dest, actor_username: "RUTFTalentico", tipo: "recomendado", mensaje
        }));
        await supabase.from("notificaciones").insert(lote);
      }
      setEstadoMsg(`✓ Notificación enviada 1 sola vez a ${pendientes.length} usuarios de la plataforma.`);
    } finally { setEnviandoId(null); }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5 text-[#F8FAFC]">
      <div className="flex items-center justify-between gap-3 bg-[#0F172A] border border-amber-400/40 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onVolver} className="p-2 rounded-full bg-[#1E293B] hover:bg-[#2563EB]"><ArrowLeft className="w-4 h-4" /></button>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">Consola Privada del Fundador</span>
            <h2 className="text-base sm:text-lg font-black">Impulso Editorial y Difusión ({videos.length} videos)</h2>
          </div>
        </div>
        <button type="button" onClick={cargarTodo} className="px-3 py-1.5 rounded-full bg-[#1E293B] text-xs font-bold text-[#38BDF8]">Actualizar</button>
      </div>
      {estadoMsg && <div className="bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 text-xs font-extrabold px-4 py-3 rounded-xl">{estadoMsg}</div>}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-3" />
          <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por título o @creador..." className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#162032] border border-[#2A3A54] text-xs font-bold outline-none" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([["recientes", "Más recientes"], ["rendimiento", "Mejor rendimiento"], ["largos", "Escenario 16:9"], ["shorts", "Verticales 9:16"]] as const).map(([k, lbl]) => (
            <button key={k} type="button" onClick={() => setFiltro(k)} className={`px-3 py-2 rounded-xl text-[11px] font-extrabold border ${filtro === k ? "bg-amber-400 text-slate-950 border-amber-400" : "bg-[#162032] border-[#2A3A54] text-[#CBD5E1]"}`}>{lbl}</button>
          ))}
        </div>
      </div>
      {cargando ? <p className="text-xs text-[#94A3B8]">Cargando todo el catálogo de RUTF Talentico...</p> : (
        <div className="space-y-3">
          {listaFiltrada.map((v) => {
            const mImp = (v.etiquetas || "").match(/\|IMPULSO:([^\s|]+)/);
            const activo = mImp && new Date(mImp[1]).getTime() > Date.now();
            return (
              <div key={v.id} className={`p-3.5 rounded-2xl border bg-[#162032] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${activo ? "border-amber-400/70" : "border-[#2A3A54]"}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-24 aspect-video rounded-xl overflow-hidden bg-[#0B1120] shrink-0">
                    {v.miniatura_url ? <img src={v.miniatura_url} alt={v.titulo} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-[10px] text-[#94A3B8]">{v.tipo === "short" ? "9:16" : "16:9"}</div>}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#2563EB]/25 text-[#38BDF8]">{v.tipo === "short" ? "Vertical" : "Escenario"}</span>
                      {activo && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 flex items-center gap-1"><Flame className="w-3 h-3" /> En primera fila</span>}
                    </div>
                    <p className="font-extrabold text-xs sm:text-sm truncate mt-1">{v.titulo}</p>
                    <p className="text-[11px] text-[#94A3B8]">@{v.creador} • {v.vistas || 0} vistas • {v.likes || 0} likes</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => aplicarImpulso(v, 24)} className="px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-amber-400 hover:text-slate-950 border border-[#2A3A54] text-[11px] font-extrabold flex items-center gap-1"><Clock className="w-3 h-3" /> 24h</button>
                  <button type="button" onClick={() => aplicarImpulso(v, 72)} className="px-2.5 py-1.5 rounded-lg bg-[#0B1120] hover:bg-amber-400 hover:text-slate-950 border border-[#2A3A54] text-[11px] font-extrabold flex items-center gap-1"><Sparkles className="w-3 h-3" /> 3 días</button>
                  {activo && <button type="button" onClick={() => aplicarImpulso(v, 0)} className="px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-300 border border-red-500/40 text-[11px] font-extrabold">Quitar</button>}
                  <button type="button" disabled={enviandoId === v.id} onClick={() => notificarComunidadUnica(v)} className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#FF6B00] text-white text-[11px] font-black flex items-center gap-1 shadow">
                    <Bell className="w-3 h-3" /> {enviandoId === v.id ? "Enviando..." : "Notificar 1 vez"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
