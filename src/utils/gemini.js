// Google Gemini AI Integration for SafeSync
// Uses the Gemini 2.0 Flash model via REST API (free tier)

const GEMINI_API_KEY = 'AIzaSyAgk2XDx9z4XkYwM4zoQVybFAFACvg3CUI';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

/**
 * Generates AI-powered emergency survival instructions using Google Gemini.
 * Falls back to a local rule-based system if the API call fails.
 */
export async function generateGeminiInstruction({ 
  hazardCount, 
  closestHazardDistance, 
  userCellType, 
  userRoomLabel, 
  pathFound, 
  language = 'en' 
}) {
  const langMap = {
    en: 'English', hi: 'Hindi', mr: 'Marathi', 
    bn: 'Bengali', ta: 'Tamil', te: 'Telugu', 
    gu: 'Gujarati', es: 'Spanish'
  };
  const targetLang = langMap[language] || 'English';

  const prompt = `You are an AI emergency survival advisor embedded in a building evacuation system. 
Respond in ${targetLang} language. Be extremely concise (2-3 sentences max). Be authoritative and calm.

SITUATION:
- Active hazards in building: ${hazardCount}
- Nearest hazard distance (grid cells): ${closestHazardDistance}
- User's current location type: ${userCellType === 'R' ? `Room ${userRoomLabel}` : userCellType === 'H' ? 'Hallway/Corridor' : 'Transit area'}
- Safe exit route found: ${pathFound ? 'YES' : 'NO - ALL EXITS BLOCKED'}

Based on this real-time data, provide the single most critical survival instruction for this person right now. 
If no exit is found, provide shelter-in-place instructions.
If an exit is found but passes near hazard, warn about smoke inhalation.
Do NOT use markdown. Plain text only.`;

  try {
    const response = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 150
        }
      })
    });

    if (!response.ok) throw new Error(`Gemini API error: ${response.status}`);

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (text) {
      return { text: text.trim(), source: 'gemini' };
    }
    throw new Error('Empty Gemini response');
  } catch (error) {
    console.warn('Gemini AI fallback:', error.message);
    // Graceful fallback to local rule-based instructions
    return { text: null, source: 'local' };
  }
}

/**
 * Translates any text to the target language using Gemini.
 */
export async function geminiTranslate(text, targetLanguage) {
  const langMap = {
    en: 'English', hi: 'Hindi', mr: 'Marathi',
    bn: 'Bengali', ta: 'Tamil', te: 'Telugu',
    gu: 'Gujarati', es: 'Spanish'
  };
  const lang = langMap[targetLanguage] || 'English';
  
  if (targetLanguage === 'en') return text; // No translation needed

  const prompt = `Translate the following emergency instruction to ${lang}. Return ONLY the translation, no explanations:\n\n"${text}"`;

  try {
    const response = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 200 }
      })
    });

    if (!response.ok) throw new Error(`Translation API error: ${response.status}`);
    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || text;
  } catch {
    return text; // Return original on failure
  }
}
