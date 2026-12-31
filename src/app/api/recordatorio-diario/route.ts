import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

const VERIFICADORES_VIP = [
  "delossantosmanuel892@gmail.com",
  "paivannaurut.fi@gmail.com",
  "denlixgames@gmail.com",
  "ronfabregas5@gmail.com",
  "leilanobre3@gmail.com",
  "ramiresaleman2671@gmail.com",
  "duransanto01@gmail.com",
  "doctsaim@gmail.com",
  "hamza.essaouira2030@gmail.com",
  "truequeapp.support@gmail.com",
  "pradojrr@gmail.com",
  "esvoy708@gmail.com",
  "arcticfoxdevelopments@gmail.com",
  "mohamedkamal600mk@gmail.com",
  "yeiclowrd123@gmail.com",
];

const MENSAJES_ROTATIVOS = [
  {
    asunto: "🙏 Tu apoyo hoy cuenta muchísimo para RUTF Talentico",
    titulo: "¡Hola, verificador fundador! 🌟",
    cuerpo: "Google Play nos pidió 14 días más de actividad real antes de abrir RUTF Talentico al mundo. Tu ayuda hoy vale oro: actualiza a la versión 1.0.3, entra un minutito, mira un Short y déjanos un comentario real en cualquier video. ❤️",
  },
  {
    asunto: "🎬 ¿Ya probaste la nueva versión 1.0.3 de RUTF Talentico?",
    titulo: "¡Gracias por no soltarnos la mano! 🙌",
    cuerpo: "Acabamos de corregir la barra superior y mejorar el acceso con Google gracias a sus comentarios. Entra hoy a la app, comenta qué te parece el diseño o sube un clip cortito de prueba para demostrar actividad real. 🚀",
  },
  {
    asunto: "💬 Un comentario tuyo hoy nos acerca a Google Play",
    titulo: "¡Estamos a pocos días de lograrlo! 💪",
    cuerpo: "Cada vez que abres la app, das Me gusta o comentas un video, Google Play registra que nuestra comunidad está viva. Tómate 1 minuto hoy para entrar y apoyar a un creador. 🔥",
  },
  {
    asunto: "✨ No imaginas cuánto nos ayuda que entres hoy",
    titulo: "¡Hola, equipo fundador VIP! 🤝",
    cuerpo: "Hemos invertido muchísimo corazón y esfuerzo en levantar esta plataforma para creadores nuevos. Hoy solo te pedimos abrir RUTF Talentico, ver un video completo y dejar tu opinión en los comentarios. 🙏",
  },
  {
    asunto: "🚀 Seguimos firmes rumbo al lanzamiento oficial",
    titulo: "¡Tu participación mantiene vivo este sueño! ❤️",
    cuerpo: "Google evalúa que los verificadores entren varios días seguidos y prueben las funciones reales. Entra hoy a RUTF Talentico, explora los Shorts y déjanos saber cómo te va la reproducción. 📱",
  },
  {
    asunto: "🎥 ¿Nos regalas 60 segundos hoy en RUTF Talentico?",
    titulo: "¡Hola! Qué alegría contar contigo 🌟",
    cuerpo: "Si aún no actualizas a la 1.0.3 en Google Play, dale a Actualizar hoy y entra a comentar cualquier video o subir un clip rápido. ¡Con tu ayuda lo aprobamos esta vez! 🙌",
  },
  {
    asunto: "❤️ Gracias por ser parte de los 15 fundadores VIP",
    titulo: "¡Cada día cuenta muchísimo! ✨",
    cuerpo: "Estamos muy cerca de pasar la revisión final de Google Play. Abre RUTF Talentico hoy, interactúa con un par de videos y cuéntanos en comentarios qué mejorarías. 💬",
  },
];

export async function GET(req: Request) {
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!pass) {
    return NextResponse.json({ ok: false, error: "Falta GMAIL_APP_PASSWORD en Vercel" }, { status: 500 });
  }

  const url = new URL(req.url);
  const soloPrueba = url.searchParams.get("prueba") === "1";
  const destinatarios = soloPrueba ? ["delossantosmanuel892@gmail.com"] : VERIFICADORES_VIP;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "delossantosmanuel892@gmail.com",
      pass: pass.replace(/\s+/g, ""),
    },
  });

  const diaDelAnio = Math.floor(Date.now() / 86_400_000);
  const msg = MENSAJES_ROTATIVOS[diaDelAnio % MENSAJES_ROTATIVOS.length];
  const linkPlayStore = "https://google.com";

  const resultados: Array<{ to: string; ok: boolean; error?: string }> = [];

  for (const to of destinatarios) {
    try {
      await transporter.sendMail({
        from: '"Manuel - RUTF Talentico" <delossantosmanuel892@gmail.com>',
        to,
        subject: msg.asunto,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#09090b;color:#f8fafc;padding:24px;border-radius:16px;border:1px solid #1e293b;">
            <h2 style="margin:0 0 12px;color:#38bdf8;">${msg.titulo}</h2>
            <p style="font-size:15px;line-height:1.6;color:#e2e8f0;">${msg.cuerpo}</p>
            <div style="margin:24px 0;text-align:center;">
              <a href="${linkPlayStore}" style="background:linear-gradient(90deg,#2563eb,#f97316);color:#ffffff;text-decoration:none;padding:13px 24px;border-radius:999px;font-weight:bold;font-size:14px;display:inline-block;">
                Abrir / Actualizar RUTF Talentico en Google Play
              </a>
            </div>
            <p style="font-size:12px;color:#94a3b8;margin-top:20px;">
              Con mucho agradecimiento,<br/><b>Manuel y el equipo de RUTF Talentico</b>
            </p>
          </div>
        `,
      });
      resultados.push({ to, ok: true });
    } catch (e: unknown) {
      resultados.push({ to, ok: false, error: e instanceof Error ? e.message : "Error SMTP" });
    }
  }

  return NextResponse.json({ ok: true, mensajeUsado: msg.asunto, enviados: resultados.filter((r) => r.ok).length, resultados });
}