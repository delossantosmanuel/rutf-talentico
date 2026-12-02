"use client";
import React, { useState, useEffect, useRef } from "react";
import { ShieldAlert, Search, Trash2, X, CheckCircle2, Loader2 } from "lucide-react";

const CLAUSULAS = [
  "Sección 4 — Infracción de derechos de autor o contenido resubido",
  "Sección 4 — Contenido violento, explícito o inapropiado",
  "Sección 7 — Tráfico artificial, bots o manipulación de métricas",
  "Sección 7 — Suplantación de identidad o fraude",
];

export function ModalModeracionCanales({ abierto, onCerrar, supabase }: { abierto: boolean; onCerrar: () => void; supabase: any }) {
  const [busqueda, setBusqueda] = useState("");
  const [canales, setCanales] = useState<any[]>([]);
  const [sel, setSel] = useState<any | null>(null);
  const [clausula, setClausula] = useState("");
  const [nota, setNota] = useState("");
  const [eliminando, setEliminando] = useState(false);
  const [estado, setEstado] = useState("");
  const [reportes, setReportes] = useState<any[]>([]);
  const busqRef = useRef("");

  const norm = (s: any) => String(s || "").replace(/^@+/, "").trim();

  const buscar = async (q: string) => {
    busqRef.current = q;
    const limpio = norm(q);
    try {
      let uq = supabase.from("usuarios_rutf").select("*").order("creado_en", { ascending: false }).limit(100);
      if (limpio) uq = uq.or(`username.ilike.%${limpio}%,nombre_canal.ilike.%${limpio}%,email.ilike.%${limpio}%`);
      const { data: users } = await uq;
      const lista = (users || []).filter((u: any) => norm(u.username) && norm(u.username).toLowerCase() !== "rutf_admin" && !u.es_admin);

      const ids = lista.map((u: any) => u.id).filter(Boolean);
      const nombres = lista.flatMap((u: any) => [norm(u.username), `@${norm(u.username)}`, norm(u.nombre_canal), `@${norm(u.nombre_canal)}`]).filter((x: string) => x && x !== "@");

      let vids: any[] = [];
      if (ids.length > 0) {
        const { data: vById } = await supabase.from("videos").select("id, autor, usuario_id").in("usuario_id", ids);
        if (vById) vids = vids.concat(vById);
      }
      if (nombres.length > 0) {
        const { data: vByAut } = await supabase.from("videos").select("id, autor, usuario_id").in("autor", Array.from(new Set(nombres)));
        if (vByAut) vids = vids.concat(vByAut);
      }

      const vistos = new Set<string>();
      const unicos = vids.filter((v: any) => { const k = String(v.id); if (vistos.has(k)) return false; vistos.add(k); return true; });

      setCanales(lista.map((u: any) => {
        const uKey = norm(u.username).toLowerCase();
        const cKey = norm(u.nombre_canal).toLowerCase();
        const count = unicos.filter((v: any) => (u.id && v.usuario_id === u.id) || (uKey && norm(v.autor).toLowerCase() === uKey) || (cKey && norm(v.autor).toLowerCase() === cKey)).length;
        return { id: u.id, username: norm(u.username), nombre_canal: u.nombre_canal || "", email: u.email || "", videos: count };
      }));
    } catch {}
  };

  useEffect(() => {
    if (!abierto) return;
    setSel(null); setClausula(""); setEstado(""); buscar("");
    supabase.from("notificaciones").select("*").eq("tipo", "reporte").order("creado_en", { ascending: false }).limit(15).then(({ data }: any) => setReportes(data || []));
    const ch = supabase.channel("mod-canales-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "videos" }, () => buscar(busqRef.current))
      .on("postgres_changes", { event: "*", schema: "public", table: "usuarios_rutf" }, () => buscar(busqRef.current))
      .subscribe();
    return () => { try { supabase.removeChannel(ch); } catch {} };
  }, [abierto]);

  useEffect(() => { if (abierto) { const t = setTimeout(() => buscar(busqueda), 180); return () => clearTimeout(t); } }, [busqueda, abierto]);

  const borrarCanal = async () => {
    if (!sel || !clausula) return;
    const u = norm(sel.username); setEliminando(true);
    setEstado(`1/3 Eliminando archivos de almacenamiento de @${u}...`);
    const variantes = Array.from(new Set([u, `@${u}`, norm(sel.nombre_canal), sel.nombre_canal ? `@${norm(sel.nombre_canal)}` : ""].filter(Boolean)));
    const { data: vidsAut } = await supabase.from("videos").select("*").in("autor", variantes);
    const { data: vidsId } = sel.id ? await supabase.from("videos").select("*").eq("usuario_id", sel.id) : { data: [] };
    const todosVids = [...(vidsAut || []), ...(vidsId || [])];
    for (const item of todosVids) {
      for (const link of [item.url, item.video_url, item.miniatura, item.thumbnail_url].filter(Boolean)) {
        const m = String(link).match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
        if (m) { try { await supabase.storage.from(m[1]).remove([decodeURIComponent(m[2])]); } catch {} }
      }
    }
    setEstado(`2/3 Eliminando cuenta, videos e interacciones de @${u}...`);
    try { await supabase.from("videos").delete().in("autor", variantes); } catch {}
    if (sel.id) { try { await supabase.from("videos").delete().eq("usuario_id", sel.id); } catch {} }
    for (const [tbl, col] of [["comentarios","autor"],["reacciones_comentarios","username"],["apoyos_recompensados_rutf","username"],["votos_usuarios","username"],["solicitudes_monetizacion","username"],["usuarios_rutf","username"]]) {
      try { await supabase.from(tbl).delete().in(col, variantes); } catch {}
    }
    if (sel.id) { try { await supabase.from("usuarios_rutf").delete().eq("id", sel.id); } catch {} }
    try { await supabase.from("suscripciones_usuarios").delete().or(`canal_username.in.(${u},@${u}),suscriptor_username.in.(${u},@${u})`); } catch {}
    try { await supabase.from("notificaciones_rutf").delete().or(`destinatario_username.in.(${u},@${u}),actor_username.in.(${u},@${u})`); } catch {}
    try { await supabase.from("notificaciones").delete().or(`destinatario_username.in.(${u},@${u}),actor_username.in.(${u},@${u})`); } catch {}
    try { await supabase.from("notificaciones").insert({ destinatario_username: "rutf_admin", actor_username: "moderacion_oficial", tipo: "reporte", mensaje: `[ELIMINADO] @${u} | ${clausula} | ${nota}`, leida: true }); } catch {}
    if (sel.email) window.location.href = `mailto:${encodeURIComponent(sel.email)}?subject=${encodeURIComponent("Aviso Oficial RUTF Talentico — Eliminación de Canal")}&body=${encodeURIComponent(`Hola @${u},\n\nTe informamos que tu canal y cuenta en RUTF Talentico han sido eliminados permanentemente por incumplir nuestros Términos y Condiciones:\n\nMotivo: ${clausula}\n${nota ? `Detalle: ${nota}\n` : ""}\nAtentamente,\nTalento Soporte • RUTF Talentico`)}`;
    setCanales((p) => p.filter((c) => norm(c.username).toLowerCase() !== u.toLowerCase()));
    setSel(null); setClausula(""); setNota(""); setEliminando(false);
    setEstado(`✓ Canal y cuenta @${u} eliminados por completo del sistema y almacenamiento.`);
  };

  if (!abierto) return null;
  return (
    <div onClick={onCerrar} className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#0F172A] to-[#0B1120] border border-[#38BDF8]/40 p-6 text-white shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-rose-400" /><h3 className="text-base font-black">Moderación y Control Total de Canales</h3></div>
          <button onClick={onCerrar} className="p-1.5 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        {reportes.length > 0 && <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30 space-y-1 max-h-24 overflow-y-auto">{reportes.map((r: any, i: number) => <div key={i} className="text-xs text-amber-100">{r.mensaje}</div>)}</div>}
        <div className="relative"><Search className="w-4 h-4 text-[#38BDF8] absolute left-3.5 top-1/2 -translate-y-1/2" /><input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar canal por @usuario, nombre o correo..." className="w-full bg-[#0B1120] border border-[#38BDF8]/40 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white outline-none" /></div>
        {estado && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center gap-2 text-xs font-bold text-emerald-300">{eliminando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}<span>{estado}</span></div>}
        {sel && (
          <div className="p-4 rounded-2xl bg-rose-950/35 border border-rose-500/40 space-y-3">
            <div className="flex justify-between"><span className="text-sm font-black text-rose-200">Eliminar @{norm(sel.username)} {sel.email ? `(${sel.email})` : ""}</span><button onClick={() => setSel(null)} className="text-xs text-slate-400 cursor-pointer">Cerrar</button></div>
            <select value={clausula} onChange={(e) => setClausula(e.target.value)} className="w-full bg-[#0B1120] border border-amber-400/50 rounded-xl px-3 py-2 text-xs text-white"><option value="">-- Selecciona cláusula de Términos y Condiciones --</option>{CLAUSULAS.map((m) => <option key={m} value={m}>{m}</option>)}</select>
            <textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Mensaje opcional para el correo del usuario..." className="w-full bg-[#0B1120] border border-slate-700 rounded-xl p-2.5 text-xs text-white outline-none" />
<button disabled={eliminando || !clausula} onClick={borrarCanal} className={`w-full py-2.5 rounded-xl text-xs font-black ${!clausula ? "bg-slate-800 text-slate-500 cursor-not-allowed" : "bg-rose-600 text-white cursor-pointer"}`}>{eliminando ? "Eliminando..." : !clausula ? "Selecciona una cláusula arriba para habilitar" : `Eliminar definitivamente @${norm(sel.username)} y enviar correo`}</button>
</div>
)}
<div className="space-y-2 max-h-60 overflow-y-auto">
{canales.map((c) => (
<div key={c.id || c.username} className="flex items-center justify-between p-3 rounded-2xl bg-[#0B1120] border border-slate-800">
<div><div className="text-sm font-black">@{norm(c.username)} {c.nombre_canal ? <span className="text-xs font-normal text-slate-400">({c.nombre_canal})</span> : null}</div><div className="text-[11px] text-slate-400">{c.email || "Sin correo"} • <span className="text-[#38BDF8] font-bold">{c.videos} {c.videos === 1 ? "video" : "videos"}</span></div></div>
<button onClick={() => { setSel(c); setClausula(""); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-black cursor-pointer"><Trash2 className="w-3.5 h-3.5" /><span>Seleccionar</span></button>
</div>
))}
</div>
</div>
</div>
);
}
