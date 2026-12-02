"use client";
import React, { useState } from "react";
import { Headset, X, Send, CheckCircle2 } from "lucide-react";

export function BotonSoporteOficial({ supabase, usuario }: { supabase: any; usuario: any }) {
  const [abierto, setAbierto] = useState(false);
  const [asunto, setAsunto] = useState("Talento Soporte — Consulta o solicitud de datos");
  const [mensaje, setMensaje] = useState("");
  const [enviado, setEnviado] = useState(false);

  const enviar = async () => {
    if (!mensaje.trim()) return;
    try {
      await supabase.from("notificaciones").insert({
        destinatario_username: "rutf_admin",
        actor_username: usuario?.username || "usuario_soporte",
        tipo: "reporte",
        mensaje: `[TALENTO SOPORTE] ${asunto}: ${mensaje.slice(0, 400)}`,
        leida: false,
      });
    } catch {}
    window.location.href = `mailto:delossantosmanuel892@://gmail.com{encodeURIComponent(asunto)}&body=${encodeURIComponent(mensaje)}`;
    setEnviado(true);
    setTimeout(() => { setEnviado(false); setAbierto(false); setMensaje(""); }, 1600);
  };

  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#2563EB] hover:brightness-110 border border-[#38BDF8]/60 text-white text-xs font-black shadow-[0_0_22px_rgba(56,189,248,0.35)] transition cursor-pointer">
        <span className="relative flex h-2.5 w-2.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#38BDF8] opacity-80" /><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#38BDF8]" /></span>
        <Headset className="w-4 h-4 text-[#38BDF8]" />
        <span>Talento Soporte</span>
      </button>
      {abierto && (
        <div onClick={() => setAbierto(false)} className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 text-left">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#0F172A] to-[#162032] border border-[#38BDF8]/40 p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5"><div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] flex items-center justify-center shadow-lg"><Headset className="w-5 h-5 text-white" /></div><div><h3 className="text-sm font-black">Talento Soporte • RUTF Talentico</h3><p className="text-[11px] text-[#38BDF8]">Atención directa: delossantosmanuel892@gmail.com</p></div></div>
              <button onClick={() => setAbierto(false)} className="p-1.5 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            {enviado ? (
              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center gap-2 text-xs font-bold text-emerald-300"><CheckCircle2 className="w-5 h-5" /><span>Solicitud enviada a Talento Soporte.</span></div>
            ) : (
              <>
                <input value={asunto} onChange={(e) => setAsunto(e.target.value)} className="w-full bg-[#0B1120] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white" placeholder="Asunto" />
                <div><textarea rows={5} maxLength={5000} value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder="Escribe aquí tu mensaje o solicitud de eliminación de datos..." className="w-full bg-[#0B1120] border border-slate-700 focus:border-[#38BDF8] rounded-xl p-3 text-xs text-white outline-none" /><div className="text-right text-[11px] text-slate-400 mt-1">{mensaje.length} / 5000 caracteres</div></div>
                <div className="flex justify-end gap-2"><button onClick={() => setAbierto(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer">Cancelar</button><button onClick={enviar} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#38BDF8] text-white text-xs font-black shadow-lg cursor-pointer"><Send className="w-3.5 h-3.5" /><span>Enviar a Talento Soporte</span></button></div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
