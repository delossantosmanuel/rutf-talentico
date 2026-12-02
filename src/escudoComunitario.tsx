"use client";
import React, { useState, useEffect } from "react";
import { ShieldAlert, Ban, X, CheckCircle2 } from "lucide-react";

export function obtenerBloqueados(): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem("rutf_bloqueados") || "[]"); } catch { return []; }
}

export function EscudoComunitario({
  supabase,
  usuario,
  objetivoAutor,
  objetivoTitulo,
  objetivoId,
  tipo = "video",
  onBloqueoCambio,
  compacto = false,
}: {
  supabase: any;
  usuario: any;
  objetivoAutor: string;
  objetivoTitulo?: string;
  objetivoId: string;
  tipo?: "video" | "comentario";
  onBloqueoCambio?: () => void;
  compacto?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("Contenido inapropiado o sensible");
  const [enviado, setEnviado] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);

  const autorLimpio = String(objetivoAutor || "").replace(/^@/, "").trim();

  useEffect(() => {
    setBloqueado(obtenerBloqueados().includes(autorLimpio.toLowerCase()));
  }, [autorLimpio]);

  if (!autorLimpio || (usuario?.username && usuario.username.toLowerCase() === autorLimpio.toLowerCase())) {
    return null;
  }

  const enviarReporte = async () => {
    try {
      await supabase.from("notificaciones").insert({
        destinatario_username: "rutf_admin",
        actor_username: usuario?.username || "visitante",
        tipo: "reporte",
        mensaje: `[REPORTE ${tipo.toUpperCase()}] @${autorLimpio}: ${motivo} | Ref: ${objetivoTitulo || objetivoId}`,
        leida: false,
      });
    } catch {}
    setEnviado(true);
    setTimeout(() => { setEnviado(false); setAbierto(false); }, 1600);
  };

  const alternarBloqueo = () => {
    const lista = obtenerBloqueados();
    const key = autorLimpio.toLowerCase();
    const nueva = lista.includes(key) ? lista.filter((x) => x !== key) : [...lista, key];
    localStorage.setItem("rutf_bloqueados", JSON.stringify(nueva));
    setBloqueado(nueva.includes(key));
    if (onBloqueoCambio) onBloqueoCambio();
  };

  return (
    <>
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setAbierto(true); }}
          className={compacto
            ? "inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-amber-400 px-1.5 py-0.5 rounded-md hover:bg-amber-500/10 transition cursor-pointer"
            : "flex items-center gap-1.5 bg-[#0B1120] text-amber-300 border border-amber-500/30 hover:border-amber-400 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer"}
          title="Denunciar contenido"
        >
          <ShieldAlert className={compacto ? "w-3 h-3" : "w-4 h-4"} />
          <span>Denunciar</span>
        </button>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); alternarBloqueo(); }}
          className={compacto
            ? `inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md transition cursor-pointer ${bloqueado ? "bg-rose-600/20 text-rose-300" : "text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"}`
            : `flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${bloqueado ? "bg-rose-600 text-white border-rose-500" : "bg-[#0B1120] text-rose-300 border-rose-500/30 hover:border-rose-400"}`}
          title="Bloquear este canal"
        >
          <Ban className={compacto ? "w-3 h-3" : "w-4 h-4"} />
          <span>{bloqueado ? "Bloqueado" : "Bloquear"}</span>
        </button>
      </div>

      {abierto && (
        <div
          onClick={(e) => { e.stopPropagation(); setAbierto(false); }}
          className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-gradient-to-b from-[#0F172A] to-[#162032] border border-[#38BDF8]/40 p-5 text-white shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400 font-black text-sm">
                <ShieldAlert className="w-5 h-5" />
                <span>Escudo Comunitario RUTF</span>
              </div>
              <button onClick={() => setAbierto(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Denunciar {tipo} de <strong className="text-[#38BDF8]">@{autorLimpio}</strong> para revisión inmediata del equipo de moderación:
            </p>
            {enviado ? (
              <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center gap-2 text-emerald-300 text-xs font-bold">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Reporte enviado. Revisaremos este contenido de inmediato.</span>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {[
                    "Contenido inapropiado o sensible",
                    "Spam, engaño o enlaces maliciosos",
                    "Acoso, odio o lenguaje ofensivo",
                    "Infracción de derechos de autor",
                  ].map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => setMotivo(op)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${motivo === op ? "bg-[#2563EB]/25 border-[#38BDF8] text-white" : "bg-[#0B1120] border-slate-700 text-slate-300 hover:border-slate-500"}`}
                    >
                      {op}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAbierto(false)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={enviarReporte}
                    className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-[#FF6B00] to-[#F59E0B] text-white shadow-lg cursor-pointer"
                  >
                    Enviar denuncia
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
