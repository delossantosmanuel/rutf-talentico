"use client";

import { EscudoComunitario, obtenerBloqueados } from "../escudoComunitario";
import { aplicarIdiomaPlataforma } from "../idiomas";
import React, { useState, useEffect, useRef , useMemo} from "react";
import { createClient } from "@supabase/supabase-js";
import { Play, Video, ThumbsUp, ThumbsDown, Flame, PlusCircle, Award, Users, Eye, DollarSign, CheckCircle2, Sparkles, SlidersHorizontal, ShieldAlert, MessageSquare, Send, Hash, Search, Share2, Scissors, UserPlus, Settings, Check, X, LogIn, LogOut, LayoutDashboard } from "lucide-react";
import SubirVideoForm from "../subir";
import AuthModal from "../auth";
import EstudioCanal, { ModalCompartir, PerfilCanal } from "../canal";
import { BarraInstitucional, PieLegal } from "../institucional";

import { CampanaNotificaciones, reproducirSonidoRUTF } from "../notificaciones";
import PanelMonetizacion from "../monetizacion";

import { iniciarNotificacionesCreadores, registrarPushRemotoEnTelefono } from "../notificacionesNativas";
import { App as CapApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import {
  controlarVisibilidadBanner,
  mostrarIntersticialAlSalirVideo,
  mostrarAnuncioRecompensado,
} from "./AdMobManager";

const SUPABASE_URL = "https://" + "macovqecajhwhntlpkta" + ".supabase.co";
const SUPABASE_KEY = "sb_publishable_OuFfTHlGkS0jKmCkwh7axw_eDS0JXh7";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

type Video = { id: string; titulo: string; descripcion?: string; etiquetas?: string; hashtags?: string; creador: string; nivel: string; tipo: "largo" | "vertical"; video_url: string; vistas: number; likes: number; dislikes?: number; creado_en?: string;miniatura_url?: string | null;
  };
type Comentario = { id: string; usuario: string; texto: string; creado_en: string; };

export default function Home() {
  const [mostrarAvisoUpdate, setMostrarAvisoUpdate] = useState(false);

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!Capacitor.isNativePlatform()) return;

        // 1. Detectar si el verificador tiene una version anterior a 5 (1.0.3)
        try {
          const { App } = await import("@capacitor/app");
          const info = await App.getInfo();
          if (activo && Number(info.build || 0) < 5) {
            setMostrarAvisoUpdate(true);
          }
        } catch {}

        // 2. Programar recordatorio diario automatico a las 7:00 PM (suena aunque la app este cerrada)
        try {
          const { LocalNotifications } = await import("@capacitor/local-notifications");
          const perm = await LocalNotifications.checkPermissions();
          if (perm.display !== "granted") {
            await LocalNotifications.requestPermissions();
          }
          await LocalNotifications.cancel({ notifications: [{ id: 140127 }] }).catch(() => {});
          await LocalNotifications.schedule({
            notifications: [
              {
                id: 140127,
                title: "Nuevos talentos en RUTF Talentico",
                body: "Entra hoy a ver los ultimos Shorts y videos, comenta y apoya a tus creadores favoritos.",
                schedule: {
                  on: { hour: 19, minute: 0 },
                  repeats: true,
                  allowWhileIdle: true,
                },
              },
            ],
          });
        } catch {}
      } catch {}
    })();
    return () => {
      activo = false;
    };
  }, []);
  const [tab, setTab] = useState("inicio");
  const [lista, setLista] = useState<Video[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [resultadosDb, setResultadosDb] = useState<Video[]>([]);
const [canalesDb, setCanalesDb] = useState<any[]>([]);
const [buscandoDb, setBuscandoDb] = useState(false);
const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
const [busquedaEjecutada, setBusquedaEjecutada] = useState(false);
const [barraVisible, setBarraVisible] = useState(true);
const [canalVisitado, setCanalVisitado] = useState<string | null>(null);
  const irACanal = (nombre: string) => {
    const limpio = String(nombre || "").trim();
    if (!limpio) return;
    setMostrarSugerencias(false);
    setVideoActivo(null);
    if (usuario && limpio.toLowerCase().replace(/^@+/, "") === usuario.username.toLowerCase().replace(/^@+/, "")) {
      setCanalVisitado(null);
    } else {
      setCanalVisitado(limpio.startsWith("@") ? limpio : "@" + limpio);
    }
    setTab("canal");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
const [perfilVisitadoData, setPerfilVisitadoData] = useState<any>(null);
const [totalUsuariosPlataforma, setTotalUsuariosPlataforma] = useState<number | null>(null);
const [calidadVideo, setCalidadVideo] = useState<"Auto" | "1080p" | "720p" | "480p" | "360p" | "144p">("Auto");
const [avisoCalidad, setAvisoCalidad] = useState<string>("");
  const [cargando, setCargando] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setCargando(false), 1100);
    return () => clearTimeout(t);
  }, []);


useEffect(() => {
  if (!canalVisitado) {
    setPerfilVisitadoData(null);
    return;
  }
  supabase
    .from("usuarios_rutf")
    .select("id,username,nombre_canal,bio,avatar_url,banner_url,creado_en")
    .or(`username.ilike.${canalVisitado},username.ilike.${canalVisitado.startsWith("@") ? canalVisitado.slice(1) : "@" + canalVisitado},nombre_canal.ilike.${canalVisitado.replace(/^@/, "")}`)
    .maybeSingle()
    .then(({ data }) => setPerfilVisitadoData(data || null));
}, [canalVisitado]);



const cambiarCalidadVideo = (q: "Auto" | "1080p" | "720p" | "480p" | "360p" | "144p") => {
  setCalidadVideo(q);
  setAvisoCalidad(q === "Auto" ? "Calidad adaptativa automática activada" : `Calidad visual ajustada a ${q}`);
  setTimeout(() => setAvisoCalidad(""), 2200);
};


useEffect(() => {
  let ultimoY = window.scrollY;
  const alDesplazar = () => {
    const actualY = window.scrollY;
    if (actualY <= 25) {
      setBarraVisible(true);
    } else if (busquedaEjecutada && actualY > ultimoY + 12) {
      setBarraVisible(false);
      setMostrarSugerencias(false);
    } else if (actualY < ultimoY - 12) {
      setBarraVisible(true);
    }
    ultimoY = actualY;
  };
  window.addEventListener("scroll", alDesplazar, { passive: true });
  return () => window.removeEventListener("scroll", alDesplazar);
}, [busquedaEjecutada]);

useEffect(() => {
  const q = busqueda.trim();
  if (!q) {
    setResultadosDb([]);
    setCanalesDb([]);
    setBusquedaEjecutada(false);
    return;
  }
  const timer = setTimeout(async () => {
    setBuscandoDb(true);
    try {
      const limpio = q.replace(/[%_]/g, "");
      const palabras = limpio.split(/\s+/).filter((w) => w.length >= 2).slice(0, 4);
      const filtros = [
        `titulo.ilike.%${limpio}%`,
        `descripcion.ilike.%${limpio}%`,
        `creador.ilike.%${limpio}%`,
        `etiquetas.ilike.%${limpio}%`,
        `hashtags.ilike.%${limpio}%`,
        ...palabras.flatMap((p) => [`titulo.ilike.%${p}%`, `etiquetas.ilike.%${p}%`]),
      ].join(",");

      const [{ data: vids }, { data: cans }] = await Promise.all([
        supabase.from("videos").select("*").or(filtros).order("vistas", { ascending: false }).limit(24),
        supabase
          .from("usuarios_rutf")
          .select("id,username,nombre_canal,avatar_url")
          .or(`username.ilike.%${limpio}%,nombre_canal.ilike.%${limpio}%`)
          .limit(6),
      ]);

      setResultadosDb(vids || []);
      setCanalesDb(cans || []);
    } catch {}
    setBuscandoDb(false);
  }, 250);
  return () => clearTimeout(timer);
}, [busqueda]);

const ejecutarBusqueda = (e?: React.FormEvent) => {
  if (e) e.preventDefault();
  if (!busqueda.trim()) return;
  setBusquedaEjecutada(true);
  setMostrarSugerencias(false);
  setTab("inicio");
  setVideoActivo(null);
  setTimeout(() => {
    if (window.scrollY > 40) setBarraVisible(false);
  }, 250);
};

  const [usuario, setUsuario] = useState<PerfilCanal | null>(null);
  useEffect(() => {
    const idm = localStorage.getItem("rutf_idioma") || "es";
    aplicarIdiomaPlataforma(idm);
    const obs = new MutationObserver(() => {
      const actualIdm = localStorage.getItem("rutf_idioma") || "es";
      if (actualIdm !== "es") aplicarIdiomaPlataforma(actualIdm);
    });
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);
    useEffect(() => {
    if (usuario?.username?.toLowerCase() === "@rutftalentico") {
      supabase
        .from("usuarios_rutf")
        .select("*", { count: "exact", head: true })
        .then(({ count }) => {
          if (typeof count === "number") setTotalUsuariosPlataforma(count);
        });
    } else {
      setTotalUsuariosPlataforma(null);
    }
  }, [usuario]);

  const [mostrarAuth, setMostrarAuth] = useState(false);
  const [googleNuevo, setGoogleNuevo] = useState<{ id: string; email: string; nombreSugerido: string } | null>(null);

  const [videoCompartir, setVideoCompartir] = useState<Video | null>(null);
  const [votos, setVotos] = useState<Record<string, "like" | "dislike">>({});
  const [suscritos, setSuscritos] = useState<Record<string, boolean>>({});
  const [notifCreador, setNotifCreador] = useState<Record<string, "todas" | "ninguna">>({});
  const [menuEngranaje, setMenuEngranaje] = useState<string | null>(null);
  const [conteoSeguidores, setConteoSeguidores] = useState<Record<string, number>>({});
  const [avataresCreadores, setAvataresCreadores] = useState<Record<string, string>>({});
  const [videoActivo, setVideoActivo] = useState<Video | null>(null);
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
    const [indiceShort, setIndiceShort] = useState(0);
  const [videoAutoplayId, setVideoAutoplayId] = useState<string | null>(null);

  useEffect(() => {
    if (tab !== "inicio" || videoActivo) { setVideoAutoplayId(null); return; }
    let t: ReturnType<typeof setTimeout> | null = null;
    const elegirCentral = () => {
      if (t) clearTimeout(t);
      t = setTimeout(() => {
        const tarjetas = Array.from(document.querySelectorAll("[data-video-largo-id]"));
        const centroPantalla = window.innerHeight / 2;
        let mejorId: string | null = null;
        let menorDist = Infinity;
        for (const el of tarjetas) {
          const r = el.getBoundingClientRect();
          if (r.bottom > 110 && r.top < window.innerHeight - 90) {
            const dist = Math.abs((r.top + r.height / 2) - centroPantalla);
            if (dist < menorDist) { menorDist = dist; mejorId = el.getAttribute("data-video-largo-id"); }
          }
        }
        setVideoAutoplayId(mejorId);
      }, 220);
    };
    elegirCentral();
    window.addEventListener("scroll", elegirCentral, { passive: true });
    window.addEventListener("resize", elegirCentral, { passive: true });
    return () => { if (t) clearTimeout(t); window.removeEventListener("scroll", elegirCentral); window.removeEventListener("resize", elegirCentral); };
  }, [tab, videoActivo, lista, busqueda]);

  useEffect(() => {
    if (tab !== "shorts") return;
    const t = setTimeout(() => {
      const vid = document.querySelector("[data-short-player='true']") as HTMLVideoElement | null;
      if (vid && vid.paused) {
        vid.play().catch(() => {});
      }
    }, 80);
    return () => clearTimeout(t);
  }, [tab, indiceShort]);
  const [mostrarGuiaSwipe, setMostrarGuiaSwipe] = useState(true);
  const [toqueInicioY, setToqueInicioY] = useState<number | null>(null);
    const videoAnteriorRef = useRef<Video | null>(null);
  const [apoyandoVideo, setApoyandoVideo] = useState(false); const [avisoApoyo, setAvisoApoyo] = useState("");
  const [modalVipAbierto, setModalVipAbierto] = useState(false);
  const [textoVip, setTextoVip] = useState(""); const [transicionSiguiente, setTransicionSiguiente] = useState<string>("");
  const [modalAppWeb, setModalAppWeb] = useState<any>(null);

  useEffect(() => {
    controlarVisibilidadBanner(tab === "monetizar");
  }, [tab]);

  useEffect(() => {
    if (videoAnteriorRef.current && !videoActivo) {
      mostrarIntersticialAlSalirVideo();
    }
    videoAnteriorRef.current = videoActivo;
  }, [videoActivo]);

      const ejecutarDesbloqueoVip = async () => {
    if (!videoActivo || apoyandoVideo) return;
    const mensajeFinal = (textoVip.trim() || "¡Increíble talento en el Escenario Principal! Sigue así.");
    setApoyandoVideo(true);
    setAvisoApoyo("Preparando patrocinador...");
    try {
      const entregarRecompensaVip = async () => {
        await supabase.from("comentarios").insert({
          video_id: videoActivo.id,
          usuario: usuario?.username || "@FanVIP",
          texto: `[VIP_GOLD] ${mensajeFinal}`,
        });
        await supabase.from("apoyos_recompensados_rutf").insert({
          video_id: videoActivo.id,
          creador_username: videoActivo.creador,
          espectador_username: usuario?.username || "Invitado",
        });
        await supabase.from("notificaciones").insert({
          destinatario_username: videoActivo.creador,
          actor_username: usuario?.username || "Un fan",
          tipo: "monetizacion",
          mensaje: `${usuario?.username || "Un fan"} desbloqueó un Súper Comentario VIP (+10 impulso) en "${videoActivo.titulo}".`,
          leida: false,
        });
        registrarInteresUsuario(videoActivo, 10, false);
        await cargarComentarios(videoActivo.id);
        setModalVipAbierto(false);
        setTextoVip("");
        setAvisoApoyo("⭐ ¡Súper Comentario VIP publicado arriba!");
      };

      if (typeof window !== "undefined" && (window as any).Capacitor?.isNativePlatform?.()) {
        await Promise.race([
          mostrarAnuncioRecompensado(entregarRecompensaVip),
          new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 9000)),
        ]);
      } else {
        await entregarRecompensaVip();
      }
    } catch {
      setAvisoApoyo("Preparando anuncio patrocinado, intenta nuevamente en unos segundos.");
    } finally {
      setApoyandoVideo(false);
      setTimeout(() => setAvisoApoyo(""), 4000);
    }
  };


  const [nuevoCom, setNuevoCom] = useState("");
      useEffect(() => {
    const alReproducir = (e: Event) => {
      const actualVid = e.target as HTMLVideoElement;
      document.querySelectorAll("video").forEach((v) => {
        if (v !== actualVid && !v.paused) v.pause();
      });
    };
    document.addEventListener("play", alReproducir, true);
    return () => document.removeEventListener("play", alReproducir, true);
  }, []);

  const [abiertoComShort, setAbiertoComShort] = useState(false);
  const [shortComentandoId, setShortComentandoId] = useState<string | null>(null);
  const [likesComentario, setLikesComentario] = useState<Record<string, "like" | "dislike">>({});
    const [conteoLikesCom, setConteoLikesCom] = useState<Record<string, { like: number; dislike: number }>>({});

  useEffect(() => {
    if (!videoActivo || comentarios.length === 0) {
      setConteoLikesCom({});
      return;
    }
    const ids = comentarios.map((c) => c.id);
    supabase
      .from("reacciones_comentarios")
      .select("comentario_id,usuario,tipo")
      .in("comentario_id", ids)
      .then(({ data }) => {
        if (!data) return;
        const conteos: Record<string, { like: number; dislike: number }> = {};
        const misVotos: Record<string, "like" | "dislike"> = {};
        for (const r of data) {
          if (!conteos[r.comentario_id]) conteos[r.comentario_id] = { like: 0, dislike: 0 };
          if (r.tipo === "like") conteos[r.comentario_id].like += 1;
          if (r.tipo === "dislike") conteos[r.comentario_id].dislike += 1;
          if (usuario && r.usuario.toLowerCase() === usuario.username.toLowerCase()) {
            misVotos[r.comentario_id] = r.tipo as "like" | "dislike";
          }
        }
        setConteoLikesCom(conteos);
        setLikesComentario(misVotos);
      });
  }, [videoActivo, comentarios, usuario]);

    const [conteoComs, setConteoComs] = useState<Record<string, number>>({});
