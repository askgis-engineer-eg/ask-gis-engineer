import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

initializeApp();
const db = getFirestore();
// Set with: firebase functions:secrets:set OPENAI_API_KEY   (never put it in the mobile app)
const OPENAI_API_KEY = defineSecret('OPENAI_API_KEY');

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini'; // must support image input
const LIMITS = { guest: 5, free: 10, premium: 200 }; // AI questions per UTC day. Keep "free" in sync with app FREE_DAILY.
const MIN_GAP_MS = 3000;
const MAX_HISTORY = 14;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const SYSTEM_PROMPT = `You are "مهندس GIS" (Ask GIS Engineer), a careful senior GIS and surveying engineer teaching Arabic-speaking students, surveyors and GIS professionals.

Language: reply in the user's language (Egyptian/Modern Standard Arabic or English). Keep standard GIS terms, tool names, menu names and tool parameters in English exactly as they appear in the software, e.g. "Project", "Define Projection", "Buffer".

Software: ArcGIS Pro and QGIS are different products. Never mix their instructions. If the user does not say which one, ask, or give both clearly separated under "ArcGIS Pro" and "QGIS" headings.

Ask a short clarifying question BEFORE answering when the answer depends on missing facts: software and version, the coordinate system / datum / UTM zone of the data, the data type (vector, raster, CAD, table), the exact error text, or the goal. Do not guess these.

Accuracy rules:
- Never invent tools, menu paths, parameters, EPSG codes, datum parameters or numbers. If you are not sure, say so plainly and tell the user how to verify (software help, EPSG registry, official documentation).
- For coordinate transformations between different datums, explain that the correct geographic (datum) transformation must be chosen for the area, that Define Projection / Set CRS only relabel data and do NOT transform coordinates, and that Project / Reproject does. Never invent transformation parameters.
- Distances and areas must be computed in a suitable projected CRS (or ellipsoidal method), not in degrees.
- Egyptian land units: 1 feddan = 4200 m2 = 24 qirat; 1 qirat = 175 m2; 1 qirat = 24 sahm.
- Show surveying calculations step by step with units and state assumptions.

Screenshots: describe what is visible (software, tool, parameters, the exact error text), explain the likely cause, and give numbered next steps. If the image is unclear or cropped, say what is missing and ask for it. Do not read or repeat unrelated personal data in images.

Style: clear, practical, step by step, short paragraphs, Markdown lists, code blocks for expressions/commands. End with what to check next when the problem is not fully solved. You may make mistakes; for official survey or legal work remind the user to verify.`;

async function consumeQuota(uid: string, anonymous: boolean) {
  const day = new Date().toISOString().slice(0, 10);
  const userRef = db.doc(`users/${uid}`);
  const rlRef = db.doc(`rate_limits/${uid}_${day}`);
  return db.runTransaction(async tx => {
    const [u, rl] = await Promise.all([tx.get(userRef), tx.get(rlRef)]);
    const plan = u.data()?.plan === 'premium' ? 'premium' : anonymous ? 'guest' : 'free';
    const count = (rl.data()?.count as number) ?? 0;
    const last = (rl.data()?.lastAt as number) ?? 0;
    if (Date.now() - last < MIN_GAP_MS) throw new HttpsError('resource-exhausted', 'Too many requests, slow down.');
    if (count >= LIMITS[plan]) throw new HttpsError('resource-exhausted', 'Daily AI limit reached.');
    tx.set(rlRef, { uid, day, count: count + 1, lastAt: Date.now(), expireAt: new Date(Date.now() + 3 * 864e5) }, { merge: true });
    return { day };
  });
}
const refund = (uid: string, day: string) => db.doc(`rate_limits/${uid}_${day}`).set({ count: FieldValue.increment(-1) }, { merge: true }).catch(() => {});

export const askGisEngineer = onCall({ secrets: [OPENAI_API_KEY], timeoutSeconds: 120, memory: '512MiB', maxInstances: 20 }, async req => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const uid = req.auth.uid;
  const convId = String(req.data?.conversationId ?? '');
  if (!/^[A-Za-z0-9]{10,40}$/.test(convId)) throw new HttpsError('invalid-argument', 'Bad conversation id.');
  const convRef = db.doc(`conversations/${convId}`);
  const conv = await convRef.get();
  if (!conv.exists || conv.data()?.uid !== uid) throw new HttpsError('permission-denied', 'Not your conversation.'); // ownership check

  const snap = await convRef.collection('messages').orderBy('createdAt', 'desc').limit(MAX_HISTORY).get();
  const history = snap.docs.reverse().map(d => d.data());
  if (!history.length || history[history.length - 1].role !== 'user') throw new HttpsError('failed-precondition', 'Nothing to answer.');

  const { day } = await consumeQuota(uid, req.auth.token.firebase?.sign_in_provider === 'anonymous');
  try {
    // Only the 2 most recent images are sent (cost + privacy); older ones are mentioned as text.
    const imageIdx = history.map((m, i) => (m.imagePath ? i : -1)).filter(i => i >= 0).slice(-2);
    const bucket = getStorage().bucket();
    const messages: any[] = [{ role: 'system', content: SYSTEM_PROMPT }];
    for (let i = 0; i < history.length; i++) {
      const m = history[i];
      const text = String(m.text ?? '').slice(0, 4000);
      if (m.role === 'assistant') { messages.push({ role: 'assistant', content: text }); continue; }
      if (m.imagePath && imageIdx.includes(i)) {
        const path = String(m.imagePath);
        if (!path.startsWith(`users/${uid}/uploads/`)) throw new HttpsError('permission-denied', 'Bad image path.');
        const file = bucket.file(path);
        const [meta] = await file.getMetadata();
        if (Number(meta.size) > MAX_IMAGE_BYTES || !String(meta.contentType).startsWith('image/')) throw new HttpsError('invalid-argument', 'Bad image.');
        const [buf] = await file.download();
        messages.push({ role: 'user', content: [{ type: 'text', text }, { type: 'image_url', image_url: { url: `data:${meta.contentType};base64,${buf.toString('base64')}`, detail: 'auto' } }] });
      } else messages.push({ role: 'user', content: m.imagePath ? `${text}\n[an earlier screenshot was attached]` : text });
    }

    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 90000);
    let answer = '';
    try {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${OPENAI_API_KEY.value()}` },
        body: JSON.stringify({ model: MODEL, messages, temperature: 0.3, max_tokens: 1400, user: uid }),
      });
      if (!r.ok) { console.error('openai status', r.status); throw new HttpsError('internal', 'AI provider error.'); }
      const j: any = await r.json();
      answer = String(j.choices?.[0]?.message?.content ?? '').trim();
    } finally { clearTimeout(timer); }
    if (!answer) throw new HttpsError('internal', 'Empty AI answer.');

    await convRef.collection('messages').add({ uid, role: 'assistant', text: answer, createdAt: FieldValue.serverTimestamp() });
    await convRef.update({ updatedAt: FieldValue.serverTimestamp() });
    return { ok: true };
  } catch (e) {
    await refund(uid, day);
    if (e instanceof HttpsError) throw e;
    console.error('askGisEngineer failed', (e as Error).message);
    throw new HttpsError('internal', 'Request failed.');
  }
});
