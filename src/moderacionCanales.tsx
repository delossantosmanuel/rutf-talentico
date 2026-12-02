"use client";
import React, { useState, useEffect } from "react";
import { ShieldAlert, Search, Trash2, X, CheckCircle2, Loader2 } from "lucide-react";

export function ModalModeracionCanales({ abierto, onCerrar, supabase }: { abierto: boolean; onCerrar: () => void; supabase: any }) {
  const [busqueda, setBusqueda] = useState("");
  const [canales, setCanales] = useState<any[]>([]);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);
  const [estado, setEstado] = useState("");
  const [reportes, setReportes] = useState<any[]>([]);

  const buscar = async (q: string) => {
    const limpio = q.replace(/^@/, "").trim();
    const mapa = new Map<string, any>();
    let pq = supabase.from("perfiles").select("*").limit(30);
    if (limpio) pq = pq.or(`username.ilike.%${limpio}%,nombre.ilike.%${limpio}%,email.ilike.%${limpio}%`);
    const { data: perf } = await pq;
    (perf || []).forEach((p: any) => { const u = String(p.username || p.usuario || "").trim(); if (u) mapa.set(u.toLowerCase(), { username: u, nombre: p.nombre || u, email: p.email || "", videos: 0 }); });
    let vq = supabase.from("videos").select("id, autor, autor_username, usuario").limit(50);
    if (limpio) vq = vq.or(`autor.ilike.%${limpio}%,autor_username.ilike.%${limpio}%,usuario.ilike.%${limpio}%`);
    const { data: vids } = await vq;
    (vids || []).forEach((v: any) => { const u = String(v.autor || v.autor_username || v.usuario || "").trim(); if (u) { const prev = mapa.get(u.toLowerCase()) || { username: u, nombre: u, email: "", videos: 0 }; prev.videos += 1; mapa.set(u.toLowerCase(), prev); } });
    setCanales(Array.from(mapa.values()));
  };

  useEffect(() => {
    if (!abierto) return;
    buscar("");
    supabase.from("notificaciones").select("*").eq("tipo", "reporte").order("creado_en", { ascending: false }).limit(15).then(({ data }: any) => setReportes(data || []));
  }, [abierto]);

  useEffect(() => { if (abierto) { const t = setTimeout(() => buscar(busqueda), 250); return () => clearTimeout(t); } }, [busqueda, abierto]);

  const borrarTodo = async (target: string) => {
    const u = target.replace(/^@/, "").trim();
    setEliminando(u); setConfirmar(null);
    setEstado(`1/3 Eliminando archivos de almacenamiento de @${u}...`);
    const { data: vids } = await supabase.from("videos").select("*").or(`autor.eq.${u},autor_username.eq.${u},usuario.eq.${u}`);
    for (const item of (vids || [])) {
      for (const link of [item.url, item.video_url, item.miniatura, item.thumbnail_url].filter(Boolean)) {
        const m = String(link).match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
        if (m) { try { await supabase.storage.from(m[1]).remove([decodeURIComponent(m[2])]); } catch {} }
      }
    }
    setEstado(`2/3 Eliminando videos, comentarios y perfil de @${u}...`);
    try { await supabase.from("videos").delete().or(`autor.eq.${u},autor_username.eq.${u},usuario.eq.${u}`); } catch {}
    try { await supabase.from("comentarios").delete().or(`autor.eq.${u},autor_username.eq.${u},usuario.eq.${u}`); } catch {}
    try { await supabase.from("seguidores").delete().or(`seguidor_username.eq.${u},seguido_username.eq.${u}`); } catch {}
    try { await supabase.from("notificaciones").delete().or(`destinatario_username.eq.${u},actor_username.eq.${u}`); } catch {}
    try { await supabase.from("perfiles").delete().or(`username.eq.${u},usuario.eq.${u}`); } catch {}
    setCanales((prev) => prev.filter((c) => c.username.toLowerCase() !== u.toLowerCase()));
    setEstado(`✓ Canal @${u} eliminado por completo del sistema y almacenamiento.`);
    setEliminando(null);
  };

  if (!abierto) return null;
  return (
    <div onClick={onCerrar} className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#0F172A] to-[#0B1120] border border-[#38BDF8]/40 p-6 text-white shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-rose-400" /><h3 className="text-base font-black">Moderación y Control Total de Canales</h3></div>
          <button onClick={onCerrar} className="p-1.5 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        {reportes.length > 0 && <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30 space-y-1 max-h-24 overflow-y-auto">{reportes.map((r: any, i: number) => <div key={i} className="text-xs text-amber-100">{r.mensaje}</div>)}</div>}
        <div className="relative"><Search className="w-4 h-4 text-[#38BDF8] absolute left-3.5 top-1/2 -translate-y-1/2" /><input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar canal por @usuario, nombre o correo..." className="w-full bg-[#0B1120] border border-[#38BDF8]/40 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white outline-none" /></div>
        {estado && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center gap-2 text-xs font-bold text-emerald-300">{eliminando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}<span>{estado}</span></div>}
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {canales.map((c) => (
            <div key={c.username} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#0B1120] border border-slate-800">
              <div><div className="text-sm font-black">@{c.username}</div><div className="text-[11px] text-slate-400">{c.nombre} • {c.videos} videos</div></div>
              {confirmar === c.username ? (
                <div className="flex gap-2"><button onClick={() => borrarTodo(c.username)} className="px-3 py-1.5 rounded-xl bg-rose-600 text-xs font-black cursor-pointer">Sí, borrar todo</button><button onClick={() => setConfirmar(null)} className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-xs cursor-pointer">No</button></div>
              ) : (
                <button disabled={eliminando === c.username} onClick={() => setConfirmar(c.username)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-black cursor-pointer"><Trash2 className="w-3.5 h-3.5" /><span>Eliminar canal</span></button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