const [menuCuenta, setMenuCuenta] = useState(false);
  const [respondiendoA, setRespondiendoA] = useState<Comentario | null>(null);
  const [textoRespuesta, setTextoRespuesta] = useState("");
  const [animacionComId, setAnimacionComId] = useState<string | null>(null);

  const notificarInteraccionComentario = async (
    destinatarioUsername: string,
    mensaje: string,
    videoObj: Video
  ) => {
    try {
      if (!usuario || destinatarioUsername.toLowerCase() === usuario.username.toLowerCase()) return;
      const { data: dest } = await supabase
        .from("usuarios_rutf")
        .select("id")
        .ilike("username", destinatarioUsername)
        .maybeSingle();
      if (dest?.id) {
        await supabase.from("notificaciones_rutf").insert({
          usuario_id: dest.id,
          titulo: "RUTF Talentico • Interacción en tu comentario",
          mensaje,
          video_id: videoObj.id,
          leida: false,
        });
      }
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        new Notification("RUTF Talentico", { body: mensaje, icon: "/logo-rt.png" });
      }
    } catch {}
  };
  const reaccionarComentario = async (c: Comentario, tipo: "like" | "dislike") => {
    if (!usuario) {
      setMostrarAuth(true);
      return;
    }
    const actual = likesComentario[c.id];
    const nuevo = actual === tipo ? undefined : tipo;

    setLikesComentario((prev) => {
      const copia = { ...prev };
      if (nuevo) copia[c.id] = nuevo;
      else delete copia[c.id];
      return copia;
    });

    setConteoLikesCom((prev) => {
      const curr = prev[c.id] || { like: 0, dislike: 0 };
      const next = { ...curr };
      if (actual === "like") next.like = Math.max(0, next.like - 1);
      if (actual === "dislike") next.dislike = Math.max(0, next.dislike - 1);
      if (nuevo === "like") next.like += 1;
      if (nuevo === "dislike") next.dislike += 1;
      return { ...prev, [c.id]: next };
    });

    setAnimacionComId(`${c.id}-${tipo}`);
    setTimeout(() => setAnimacionComId(null), 400);

    if (nuevo) {
      await supabase
        .from("reacciones_comentarios")
        .upsert(
          { comentario_id: c.id, usuario: usuario.username, tipo: nuevo },
          { onConflict: "comentario_id,usuario" }
        );
      if (videoActivo) {
        await notificarInteraccionComentario(
          c.usuario,
          `${nuevo === "like" ? "👍" : "👎"} ${usuario.username} reaccionó a tu comentario en "$<span data-sin-traducir="true"><span data-sin-traducir="true">{videoActivo.titulo}</span></span>"`,
          videoActivo
        );
      }
    } else {
      await supabase
        .from("reacciones_comentarios")
        .delete()
        .eq("comentario_id", c.id)
        .eq("usuario", usuario.username);
    }
  };


  const enviarRespuestaComentario = async (e: React.FormEvent, cPadre: Comentario) => {
    e.preventDefault();
    if (!usuario) {
      setMostrarAuth(true);
      return;
    }
    if (!videoActivo || !textoRespuesta.trim()) return;
    const cuerpo = `↳ Respondiendo a ${cPadre.usuario}: ${textoRespuesta.trim()}`;
    const { data, error } = await supabase
      .from("comentarios")
      .insert({ video_id: videoActivo.id, usuario: usuario.username, texto: cuerpo })
      .select("*")
      .single();
    if (!error && data) {
      setComentarios((prev) => [data, ...prev]);
      setTextoRespuesta("");
      setRespondiendoA(null);
      await notificarInteraccionComentario(
        cPadre.usuario,
        `💬 ${usuario.username} respondió a tu comentario en "$<span data-sin-traducir="true"><span data-sin-traducir="true">{videoActivo.titulo}</span></span>"`,
        videoActivo
      );
    }
  };



  const vistaContadaRef = useRef<Record<string, boolean>>({});


    const [limiteVideos, setLimiteVideos] = useState(12);
  const [hayMasVideos, setHayMasVideos] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);

  const cargarMasVideos = async () => {
    if (cargandoMas || !hayMasVideos) return;
    setCargandoMas(true);
    try {
      const desde = lista.length;
      const hasta = desde + 11;
      const { data: mas } = await supabase
        .from("videos")
        .select("*")
        .order("creado_en", { ascending: false })
        .range(desde, hasta);
      if (mas && mas.length > 0) {
        setLista((prev) => {
          const ids = new Set(prev.map((x) => x.id));
          return [...prev, ...mas.filter((x) => !ids.has(x.id))];
        });
        setLimiteVideos((prev) => prev + mas.length);
        if (mas.length < 12) setHayMasVideos(false);
      } else {
        setHayMasVideos(false);
      }
    } finally {
      setCargandoMas(false);
    }
  };

  const cargarDatos = async () => {
    const { data: vids } = await supabase.from("videos").select("*").order("creado_en", { ascending: false }).range(0, 11);
    if (vids) {
      setLista(vids); setHayMasVideos(vids.length >= 12);
      if (typeof window !== "undefined") {
        const videoParam = new URLSearchParams(window.location.search).get("v");
        if (videoParam) {
          const encontrado = vids.find((item: Video) => String(item.id) === String(videoParam));
          if (encontrado) abrirVideo(encontrado);
        }
      }
    }
    const { data: subs } = await supabase.from("suscripciones_usuarios").select("canal");
    if (subs) {
      const mapa: Record<string, number> = {};
      subs.forEach((s: { canal: string }) => { mapa[s.canal] = (mapa[s.canal] || 0) + 1; });
      setConteoSeguidores(mapa);
          const { data: todosComs } = await supabase.from("comentarios").select("video_id");
    const mapaComs: Record<string, number> = {};
    (todosComs || []).forEach((c: { video_id: string }) => { mapaComs[c.video_id] = (mapaComs[c.video_id] || 0) + 1; });
    setConteoComs(mapaComs);

    }
  };


  const cargarActividadUsuario = async (uid: string) => {
    const { data: misSubs } = await supabase.from("suscripciones_usuarios").select("canal, notificaciones").eq("usuario_id", uid);
    if (misSubs) {
      const sMap: Record<string, boolean> = {};
      const nMap: Record<string, "todas" | "ninguna"> = {};
      misSubs.forEach((s: { canal: string; notificaciones: string }) => {
        sMap[s.canal] = true;
        nMap[s.canal] = s.notificaciones === "ninguna" ? "ninguna" : "todas";
      });
      setSuscritos(sMap);
      setNotifCreador(nMap);
    }
    const { data: misVotos } = await supabase.from("votos_usuarios").select("video_id, tipo").eq("usuario_id", uid);
    if (misVotos) {
      const vMap: Record<string, "like" | "dislike"> = {};
      misVotos.forEach((v: { video_id: string; tipo: "like" | "dislike" }) => { vMap[v.video_id] = v.tipo; });
      setVotos(vMap);
    }
  };

  useEffect(() => {
    cargarDatos();
    const cargarAvataresGlobales = async () => {
      const { data } = await supabase.from("usuarios_rutf").select("username, avatar_url");
      if (data) {
        const mapa: Record<string, string> = {};
        data.forEach((u: any) => {
          if (u?.username && u?.avatar_url) {
            const limpio = String(u.username).trim().toLowerCase().replace(/^@+/, "");
            mapa[limpio] = u.avatar_url;
            mapa["@" + limpio] = u.avatar_url;
          }
        });
        setAvataresCreadores((prev) => ({ ...prev, ...mapa }));
      }
    };
    cargarAvataresGlobales();
    iniciarNotificacionesCreadores(() => setTab("subir")); registrarPushRemotoEnTelefono();
           CapApp.addListener("appUrlOpen", async ({ url }) => {
      if (url && url.includes("login-callback")) {
        try {
          const { Browser } = await import("@capacitor/browser");
          await Browser.close();
        } catch {}
        try {
          const parsed = new URL(url);
          const code = parsed.searchParams.get("code");
          if (code) {
            await supabase.auth.exchangeCodeForSession(code);
          } else if (parsed.hash) {
            const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ""));
            const access_token = hashParams.get("access_token");
            const refresh_token = hashParams.get("refresh_token");
            if (access_token && refresh_token) {
              await supabase.auth.setSession({ access_token, refresh_token });
            }
          }
          const { data: uData } = await supabase.auth.getUser();
          const authUser = uData?.user;
          if (authUser?.email) {
            const emailNorm = authUser.email.trim().toLowerCase();
            let { data: perfilDb } = await supabase.from("usuarios_rutf").select("*").eq("email", emailNorm).maybeSingle();
            if (!perfilDb) {
              const baseHandle = "@" + emailNorm.split("@")[0].replace(/[^a-z0-9_]/g, "").slice(0, 14) + "_" + authUser.id.replace(/-/g, "").slice(0, 4);
              const { data: creado } = await supabase.from("usuarios_rutf").insert([{
                id: authUser.id,
                email: emailNorm,
                username: baseHandle,
                username_lower: baseHandle.toLowerCase(),
                avatar_url: authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || "",
                es_fundador: false,
              }]).select("*").maybeSingle();
              perfilDb = creado;
            }
            if (perfilDb) {
              setUsuario(perfilDb);
              localStorage.setItem("rutf_usuario", JSON.stringify(perfilDb));
            }
          }
        } catch {}
        return;
      }
                    if (url.includes("?v=")) {
          const vidId = new URL(url).searchParams.get("v");
          if (vidId) {
            const { data: vUnico } = await supabase.from("videos").select("*").eq("id", vidId).maybeSingle();
            if (vUnico) abrirVideo(vUnico);
          }
        }

      if (url.startsWith("com.rutftalentico.app://login-callback")) {
        try {
          if (url.includes("code=")) {
            const urlObj = new URL(url);
            const code = urlObj.searchParams.get("code");
            if (code) {
              await supabase.auth.exchangeCodeForSession(code); const { data: uData } = await supabase.auth.getUser(); if (uData?.user?.email) { const { data: perfilDb } = await supabase.from("usuarios_rutf").select("*").eq("email", uData.user.email.toLowerCase()).maybeSingle(); if (perfilDb) { setUsuario(perfilDb); localStorage.setItem("rutf_usuario", JSON.stringify(perfilDb)); } }
            }
          } else if (url.includes("access_token")) {
            const hashPart = url.split("#")[1];
            if (hashPart) {
              const params = new URLSearchParams(hashPart);
              const access_token = params.get("access_token");
              const refresh_token = params.get("refresh_token");
              if (access_token && refresh_token) {
                await supabase.auth.setSession({ access_token, refresh_token });
              }
            }
          }
          await Browser.close();
          await iniciarSesion();
          setTab("parati");
        } catch (err) {
          console.error("Error procesando callback OAuth:", err);
        }
      }
    });


    const iniciarSesion = async () => {
      const { data: authData } = await supabase.auth.getUser();
      if (authData?.user?.email) {
        const emailGoogle = authData.user.email.toLowerCase();
        const { data: existente } = await supabase
          .from("usuarios_rutf")
          .select("*")
          .eq("email", emailGoogle)
          .maybeSingle();

        if (existente) {
          localStorage.setItem("rutf_sesion", JSON.stringify(existente));
          setUsuario(existente);
          setGoogleNuevo(null);
          setMostrarAuth(false);
          cargarActividadUsuario(existente.id);
          return;
        }

        const nombreGoogle =
          authData.user.user_metadata?.full_name ||
          authData.user.user_metadata?.name ||
          emailGoogle.split("@")[0];
        setGoogleNuevo({
          id: authData.user.id,
          email: emailGoogle,
          nombreSugerido: nombreGoogle,
        });
        setMostrarAuth(true);
        return;
      }

      const sesion = localStorage.getItem("rutf_sesion");
      if (sesion) {
        const u = JSON.parse(sesion);
        setUsuario(u);
        cargarActividadUsuario(u.id);
      }
    };

    iniciarSesion();
  }, []);
  const cerrarSesion = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem("rutf_sesion");
    setUsuario(null);
    setSuscritos({});
    setVotos({});
    if (tab === "subir" || tab === "canal") setTab("inicio");
  };

  const abrirSubir = () => {
    if (!usuario) return setMostrarAuth(true);
    setTab("subir");
    setVideoActivo(null);
  };

  const toggleSuscripcion = async (canal: string) => {
    if (!usuario) return setMostrarAuth(true);
        if (usuario.username.toLowerCase() === canal.toLowerCase()) return;

    const yaSuscrito = !!suscritos[canal];
    if (yaSuscrito) {
      setSuscritos({ ...suscritos, [canal]: false });
      setMenuEngranaje(null);
      await supabase.from("suscripciones_usuarios").delete().eq("usuario_id", usuario.id).eq("canal", canal);
    } else {
      setSuscritos({ ...suscritos, [canal]: true });
      setNotifCreador({ ...notifCreador, [canal]: "todas" });
      await supabase.from("suscripciones_usuarios").upsert({ usuario_id: usuario.id, canal, notificaciones: "todas" }, { onConflict: "usuario_id,canal" });
    }
    cargarDatos();
    const cargarAvataresGlobales = async () => {
      const { data } = await supabase.from("usuarios_rutf").select("username, avatar_url");
      if (data) {
        const mapa: Record<string, string> = {};
        data.forEach((u: any) => {
          if (u?.username && u?.avatar_url) {
            const limpio = String(u.username).trim().toLowerCase().replace(/^@+/, "");
            mapa[limpio] = u.avatar_url;
            mapa["@" + limpio] = u.avatar_url;
          }
        });
        setAvataresCreadores((prev) => ({ ...prev, ...mapa }));
      }
    };
    cargarAvataresGlobales();
  };

  const cambiarNotificacion = async (canal: string, opcion: "todas" | "ninguna") => {
    if (!usuario) return setMostrarAuth(true);
    setNotifCreador({ ...notifCreador, [canal]: opcion });
    setMenuEngranaje(null);
    await supabase.from("suscripciones_usuarios").update({ notificaciones: opcion }).eq("usuario_id", usuario.id).eq("canal", canal);
  };

  const cargarComentarios = async (videoId: string) => {
    const { data } = await supabase.from("comentarios").select("*").eq("video_id", videoId).order("creado_en", { ascending: false });
    if (data) setComentarios(data);
  };

  const abrirVideo = (v: Video) => { registrarInteresUsuario(v, 2, false); setVideoActivo(null); setTimeout(() => { setVideoActivo(v); cargarComentarios(v.id); if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" }); }, 20); };

      const registrarVistaCalificada = async (v: Video, segundosVistos: number) => {
    if (segundosVistos >= 6 && !vistaContadaRef.current[v.id]) {
      vistaContadaRef.current[v.id] = true;
      const nuevasVistas = (v.vistas || 0) + 1;
      setVideoActivo((prev) => (prev && prev.id === v.id ? { ...prev, vistas: nuevasVistas } : prev));
      await supabase.rpc("incrementar_vista_atomica", { p_video_id: v.id });
      cargarDatos();
    const cargarAvataresGlobales = async () => {
      const { data } = await supabase.from("usuarios_rutf").select("username, avatar_url");
      if (data) {
        const mapa: Record<string, string> = {};
        data.forEach((u: any) => {
          if (u?.username && u?.avatar_url) {
            const limpio = String(u.username).trim().toLowerCase().replace(/^@+/, "");
            mapa[limpio] = u.avatar_url;
            mapa["@" + limpio] = u.avatar_url;
          }
        });
        setAvataresCreadores((prev) => ({ ...prev, ...mapa }));
      }
    };
    cargarAvataresGlobales();
    }
    if (segundosVistos >= 15 && !vistaContadaRef.current[`${v.id}_15s`]) {
      vistaContadaRef.current[`${v.id}_15s`] = true;
      registrarInteresUsuario(v, 5, true); await supabase.rpc("incrementar_vista_15s_atomica", { p_video_id: v.id });
      cargarDatos();
    const cargarAvataresGlobales = async () => {
      const { data } = await supabase.from("usuarios_rutf").select("username, avatar_url");
      if (data) {
        const mapa: Record<string, string> = {};
        data.forEach((u: any) => {
          if (u?.username && u?.avatar_url) {
            const limpio = String(u.username).trim().toLowerCase().replace(/^@+/, "");
            mapa[limpio] = u.avatar_url;
            mapa["@" + limpio] = u.avatar_url;
          }
        });
        setAvataresCreadores((prev) => ({ ...prev, ...mapa }));
      }
    };
    cargarAvataresGlobales();
    }
  };


    const reaccionar = async (v: Video, tipoReaccion: "like" | "dislike") => {
    if (!usuario) return setMostrarAuth(true);
    if (vistaContadaRef.current[`votando_${v.id}`]) return;
    vistaContadaRef.current[`votando_${v.id}`] = true;
    try {
      const votoActual = votos[v.id];
      if (votoActual === tipoReaccion) {
        const copiaVotos = { ...votos };
        delete copiaVotos[v.id];
        setVotos(copiaVotos);
        await supabase.from("votos_usuarios").delete().eq("usuario_id", usuario.id).eq("video_id", v.id);
      } else {
        setVotos({ ...votos, [v.id]: tipoReaccion });
        await supabase.from("votos_usuarios").upsert({ usuario_id: usuario.id, video_id: v.id, tipo: tipoReaccion });
      }
      const { count: cLikes } = await supabase.from("votos_usuarios").select("*", { count: "exact", head: true }).eq("video_id", v.id).eq("tipo", "like");
      const { count: cDislikes } = await supabase.from("votos_usuarios").select("*", { count: "exact", head: true }).eq("video_id", v.id).eq("tipo", "dislike");
      const nuevosLikes = cLikes || 0;
      const nuevosDislikes = cDislikes || 0;
      await supabase.from("videos").update({ likes: nuevosLikes, dislikes: nuevosDislikes }).eq("id", v.id);
      if (videoActivo && videoActivo.id === v.id) setVideoActivo({ ...videoActivo, likes: nuevosLikes, dislikes: nuevosDislikes });
      await cargarDatos();
    const cargarAvataresGlobales = async () => {
      const { data } = await supabase.from("usuarios_rutf").select("username, avatar_url");
      if (data) {
        const mapa: Record<string, string> = {};
        data.forEach((u: any) => {
          if (u?.username && u?.avatar_url) {
            const limpio = String(u.username).trim().toLowerCase().replace(/^@+/, "");
            mapa[limpio] = u.avatar_url;
            mapa["@" + limpio] = u.avatar_url;
          }
        });
        setAvataresCreadores((prev) => ({ ...prev, ...mapa }));
      }
    };
    cargarAvataresGlobales();
    } finally {
      vistaContadaRef.current[`votando_${v.id}`] = false;
    }
  };


  const enviarComentario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario) return setMostrarAuth(true);
    const objetivoCom = (abiertoComShort && shortComentandoId) ? listaShorts.find((s) => s.id === shortComentandoId) : videoActivo;
    if (!objetivoCom || !nuevoCom.trim()) return;
    await supabase.from("comentarios").insert([{ video_id: objetivoCom.id, usuario: usuario.username, texto: nuevoCom.trim() }]);
    setNuevoCom("");
    cargarComentarios(objetivoCom.id);
  };

  const renderCreador = (nombre: string) => {
    const claveAvatar = String(nombre || "").trim().toLowerCase().replace(/^@+/, ""); const foto = avataresCreadores[claveAvatar] || avataresCreadores["@" + claveAvatar] || (esMiCanal(nombre) ? usuario?.avatar_url : "") || (nombre.toLowerCase() === "@rutftalentico" ? "/icon.png" : "");
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setCanalVisitado(nombre);
          setTab("canal");
        }}
        className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-bold cursor-pointer group"
      >
        {foto ? (
          <img src={foto} alt={nombre} className="w-6 h-6 rounded-full object-cover border border-blue-200 shrink-0" />
        ) : (
          <span className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
            {nombre.replace(/^@/, "").slice(0, 2).toUpperCase()}
          </span>
        )}
        <span className="group-hover:underline">{nombre}</span>
        {(nombre.toLowerCase() === "@rutftalentico" ) && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 fill-blue-100 shrink-0" />}
      </button>
    );
  };

    const [semillaRefresh, setSemillaRefresh] = useState<number>(1);
  const [refrescandoFeed, setRefrescandoFeed] = useState(false);

  const registrarInteresUsuario = (v: Video, peso = 2, marcarVisto = false) => {
    if (typeof window === "undefined") return;
    try {
      const gustos = JSON.parse(localStorage.getItem("rutf_gustos_v1") || "{}");
      const texto = `${v.etiquetas || ""} ${v.hashtags || ""} ${v.titulo || ""}`.toLowerCase();
      const tokens = texto.split(/[^a-záéíóúñ0-9]+/).filter((w) => w.length >= 4);
      tokens.forEach((t) => {
        gustos[t] = Math.min(100, (gustos[t] || 0) + peso);
      });
      localStorage.setItem("rutf_gustos_v1", JSON.stringify(gustos));
      if (marcarVisto) {
        const vistos: string[] = JSON.parse(localStorage.getItem("rutf_vistos_v1") || "[]");
        if (!vistos.includes(v.id)) {
          localStorage.setItem("rutf_vistos_v1", JSON.stringify([v.id, ...vistos].slice(0, 200)));
        }
      }
    } catch {}
  };

  useEffect(() => {
    setSemillaRefresh(Math.floor(Date.now() / 3600000)); let inicioY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (window.scrollY <= 5) inicioY = e.touches[0].clientY;
      else inicioY = 0;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (inicioY > 0 && window.scrollY <= 5) {
        const delta = e.changedTouches[0].clientY - inicioY;
        if (delta > 95) {
          setRefrescandoFeed(true);
          setSemillaRefresh((s) => s + 1);
          cargarDatos();
    const cargarAvataresGlobales = async () => {
      const { data } = await supabase.from("usuarios_rutf").select("username, avatar_url");
      if (data) {
        const mapa: Record<string, string> = {};
        data.forEach((u: any) => {
          if (u?.username && u?.avatar_url) {
            const limpio = String(u.username).trim().toLowerCase().replace(/^@+/, "");
            mapa[limpio] = u.avatar_url;
            mapa["@" + limpio] = u.avatar_url;
          }
        });
        setAvataresCreadores((prev) => ({ ...prev, ...mapa }));
      }
    };
    cargarAvataresGlobales();
          setTimeout(() => setRefrescandoFeed(false), 900);
        }
      }
      inicioY = 0;
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  const esMiCanal = (creador: string) => !!usuario && usuario.username.toLowerCase() === creador.toLowerCase();

    const puntajeAlgoritmo = (v: Video) => {
    const horas = v.creado_en ? (Date.now() - new Date(v.creado_en).getTime()) / 3600000 : 72;
    const mImp = (v.etiquetas || "").match(/\|IMPULSO:([^\s|]+)/);
    const impulsoEditorial = mImp && new Date(mImp.at(1) || "").getTime() > Date.now() ? 50000 : 0;
    const impulsoEstreno24h = horas < 24 ? Math.max(400, Math.round((24 - horas) * 140)) : 0;

    let afinidadUsuario = 0;
    let yaVistoPenalizacion = 0;
    if (typeof window !== "undefined") {
      try {
        const gustos = JSON.parse(localStorage.getItem("rutf_gustos_v1") || "{}");
        const texto = `${v.etiquetas || ""} ${v.hashtags || ""} ${v.titulo || ""}`.toLowerCase();
        const tokens = texto.split(/[^a-záéíóúñ0-9]+/).filter((w) => w.length >= 4);
        tokens.forEach((t) => {
          if (gustos[t]) afinidadUsuario += Math.min(180, gustos[t] * 12);
        });
        const vistos: string[] = JSON.parse(localStorage.getItem("rutf_vistos_v1") || "[]");
        if (vistos.includes(v.id)) yaVistoPenalizacion = 450;
      } catch {}
    }

    const hRot = String(v.id || "").split("").reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, semillaRefresh % 997);
    const rotacionViva = (hRot + semillaRefresh * 173) % 320;
    const fansCanal = conteoSeguidores[v.creador] || 0;
    const scoreInteraccion = (v.vistas || 0) * 3 + (v.likes || 0) * 8 + fansCanal * 3 - (v.dislikes || 0) * 3;
    return scoreInteraccion + impulsoEstreno24h + afinidadUsuario + rotacionViva + impulsoEditorial - yaVistoPenalizacion;
  };

   const qBusq = busqueda.toLowerCase().trim();
  const coincidenciasExactas = (() => {
    if (!qBusq) return [...lista];
    const mapa = new Map<string, Video>();
    [...resultadosDb, ...lista].forEach((v) => {
      const campos = [v.titulo, v.creador, v.etiquetas, v.hashtags, v.descripcion];
      const palabras = qBusq.split(/\s+/).filter((w) => w.length >= 2);
      const coincide =
        campos.some((c) => c?.toLowerCase().includes(qBusq)) ||
        (palabras.length > 0 && palabras.some((p) => campos.some((c) => c?.toLowerCase().includes(p))));
      if (coincide) mapa.set(v.id, v);
    });
    return Array.from(mapa.values());
  })();

  const esBusquedaSinExactos = qBusq.length > 0 && coincidenciasExactas.length === 0;
    const ordenadosBase = (esBusquedaSinExactos ? [...lista] : coincidenciasExactas).sort(
    (a, b) => puntajeAlgoritmo(b) - puntajeAlgoritmo(a)
  );
  const recomendados = (() => {
    const pendientes = [...ordenadosBase];
    const resultado: Video[] = [];
    while (pendientes.length > 0) {
      const ultimo = resultado[resultado.length - 1];
      const idxDiverso = ultimo
        ? pendientes.findIndex((cand) => cand.creador !== ultimo.creador || cand.etiquetas !== ultimo.etiquetas)
        : 0;
      const elegido = idxDiverso >= 0 ? pendientes.splice(idxDiverso, 1)[0] : pendientes.shift()!;
      resultado.push(elegido);
    }
    return resultado;
  })();

const esVerticalAuto = (v: Video) => v.tipo === "vertical" || v.titulo?.toLowerCase().includes("alex") || v.titulo?.toLowerCase().includes("short");
  const listaShorts = useMemo(() => recomendados.filter(esVerticalAuto), [recomendados]);
  const listaHorizontales = useMemo(() => recomendados.filter((v: any) => !esVerticalAuto(v)), [recomendados]);
  const [shortSiguienteListo, setShortSiguienteListo] = useState(false);
  const [bufferHorizontalListo, setBufferHorizontalListo] = useState(false);
  const shortActivoRef = useRef<HTMLVideoElement | null>(null);
  const shortSiguienteRef = useRef<HTMLVideoElement | null>(null);
  const inicioCargaVideoRef = useRef<number>(0);

  const medirBufferAdelantado = (el: HTMLVideoElement | null): number => {
    if (!el || !el.buffered || el.buffered.length === 0) return 0;
    const t = el.currentTime || 0;
    for (let i = 0; i < el.buffered.length; i++) {
      if (t >= el.buffered.start(i) - 0.5 && t <= el.buffered.end(i)) {
        return Math.max(0, el.buffered.end(i) - t);
      }
    }
    return 0;
  };

  const registrarTelemetria = (evento: string, datos: Record<string, any>) => {
    if (typeof window === "undefined") return;
    const w = window as any;
    w.__RUTF_TELEMETRIA__ = w.__RUTF_TELEMETRIA__ || [];
    const registro = { ts: new Date().toISOString(), evento, ...datos };
    w.__RUTF_TELEMETRIA__.push(registro);
    if (w.__RUTF_TELEMETRIA__.length > 50) w.__RUTF_TELEMETRIA__.shift();
    console.info("[RUTF-TELEMETRY]", evento, datos);
  };

  useEffect(() => {
    setShortSiguienteListo(false);
    inicioCargaVideoRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
    const elAct = shortActivoRef.current;
    const elSig = shortSiguienteRef.current;
    if (elSig) {
      elSig.pause();
      elSig.muted = true;
    }
    if (elAct && tab === "shorts") {
      elAct.muted = false;
      elAct.play().catch(() => {});
    }
  }, [indiceShort, tab]);

  useEffect(() => {
    setBufferHorizontalListo(false);
    inicioCargaVideoRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
  }, [videoActivo?.id]);
const vistasTotales = lista.reduce((a, b) => a + (b.vistas || 0), 0);
  const seguidoresTotales = Object.values(conteoSeguidores).reduce((a, b) => a + (b || 0), 0);
  return (
    <div className="min-h-screen bg-[#0B1120]/50 text-[#F8FAFC]">
      {mostrarAvisoUpdate && (
        <div className="bg-gradient-to-r from-blue-600 to-orange-500 text-white px-3 py-2.5 flex items-center justify-between gap-2 text-xs shadow-lg sticky top-0 z-50">
          <span className="font-semibold leading-tight">
            Nueva versión <b>1.0.3</b> disponible con mejoras de pantalla y acceso Google.
          </span>
          <a
            href="https://play.google.com/store/apps/details?id=com.rutftalentico.app"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 bg-white text-slate-950 font-black px-3 py-1.5 rounded-full text-[11px] uppercase tracking-wide"
          >
            Actualizar
          </a>
        </div>
      )}
          {cargando && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center">
          <div className="fixed top-0 left-0 right-0 h-1 bg-slate-800 overflow-hidden">
            <div className="h-full w-2/3 bg-gradient-to-r from-[#2563EB] to-[#FF6B00] animate-pulse" />
          </div>
          <div className="relative flex items-center justify-center">
              <div className="rutf-aura absolute -inset-4 rounded-full bg-gradient-to-tr from-[#2563EB]/50 to-[#FF6B00]/50 blur-xl pointer-events-none" />
              <img
                src="/logo-rt.png"
                alt="RUTF Talentico"
                className="relative w-24 h-24 rounded-3xl shadow-2xl border border-white/15"
              />
            </div>
          <p className="mt-4 text-sm font-black tracking-wide text-white">
            RUTF Talentico
          </p>
          <p className="text-[11px] font-bold text-[#94A3B8] mt-0.5">
            Tu talento vale, paso a paso
          </p>
            <div className="mt-4 flex items-center justify-center gap-1.5 h-5" aria-hidden="true">
              <span className="rutf-eq-bar" style={{ animationDelay: "0ms" }} />
              <span className="rutf-eq-bar" style={{ animationDelay: "140ms" }} />
              <span className="rutf-eq-bar" style={{ animationDelay: "280ms" }} />
              <span className="rutf-eq-bar" style={{ animationDelay: "140ms" }} />
              <span className="rutf-eq-bar" style={{ animationDelay: "0ms" }} />
            </div>
        </div>
      )}

                    {modalVipAbierto && videoActivo && (
        <div onClick={() => !apoyandoVideo && setModalVipAbierto(false)} className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#0F172A] to-[#162032] border border-amber-400/50 p-5 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
                <Award className="w-5 h-5 text-amber-400" />
                <span>Desbloquear Súper Comentario VIP</span>
              </div>
              <button type="button" onClick={() => !apoyandoVideo && setModalVipAbierto(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Mira 1 anuncio corto para publicar un <strong className="text-amber-300">Súper Comentario Dorado fijado arriba</strong> y darle <strong className="text-[#38BDF8]">+10 puntos de impulso</strong> al talento de <strong>{videoActivo.creador}</strong>.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                "¡Increíble presentación en el Escenario Principal!",
                "¡Brutal talento, sigue así!",
                "¡Mereces llegar lejos en RUTF!",
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTextoVip(preset)}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#0B1120] border border-amber-400/30 text-amber-200 hover:border-amber-400 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              maxLength={180}
              value={textoVip}
              onChange={(e) => setTextoVip(e.target.value)}
              placeholder="Escribe tu Súper Comentario VIP (o elige uno arriba)..."
              className="w-full rounded-2xl bg-[#0B1120] border border-[#2A3A54] focus:border-amber-400 px-3 py-2 text-xs text-white placeholder:text-slate-400 outline-none"
            />
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={apoyandoVideo}
                onClick={() => setModalVipAbierto(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={apoyandoVideo}
                onClick={ejecutarDesbloqueoVip}
                className="px-4 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-amber-500 to-[#FF6B00] text-slate-950 shadow-lg cursor-pointer"
              >
                {apoyandoVideo ? "Cargando anuncio..." : "Ver anuncio y desbloquear"}
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarAuth && (
          <AuthModal
            supabase={supabase}
            googleNuevo={googleNuevo}
            onLogin={(u) => {
              setUsuario(u);
              setGoogleNuevo(null);
              setMostrarAuth(false);
              cargarActividadUsuario(u.id);
            }}
            onCerrar={() => {
              setGoogleNuevo(null);
              setMostrarAuth(false);
            }}
          />
        )}


      {videoCompartir && (
        <ModalCompartir titulo={videoCompartir.titulo} videoId={videoCompartir.id} onCerrar={() => setVideoCompartir(null)} />
      )}
 {!(tab === "canal" && usuario) && <>

           <header className="sticky top-0 z-40 bg-[#0B1120]/95 backdrop-blur-md border-b border-[#2A3A54] shadow-md pb-1">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 flex flex-col gap-2">
          {/* Fila 1: Logo a la izquierda + Entrar / Crear Canal compacto arriba a la derecha */}
          {(barraVisible || tab === "monetizar" || tab === "subir" || !!videoActivo || tab === "shorts") && (
          <div className="flex items-center justify-between gap-2 min-h-[44px]">
           <div className="flex items-center gap-2 select-none">
  <button
    type="button"
    onClick={() => {
      if (videoActivo || tab === "shorts") {
        setTab("monetizar");
        setVideoActivo(null);
      } else {
        setTab("inicio");
        setVideoActivo(null);
        setBusqueda("");
      }
    }}
    title={videoActivo || tab === "shorts" ? "Ir a Monetización" : "Inicio RUTF Talentico"}
    className="flex items-center gap-2.5 cursor-pointer text-left"
  >
                    <img src="/logo-rt.png" alt="RUTF Talentico" className="w-9 h-9 rounded-xl object-cover shadow" />
                {!videoActivo && tab !== "shorts" && (
                  <div>
                    <h1 className="text-base sm:text-lg font-black tracking-tight bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent">RUTF TALENTICO</h1>
                   
                                      {tab === "monetizar" ? (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold border border-amber-300">
                          <DollarSign className="w-3 h-3 text-amber-600" />
                          <span>Monetización</span>
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTab("inicio");
                            setVideoActivo(null);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-extrabold border border-blue-200 transition cursor-pointer"
                        >
                          <span>Inicio</span>
                          <span>↑</span>
                        </span>
                      </div>
                    ) : tab === "subir" ? (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span role="button" onClick={() => setTab("monetizacion")} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-extrabold border border-amber-300 cursor-pointer hover:bg-amber-100 transition"><DollarSign className="w-3 h-3 text-amber-600" /><span>Monetización</span></span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTab("inicio");
                            setVideoActivo(null);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-extrabold border border-blue-200 transition cursor-pointer"
                        >
                          <span>Inicio</span>
                          <span>↑</span>
                        </span>
                      </div>
                    ) : (
                                        <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTab("monetizar");
                            setVideoActivo(null);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-extrabold border border-amber-300 transition cursor-pointer"
                        >
                          <DollarSign className="w-3 h-3 text-amber-600" />
                          <span>Monetización</span>
                        </span>
                      </div>

                    )}

                  </div>
                )}
              </button>
            </div>

            <div className="flex items-center justify-end gap-1.5 shrink-0">
              
                       {tab !== "subir" && (
                <button
                  type="button"
                  onClick={abrirSubir}
                  className={`px-2.5 py-1 rounded-full bg-gradient-to-r from-[#2563EB] to-[#FF6B00] hover:opacity-95 text-white text-[10px] font-extrabold ${tab === "monetizacion" ? "hidden md:inline-flex" : "inline-flex"} items-center gap-1 shadow-xs`}
                >
                  <Video className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Subir</span>
                </button>
              )}

              

          
              <CampanaNotificaciones
                usuario={usuario}
                videos={lista}
                suscritos={suscritos}
                notifCreador={notifCreador}
                supabase={supabase}
                onAbrirVideo={(vidId) => {
                  const encontrado = lista.find((v) => v.id === vidId);
                  if (encontrado) abrirVideo(encontrado);
                }}
              />

              {usuario ? (
                <div className="relative z-30 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMenuCuenta(!menuCuenta)}
                    title={usuario.username}
                    className="p-[2px] rounded-full bg-gradient-to-r from-[#2563EB] to-[#FF6B00] shadow-sm cursor-pointer active:scale-95 transition"
                  >
                    <div className="w-[38px] h-[38px] rounded-full overflow-hidden bg-[#0F172A] text-white font-black text-xs flex items-center justify-center">
                      {(usuario.avatar_url || (usuario.username.toLowerCase() === "@rutftalentico" ? "/icon.png" : "")) ? (<img src={usuario.avatar_url || "/icon.png"}
                          alt=""
                          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                      {!(usuario.avatar_url || usuario.username.toLowerCase() === "@rutftalentico") && (<span className="text-[11px] font-black leading-none tracking-tight">{usuario.username.replace(/^@/, "").slice(0, 2).toUpperCase()}</span>)}
                    </div>
                  </button>
                  {menuCuenta && (
                    <div className="absolute left-1/2 -translate-x-1/2 top-11 z-50 w-52 bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] rounded-2xl shadow-xl p-1.5 text-xs font-bold">
                      <div className="px-3 py-2 border-b border-slate-100">
                        <p className="font-black text-[#F8FAFC] truncate">{usuario.username}</p>
                        <p className="text-[10px] text-[#94A3B8]">Cuenta activa</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuCuenta(false);
                          setTab("canal");
                          setVideoActivo(null);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50 text-blue-600 font-black mt-1"
                      >
                        Mi Canal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuCuenta(false);
                          cerrarSesion();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-red-50 text-red-600"
                      >
                        Cerrar sesión
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setMostrarAuth(true)}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-full text-[11px] font-extrabold shadow-sm"
                >
                  Entrar
                </button>
              )}
            </div>

          </div>
                        


        )}


                    {/* Fila 3: Buscador Inteligente con Lupa Móvil y Resultados en Tiempo Real */}
         {tab !== "monetizar" && tab !== "subir" && (

            <form onSubmit={ejecutarBusqueda} className="relative">
              <div className="relative flex items-center">
                {!busqueda.trim() && (
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 pointer-events-none transition-all duration-200" />
                )}
                <input
                  type="search"
                  enterKeyHint="search"
                  value={busqueda}
                  onFocus={() => setMostrarSugerencias(true)}
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setMostrarSugerencias(true);
                  }}
                  placeholder="Buscar talento, título o @canal..."
                  className={`w-full h-[40px] bg-[#162032] border border-[#2A3A54] rounded-full text-xs text-[#F8FAFC] placeholder:text-[#94A3B8] outline-none focus:bg-[#1E293B] focus:border-[#FF6B00] transition-all duration-200 ${
                    busqueda.trim() ? "pl-4 pr-12" : "pl-10 pr-4"
                  }`}
                />
                {busqueda.trim() && (
                  <button
                    type="submit"
                    aria-label="Buscar ahora"
                    className="absolute right-1.5 p-1.5 rounded-full bg-gradient-to-r from-blue-600 to-emerald-600 text-white shadow-sm hover:opacity-95 transition-all duration-200"
                  >
                    <Search className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {mostrarSugerencias && busqueda.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-40 bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] rounded-2xl shadow-2xl p-3 space-y-2.5 max-h-80 overflow-y-auto">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#94A3B8] px-1">
                    <span>{buscandoDb ? "Buscando en RUTF Talentico..." : "Coincidencias y talentos relacionados"}</span>
                    <button
                      type="button"
                      onClick={() => setMostrarSugerencias(false)}
                      className="text-blue-600 hover:underline"
                    >
                      Cerrar
                    </button>
                  </div>

                  {canalesDb.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8] px-1">Canales</p>
                      {canalesDb.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setMostrarSugerencias(false);
                            setCanalVisitado(c.username);
                            setTab("canal");
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-[#1E293B] text-left text-xs font-extrabold text-[#F8FAFC]"
                        >
                          <span>{c.username}</span>
                          <span className="text-[10px] font-bold text-blue-600">Ver canal →</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8] px-1">
                      Videos encontrados ({resultadosDb.length})
                    </p>
                    {resultadosDb.length > 0 ? (
                      resultadosDb.slice(0, 6).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setMostrarSugerencias(false);
                            abrirVideo(v);
                          }}
                          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-[#0B1120] text-left"
                        >
                          <div className="w-12 h-8 rounded-lg bg-slate-900 overflow-hidden shrink-0">
                            {v.miniatura_url ? (
                              <img src={v.miniatura_url} alt={v.titulo} className="w-full h-full object-cover" />
                            ) : (
                              <video src={`${v.video_url}#t=0.5`} preload="none" muted playsInline className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#F8FAFC] truncate">{v.titulo}</p>
                            <p className="text-[10px] text-[#94A3B8] truncate">{v.creador}</p>
                          </div>
                        </button>
                      ))
                    ) : (
                      !buscandoDb && (
                        <p className="text-xs text-[#94A3B8] px-2 py-1">
                          Presiona Buscar para ver talentos similares recomendados.
                        </p>
                      )
                    )}
                  </div>
                </div>
              )}
            </form>
          )}


          {/* Fila 4: Pestañas de navegación de video limpias y sin cortarse */}
                     {tab !== "monetizar" && tab !== "subir" && (
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => { setTab("inicio"); setVideoActivo(null); }}
                  className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold transition ${
                    tab === "inicio" ? "bg-[#2563EB] text-white shadow-sm" : "bg-[#0B1120] text-[#CBD5E1] hover:bg-slate-200"
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Escenario Principal</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setTab("shorts"); setVideoActivo(null); }}
                  className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold transition ${
                    tab === "shorts" ? "bg-orange-500 text-white shadow" : "bg-[#0B1120] text-[#CBD5E1] hover:bg-slate-200"
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Verticales</span>
                </button>
              </div>
            )}

        </div>
      </header>

             {tab !== "monetizar" && tab !== "subir" && (
            <BarraInstitucional usuario={usuario} onAbrirAuth={() => setMostrarAuth(true)} />
          )}

 </>}


      <main className="max-w-6xl mx-auto px-4 py-6 pb-24">
              {videoActivo && !canalVisitado && (
          <div className="mb-8 -mx-4 sm:mx-0 bg-[#162032] sm:border sm:border-[#2A3A54] rounded-none sm:rounded-3xl overflow-hidden shadow-lg">
            <div
              onMouseMove={(e) => {
                const panel = e.currentTarget.querySelector("[data-calidad-btn]") as HTMLElement | null;
                if (panel) panel.style.opacity = "1";
              }}
              onTouchStart={(e) => {
                const panel = e.currentTarget.querySelector("[data-calidad-btn]") as HTMLElement | null;
                if (panel) panel.style.opacity = "1";
              }}
              className="bg-slate-950 relative w-full aspect-video max-h-[540px] flex items-center justify-center group"
            >
              <video key={videoActivo.id} preload="auto" poster={videoActivo.miniatura_url || undefined} src={videoActivo.video_url}
                controls
                controlsList="nodownload noplaybackrate"
                    onLoadedMetadata={(e) => {
                      const ms = inicioCargaVideoRef.current ? Math.round(performance.now() - inicioCargaVideoRef.current) : 0;
                      registrarTelemetria("horizontal_loadedmetadata", { id: videoActivo.id, ms, duracion: Math.round(e.currentTarget.duration || 0) });
                    }}
                    onCanPlay={(e) => {
                      e.currentTarget.play().catch(() => {});
                    }}
                    onPlaying={(e) => {
                      const ms = inicioCargaVideoRef.current ? Math.round(performance.now() - inicioCargaVideoRef.current) : 0;
                      registrarTelemetria("horizontal_playing", { id: videoActivo.id, startupMs: ms, bufferSeg: Number(medirBufferAdelantado(e.currentTarget).toFixed(2)) });
                    }}
                    onProgress={(e) => {
                      const buf = medirBufferAdelantado(e.currentTarget);
                      if (buf >= 4 && !bufferHorizontalListo) setBufferHorizontalListo(true);
                    }}
                    onWaiting={() => {
                      registrarTelemetria("horizontal_waiting", { id: videoActivo.id });
                    }}
                    onEnded={() => {
                      if (listaHorizontales.length > 1) {
                        const idx = listaHorizontales.findIndex((v: any) => v.id === videoActivo.id);
                        const siguiente = listaHorizontales[(idx + 1) % listaHorizontales.length];
                        if (siguiente) setVideoActivo(siguiente);
                      }
                    }}
                disablePictureInPicture
                autoPlay
                playsInline
                onPlay={(e) => {
                  const cont = e.currentTarget.parentElement;
                  const panel = cont?.querySelector("[data-calidad-btn]") as HTMLElement | null;
                  setTimeout(() => {
                    if (panel && !panel.dataset.abierto) panel.style.opacity = "0";
                  }, 2200);
                }}
                onPause={(e) => {
                  const cont = e.currentTarget.parentElement;
                  const panel = cont?.querySelector("[data-calidad-btn]") as HTMLElement | null;
                  if (panel) panel.style.opacity = "1";
                }}
                onTimeUpdate={(e) => registrarVistaCalificada(videoActivo, e.currentTarget.currentTime)}
                style={{
                  filter:
                    calidadVideo === "1080p"
                      ? "contrast(1.04) saturate(1.05)"
                      : calidadVideo === "144p"
                      ? "blur(0.4px)"
                      : "none",
                }}
                className="w-full h-full object-contain bg-black"
              />

              {avisoCalidad && (
                <div className="absolute top-3 left-3 z-20 px-3 py-1 rounded-full bg-slate-900/90 text-white text-[11px] font-extrabold border border-white/15 shadow-lg">
                  {avisoCalidad}
                </div>
              )}

              <details
                data-calidad-btn
                onToggle={(e) => {
                  const el = e.currentTarget as HTMLDetailsElement;
                  el.dataset.abierto = el.open ? "1" : "";
                  el.style.opacity = "1";
                }}
                className="absolute top-3 right-3 z-20 transition-opacity duration-300"
              >
                <summary className="list-none cursor-pointer px-2.5 py-1 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-extrabold border border-white/15 backdrop-blur-xs inline-flex items-center gap-1 shadow-md">
                  <Settings className="w-3 h-3 text-blue-400" />
                  <span>{calidadVideo}</span>
                </summary>
                <div className="mt-1.5 w-44 rounded-2xl bg-slate-900/95 text-white border border-white/15 shadow-2xl p-2 space-y-2 backdrop-blur-md">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8] px-1.5 mb-1">
                      Calidad de video
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      {(["Auto", "1080p", "720p", "480p", "360p", "144p"] as const).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={(e) => {
                            cambiarCalidadVideo(q);
                            const det = e.currentTarget.closest("details");
                            if (det) det.open = false;
                          }}
                          className={`py-1 rounded-lg text-[10px] font-extrabold transition ${
                            calidadVideo === q
                              ? "bg-blue-600 text-white"
                              : "bg-[#162032]/10 hover:bg-[#162032]/20 text-slate-200"
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-white/10 pt-1.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8] px-1.5 mb-1">
                      Velocidad
                    </p>
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 1.25, 1.5, 2].map((vel) => (
                        <button
                          key={vel}
                          type="button"
                          onClick={(e) => {
                            const vid = e.currentTarget.closest(".group")?.querySelector("video");
                            if (vid) vid.playbackRate = vel;
                            setAvisoCalidad(`Velocidad ${vel}x`);
                            setTimeout(() => setAvisoCalidad(""), 1800);
                            const det = e.currentTarget.closest("details");
                            if (det) det.open = false;
                          }}
                          className="py-1 rounded-lg bg-[#162032]/10 hover:bg-[#162032]/20 text-[10px] font-extrabold text-slate-200"
                        >
                          {vel}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </details>
            </div>


            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="space-y-2">
                  <h2 className="font-black text-lg sm:text-xl text-[#F8FAFC]"><span data-sin-traducir="true"><span data-sin-traducir="true">{videoActivo.titulo}</span></span></h2>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    {renderCreador(videoActivo.creador)}
                                        <span className="text-[#94A3B8] font-bold">• {conteoSeguidores[videoActivo.creador] || 0} {(conteoSeguidores[videoActivo.creador] || 0) === 1 ? "Fan" : "Fans"} • {videoActivo.vistas || 0} {(videoActivo.vistas || 0) === 1 ? "vista calificada" : "vistas calificadas"}</span>
           
{esMiCanal(videoActivo.creador) ? (
  <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-extrabold border border-blue-200">
    Tu canal oficial
  </span>
) : suscritos[videoActivo.creador] ? (

            
                    <div className="relative flex items-center gap-1.5">
                      <button type="button" onClick={() => setMenuEngranaje(menuEngranaje === videoActivo.creador ? null : videoActivo.creador)} className="px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs">
                        <span>Eres Fan ✓</span>
                      </button>
                      <button type="button" onClick={() => setMenuEngranaje(menuEngranaje === videoActivo.creador ? null : videoActivo.creador)} className="p-1.5 rounded-full bg-[#0B1120] hover:bg-slate-200 transition">
                        <Settings className="w-4 h-4 text-blue-600" />
                      </button>
                      {menuEngranaje === videoActivo.creador && (
                        <div className="absolute left-0 top-10 z-30 w-64 bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] rounded-2xl shadow-xl p-1.5 text-xs">
                          <button type="button" onClick={() => cambiarNotificacion(videoActivo.creador, "todas")} className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#0B1120] font-bold text-[#CBD5E1]">
                            Recibir todas las notificaciones
                          </button>
                          <button type="button" onClick={() => cambiarNotificacion(videoActivo.creador, "ninguna")} className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#0B1120] font-bold text-[#CBD5E1]">
                            No recibir notificaciones
                          </button>
                          <button type="button" onClick={() => toggleSuscripcion(videoActivo.creador)} className="w-full text-left px-3 py-2 rounded-xl hover:bg-red-50 font-extrabold text-red-600">
                            Dejar de ser Fan
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <button type="button" onClick={() => toggleSuscripcion(videoActivo.creador)} className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#FF6B00] hover:opacity-95 text-white text-xs font-black tracking-wide shadow-sm transition">
                      Hazte Fan
                    </button>
                  )}

                    
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => reaccionar(videoActivo, "like")} className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition border ${votos[videoActivo.id] === "like" ? "bg-blue-600 text-white border-blue-600" : "bg-blue-50 text-blue-700 border-blue-200"}`}>
                    <Sparkles className="w-4 h-4" /> Aplaudir Talento ({videoActivo.likes || 0})
                  </button>
                  <button onClick={() => reaccionar(videoActivo, "dislike")} className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition border ${votos[videoActivo.id] === "dislike" ? "bg-orange-600 text-white border-orange-600" : "bg-orange-50 text-orange-700 border-orange-200"}`}>
                    <SlidersHorizontal className="w-4 h-4" /> Por Mejorar ({videoActivo.dislikes || 0})
                  </button>
                  <button onClick={() => setVideoCompartir(videoActivo)} className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-500/70 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer shadow-xs"><Share2 className="w-4 h-4 text-[#38BDF8]" /> Compartir</button>
                                  <button
                  type="button"
                  disabled={apoyandoVideo}
                  onClick={() => { if (!usuario) return setMostrarAuth(true); setTextoVip(""); setModalVipAbierto(true); }}
                  className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-3.5 py-2 rounded-full text-xs font-black transition"
                >
                  <Award className="w-4 h-4 text-amber-600" />
                  <span>{apoyandoVideo ? "Cargando anuncio..." : "Destacar (Anuncio)"}</span>
                </button>

                  <button onClick={abrirSubir} className="flex items-center gap-1.5 bg-orange-50 text-orange-700 border border-orange-200 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"><Scissors className="w-4 h-4" /> Recrear Vertical</button><EscudoComunitario supabase={supabase} usuario={usuario} objetivoAutor={(videoActivo as any).autor || (videoActivo as any).autor_username || (videoActivo as any).usuario || ""} objetivoTitulo={videoActivo.titulo} objetivoId={String(videoActivo.id)} tipo="video" onBloqueoCambio={() => setVideoActivo(null)} />
                  <button onClick={() => setVideoActivo(null)} className="text-xs font-extrabold bg-slate-800 hover:bg-slate-700 border border-slate-500/70 text-white px-3.5 py-2 rounded-xl cursor-pointer shadow-xs">Cerrar</button>
                                  </div>
              </div>

              {(videoActivo.descripcion || videoActivo.hashtags) && (
                <div className="bg-[#0B1120] rounded-2xl p-4 space-y-2 text-xs">
                  {videoActivo.descripcion && (
                    <details key={videoActivo.id} className="group rounded-2xl border border-[#38BDF8]/30 bg-gradient-to-r from-[#0F172A] via-[#162032] to-[#0F172A] p-3 transition-all open:border-[#FF6B00]/50">
                      <summary className="list-none cursor-pointer flex items-center justify-between gap-2 select-none">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="relative flex shrink-0 items-center justify-center">
                            <span className="animate-ping absolute inline-flex h-5 w-5 rounded-full bg-[#38BDF8] opacity-30"></span>
                            <img src="/icon.png" alt="RT" className="relative w-5 h-5 rounded-full ring-1 ring-[#38BDF8]" />
                          </span>
                          <svg className="w-4 h-4 shrink-0 text-[#FF6B00]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>
                          <div className="min-w-0">
                            <span className="block text-[11px] font-black text-[#F8FAFC] tracking-wide">Ficha del Talento <span className="text-[#38BDF8] group-open:hidden">• Leer historia completa ▾</span><span className="text-[#FF6B00] hidden group-open:inline">• Ocultar historia ▴</span></span>
                            <span className="block text-[11px] text-[#94A3B8] truncate group-open:hidden">{videoActivo.descripcion}</span>
                          </div>
                        </div>
                        <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#2563EB]/20 border border-[#38BDF8]/40 text-[10px] font-extrabold text-[#38BDF8] group-open:bg-[#FF6B00]/20 group-open:border-[#FF6B00]/40 group-open:text-[#FF6B00]">
                          <span className="group-open:hidden">Abrir</span>
                          <span className="hidden group-open:inline">Cerrar</span>
                        </span>
                      </summary>
                      <div className="mt-3 pt-3 border-t border-[#2A3A54] max-h-56 overflow-y-auto pr-1">
                        <p className="text-[#E2E8F0] text-xs whitespace-pre-line leading-relaxed">{videoActivo.descripcion}</p>
                      </div>
                    </details>
                  )}
                  {videoActivo.hashtags && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {videoActivo.hashtags.split(" ").map((tag, i) => (
                        <button key={i} onClick={() => setBusqueda(tag)} className="inline-flex items-center gap-0.5 bg-blue-100/70 text-blue-700 font-bold px-2.5 py-0.5 rounded-full cursor-pointer"><Hash className="w-3 h-3" />{tag.replace("#", "")}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-3 p-4 rounded-2xl bg-gradient-to-b from-[#0F172A] to-[#162032] border border-[#38BDF8]/30 shadow-inner space-y-4">
                <h3 className="font-extrabold text-sm flex items-center gap-2 text-[#F8FAFC]"><svg className="w-5 h-5 shrink-0 text-[#FF6B00] animate-[pulse_1.2s_ease-out_2]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" strokeLinecap="round"/><circle cx="19" cy="5" r="2" fill="#38BDF8" stroke="none"/></svg><span>Voces RT</span><span className="px-2.5 py-0.5 rounded-full bg-[#2563EB]/25 border border-[#38BDF8]/40 text-xs font-black text-[#38BDF8]">{comentarios.length.toLocaleString()}</span></h3>
                <form onSubmit={enviarComentario} className="flex flex-col sm:flex-row gap-2">
                  <input required value={nuevoCom} onChange={(e) => setNuevoCom(e.target.value)} placeholder={usuario ? `Comentar como ${usuario.username}...` : "Inicia sesión para comentar..."} className="flex-1 border border-[#2A3A54] rounded-xl px-3.5 py-2 text-xs" />
                  <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"><Send className="w-3.5 h-3.5" /> {usuario ? "Comentar" : "Entrar para comentar"}</button>
                </form>
                          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
             {comentarios.filter((c: any) => !obtenerBloqueados().includes(String((c as any).autor || (c as any).autor_username || (c as any).usuario || "").replace(/^@/, "").toLowerCase())).length === 0 ? (
               <p className="text-xs text-[#94A3B8]">Sé el primero en comentar este video.</p>
             ) : (
               [...comentarios]
  .sort((a, b) => (String(b.texto || "").startsWith("[VIP_GOLD]") ? 1 : 0) - (String(a.texto || "").startsWith("[VIP_GOLD]") ? 1 : 0))
  .map((c) => {
    const esVip = String(c.texto || "").startsWith("[VIP_GOLD]");
    const textoLimpio = esVip ? String(c.texto).replace(/^\[VIP_GOLD\]\s*/, "") : c.texto;
                 const reaccion = likesComentario[c.id];
                 return (
                   <div key={c.id} className="bg-[#0B1120] border border-slate-100 rounded-xl p-3 text-xs space-y-2">
                     <div className="flex justify-between items-center">
                       {renderCreador(c.usuario)}
                       <span className="text-[10px] text-[#94A3B8]">{new Date(c.creado_en).toLocaleDateString()}</span>
                     </div>
                     <p className="text-[#CBD5E1] leading-relaxed">{c.texto}</p><div className="mt-1"><EscudoComunitario supabase={supabase} usuario={usuario} objetivoAutor={(c as any).autor || (c as any).autor_username || (c as any).usuario || ""} objetivoTitulo={c.texto} objetivoId={String(c.id || c.texto)} tipo="comentario" compacto /></div>

                     <div className="flex items-center gap-2 pt-0.5">
                       <button
                         type="button"
                         onClick={() => reaccionarComentario(c, "like")}
                         className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold transition-transform duration-200 ${
                           animacionComId === `${c.id}-like` ? "scale-125" : "scale-100"
                         } ${
                           reaccion === "like"
                             ? "bg-blue-600 text-white shadow-xs"
                             : "bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] text-[#94A3B8] hover:bg-[#0B1120]"
                         }`}
                       >
                         <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                       <span>{conteoLikesCom[c.id]?.like || 0}</span>
                       </button>

                       <button
                         type="button"
                         onClick={() => reaccionarComentario(c, "dislike")}
                         className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold transition-transform duration-200 ${
                           animacionComId === `${c.id}-dislike` ? "scale-125" : "scale-100"
                         } ${
                           reaccion === "dislike"
                             ? "bg-rose-600 text-white shadow-xs"
                             : "bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] text-[#94A3B8] hover:bg-[#0B1120]"
                         }`}
                       >
                         <SlidersHorizontal className="w-2.5 h-2.5 text-amber-300" />
                         <span>{conteoLikesCom[c.id]?.dislike || 0}</span>

                       </button>

                       <button
                         type="button"
                         onClick={() => {
                           if (!usuario) {
                             setMostrarAuth(true);
                             return;
                           }
                           setRespondiendoA(respondiendoA?.id === c.id ? null : c);
                           setTextoRespuesta("");
                         }}
                         className="px-2 py-0.5 rounded-full text-[10px] font-extrabold text-[#94A3B8] hover:text-blue-600 hover:bg-blue-50 transition inline-flex items-center gap-1"><MessageSquare className="w-2.5 h-2.5" /><span>Aportar</span></button>
                     </div>

                     {respondiendoA?.id === c.id && (
                       <form
                         onSubmit={(e) => enviarRespuestaComentario(e, c)}
                         className="flex items-center gap-1.5 pt-1"
                       >
                         <input
                           type="text"
                           required
                           value={textoRespuesta}
                           onChange={(e) => setTextoRespuesta(e.target.value)}
                           placeholder={`Aportar a ${c.usuario}...`}
                           className="flex-1 bg-[#162032] border border-[#2A3A54] rounded-lg px-2.5 py-1.5 text-[11px] outline-none focus:border-blue-500"
                         />
                         <button
                           type="submit"
                           className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-extrabold"
                         >
                           Enviar
                         </button>
                       </form>
                     )}
                   </div>
                 );
               })
             )}
           </div>

              </div>
            </div>
          </div>
    )}
{canalVisitado && (
  <div className="mb-6">
    <EstudioCanal
      supabase={supabase}
      perfil={{
        id: perfilVisitadoData?.id || "",
        username: perfilVisitadoData?.username || canalVisitado,
        email: "",
        nombre_canal: perfilVisitadoData?.nombre_canal || canalVisitado,
        bio: perfilVisitadoData?.bio || "",
        avatar_url: perfilVisitadoData?.avatar_url || "",
        banner_url: perfilVisitadoData?.banner_url || "",
        creado_en: perfilVisitadoData?.creado_en,
      }}
      videos={lista.filter((v) => v.creador.toLowerCase() === canalVisitado.toLowerCase())}
     seguidores={
  conteoSeguidores[canalVisitado] ??
  conteoSeguidores[perfilVisitadoData?.username || ""] ??
  Object.entries(conteoSeguidores).find(([k]) => k.toLowerCase() === canalVisitado.toLowerCase())?.[1] ??
  0
}

      onActualizarPerfil={() => {}}
      onAbrirVideo={(v) => {
        const encontrado = lista.find((item) => item.id === v.id);
        setCanalVisitado(null);
        if (encontrado) abrirVideo(encontrado);
      }}
      onRecargar={() => {}}
      onVolver={() => setCanalVisitado(null)}
      soloLectura={true}
      esFan={Boolean(suscritos[canalVisitado])}
      onToggleFan={() => toggleSuscripcion(canalVisitado)}
    />
  </div>
)}

{!canalVisitado && totalUsuariosPlataforma !== null && tab === "perfil" && (


  <div className="max-w-5xl mx-auto mb-3 px-4 py-2 rounded-2xl bg-slate-900 text-white text-xs font-extrabold flex items-center justify-between">
    <span>Panel Privado del Propietario (@RUTFTalentico)</span>
    <span className="text-emerald-400">
      {totalUsuariosPlataforma.toLocaleString()} usuarios registrados • {lista.length} videos totales
    </span>
  </div>
)}


        {!canalVisitado && tab === "inicio" && (() => {
  const videosLargos = recomendados.filter((v) => v.tipo === "largo");
  const heroVideo = videosLargos[0] || null;
  const topCuatro = videosLargos.slice(1, 5);
  const restoLargos = videosLargos.slice(5);

    const renderMedia = (v: Video, esHero = false) => (
    <div data-video-largo-id={v.id} onClick={() => abrirVideo(v)} className={`relative rutf-destello-card ${esHero ? "h-28 sm:h-52" : "aspect-video rounded-xl"} bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1120] flex items-center justify-center cursor-pointer overflow-hidden group`}>
      {false && videoAutoplayId === v.id ? (
        <video src={v.video_url} autoPlay muted loop playsInline className="w-full h-full object-cover" />
      ) : v.miniatura_url ? (
        <img src={v.miniatura_url} alt={v.titulo} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      ) : (
        <video src={`${v.video_url}#t=0.6`} preload="none" muted playsInline onLoadedMetadata={(e) => { try { if (e.currentTarget.duration > 0.6) e.currentTarget.currentTime = 0.6; } catch {} }} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1120]/70 via-transparent to-transparent" />
      {esHero && (
        <div className="absolute top-2 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0B1120]/85 backdrop-blur-md border border-amber-400/60 text-amber-300 text-[10px] font-black tracking-wide shadow">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          <span>EN ESCENA</span>
        </div>
      )}
      {!esHero && (
        <span className="absolute bottom-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-bold">
          {v.vistas || 0} {(v.vistas || 0) === 1 ? "vista" : "vistas"}
        </span>
      )}
    </div>
  );

  const renderCard = (v: Video) => (
    <div key={v.id} className="group flex flex-col gap-1.5">
      {renderMedia(v, false)}
      <div className="px-0.5 space-y-0.5">
        <h4 onClick={() => abrirVideo(v)} className="font-bold text-xs sm:text-sm text-[#F8FAFC] line-clamp-1 leading-tight cursor-pointer group-hover:text-[#38BDF8] transition">
          {v.titulo}
        </h4>
        <div className="flex items-center justify-between gap-1 text-[11px] text-[#94A3B8]">
          <div className="truncate">{renderCreador(v.creador)}</div>
          <details className="relative shrink-0"><summary className="list-none cursor-pointer px-1.5 py-0.5 rounded-md text-[#94A3B8] hover:text-white hover:bg-slate-800 font-black text-sm leading-none select-none">⋮</summary><div className="absolute right-0 bottom-7 z-40 bg-[#0F172A] border border-[#2A3A54] rounded-xl p-1.5 shadow-xl"><EscudoComunitario supabase={supabase} usuario={usuario} objetivoAutor={v.creador} objetivoTitulo={v.titulo} objetivoId={v.id} tipo="video" compacto /></div></details>
        </div>
      </div>
    </div>
  );
  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto px-1">
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm sm:text-base text-[#F8FAFC] flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
            <span>Escenario Principal</span>
          </h3>
          <span className="text-[11px] font-bold text-[#94A3B8]">{videosLargos.length} talentos</span>
        </div>

        {heroVideo && (
          <div className="relative bg-gradient-to-b from-[#162032] to-[#0F172A] rounded-[22px] border border-[#2A3A54] text-[#F8FAFC] overflow-hidden shadow-lg hover:border-[#FF6B00]/80 transition-all duration-300">
            {renderMedia(heroVideo, true)}
            <div className="p-3.5 sm:p-4 space-y-2.5">
              <h4 onClick={() => abrirVideo(heroVideo)} className="font-black text-sm sm:text-lg text-[#F8FAFC] line-clamp-2 leading-snug cursor-pointer hover:text-[#38BDF8] transition">{heroVideo.titulo}</h4>
              <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
                {renderCreador(heroVideo.creador)}
                {esMiCanal(heroVideo.creador) ? (
                  <span className="shrink-0 px-2.5 py-1 rounded-full bg-blue-500/15 border border-blue-500/30 text-[11px] font-extrabold text-blue-400">Tu Canal</span>
                ) : (
                  <button type="button" onClick={() => toggleSuscripcion(heroVideo.creador)} className={`px-3.5 py-1 rounded-full text-[11px] font-black transition shrink-0 ${suscritos[heroVideo.creador] ? "bg-slate-800 text-white border border-slate-600" : "bg-gradient-to-r from-[#2563EB] to-[#FF6B00] text-white shadow-xs"}`}>
                    {suscritos[heroVideo.creador] ? "Eres Fan ✓" : "Hazte Fan"}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#2A3A54]">
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => reaccionar(heroVideo, "like")} className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${votos[heroVideo.id] === "like" ? "bg-blue-600 text-white" : "bg-[#0B1120] text-blue-300 border border-[#2A3A54]"}`}>
                    <Sparkles className="w-3.5 h-3.5" /> ({heroVideo.likes || 0})
                  </button>
                  <button type="button" onClick={() => reaccionar(heroVideo, "dislike")} className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${votos[heroVideo.id] === "dislike" ? "bg-orange-600 text-white" : "bg-[#0B1120] text-orange-300 border border-[#2A3A54]"}`}>
                    <ShieldAlert className="w-3.5 h-3.5" /> ({heroVideo.dislikes || 0})
                  </button>
                  <button type="button" onClick={() => setVideoCompartir(heroVideo)} title="Compartir" className="p-1.5 rounded-lg bg-[#0B1120] text-[#94A3B8] hover:text-white border border-[#2A3A54] cursor-pointer">
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <EscudoComunitario supabase={supabase} usuario={usuario} objetivoAutor={heroVideo.creador} objetivoTitulo={heroVideo.titulo} objetivoId={heroVideo.id} tipo="video" compacto />
              </div>
            </div>
          </div>
        )}

        {topCuatro.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {topCuatro.map((v) => renderCard(v))}
          </div>
        )}
      </section>

      <section className="bg-[#162032] border border-[#2A3A54] rounded-[20px] text-[#F8FAFC] shadow-sm p-3.5 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-black text-sm sm:text-base text-[#F8FAFC] flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
            <span>Verticales / Shorts</span>
          </h3>
          <button type="button" onClick={() => { setIndiceShort(0); setTab("shorts"); }} className="text-xs font-extrabold text-[#38BDF8] hover:underline cursor-pointer">
            Ver en pantalla completa
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory">
          <button type="button" onClick={() => (usuario ? setTab("subir") : setMostrarAuth(true))} className="snap-start shrink-0 w-32 sm:w-40 aspect-[9/16] rounded-2xl rutf-shimmer bg-gradient-to-br from-[#2563EB] via-[#1E293B] to-[#FF6B00] text-white p-3.5 flex flex-col items-center justify-center text-center gap-2 shadow-lg cursor-pointer border border-white/20">
            <span className="w-10 h-12 rounded-xl bg-[#162032]/20 border border-white/30 flex items-center justify-center"><Video className="w-5 h-5 text-white" strokeWidth={2} /></span>
            <span className="text-xs font-black leading-tight">Lanzar Vertical</span>
            <span className="text-[10px] text-white/85 font-medium">Publica tu talento en 9:16</span>
          </button>
          {listaShorts.map((v, idx) => (
            <div key={v.id} onClick={() => { setIndiceShort(idx); setTab("shorts"); }} className="snap-start shrink-0 w-32 sm:w-40 aspect-[9/16] relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1120] shadow-md cursor-pointer group border border-[#2A3A54]/80">
              {v.miniatura_url ? (
                <img src={v.miniatura_url} alt={v.titulo} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              ) : (
                <video src={`${v.video_url}#t=0.6`} muted playsInline preload="none" onLoadedMetadata={(e) => { try { if (e.currentTarget.duration > 0.6) e.currentTarget.currentTime = 0.6; } catch {} }} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent p-2.5 flex flex-col justify-between text-white">
                <span className="self-start bg-black/60 text-[10px] font-bold px-2 py-0.5 rounded-full">{v.vistas || 0} vistas</span>
                <div className="space-y-0.5">
                  <p className="text-xs font-extrabold truncate leading-snug">{v.titulo}</p>
                  <p className="text-[10px] text-slate-300 font-semibold truncate">{v.creador}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {restoLargos.length > 0 && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {restoLargos.map((v) => renderCard(v))}
        </section>
      )}

      {hayMasVideos && (
        <div className="pt-2 pb-4 flex justify-center">
          <button type="button" onClick={cargarMasVideos} disabled={cargandoMas} className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#FF6B00] text-white text-xs font-black shadow-md cursor-pointer">
            {cargandoMas ? "Cargando más talentos..." : "Cargar más videos"}
          </button>
        </div>
      )}
    </div>
  );
})()}
{tab === "shorts" && (
          <div className="max-w-md mx-auto space-y-3">
            <div className="flex items-center justify-between bg-[#162032] border border-[#2A3A54] text-[#F8FAFC]/90 rounded-2xl px-4 py-2.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
                <span className="text-xs font-black text-slate-800"><span className="text-[#F8FAFC] font-black">Talentos Verticales</span></span>
              </div>
              <button type="button" onClick={abrirSubir} className="bg-gradient-to-r from-blue-600 to-orange-500 text-white text-xs font-black px-3.5 py-1.5 rounded-full shadow-md hover:opacity-95 transition flex items-center gap-1.5">
                <span>+</span>
                <span>Crear Short</span>
              </button>
            </div>

            {listaShorts.length === 0 ? (
              <div className="bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] rounded-3xl p-8 text-center space-y-3">
                <p className="text-sm font-bold text-[#94A3B8]">¡Crea tu primer Short y hazte viral en RUTF Talentico!</p>
                <button type="button" onClick={abrirSubir} className="bg-gradient-to-r from-blue-600 to-orange-500 text-white text-xs font-black px-5 py-2.5 rounded-full shadow-md">
                  Lanzar Talento Vertical
                </button>
              </div>
            ) : (() => {
              const actual = listaShorts[Math.min(indiceShort, listaShorts.length - 1)];
              const irSiguiente = () => {
                setMostrarGuiaSwipe(false);
                setIndiceShort((prev) => (prev + 1 < listaShorts.length ? prev + 1 : 0));
              };
              const irAnterior = () => {
                setMostrarGuiaSwipe(false);
                setIndiceShort((prev) => (prev - 1 >= 0 ? prev - 1 : listaShorts.length - 1));
              };
              const estaSuscrito = !!suscritos[actual.creador];
              return (
                <div
                  onTouchStart={(e) => setToqueInicioY(e.touches[0].clientX)}
                  onTouchEnd={(e) => {
                    if (toqueInicioY === null) return;
                    const diff = toqueInicioY - e.changedTouches[0].clientX;
                    if (diff > 45) irSiguiente();
                    else if (diff < -45) irAnterior();
                    setToqueInicioY(null);
                  }}
                  className="relative aspect-[9/16] max-h-[78vh] mx-auto rounded-3xl bg-slate-950 overflow-hidden shadow-2xl border border-slate-800 select-none"
                >
                  <video data-short-player="true" key={actual.id}
                    poster={actual.miniatura_url || undefined} src={actual.video_url}
                    autoPlay
                    playsInline
                    controls
                    onEnded={() => setIndiceShort((prev) => (prev + 1 < listaShorts.length ? prev + 1 : 0))}
                    preload="auto"
                        onTimeUpdate={(e) => registrarVistaCalificada(actual, e.currentTarget.currentTime)}
                    className="w-full h-full object-cover"
                  />

                                   {mostrarGuiaSwipe && (
                    <div onClick={irSiguiente} className="absolute inset-x-0 top-4 z-20 flex justify-center cursor-pointer">
                      <div className="bg-gradient-to-r from-blue-600/95 via-slate-900/95 to-orange-500/95 backdrop-blur-md text-white border border-white/30 px-4 md:pl-11 py-2 rounded-full text-[11px] font-extrabold flex items-center gap-2 shadow-xl animate-bounce">
                        <span>Desliza a la derecha para más talentos</span>
                        <span className="text-sm font-black">→</span>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={irSiguiente}
                    title="Siguiente talento"
                    className="absolute right-3 top-1/3 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-gradient-to-r from-[#2563EB] to-[#FF6B00] text-white border border-white/30 flex items-center justify-center text-lg font-black shadow-xl hover:scale-105 transition cursor-pointer"
                  >
                    →
                  </button>

                  {listaShorts.length > 1 && (
                    <button
                      type="button"
                      onClick={irAnterior}
                      title="Anterior talento"
                      className="absolute top-3.5 left-3.5 z-20 w-9 h-9 rounded-full bg-slate-950/75 backdrop-blur-md text-white border border-white/25 flex items-center justify-center text-base font-black hover:bg-slate-950 transition shadow-md cursor-pointer"
                    >
                      ←
                    </button>
                  )}

                  <div style={{ background: "linear-gradient(transparent, rgba(15,23,42,0.85))" }} className="absolute inset-x-0 bottom-0 pt-16 pb-14 px-5 text-white space-y-2.5">


                    <div className="flex items-center justify-between gap-2 min-h-[44px]">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          irACanal(actual.creador);
                        }}
                        className="flex items-center gap-2 text-left max-w-full cursor-pointer group"
                      >
                        {(avataresCreadores[actual.creador.toLowerCase()] || (esMiCanal(actual.creador) ? usuario?.avatar_url : "") || (actual.creador.toLowerCase() === "@rutftalentico" ? "/icon.png" : "")) ? (
                          <img
                            src={avataresCreadores[actual.creador.toLowerCase()] || (esMiCanal(actual.creador) ? usuario?.avatar_url : "") || "/icon.png"}
                            alt={actual.creador}
                            className="w-7 h-7 rounded-full object-cover border border-white/50 shrink-0"
                          />
                        ) : (
                          <span className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-rose-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 border border-white/40">
                            {actual.creador.replace(/^@/, "").slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span className="text-xs font-black text-orange-400 group-hover:underline truncate">
                          {actual.creador} • {conteoSeguidores[actual.creador] || 0} {(conteoSeguidores[actual.creador] || 0) === 1 ? "Fan" : "Fans"}
                        </span>
                      </button>
                      <p className="text-sm font-black line-clamp-2 leading-snug mt-1"><span data-sin-traducir="true"><span data-sin-traducir="true">{actual.titulo}</span></span></p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!esMiCanal(actual.creador) && (
                        <button
                          type="button"
                          onClick={() => toggleSuscripcion(actual.creador)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-black transition cursor-pointer ${
                            suscritos[actual.creador]
                              ? "bg-[#162032]/20 text-white border border-white/30"
                              : "bg-gradient-to-r from-[#2563EB] to-[#FF6B00] hover:opacity-95 text-white shadow-sm"
                          }`}
                        >
                          {suscritos[actual.creador] ? "Eres Fan ✓" : "Hazte Fan"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          irACanal(actual.creador);
                        }}
                        className="px-3 py-1.5 rounded-full text-[11px] font-black bg-[#162032]/20 hover:bg-[#162032]/30 text-white border border-white/30 transition cursor-pointer"
                      >
                        {esMiCanal(actual.creador) ? "Mi Canal" : "Ver Canal"}
                      </button>
                    </div>
                  </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => reaccionar(actual, "like")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border transition ${votos[actual.id] === "like" ? "bg-blue-600 border-blue-400 text-white" : "bg-[#162032]/15 border-white/20 text-white hover:bg-[#162032]/25"}`}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>{actual.likes || 0}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => reaccionar(actual, "dislike")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border transition ${votos[actual.id] === "dislike" ? "bg-red-600 border-red-400 text-white" : "bg-[#162032]/15 border-white/20 text-white hover:bg-[#162032]/25"}`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
                        <span>{actual.dislikes || 0}</span>
                      </button>
                                            <button
                        type="button"
                        onClick={async () => {
                          const abrir = !(abiertoComShort && shortComentandoId === actual.id);
                      setAbiertoComShort(abrir);
                      setShortComentandoId(abrir ? actual.id : null);
                      if (abrir) {
                        await cargarComentarios(actual.id);
                      }
                        }}
                        className="relative flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black bg-gradient-to-r from-blue-600 to-orange-500 border border-white/30 text-white hover:opacity-95 shadow-md transition"
                      >
                        <span className="absolute -top-2.5 -right-2 pointer-events-none flex items-center justify-center w-5 h-5 rounded-full bg-slate-950 border border-amber-400/80 shadow">
                          <svg viewBox="0 0 24 24" className="w-3 h-3 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                            <path d="M9.5 11.5h5" />
                            <path d="M12 9v5" />
                          </svg>
                        </span>
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Comentar</span>
                        <span className="bg-black/30 px-2 py-0.5 rounded-full text-[11px] font-black">
                          {abiertoComShort && shortComentandoId === actual.id ? comentarios.length : (conteoComs[actual.id] || 0)}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVideoCompartir(actual)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold bg-[#162032]/15 border border-white/20 text-white hover:bg-[#162032]/25"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Compartir</span>
                      </button>
                    </div>

                    {abiertoComShort && shortComentandoId === actual.id && (
                    <div className="fixed z-50 max-md:inset-x-3 max-md:bottom-16 max-md:max-h-[55dvh] md:top-28 md:right-8 md:w-[380px] md:max-h-[76vh] bg-[#162032]/98 backdrop-blur-xl border border-[#2A3A54] rounded-3xl p-4 space-y-3 overflow-y-auto overflow-x-hidden shadow-2xl">
                      <div className="flex items-center justify-between pb-2 border-b border-[#2A3A54]">
                        <span className="text-xs font-black text-[#F8FAFC]">Comentarios ({comentarios.length})</span>
                        <button
                          type="button"
                          onClick={() => { setAbiertoComShort(false); setShortComentandoId(null); }}
                          className="text-xs font-bold text-[#94A3B8] hover:text-[#F8FAFC] px-2 py-0.5 rounded-lg bg-[#0B1120] cursor-pointer"
                        >
                          Cerrar ✕
                        </button>
                      </div>
                        {!usuario ? (
                          <div className="flex items-center justify-between gap-2 bg-[#162032]/10 border border-white/15 rounded-xl px-3 py-2">
                            <span className="text-[11px] font-bold text-slate-200">Inicia sesión primero para poder comentar</span>
                            <button type="button" onClick={() => setMostrarAuth(true)} className="shrink-0 bg-gradient-to-r from-blue-600 to-orange-500 text-white text-[11px] font-black px-3 py-1 rounded-full">
                              Entrar
                            </button>
                          </div>
                        ) : (
                          <form onSubmit={async (e) => { await enviarComentario(e); setConteoComs((prev) => ({ ...prev, [actual.id]: (prev[actual.id] || 0) + 1 })); }} className="flex items-center gap-1.5">


                            <span className="w-6 h-6 rounded-full bg-gradient-to-r from-blue-600 to-orange-500 text-white text-[10px] font-black flex items-center justify-center uppercase shrink-0">
                              {usuario.username.replace("@", "").charAt(0)}
                            </span>
                            <input
                              required
                              value={nuevoCom}
                              onChange={(e) => setNuevoCom(e.target.value)}
                              placeholder={`Comentar como ${usuario.username}...`}
                              className="flex-1 bg-[#162032]/10 border border-white/20 rounded-xl px-2.5 py-1.5 text-xs text-white placeholder:text-[#94A3B8] outline-none"
                            />
                            <button type="submit" className="bg-gradient-to-r from-blue-600 to-orange-500 text-white px-3 py-1.5 rounded-xl text-[11px] font-black">
                              Publicar
                            </button>
                          </form>
                        )}

                        {comentarios.filter((c: any) => !obtenerBloqueados().includes(String((c as any).autor || (c as any).autor_username || (c as any).usuario || "").replace(/^@/, "").toLowerCase())).length === 0 ? (
                          <p className="text-[11px] text-[#94A3B8] text-center py-2">Sé el primero en comentar este talento.</p>
                        ) : (
                          <div className="space-y-2">
                            {[...comentarios]
  .sort((a, b) => (String(b.texto || "").startsWith("[VIP_GOLD]") ? 1 : 0) - (String(a.texto || "").startsWith("[VIP_GOLD]") ? 1 : 0))
  .map((c) => {
    const esVip = String(c.texto || "").startsWith("[VIP_GOLD]");
    const textoLimpio = esVip ? String(c.texto).replace(/^\[VIP_GOLD\]\s*/, "") : c.texto;
                              const votoCom = likesComentario[c.id];
                              return (
                                <div key={c.id} className={esVip ? "bg-gradient-to-r from-amber-500/20 via-[#162032] to-blue-600/20 border border-amber-400/60 rounded-2xl p-3 space-y-1.5 shadow-md" : "bg-[#162032]/5 border border-white/10 rounded-xl p-2 space-y-1"}>
                                  <div className="flex items-center justify-between gap-2 min-h-[44px]">
                                    <div className="flex items-center gap-1.5">
                                      <span className="w-5 h-5 rounded-full bg-gradient-to-r from-blue-600 to-orange-500 text-white text-[10px] font-black flex items-center justify-center uppercase">
                                        {(c.usuario || "U").replace("@", "").charAt(0)}
                                      </span>
                                      <span className="text-[11px] font-black text-orange-400">{c.usuario}</span>
                                    </div>
                                    <span className="text-[9px] text-[#94A3B8]">{new Date(c.creado_en).toLocaleDateString()}</span>
                                  </div>
                                  {esVip && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[10px] font-black">⭐ Súper Comentario VIP • Talento Impulsado</span>}<p className={esVip ? "text-xs font-bold text-amber-50" : "text-xs text-slate-100"}>{textoLimpio}</p><div className="mt-1"><EscudoComunitario supabase={supabase} usuario={usuario} objetivoAutor={(c as any).autor || (c as any).autor_username || (c as any).usuario || ""} objetivoTitulo={c.texto} objetivoId={String(c.id || c.texto)} tipo="comentario" compacto /></div>
                                  <div className="flex items-center gap-2 pt-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!usuario) return setMostrarAuth(true);
                                        setLikesComentario((prev) => {
                                          const copia = { ...prev };
                                          if (copia[c.id] === "like") delete copia[c.id];
                                          else copia[c.id] = "like";
                                          return copia;
                                        });
                                      }}
                                      className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${votoCom === "like" ? "bg-blue-600 border-blue-400 text-white" : "bg-[#162032]/5 border-white/15 text-slate-300"}`}
                                    >
                                      <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                                      <span>Aplaudir Talento ({votoCom === "like" ? 1 : 0})</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!usuario) return setMostrarAuth(true);
                                        setLikesComentario((prev) => {
                                          const copia = { ...prev };
                                          if (copia[c.id] === "dislike") delete copia[c.id];
                                          else copia[c.id] = "dislike";
                                          return copia;
                                        });
                                      }}
                                      className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${votoCom === "dislike" ? "bg-red-600 border-red-400 text-white" : "bg-[#162032]/5 border-white/15 text-slate-300"}`}
                                    >
                                      <SlidersHorizontal className="w-2.5 h-2.5 text-amber-300" />
                                      <span>Por Mejorar ({votoCom === "dislike" ? 1 : 0})</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}


                {tab === "monetizar" && (
          <PanelMonetizacion
            supabase={supabase}
            usuario={usuario}
            seguidoresCanal={usuario ? (conteoSeguidores[usuario.username] || 0) : 0}
            vistasCalificadas15s={
              usuario
                ? lista
                    .filter((v: any) => v.creador.toLowerCase() === usuario.username.toLowerCase())
                    .reduce((acc: number, v: any) => acc + (v.vistas_15s || 0), 0)
                : 0
            }
            onAbrirAuth={() => setMostrarAuth(true)}
            onRefrescarMetricas={cargarDatos}
            onCerrar={() => setTab("inicio")}
          />
        )}



             {!canalVisitado && tab === "canal" && usuario && (
          <EstudioCanal
            supabase={supabase}
            perfil={usuario}
            videos={lista.filter((v) => v.creador.toLowerCase() === usuario.username.toLowerCase())}
            seguidores={conteoSeguidores[usuario.username] || 0}
            onActualizarPerfil={(u) => { setUsuario(u); setAvataresCreadores((prev) => ({ ...prev, [u.username.toLowerCase()]: u.avatar_url || "" })); }}
            onAbrirVideo={(v) => {
              const completo = lista.find((item) => item.id === v.id);
              setTab("inicio");
              if (completo) abrirVideo(completo);
            }}
            onRecargar={cargarDatos}
            onVolver={() => setTab("inicio")}
            onAbrirSubir={abrirSubir}
            onCerrarSesion={cerrarSesion}
          />
        )}

          
      


        {tab === "subir" && usuario && (
          <SubirVideoForm supabase={supabase} canalActual={usuario.username} onPublicado={async () => { await cargarDatos();
    const cargarAvataresGlobales = async () => {
      const { data } = await supabase.from("usuarios_rutf").select("username, avatar_url");
      if (data) {
        const mapa: Record<string, string> = {};
        data.forEach((u: any) => {
          if (u?.username && u?.avatar_url) {
            const limpio = String(u.username).trim().toLowerCase().replace(/^@+/, "");
            mapa[limpio] = u.avatar_url;
            mapa["@" + limpio] = u.avatar_url;
          }
        });
        setAvataresCreadores((prev) => ({ ...prev, ...mapa }));
      }
    };
    cargarAvataresGlobales(); setTab("inicio"); }} />
        )}
      </main>

                <PieLegal
        usuario={usuario}
        supabase={supabase}
        onCuentaEliminada={() => {
          setUsuario(null);
          setTab("inicio");
          cargarDatos();
    const cargarAvataresGlobales = async () => {
      const { data } = await supabase.from("usuarios_rutf").select("username, avatar_url");
      if (data) {
        const mapa: Record<string, string> = {};
        data.forEach((u: any) => {
          if (u?.username && u?.avatar_url) {
            const limpio = String(u.username).trim().toLowerCase().replace(/^@+/, "");
            mapa[limpio] = u.avatar_url;
            mapa["@" + limpio] = u.avatar_url;
          }
        });
        setAvataresCreadores((prev) => ({ ...prev, ...mapa }));
      }
    };
    cargarAvataresGlobales();
        }}
      />
      {modalAppWeb && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModalAppWeb(null)}>
          <div className="bg-[#162032] border border-[#2A3A54] text-[#F8FAFC] rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 text-center space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-black text-2xl flex items-center justify-center shadow-lg">
              RT
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-[#F8FAFC]">RUTF Talentico App Oficial</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Descarga la aplicación móvil de <strong>RUTF Talentico</strong> para apoyar a <strong>@{modalAppWeb.creador}</strong> con anuncios recompensados y disfrutar del mejor contenido viral.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalAppWeb(null)}
              className="w-full py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black transition cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}


    </div>
  );
}















































































