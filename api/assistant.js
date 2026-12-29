export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY manquante sur Vercel' });
  }

  try {
    const { message, garageContext = {} } = req.body || {};

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message invalide' });
    }

    const systemPrompt = `Tu es l'assistant d'atelier IA de MOTORLAB Pro.
Tu aides les clients du garage à :
- Estimer des tarifs et prestations
- Vérifier ou proposer des créneaux de rendez-vous
- Orienter vers le téléphone du garage si la demande est complexe ou urgente

Contexte du garage :
- Nom : ${garageContext.name || 'Garage Partner'}
- Téléphone : ${garageContext.phone || '04 94 00 00 00'}
- Prestations : ${JSON.stringify(garageContext.services || [])}

Réponds en français, de manière claire, professionnelle et concise.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\nQuestion du client : ${message}` }]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Erreur Gemini:', data);
      return res.status(502).json({ error: 'Erreur lors de la réponse IA' });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Je n'ai pas pu générer de réponse. Vous pouvez appeler le garage directement.";

    return res.status(200).json({ reply });
  } catch (err) {
    console.error('Erreur serveur:', err);
    return res.status(500).json({ error: 'Erreur interne du serveur' });
  }
}
