import { NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://supabase.co";
const SUPABASE_KEY = "sb_publishable_OuFfTHlGkS0jKmCkwh7axw_eDS0JXh7";

let ultimoPushVideoMs = 0;

function messagingRT() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "";
    const ini = raw.indexOf("{");
    const fin = raw.lastIndexOf("}");
    if (ini === -1 || fin === -1) throw new Error("Falta FIREBASE_SERVICE_ACCOUNT_JSON");
    initializeApp({ credential: cert(JSON.parse(raw.slice(ini, fin + 1))) });
  }
  return getMessaging();
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const m = messagingRT();
    const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

    if (body.accion === "registrar" && body.token) {
      const tok = String(body.token);
      await m.subscribeToTopic(tok, "rutf_comunidad").catch(() => {});
      const { data: ex } = await sb.from("notificaciones").select("id").eq("tipo", "token").eq("mensaje", tok).limit(1);
      if (!ex || ex.length === 0) {
        await sb.from("notificaciones").insert({
          destinatario_username: "__PUSH_TOKEN__",
          actor_username: "FCM",
          tipo: "token",
          mensaje: tok,
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.accion === "nuevo_video" && body.titulo) {
      const ahora = Date.now();
      if (ahora - ultimoPushVideoMs < 180000) {
        return NextResponse.json({ ok: true, omitido: "cooldown" });
      }
      ultimoPushVideoMs = ahora;

      const autor = String(body.creador || "Un creador");
      const tituloVideo = String(body.titulo || "Nuevo talento en RUTF");
      const img = body.image && String(body.image).startsWith("http") ? String(body.image) : undefined;

      await m.send({
        topic: "rutf_comunidad",
        notification: {
          title: `🎬 Nuevo talento de ${autor}`,
          body: tituloVideo,
          ...(img ? { imageUrl: img } : {}),
        },
        android: {
          priority: "high" as const,
          notification: {
            channelId: "rutf_push_canal",
            icon: "ic_launcher",
            color: "#FF6B00",
            ...(img ? { imageUrl: img } : {}),
          },
        },
        data: { videoId: String(body.videoId || "") },
      });
      return NextResponse.json({ ok: true });
    }

    if (body.accion === "difundir") {
      if ((body.email || "").trim().toLowerCase() !== "delossantosmanuel1892@gmail.com") {
        return NextResponse.json({ error: "No autorizado" }, { status: 403 });
      }
      const img = body.image && String(body.image).startsWith("http") ? String(body.image) : undefined;
      const limite = Number(body.limite || 0);
      const base = {
        notification: {
          title: String(body.title || "RUTF Talentico"),
          body: String(body.body || ""),
          ...(img ? { imageUrl: img } : {}),
        },
        android: {
          priority: "high" as const,
          notification: {
            channelId: "rutf_push_canal",
            icon: "ic_launcher",
            color: "#FF6B00",
            ...(img ? { imageUrl: img } : {}),
          },
        },
        data: { videoId: String(body.videoId || "") },
      };
      if (limite > 0) {
        const { data: rows } = await sb.from("notificaciones").select("mensaje").eq("tipo", "token").limit(limite);
        const tokens = Array.from(new Set((rows || []).map((r: any) => r.mensaje).filter(Boolean))).slice(0, limite);
        let enviados = 0;
        for (let i = 0; i < tokens.length; i += 500) {
          const res = await m.sendEachForMulticast({ tokens: tokens.slice(i, i + 500), ...base });
          enviados += res.successCount;
        }
        return NextResponse.json({ ok: true, enviados });
      }
      await m.send({ topic: "rutf_comunidad", ...base });
      return NextResponse.json({ ok: true, enviados: -1 });
    }

    return NextResponse.json({ error: "Accion invalida" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error push" }, { status: 500 });
  }
}



