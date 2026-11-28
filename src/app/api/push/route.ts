import { NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

function messagingRT() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) throw new Error("Falta FIREBASE_SERVICE_ACCOUNT_JSON");
    const cred = JSON.parse(raw.replace(/^'|'$/g, ""));
    initializeApp({ credential: cert(cred) });
  }
  return getMessaging();
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const m = messagingRT();
    if (body.accion === "registrar" && body.token) {
      await m.subscribeToTopic(String(body.token), "rutf_comunidad");
      return NextResponse.json({ ok: true });
    }
    if (body.accion === "difundir") {
      if ((body.email || "").trim().toLowerCase() !== "delossantosmanuel1892@gmail.com") {
        return NextResponse.json({ error: "No autorizado" }, { status: 403 });
      }
      const img = body.image && String(body.image).startsWith("http") ? String(body.image) : undefined;
      await m.send({
        topic: "rutf_comunidad",
        notification: { title: String(body.title || "RUTF Talentico"), body: String(body.body || ""), ...(img ? { imageUrl: img } : {}) },
        android: { priority: "high", notification: { icon: "ic_launcher", color: "#FF6B00", ...(img ? { imageUrl: img } : {}) } },
        data: { videoId: String(body.videoId || "") },
      });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Accion invalida" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error push" }, { status: 500 });
  }
}
