import { NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { createClient } from "@supabase/supabase-js";

function messagingRT() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) throw new Error("Falta FIREBASE_SERVICE_ACCOUNT_JSON");
    const cred = JSON.parse(raw.replace(/^FIREBASE_SERVICE_ACCOUNT_JSON=/i, "").replace(/^['"]|['"]$/g, "").trim());
    initializeApp({ credential: cert(cred) });
  }
  return getMessaging();
}

function supabaseSrv() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const m = messagingRT();
    const sb = supabaseSrv();
    if (body.accion === "registrar" && body.token) {
      const tok = String(body.token);
      await m.subscribeToTopic(tok, "rutf_comunidad");
      await sb.from("notificaciones").upsert({ id: `tok_${tok.slice(0, 24)}`, destinatario_username: "__PUSH_TOKEN__", actor_username: "FCM", tipo: "token", mensaje: tok }, { onConflict: "id" });
      return NextResponse.json({ ok: true });
    }
    if (body.accion === "difundir") {
      if ((body.email || "").trim().toLowerCase() !== "delossantosmanuel1892@gmail.com") {
        return NextResponse.json({ error: "No autorizado" }, { status: 403 });
      }
      const img = body.image && String(body.image).startsWith("http") ? String(body.image) : undefined;
      const limite = Number(body.limite || 0);
      const payloadBase = {
        notification: { title: String(body.title || "RUTF Talentico"), body: String(body.body || ""), ...(img ? { imageUrl: img } : {}) },
        android: { priority: "high" as const, notification: { icon: "ic_launcher", channelId: "rutf_push_canal", channelId: "rutf_push_canal", color: "#FF6B00", ...(img ? { imageUrl: img } : {}) } },
        data: { videoId: String(body.videoId || "") },
      };
      if (limite > 0) {
        const { data: rows } = await sb.from("notificaciones").select("mensaje").eq("tipo", "token").limit(limite);
        const tokens = Array.from(new Set((rows || []).map((r: any) => r.mensaje).filter(Boolean))).slice(0, limite);
        let enviados = 0;
        for (let i = 0; i < tokens.length; i += 500) {
          const res = await m.sendEachForMulticast({ tokens: tokens.slice(i, i + 500), ...payloadBase });
          enviados += res.successCount;
        }
        return NextResponse.json({ ok: true, enviados });
      }
      await m.send({ topic: "rutf_comunidad", ...payloadBase });
      return NextResponse.json({ ok: true, enviados: -1 });
    }
    return NextResponse.json({ error: "Accion invalida" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error push" }, { status: 500 });
  }
}




