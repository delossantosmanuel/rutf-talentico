"use client";
import { IDIOMAS_MUNDO, obtenerNombreIdioma, aplicarIdiomaPlataforma } from "./idiomas";

import { useState, useRef, useEffect } from "react";
import {
  Camera,
  CheckCircle2,
  Play,
  Eye,
  Save,
  ArrowLeft,
  Video, VideoOff,
  MoreVertical,
  Edit3,
  Info, Globe, Check, Search,
   LogOut,
  X,
  Tv,
  Monitor,
  Smartphone,
    Trash2,
  Share2,

} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Share } from "@capacitor/share";
import { Capacitor } from "@capacitor/core";


export type PerfilCanal = {
  id: string;
  username: string;
  email: string;
  es_fundador?: boolean;
  nombre_canal?: string;
  bio?: string;
  avatar_url?: string;
  banner_url?: string;
  tema_banner?: string;
  created_at?: string;
    creado_en?: string;

};

type VideoCanal = {
  id: string;
  titulo: string;
  video_url: string;
  miniatura_url?: string | null;
  descripcion?: string | null;
  etiquetas?: string | null;
  tipo?: string;
  vistas?: number;
  likes?: number;
  creado_en?: string;
};

const ESENCIAS_RUTF = [
  "Ritmo y Voz",
  "Arte Visual",
  "Escena y Humor",
  "Acción y Deporte",
  "Mente e Innovación",
  "Saber y Guía",
  "Mundo y Vida",
];

type Props = {
  supabase: any;
  perfil: PerfilCanal;
  videos: VideoCanal[];
  seguidores: number;
  onActualizarPerfil: (p: PerfilCanal) => void;
  onAbrirVideo: (v: VideoCanal) => void;
  onRecargar: () => void;
  onVolver?: () => void;
  onAbrirSubir?: () => void;
  onCerrarSesion?: () => void;
  soloLectura?: boolean;
  esFan?: boolean;
onToggleFan?: () => void;


};

async function comprimirImagen(archivo: File, maxAncho: number, calidad = 0.84, encuadreBanner?: { x: number; y: number }): Promise<Blob> {

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(archivo);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let ancho = img.width;
      let alto = img.height;
      if (ancho > maxAncho) {
        alto = Math.round((alto * maxAncho) / ancho);
        ancho = maxAncho;
      }
      const canvas = document.createElement("canvas");
      canvas.width = ancho;
      canvas.height = alto;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(archivo);
        return;
      }
      ctx.drawImage(img, 0, 0, ancho, alto);
      canvas.toBlob(
        (blob) => {
          resolve(blob || archivo);
        },
        "image/jpeg",
        calidad
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(archivo);
    };
    img.src = url;
  });
}

