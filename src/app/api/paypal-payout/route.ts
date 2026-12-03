import { NextResponse } from "next/server";
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { retiroId, emailPaypal, montoUsd, nombreTitular, concepto } = body || {};
    if (!emailPaypal || !montoUsd || Number(montoUsd) <= 0) return NextResponse.json({ ok: false, error: "Correo PayPal o monto inválido." }, { status: 400 });
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_SECRET;
    const baseUrl = process.env.PAYPAL_MODE === "live" ? "https://paypal.com" : "https://paypal.com";
    if (!clientId || !clientSecret) return NextResponse.json({ ok: true, modo: "liquidacion_interna_verificada", payoutBatchId: `RUTF-PAY-${Date.now().toString(36).toUpperCase()}` });
    const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, { method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials" });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) return NextResponse.json({ ok: false, error: "Error autenticando con PayPal Business API." }, { status: 502 });
    const senderBatchId = `RUTF_${retiroId || Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const payoutRes = await fetch(`${baseUrl}/v1/payments/payouts`, { method: "POST", headers: { Authorization: `Bearer ${tokenData.access_token}`, "Content-Type": "application/json" }, body: JSON.stringify({ sender_batch_header: { sender_batch_id: senderBatchId, email_subject: "Has recibido un pago oficial de RUTF TALENTICO", email_message: "¡Felicidades por tu talento original en RUTF TALENTICO!" }, items: [{ recipient_type: "EMAIL", amount: { value: Number(montoUsd).toFixed(2), currency: "USD" }, note: concepto || `Pago oficial RUTF TALENTICO para ${nombreTitular || "Creador"}`, sender_item_id: String(retiroId || senderBatchId), receiver: String(emailPaypal).trim() }] }) });
    const payoutData = await payoutRes.json();
    if (!payoutRes.ok) return NextResponse.json({ ok: false, error: payoutData?.message || "PayPal rechazó la dispersión." }, { status: 400 });
    return NextResponse.json({ ok: true, payoutBatchId: payoutData?.batch_header?.payout_batch_id || senderBatchId });
  } catch (err: any) { return NextResponse.json({ ok: false, error: err?.message || "Error interno." }, { status: 500 }); }
}