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

const MENSAJES_15_DIAS = [
  {
    asunto: "🙏 Día 1: Tu apoyo hoy vale oro para RUTF Talentico",
    titulo: "¡Hola, verificador fundador! 🌟",
    cuerpo: "Google Play nos pidió 14 días más de actividad real antes de abrir RUTF Talentico al mundo. Tu ayuda hoy es vital: actualiza a la versión 1.0.3, déjanos una reseña/comentario en Google Play y entra un minutito a comentar cualquier video o subir un clip corto. ❤️",
  },
  {
    asunto: "🎬 Día 2: Ya salió la mejora 1.0.3 gracias a ti",
    titulo: "¡Gracias por no soltarnos la mano! 🙌",
    cuerpo: "Corregimos la barra superior y mejoramos el inicio con Google escuchando sus sugerencias. Entra hoy a la app, comenta un Short o video y déjanos tu reseña en la ficha de Google Play para que vean nuestra comunidad activa. 🚀",
  },
  {
    asunto: "💬 Día 3: Un comentario tuyo hoy nos acerca a la aprobación",
    titulo: "¡Estamos construyendo esto juntos! 💪",
    cuerpo: "Cada vez que abres la app, comentas un video o dejas una reseña en Google Play, sumas puntos reales para que no perdamos todo este esfuerzo. Regálanos 60 segundos hoy dentro de RUTF Talentico. 🔥",
  },
  {
    asunto: "✨ Día 4: No imaginas cuánto significa tu ayuda hoy",
    titulo: "¡Hola, equipo fundador VIP! 🤝",
    cuerpo: "Hemos puesto mucho corazón, tiempo e inversión en crear un espacio para creadores nuevos. Hoy te pedimos abrir RUTF Talentico, comentar en algún video y dejar tu valoración en Google Play Store. 🙏",
  },
  {
    asunto: "🚀 Día 5: Seguimos firmes rumbo al lanzamiento oficial",
    titulo: "¡Tu participación mantiene vivo este sueño! ❤️",
    cuerpo: "Google evalúa que los verificadores entren varios días seguidos y dejen comentarios reales. Abre RUTF Talentico hoy, mira un par de Shorts, deja un comentario y actualiza tu reseña en Play Store si aún no la dejaste. 📱",
  },
  {
    asunto: "🎥 Día 6: ¿Nos regalas un minuto hoy en RUTF Talentico?",
    titulo: "¡Qué alegría contar contigo! 🌟",
    cuerpo: "Si aún no actualizas a la 1.0.3 en Google Play, dale a Actualizar hoy, entra a comentar cualquier video o sube un clip rápido y déjanos unas palabras en la reseña de la app. ¡Con tu ayuda lo logramos! 🙌",
  },
  {
    asunto: "❤️ Día 7: Mitad del camino — gracias por seguir aquí",
    titulo: "¡Cada día cuenta muchísimo! ✨",
    cuerpo: "Ya llevamos la primera semana de esta nueva ronda. Tu reseña en Google Play y tus comentarios dentro de los videos son lo que Google más revisa. Entra hoy 1 minutito y hazte sentir. 💬",
  },
  {
    asunto: "🌟 Día 8: Tu opinión hace crecer a RUTF Talentico",
    titulo: "¡Hola, fundador VIP! 🎬",
    cuerpo: "Queremos que esta plataforma sea un éxito para miles de talentos, y todo empieza contigo. Abre la app hoy, apoya un video con un comentario y recuerda dejar tu comentario en la página de Google Play. 🙏",
  },
  {
    asunto: "🔥 Día 9: No podemos bajar la guardia ahora",
    titulo: "¡Estamos cada vez más cerca! 💪",
    cuerpo: "Si dejamos de entrar estos días, Google podría pedir otra ronda. Tómate 1 minuto hoy para abrir RUTF Talentico, ver un Short, comentar algo en un video y verificar que tengas la versión 1.0.3. 🚀",
  },
  {
    asunto: "🤝 Día 10: Gracias de corazón por apoyar este proyecto",
    titulo: "¡Tu apoyo es nuestro motor! ❤️",
    cuerpo: "Sabemos que tienes mil ocupaciones, por eso valoramos el doble que entres hoy a RUTF Talentico, dejes un comentario en un video o subas un clip de prueba y nos dejes tu reseña en Google Play. 🌟",
  },
  {
    asunto: "📱 Día 11: Faltan solo 4 días para volver a enviar a Google",
    titulo: "¡Recta final del equipo fundador! 🙌",
    cuerpo: "Estamos a punto de cumplir los 14 días exigidos. Entra hoy a RUTF Talentico, interactúa con los videos dejando comentarios reales y confirma tu reseña en la ficha de Google Play. ✨",
  },
  {
    asunto: "🎯 Día 12: Últimos 3 días — tu actividad hoy es clave",
    titulo: "¡Ya casi cruzamos la meta! 🚀",
    cuerpo: "Google revisa especialmente la constancia en los últimos días de prueba. Abre RUTF Talentico hoy, mira un video, déjanos un comentario y asegúrate de tener tu reseña puesta en Google Play. ❤️",
  },
  {
    asunto: "💎 Día 13: A un paso de abrir RUTF Talentico al mundo",
    titulo: "¡Gracias por llegar hasta aquí con nosotros! 🙏",
    cuerpo: "Mañana cumplimos el plazo clave. Entra hoy a la app, deja un comentario bonito en cualquier video o sube un clip cortito y revisa nuestra ficha en Google Play. 🌟",
  },
  {
    asunto: "🏆 Día 14: ¡Hoy completamos los 14 días gracias a ti!",
    titulo: "¡Misión cumplida, fundador VIP! 🎉",
    cuerpo: "Hoy enviamos nuevamente la solicitud de Producción a Google Play. Entra hoy a RUTF Talentico, deja tu último comentario y reseña en Google Play para cerrar con broche de oro. ❤️",
  },
  {
    asunto: "🌍 Día 15: Seguimos activos mientras Google revisa",
    titulo: "¡No paremos ahora que ya enviamos! 🔥",
    cuerpo: "Mientras el equipo de Google prueba la app estos días, mantener actividad real en RUTF Talentico (abriendo la app, comentando videos y dejando reseña en Play Store) asegura nuestra aprobación. 🙌",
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

  const inicioRondaMs = Date.parse("2026-12-31T04:00:00Z");
  const diaActual = Math.max(0, Math.floor((Date.now() - inicioRondaMs) / 86_400_000));
  const linkPlayStore = "https://play.google.com/store/apps/details?id=com.rutftalentico.app";

  const resultados: Array<{ to: string; ok: boolean; asunto?: string; error?: string }> = [];

  for (let i = 0; i < destinatarios.length; i++) {
    const to = destinatarios[i];
    const msg = MENSAJES_15_DIAS[Math.min(diaActual, MENSAJES_15_DIAS.length - 1)];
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
              <a href="${linkPlayStore}" style="background:linear-gradient(90deg,#2563eb,#f97316);color:#ffffff;text-decoration:none;padding:14px 24px;border-radius:999px;font-weight:bold;font-size:14px;display:inline-block;">
                Abrir / Actualizar y Dejar Reseña en Google Play
              </a>
            </div>
            <p style="font-size:12px;color:#94a3b8;margin-top:20px;">
              Con mucho agradecimiento,<br/><b>Manuel y el equipo de RUTF Talentico</b>
            </p>
          </div>
        `,
      });
      resultados.push({ to, ok: true, asunto: msg.asunto });
    } catch (e: unknown) {
      resultados.push({ to, ok: false, error: e instanceof Error ? e.message : "Error SMTP" });
    }
  }

  return NextResponse.json({
    ok: true,
    enviados: resultados.filter((r) => r.ok).length,
    total: destinatarios.length,
    resultados,
  });
}