export default function EstudioCanal({
  supabase,
  perfil,
  videos,
  seguidores,
  onActualizarPerfil,
  onAbrirVideo,
  onRecargar,
  onVolver,
  onAbrirSubir,
  onCerrarSesion,
  soloLectura = false,
  esFan = false,
onToggleFan,


}: Props) {
  const [nombreCanal, setNombreCanal] = useState(
    perfil.nombre_canal || perfil.username.replace("@", "")
  );
  const [bio, setBio] = useState(perfil.bio || "");
  useEffect(() => { setBio(perfil.bio || ""); setNombreCanal(perfil.nombre_canal || ""); }, [perfil.id, perfil.bio, perfil.nombre_canal]);
  const [avatarUrl, setAvatarUrl] = useState(perfil.avatar_url || "");
  const [bannerUrl, setBannerUrl] = useState(perfil.banner_url || "");
  const [guardando, setGuardando] = useState(false);
  const [esenciaPrincipal, setEsenciaPrincipal] = useState<string>(() => (typeof window !== "undefined" ? localStorage.getItem("rutf_esencia_" + perfil.username.toLowerCase()) || "" : ""));
  const [subiendoImg, setSubiendoImg] = useState<"avatar" | "banner" | null>(null);
  const [barraActualizada, setBarraActualizada] = useState(false);
  const [editorAbierto, setEditorAbierto] = useState(false);
  const [menuOpciones, setMenuOpciones] = useState(false);
  const [modalInfoCanal, setModalInfoCanal] = useState(false);
  const [modalIdioma, setModalIdioma] = useState(false);
  const [idiomaActivo, setIdiomaActivo] = useState(() => (typeof window !== "undefined" ? localStorage.getItem("rutf_idioma") || "es" : "es"));
  const [idiomaTemp, setIdiomaTemp] = useState(() => (typeof window !== "undefined" ? localStorage.getItem("rutf_idioma") || "es" : "es"));
  const [busquedaIdioma, setBusquedaIdioma] = useState("");
  const [aplicandoIdioma, setAplicandoIdioma] = useState(false);
    const [menuVideoId, setMenuVideoId] = useState<string | null>(null);
  const [videoAEliminar, setVideoAEliminar] = useState<VideoCanal | null>(null);
  const [eliminandoVideo, setEliminandoVideo] = useState(false);
  const [videoAEditar, setVideoAEditar] = useState<VideoCanal | null>(null);
  const [editTitulo, setEditTitulo] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editEsencia, setEditEsencia] = useState("Mente e Innovación");
  const [editMiniaturaFile, setEditMiniaturaFile] = useState<File | null>(null);
  const [editMiniaturaPreview, setEditMiniaturaPreview] = useState<string | null>(null);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [edicionExitosa, setEdicionExitosa] = useState(false);
  const abrirEstudioEdicion = (v: VideoCanal) => {
    setVideoAEditar(v); setEditTitulo(v.titulo || ""); setEditDesc(v.descripcion || "");
    setEditEsencia(v.etiquetas || "Mente e Innovación"); setEditMiniaturaFile(null);
    setEditMiniaturaPreview(v.miniatura_url || null); setEdicionExitosa(false);
  };

  const [bannerPendiente, setBannerPendiente] = useState<{ archivo: File; preview: string } | null>(null);
  const [vistaDispositivo, setVistaDispositivo] = useState<"tv" | "pc" | "movil">("movil");
  const [bannerOffset, setBannerOffset] = useState({ x: 50, y: 50 });
  const arrastreRef = useRef<{ activo: boolean; startX: number; startY: number; origX: number; origY: number }>({
    activo: false,
    startX: 0,
    startY: 0,
    origX: 50,
    origY: 50,
  });

  const inputAvatarRef = useRef<HTMLInputElement>(null);
  const inputBannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (perfil.avatar_url !== undefined) setAvatarUrl(perfil.avatar_url || "");
    if (perfil.banner_url !== undefined) setBannerUrl(perfil.banner_url || "");
  }, [perfil.avatar_url, perfil.banner_url]);

  const inicialesCanal = perfil.username.replace("@", "").slice(0, 2).toUpperCase();
  const vistasTotales = videos.reduce((acc, v) => acc + (v.vistas || 0), 0);

  const subirImagen = async (archivo: File, tipo: "avatar" | "banner") => {
    setSubiendoImg(tipo);
    try {
      const optimizado = await comprimirImagen(archivo, tipo === "avatar" ? 512 : 1400, 0.84);
      const { data: dataR2, error: errR2 } = await supabase.functions.invoke("firmar-r2", {
        body: { carpeta: tipo === "avatar" ? "avatares" : "banners", nombreArchivo: `${perfil.id}_${tipo}_${Date.now()}.jpg` },
      });
      if (errR2 || !dataR2?.uploadUrl) {
        alert("No se pudo preparar la imagen: " + (errR2?.message || dataR2?.error || "Error R2"));
        return;
      }
      const putR2 = await fetch(dataR2.uploadUrl, { method: "PUT", body: await optimizado.arrayBuffer() });
      if (!putR2.ok) {
        alert(`No se pudo subir la imagen a R2 (${putR2.status}).`);
        return;
      }
      const urlPublica = `${dataR2.publicUrl}?t=${Date.now()}`;

      if (tipo === "avatar") {
        setAvatarUrl(urlPublica);
      } else {
        setBannerUrl(urlPublica);
      }

      const campo = tipo === "avatar" ? { avatar_url: urlPublica } : { banner_url: urlPublica };
      const { data: actualizado } = await supabase
        .from("usuarios_rutf")
        .update(campo)
        .eq("id", perfil.id)
        .select("*")
        .single();

      const perfilFinal = actualizado || { ...perfil, ...campo };
      localStorage.setItem("rutf_sesion", JSON.stringify(perfilFinal));
      onActualizarPerfil(perfilFinal);

      setBarraActualizada(true);
      setTimeout(() => setBarraActualizada(false), 3000);
    } finally {
      setSubiendoImg(null);
    }
  };

  const guardarCambios = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const bioLimpia = bio.trim().slice(0, 1000);
      if (typeof window !== "undefined") localStorage.setItem("rutf_esencia_" + perfil.username.toLowerCase(), esenciaPrincipal);
      const nombreLimpio = nombreCanal.trim() || perfil.username.replace("@", "");
      const { data: actualizado, error } = await supabase
        .from("usuarios_rutf")
        .update({
          nombre_canal: nombreLimpio,
          bio: bioLimpia,
        })
        .eq("id", perfil.id)
        .select("*")
        .single();

      if (error) {
        alert("Error al guardar cambios: " + error.message);
        return;
      }

      if (actualizado) {
        localStorage.setItem("rutf_sesion", JSON.stringify(actualizado));
        onActualizarPerfil(actualizado);
      }
      setEditorAbierto(false);
      setBarraActualizada(true);
      setTimeout(() => setBarraActualizada(false), 3500);
      onRecargar();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-5">
      {barraActualizada && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-emerald-600 text-white text-xs font-black py-2 px-4 text-center shadow-lg">
          Cambios guardados correctamente
        </div>
      )}

      <div className="sticky top-0 z-30 -mx-4 px-4 py-2.5 bg-[#0B1120]/95 backdrop-blur-md border-b border-[#2A3A54] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {onVolver && (
              <button
                type="button"
                onClick={onVolver}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E293B] hover:bg-slate-200 text-[#F8FAFC] text-xs font-extrabold transition shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0"><div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpciones(!menuOpciones)}
                aria-label="Opciones del canal"
                className="p-1.5 rounded-full hover:bg-[#1E293B] text-[#CBD5E1] transition"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {menuOpciones && (
                <div className="absolute right-0 top-10 w-52 bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] rounded-2xl shadow-xl py-1.5 z-40 text-xs font-bold text-[#CBD5E1]">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpciones(false);
                      setModalInfoCanal(true);
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#0B1120] flex items-center gap-2"
                  >
                    <Info className="w-4 h-4 text-blue-600" />
                    <span>Información del canal</span>
                 

                  </button>
                  {!soloLectura && (

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpciones(false);
                      setEditorAbierto(!editorAbierto);
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#0B1120] flex items-center gap-2"
                  >
                    <Edit3 className="w-4 h-4 text-[#94A3B8]" />
                    <span>{editorAbierto ? "Cerrar edición" : "Editar canal"}</span>
                  </button>
                  )}

                                      <button
                      type="button"
                      onClick={() => {
                        setMenuOpciones(false);
                        setIdiomaTemp(idiomaActivo);
                        setBusquedaIdioma("");
                        setModalIdioma(true);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-[#0B1120] flex items-center justify-between gap-2 border-t border-[#2A3A54]/70"
                    >
                      <span className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-[#FF6B00]" />
                        <span>Idioma del Escenario</span>
                      </span>
                      <span data-sin-traducir="true" className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#1E293B] text-[#3B82F6]">
                        {obtenerNombreIdioma(idiomaActivo)}
                      </span>
                    </button>
                    {onCerrarSesion && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpciones(false);
                        onCerrarSesion();
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-red-50 text-red-600 flex items-center gap-2 border-t border-slate-100"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Cerrar sesión</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        </div>

               <div className="relative rounded-[18px] p-[1.5px] bg-gradient-to-r from-[#2563EB] via-[#2A3A54] to-[#FF6B00] shadow-xl">
        <div className="bg-[#162032] rounded-[17px] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="relative shrink-0">
              <div
                onClick={() => !soloLectura && inputAvatarRef.current?.click()}
                className={"relative w-24 h-24 sm:w-28 sm:h-28 aspect-square rounded-full p-[3px] bg-gradient-to-tr from-[#2563EB] to-[#FF6B00] shadow-lg " + (!soloLectura ? "cursor-pointer group" : "")}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0B1120] text-[#F8FAFC] font-black text-2xl flex items-center justify-center relative">
                  {(avatarUrl || (perfil.username.toLowerCase() === "@rutftalentico" ? "/icon.png" : "")) ? (<img src={avatarUrl || "/icon.png"}
                      alt=""
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                  {!avatarUrl && perfil.username.toLowerCase() !== "@rutftalentico" && <span>{inicialesCanal}</span>}
                  {!soloLectura && (
                    <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                      <Camera className="w-5 h-5 text-white" />
                    </div>
                  )}
                </div>
              </div>
              {(Boolean(perfil.es_fundador) || (perfil.username.toLowerCase() === "@rutftalentico" )) && (
                <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0B1120] border border-[#2A3A54] flex items-center justify-center shadow-md">
                  <CheckCircle2 className="w-4 h-4 text-[#2563EB] fill-[#2563EB]/20" />
                </span>
              )}
              {!soloLectura && (
                <input
                  ref={inputAvatarRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) subirImagen(f, "avatar");
                    e.target.value = "";
                  }}
                />
              )}
            </div>

            <div className="flex-1 min-w-0 text-center sm:text-left space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-black text-[#F8FAFC] tracking-tight truncate">
                    {nombreCanal}
                  </h2>
                  {(Boolean(perfil.es_fundador) || (perfil.username.toLowerCase() === "@rutftalentico" )) && (
                    <span className="px-2 py-0.5 rounded-full bg-[#2563EB]/20 border border-[#2563EB]/40 text-[#60A5FA] text-[10px] font-black uppercase tracking-wider">
                      Oficial
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-[#94A3B8]">
                  {perfil.username} • {seguidores} {seguidores === 1 ? "Fan" : "Fans"}
                </p>
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-2.5 flex-wrap">
                {soloLectura ? (
                  <button
                    type="button"
                    onClick={onToggleFan}
                    className={"px-5 py-2 rounded-full text-xs font-black transition cursor-pointer " + (esFan ? "bg-[#0B1120] text-[#F8FAFC] border border-[#2A3A54] hover:border-[#FF6B00]" : "bg-gradient-to-r from-[#2563EB] to-[#FF6B00] hover:opacity-95 text-white shadow-md")}
                  >
                    {esFan ? "Eres Fan ✓" : "Hazte Fan"}
                  </button>
                ) : (
                  <>
                    {onAbrirSubir && (
                      <button
                        type="button"
                        onClick={onAbrirSubir}
                        className="rutf-shimmer inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#2563EB] to-[#FF6B00] hover:opacity-95 text-white text-[11px] font-extrabold shadow-sm transition cursor-pointer"
                      >
                        <Video className="w-3 h-3" strokeWidth={2} /><span>Subir Video</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditorAbierto(!editorAbierto)}
                      className="px-4 py-2 rounded-full bg-[#0B1120] border border-[#2A3A54] hover:border-[#2563EB] text-[#F8FAFC] text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>{editorAbierto ? "Cancelar" : "Editar Descripción"}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#2A3A54] rounded-[14px] bg-[#0B1120]/80 border border-[#2A3A54] py-3 text-center">
            <div className="px-2">
              <p className="text-base sm:text-lg font-black text-[#F8FAFC]">{videos.length}</p>
              <p className="text-[10px] sm:text-xs font-bold text-[#94A3B8] uppercase tracking-wider">Videos</p>
            </div>
            <div className="px-2">
              <p className="text-base sm:text-lg font-black text-[#FF6B00]">{seguidores}</p>
              <p className="text-[10px] sm:text-xs font-bold text-[#94A3B8] uppercase tracking-wider">{seguidores === 1 ? "Fan" : "Fans"}</p>
            </div>
            <div className="px-2">
              <p className="text-base sm:text-lg font-black text-[#60A5FA]">
                {videos.reduce((acc, item) => acc + (item.vistas || 0), 0)}
              </p>
              <p className="text-[10px] sm:text-xs font-bold text-[#94A3B8] uppercase tracking-wider">Alcance Total</p>
            </div>
          </div>

                              {esenciaPrincipal && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/40 text-[#34D399] text-xs font-extrabold">
              <span>✦ Esencia: {esenciaPrincipal}</span>
            </div>
          )}

          <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            {(() => { const txt = (bio || (!soloLectura ? "Agrega tu descripción y haz destacar tu talento." : "Este canal aún no ha agregado una descripción.")).trim(); return txt.length > 68 ? (<>{txt.slice(0, 68).trim()}... <button type="button" onClick={() => setModalInfoCanal(true)} className="text-[#3B82F6] font-bold hover:underline ml-1 cursor-pointer">más</button></>) : txt; })()}
          </p>

          {editorAbierto && !soloLectura && (
            <form onSubmit={guardarCambios} className="pt-2 space-y-3 border-t border-[#2A3A54]">
                            <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <label className="text-xs font-black text-[#F8FAFC] block">Define tu Esencia</label>
                    <span className="text-[11px] text-[#94A3B8]">Selecciona tu talento principal para conectar con tu audiencia</span>
                  </div>
                  {esenciaPrincipal ? (
                    <span className="text-[11px] font-extrabold text-[#10B981]">✓ {esenciaPrincipal}</span>
                  ) : (
                    <span className="text-[11px] font-semibold text-amber-400">Aún no has definido tu esencia</span>
                  )}
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar">
                  {ESENCIAS_RUTF.map((item) => {
                    const activa = esenciaPrincipal === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setEsenciaPrincipal(item)}
                        className={"shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition cursor-pointer inline-flex items-center gap-1.5 " + (activa ? "bg-[#10B981] border-[#10B981] text-white shadow-md shadow-[#10B981]/30" : "bg-[#0B1120] border-[#2A3A54] text-[#CBD5E1] hover:border-[#10B981]/60")}
                      >
                        {activa && <span>✓</span>}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-[#F8FAFC]">Descripción del canal</label>
                <span className="text-[11px] font-bold text-[#94A3B8]">{bio.length}/1000</span>
              </div>
              <textarea
                rows={4}
                maxLength={1000}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Cuéntale al mundo sobre tu talento y el contenido de tu canal..."
                className="w-full rounded-xl bg-[#0B1120] border border-[#2A3A54] focus:border-[#FF6B00] p-3 text-xs sm:text-sm text-[#F8FAFC] placeholder:text-[#94A3B8] outline-none resize-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditorAbierto(false)}
                  className="px-4 py-2 rounded-full bg-[#0B1120] border border-[#2A3A54] text-xs font-bold text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="px-5 py-2 rounded-full bg-gradient-to-r from-[#2563EB] to-[#FF6B00] hover:opacity-95 text-white text-xs font-black shadow-md transition cursor-pointer disabled:opacity-60"
                >
                  {guardando ? "Guardando..." : "Activar mi Esencia"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <div className="bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] rounded-[18px] p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="text-base font-black text-[#F8FAFC]">
          {(!soloLectura || videos.length > 0) && (soloLectura ? "Videos Publicados (" + videos.length + ")" : "Mis Videos Publicados (" + videos.length + ")")}
        </h3>

        {videos.length === 0 ? (
              <div className="py-3 flex flex-col items-center text-center gap-2.5">
                <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed max-w-sm">
                  {!soloLectura ? "Sube tu primer video y empieza a monetizar tu talento" : (<span className="inline-flex flex-col items-center gap-2"><span className="w-11 h-11 rounded-full bg-[#0B1120] border border-[#2A3A54] flex items-center justify-center text-[#64748B]"><VideoOff className="w-5 h-5" /></span><span>Este canal aún no ha subido ningún video</span></span>)}
                </p>
                {!soloLectura && onAbrirSubir && (
                  <button
                    type="button"
                    onClick={onAbrirSubir}
                    className="group relative overflow-hidden inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-extrabold shadow-sm hover:opacity-95 transition"
                  >
                    <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                    <Video className="w-4 h-4" strokeWidth={2} />
                    <span>Subir</span>
                  </button>
                )}
              </div>
            ) : (


          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {videos.map((v) => (
                           <div
                key={v.id}
                className="group relative border border-[#2A3A54] rounded-2xl overflow-visible hover:shadow-md transition bg-[#0B1120]"
              >
                <div
                  onClick={() => onAbrirVideo(v)}
                  className="relative aspect-video bg-gradient-to-br from-[#1E293B] via-[#2563EB]/30 to-[#FF6B00]/25 rounded-t-2xl overflow-hidden cursor-pointer group"
                >
                  {!soloLectura && (<button type="button" onClick={(e) => { e.stopPropagation(); abrirEstudioEdicion(v); }} className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5 bg-[#0B1120]/90 hover:bg-gradient-to-r hover:from-[#2563EB] hover:to-[#FF6B00] text-[#F8FAFC] px-3 py-1.5 rounded-full text-[11px] font-black border border-[#38BDF8]/50 shadow-lg backdrop-blur-md transition"><span className="relative flex items-center justify-center"><span className="animate-ping absolute inline-flex h-4 w-4 rounded-full bg-[#38BDF8] opacity-40"></span><img src="/icon.png" alt="RT" className="relative w-4 h-4 rounded-full ring-1 ring-[#38BDF8]" /></span><span>Estudio RT • Editar</span></button>)}
                        {v.miniatura_url ? (
                    <img
                      src={v.miniatura_url}
                      alt={v.titulo}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <video
                      src={`${v.video_url}#t=0.5`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      preload="metadata"
                      muted
                      playsInline
                    />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                    <div className="w-10 h-10 rounded-full bg-[#162032]/90 text-[#F8FAFC] flex items-center justify-center shadow">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>

                <div className="p-3 flex items-start justify-between gap-2">
                  <div onClick={() => onAbrirVideo(v)} className="min-w-0 flex-1 cursor-pointer">
                    <p className="text-xs font-extrabold text-[#F8FAFC] line-clamp-1">{v.titulo}</p>
                    <p className="text-[11px] font-bold text-[#94A3B8] mt-1 flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      <span>{(v.vistas || 0).toLocaleString()} visualizaciones</span>
                    </p>
                  </div>
{!soloLectura && (
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      aria-label="Opciones del video"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuVideoId(menuVideoId === v.id ? null : v.id);
                      }}
                      className="p-1.5 rounded-full hover:bg-slate-200 text-[#94A3B8] transition"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {menuVideoId === v.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 bottom-8 w-44 bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] rounded-xl shadow-xl py-1 z-30"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setMenuVideoId(null);
                            setVideoAEliminar(v);
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-extrabold text-red-600 hover:bg-red-50 flex items-center gap-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar video</span>
                        </button>
                                                </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>






                 {modalIdioma && (
        <div className="fixed inset-0 z-50 bg-[#162032] overflow-y-auto flex flex-col">
          <div className="sticky top-0 z-10 bg-[#0B1120]/95 backdrop-blur-md border-b border-[#2A3A54] px-4 py-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setModalIdioma(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1E293B] hover:bg-slate-700 text-[#F8FAFC] text-xs font-extrabold transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver</span>
            </button>
            <span className="text-xs font-black text-[#94A3B8] uppercase tracking-wider">
              Idioma del Escenario
            </span>
            <div className="w-16" />
          </div>

          <div className="w-full max-w-md mx-auto px-5 sm:px-8 py-5 pb-32 flex-1 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busquedaIdioma}
                onChange={(e) => setBusquedaIdioma(e.target.value)}
                placeholder="Buscar idioma o país..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#0B1120] border border-[#2A3A54] text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div data-sin-traducir="true" className="space-y-2">
              {IDIOMAS_MUNDO.filter((item) => {
                const q = busquedaIdioma.trim().toLowerCase();
                if (!q) return true;
                return item.nativo.toLowerCase().includes(q) || item.espanol.toLowerCase().includes(q) || item.region.toLowerCase().includes(q);
              }).map((item) => {
                const seleccionado = idiomaTemp === item.codigo;
                return (
                  <div key={item.codigo} className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIdiomaTemp(item.codigo)}
                      className={`flex-1 min-w-0 px-4 py-3 rounded-2xl border flex items-center justify-between text-left transition cursor-pointer ${
                        seleccionado
                          ? "bg-gradient-to-r from-[#2563EB]/20 to-[#FF6B00]/20 border-[#3B82F6] text-[#F8FAFC]"
                          : "bg-[#0B1120]/80 border-[#2A3A54] text-[#CBD5E1] hover:border-[#475569]"
                      }`}
                    >
                      <div className="truncate">
                        <p className="text-sm font-extrabold text-[#F8FAFC] truncate">{item.nativo}</p>
                        <p className="text-[11px] text-[#94A3B8] truncate">{item.espanol} • {item.region}</p>
                      </div>
                      {seleccionado && (
                        <span className="w-5 h-5 rounded-full bg-[#3B82F6] text-white flex items-center justify-center shrink-0 ml-2">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                    {seleccionado && (
                      <button
                        type="button"
                        disabled={aplicandoIdioma} onClick={async () => { setAplicandoIdioma(true); setIdiomaActivo(item.codigo); localStorage.setItem("rutf_idioma", item.codigo); await Promise.all([aplicarIdiomaPlataforma(item.codigo), new Promise((r) => setTimeout(r, 2800))]); await aplicarIdiomaPlataforma(item.codigo); setAplicandoIdioma(false); setModalIdioma(false); }}
                        className="px-4 py-3 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#FF6B00] hover:opacity-95 text-white text-xs font-black shadow-lg shrink-0 transition cursor-pointer"
                      >{aplicandoIdioma ? "Aplicando..." : "Confirmar"}</button>
                    )}
                  </div>
                );
              })}
            </div>

            
          </div>
        </div>
      )}
      {modalInfoCanal && (
        <div className="fixed inset-0 z-50 bg-[#162032] overflow-y-auto flex flex-col">
          <div className="sticky top-0 z-10 bg-[#0B1120]/95 backdrop-blur-md border-b border-[#2A3A54] px-4 py-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setModalInfoCanal(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1E293B] hover:bg-slate-200 text-[#F8FAFC] text-xs font-extrabold transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver</span>
            </button>
            <span className="text-xs font-black text-[#94A3B8] uppercase tracking-wider">
              Información del canal
            </span>
            <div className="w-16" />
          </div>

          <div className="w-full max-w-md mx-auto px-8 sm:px-10 py-6 pb-28 flex-1 space-y-5">
            <div>
              <h3 className="text-xl font-black text-[#F8FAFC]">
                {nombreCanal || perfil.username}
              </h3>
              <p className="text-xs font-bold text-[#334155] mt-0.5">{perfil.username}</p>
            </div>

            <div className="space-y-2 border-b border-[#2A3A54] pb-5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400 block">
                Descripción del canal
              </span>
              {bio || perfil.bio ? (
                <p className="text-sm text-[#F8FAFC] leading-relaxed whitespace-pre-line break-words">
                  {bio || perfil.bio}
                </p>
              ) : (
                <p className="text-sm text-slate-400 italic">
                  Este canal aún no ha agregado una descripción.
                </p>
              )}
            </div>

            <div className="space-y-3 text-sm text-[#CBD5E1]">
              <div className="flex items-center justify-between py-2 border-b border-[#2A3A54] px-1">
                <span className="text-[#94A3B8] font-semibold">Fecha de creación</span>
                <span className="font-extrabold text-[#F8FAFC] text-right tabular-nums pr-2">
                  {perfil.username.toLowerCase() === "@rutftalentico"
                    ? "Miembro fundador"
                    : `Se unió el ${new Date(
                        (perfil.creado_en || perfil.created_at || new Date().toISOString()) as string
                      ).toLocaleDateString("es-ES", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}`}
                </span>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-[#2A3A54] px-1">
                <span className="text-[#94A3B8] font-semibold">Fans totales</span>
                <span className="font-extrabold text-[#F8FAFC] text-right tabular-nums pr-2" tabular-nums text-right pl-4>
                  {seguidores.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between py-2">
                <span className="text-[#94A3B8] font-semibold">Alcance histórico</span>
                <span className="font-extrabold text-[#F8FAFC] text-right tabular-nums pr-2" tabular-nums text-right pl-4>
                  {vistasTotales.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <footer className="w-full max-w-2xl mx-auto px-5 py-6 border-t border-slate-100 text-center space-y-2">
            <p className="text-[11px] font-bold text-slate-400">
              RUTF Talentico © 2026 • Plataforma Global de Talento Original
            </p>
            <div className="flex items-center justify-center gap-3 text-xs font-extrabold text-blue-600">
              <a href="/privacidad" target="_blank" rel="noreferrer" className="hover:underline">
                Política de Privacidad
              </a>
              <span className="text-slate-300">•</span>
              <a href="/terminos" target="_blank" rel="noreferrer" className="hover:underline">
                Términos de Uso
              </a>
            </div>
          </footer>
        </div>
      )}

            {videoAEditar && (
        <div onClick={() => !guardandoEdicion && setVideoAEditar(null)} className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#0F172A] border border-[#38BDF8]/40 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-3.5 text-[#F8FAFC] my-auto">
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-4">
              <div className="flex items-center gap-3">
                <img src="/icon.png" alt="RT" className="w-10 h-10 rounded-full ring-2 ring-[#FF6B00]" />
                <div>
                  <h3 className="text-lg font-black text-[#F8FAFC]">Estudio de Edición RUTF Talentico</h3>
                  <p className="text-xs text-[#38BDF8] font-bold">Actualización instantánea en toda la plataforma</p>
                </div>
              </div>
              <button type="button" disabled={guardandoEdicion} onClick={() => setVideoAEditar(null)} className="w-9 h-9 rounded-full bg-[#1E293B] hover:bg-red-600 text-white font-black text-sm">✕</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-[#162032] p-4 rounded-2xl border border-[#2A3A54]">
              <div className="aspect-video rounded-xl overflow-hidden bg-[#0B1120] border border-[#2A3A54]">
                {editMiniaturaPreview ? <img src={editMiniaturaPreview} alt="Portada" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xs text-[#94A3B8]">Sin portada</div>}
              </div>
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#CBD5E1]">Portada del Escenario</p>
                <p className="text-[11px] text-[#94A3B8]">Sube una nueva imagen para actualizar la vista previa al instante.</p>
                <label className="inline-block cursor-pointer bg-[#2563EB] hover:bg-blue-500 text-white text-xs font-black px-4 py-2 rounded-full transition">
                  Cambiar Portada
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.item(0); if (f) { setEditMiniaturaFile(f); setEditMiniaturaPreview(URL.createObjectURL(f)); } }} />
                </label>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-extrabold mb-1"><span className="flex items-center gap-2">Título del video{editTitulo.trim().length >= 15 && editTitulo.trim().length <= 65 && <span className="text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full">✓ ¡Excelente! Título optimizado</span>}</span><span className="text-[#38BDF8]">{editTitulo.length}/80</span></div>
                <input type="text" minLength={10} maxLength={80} value={editTitulo} onChange={(e) => setEditTitulo(e.target.value)} className="w-full bg-[#162032] border border-[#2A3A54] focus:border-[#38BDF8] rounded-xl px-4 py-2.5 text-sm font-bold text-[#F8FAFC] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-extrabold mb-1">Esencia Creativa</label>
                <div className="flex flex-wrap gap-1.5">
                  {["Ritmo y Voz","Arte Visual","Escena y Humor","Acción y Deporte","Mente e Innovación","Mundo y Vida"].map((es) => (
                    <button key={es} type="button" onClick={() => setEditEsencia(es)} className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold border transition ${editEsencia === es ? "bg-gradient-to-r from-[#2563EB] to-[#FF6B00] border-transparent text-white" : "bg-[#162032] border-[#2A3A54] text-[#CBD5E1]"}`}>{es}</button>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-extrabold mb-1"><span className="flex items-center gap-2">Descripción oficial{editDesc.trim().length > 30 && <span className="text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full">✓ Ficha completa – presentación profesional</span>}</span><span className="text-[#38BDF8]">{editDesc.length}/1000</span></div>
                <textarea rows={3} minLength={20} maxLength={1000} value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className="w-full bg-[#162032] border border-[#2A3A54] focus:border-[#38BDF8] rounded-xl px-4 py-2.5 text-xs font-medium text-[#F8FAFC] outline-none" />
              </div>
            </div>
            {guardandoEdicion && (
              <div className="bg-[#162032] border border-[#38BDF8]/40 rounded-2xl p-3 space-y-2">
                <div className="flex justify-between text-xs font-extrabold text-[#38BDF8]"><span>Sincronizando cambios en RUTF Talentico...</span><span>100%</span></div>
                <div className="h-2 bg-[#0B1120] rounded-full overflow-hidden"><div className="h-full w-full bg-gradient-to-r from-[#2563EB] to-[#FF6B00] animate-pulse" /></div>
              </div>
            )}
            {edicionExitosa && <div className="bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-black px-4 py-2.5 rounded-xl text-center">✓ ¡Cambios publicados en tiempo real en toda la plataforma!</div>}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#1E293B]">
              <button type="button" disabled={guardandoEdicion} onClick={() => setVideoAEditar(null)} className="px-5 py-2.5 rounded-full border border-[#2A3A54] text-xs font-extrabold text-[#CBD5E1]">Cancelar</button>
              <button type="button" disabled={guardandoEdicion || editTitulo.trim().length < 10 || editDesc.trim().length < 20 || soloLectura} onClick={async () => {
                setGuardandoEdicion(true);
                try {
                  let nuevaUrl = videoAEditar.miniatura_url || null;
                  if (editMiniaturaFile) {
                    const fd = new FormData(); fd.append("file", editMiniaturaFile); fd.append("carpeta", "miniaturas");
                    const res = await fetch("/api/subir", { method: "POST", body: fd });
                    if (res.ok) { const j = await res.json(); if (j.url) nuevaUrl = j.url; }
                  }
                  await new Promise((r) => setTimeout(r, 2200));
                  const { error } = await supabase.from("videos").update({ titulo: editTitulo.trim(), descripcion: editDesc.trim(), etiquetas: editEsencia, miniatura_url: nuevaUrl }).eq("id", videoAEditar.id).eq("creador", perfil.username);
                  if (error) { alert("No se pudo actualizar: " + error.message); return; }
                  setEdicionExitosa(true); onRecargar();
                  setTimeout(() => { setVideoAEditar(null); setEdicionExitosa(false); }, 1100);
                } finally { setGuardandoEdicion(false); }
              }} className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#FF6B00] text-white text-xs font-black shadow-lg">
                {guardandoEdicion ? "Guardando en vivo..." : "Guardar y Publicar en Tiempo Real"}
              </button>
            </div>
          </div>
        </div>
      )}
      {videoAEliminar && (
        <div
          onClick={() => !eliminandoVideo && setVideoAEliminar(null)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#162032] rounded-[18px] border border-[#2A3A54] text-[#F8FAFC] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2.5 text-red-600">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-[#F8FAFC]">¿Eliminar video?</h3>
            </div>

            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Estás a punto de eliminar <strong>“{videoAEliminar.titulo}”</strong> de forma permanente.
              Se borrarán también sus comentarios, likes y el archivo de video de nuestros servidores.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={eliminandoVideo}
                onClick={() => setVideoAEliminar(null)}
                className="px-4 py-2 rounded-full border border-[#2A3A54] text-[#CBD5E1] text-xs font-extrabold hover:bg-[#0B1120]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={eliminandoVideo}
                onClick={async () => {
                  setEliminandoVideo(true);
                  try {
                    await supabase.from("comentarios").delete().eq("video_id", videoAEliminar.id);
                    await supabase.from("votos_usuarios").delete().eq("video_id", videoAEliminar.id);
                    const { error } = await supabase.from("videos").delete().eq("id", videoAEliminar.id);
                    if (error) {
                      alert("No se pudo eliminar el video: " + error.message);
                      return;
                    }
                                      const partes = videoAEliminar.video_url.split("/videos/");
                    const segundo = partes.at(1);
                    if (segundo) {
                      const rutaArchivo = decodeURIComponent(segundo.split("?").at(0) || "");
                      if (rutaArchivo) await supabase.storage.from("videos").remove([rutaArchivo]);
                    }

                    setVideoAEliminar(null);
                    onRecargar();
                  } finally {
                    setEliminandoVideo(false);
                  }
                }}
                className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-black shadow"
              >
                {eliminandoVideo ? "Eliminando..." : "Aceptar y Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}

            {bannerPendiente && (
        <div
          onClick={() => {
            URL.revokeObjectURL(bannerPendiente.preview);
            setBannerPendiente(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#162032] rounded-[18px] border border-[#2A3A54] text-[#F8FAFC] shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#2A3A54] px-1 pb-3">
              <h3 className="text-base font-black text-[#F8FAFC]">Vista previa del banner</h3>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(bannerPendiente.preview);
                  setBannerPendiente(null);
                }}
                className="p-1.5 rounded-full hover:bg-[#1E293B] text-[#94A3B8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

                        <div
              onPointerDown={(e) => {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                arrastreRef.current = {
                  activo: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: bannerOffset.x,
                  origY: bannerOffset.y,
                };
              }}
              onPointerMove={(e) => {
                if (!arrastreRef.current.activo) return;
                const dx = ((e.clientX - arrastreRef.current.startX) / 220) * 100;
                const dy = ((e.clientY - arrastreRef.current.startY) / 140) * 100;
                const nx = Math.max(0, Math.min(100, Math.round(arrastreRef.current.origX - dx)));
                const ny = Math.max(0, Math.min(100, Math.round(arrastreRef.current.origY - dy)));
                setBannerOffset({ x: nx, y: ny });
              }}
              onPointerUp={() => {
                arrastreRef.current.activo = false;
              }}
              className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 border border-[#2A3A54] touch-none select-none cursor-grab active:cursor-grabbing"
            >
              <img
                src={bannerPendiente.preview}
                alt="Vista previa banner"
                draggable={false}
                style={{ objectPosition: `${bannerOffset.x}% ${bannerOffset.y}%` }}
                className="w-full h-full object-cover pointer-events-none"
              />

              <div
                className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-all duration-200 ${
                  vistaDispositivo === "tv"
                    ? "border-2 border-red-500 bg-red-500/10"
                    : "bg-black/25"
                }`}
              >
                <div
                  className={`transition-all duration-200 flex items-center justify-center ${
                    vistaDispositivo === "movil"
                      ? "w-3/5 h-24 border-2 border-red-500 bg-red-500/15 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                      : vistaDispositivo === "pc"
                      ? "w-full h-24 border-2 border-red-500 bg-red-500/15 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                      : "w-full h-full"
                  }`}
                >
                  <span className="px-2.5 py-0.5 rounded-full bg-red-600/90 text-white text-[10px] font-black shadow">
                    {vistaDispositivo === "movil"
                      ? "Área visible en Móvil"
                      : vistaDispositivo === "pc"
                      ? "Área visible en Escritorio"
                      : "Área visible en TV (16:9)"}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-center text-[11px] font-bold text-[#94A3B8]">
              Desliza la imagen con tu dedo para encuadrarla y toca un dispositivo para ver el recorte en rojo
            </p>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setVistaDispositivo("tv")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold border transition ${
                  vistaDispositivo === "tv"
                    ? "bg-red-600 text-white border-red-600 shadow-xs"
                    : "bg-[#0B1120] text-[#94A3B8] border-[#2A3A54] hover:bg-[#1E293B]"
                }`}
              >
                <Tv className="w-3.5 h-3.5" /> TV (16:9)
              </button>
              <button
                type="button"
                onClick={() => setVistaDispositivo("pc")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold border transition ${
                  vistaDispositivo === "pc"
                    ? "bg-red-600 text-white border-red-600 shadow-xs"
                    : "bg-[#0B1120] text-[#94A3B8] border-[#2A3A54] hover:bg-[#1E293B]"
                }`}
              >
                <Monitor className="w-3.5 h-3.5" /> Escritorio
              </button>
              <button
                type="button"
                onClick={() => setVistaDispositivo("movil")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold border transition ${
                  vistaDispositivo === "movil"
                    ? "bg-red-600 text-white border-red-600 shadow-xs"
                    : "bg-[#0B1120] text-[#94A3B8] border-[#2A3A54] hover:bg-[#1E293B]"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Móvil
              </button>
            </div>


            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(bannerPendiente.preview);
                  setBannerPendiente(null);
                }}
                className="px-4 py-2 rounded-full border border-[#2A3A54] text-[#CBD5E1] text-xs font-extrabold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  const { archivo, preview } = bannerPendiente;
                  setBannerPendiente(null);
                  await subirImagen(archivo, "banner");
                  URL.revokeObjectURL(preview);
                }}
                className="px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow"
              >
                Guardar Banner
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export function ModalCompartir({
  titulo,
  videoId,
  onCerrar,
}: {
  titulo: string;
  videoId: string;
  onCerrar: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  const [preparando, setPreparando] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setPreparando(false), 750);
    return () => clearTimeout(t);
  }, [videoId]);

 const url = ["https://", "rutf-talentico", ".vercel.app/", "?v=", videoId].join("");

  const texto = `Mira "${titulo}" en RUTF Talentico:`;
  const waHref = "https://wa.me" + "?text=" + encodeURIComponent(`${texto} ${url}`);
  const fbHref = "https://facebook.com" + "/sharer/sharer.php" + "?u=" + encodeURIComponent(url);
  const twHref = "https://twitter.com" + "/intent/tweet" + "?text=" + encodeURIComponent(texto) + "&url=" + encodeURIComponent(url);
  const tgHref = "https://t.me" + "/share/url" + "?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(texto);

  const copiar = () => {
    navigator.clipboard?.writeText(url);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2200);
  };

  const compartirNativo = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: titulo,
          text: texto,
          url,
          dialogTitle: "Compartir talento en RUTF Talentico",
        });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: titulo, text: texto, url });
        return;
      }
    } catch {}
    copiar();
  };

  const abrirRed = (e: React.MouseEvent, href: string) => {
    if (Capacitor.isNativePlatform()) {
      e.preventDefault();
      compartirNativo();
      return;
    }
    window.open(href, "_blank", "noopener,noreferrer");
    e.preventDefault();
  };

  return (
    <div
      onClick={onCerrar}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#162032] rounded-[18px] border border-[#2A3A54] text-[#F8FAFC] shadow-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#2A3A54] px-1 pb-3">
          <h3 className="text-base font-black text-[#F8FAFC]">Compartir talento</h3>
          <button
            type="button"
            onClick={onCerrar}
            className="p-1.5 rounded-full hover:bg-[#1E293B] text-[#94A3B8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs font-bold text-[#CBD5E1] line-clamp-2">{titulo}</p>

        {preparando ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 bg-[#0B1120] rounded-2xl border border-[#2A3A54]/80">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-extrabold text-[#CBD5E1]">
              Generando enlace directo del video y código QR...
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center justify-center p-4 bg-[#0B1120] rounded-2xl border border-[#2A3A54]/80">
              <div className="p-2.5 bg-[#162032] rounded-2xl border border-[#2A3A54] shadow-xs">
                <QRCodeSVG value={url} size={136} bgColor="#ffffff" fgColor="#0f172a" level="M" />
              </div>
              <span className="text-[11px] font-bold text-[#94A3B8] mt-2 text-center">
                Escanea con tu cámara para abrir este video al instante
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px] font-extrabold">
              <a
                href={waHref}
                onClick={(e) => abrirRed(e, waHref)}
                className="py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-center transition"
              >
                WhatsApp
              </a>
              <a
                href={fbHref}
                onClick={(e) => abrirRed(e, fbHref)}
                className="py-2 px-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-center transition"
              >
                Facebook
              </a>
              <a
                href={twHref}
                onClick={(e) => abrirRed(e, twHref)}
                className="py-2 px-2 rounded-xl bg-[#1E293B] hover:bg-slate-200 text-[#F8FAFC] border border-[#2A3A54] text-center transition"
              >
                X / Twitter
              </a>
              <a
                href={tgHref}
                onClick={(e) => abrirRed(e, tgHref)}
                className="py-2 px-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-center transition"
              >
                Telegram
              </a>
              <button
                type="button"
                onClick={compartirNativo}
                className="col-span-2 py-2 px-2 rounded-xl bg-gradient-to-r from-pink-50 to-orange-50 hover:from-pink-100 hover:to-orange-100 text-pink-800 border border-pink-200 inline-flex items-center justify-center gap-1.5 transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Instagram / Más apps</span>
              </button>
            </div>

            <div className="flex items-center gap-2 p-2 bg-[#1E293B] rounded-xl border border-[#2A3A54]">
              <span className="text-[11px] font-mono text-[#CBD5E1] truncate flex-1 px-1">{url}</span>
              <button
                type="button"
                onClick={copiar}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black text-white shrink-0 transition ${
                  copiado ? "bg-emerald-600" : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {copiado ? "Copiado ✓" : "Copiar"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}












































