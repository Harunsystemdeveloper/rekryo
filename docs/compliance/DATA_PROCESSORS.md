# Personuppgiftsbiträden och tredjelandsöverföringar

Senast uppdaterat: 2026-12-10.

Endast det som kunnat kontrolleras i koden och i Rekryos egen konfiguration anges som verifierat.
Allt om avtal, juridiska enheter, underbiträden och certifieringar är **ej verifierat** och måste
kontrolleras av projektägaren (se MANUAL_ACTIONS_REQUIRED.md). Inget avtal ska antas vara på plats.

## Leverantörsmatris

| Leverantör | Behandlar personuppgifter | Vad som skickas (verifierat i koden) | Plats (verifierat) | Juridisk enhet | DPA | Underbiträden | Tredjelandsöverföring | Mekanism | Status |
|---|---|---|---|---|---|---|---|---|---|
| Supabase | Ja: databas, inloggning, filer | Allt som lagras i tjänsten | Projektets region: Irland enligt policyn och tidigare kontroll i panelen | Ej verifierad | Ej verifierad | Ej verifierade | Supabase är ett amerikanskt företag; supportåtkomst från USA möjlig | Ej verifierad | Kontrollera |
| Anthropic (när `AI_PROVIDER` inte är satt) | Ja: AI-bearbetning | CV-text vid analys; anonymiserade CV-uppgifter vid matchning; coachens konversation och profiluppgifter utan namn; annonser | USA (Anthropics API har ingen EU-region) | Ej verifierad | Ej verifierad (Anthropics kommersiella villkor innehåller DPA enligt deras webbplats, ej kontrollerat) | Ej verifierade | Ja | Ej verifierad (SCC i DPA eller DPF) | Kontrollera. Lagringstid och träning: policyn säger 30 dagar och ingen träning, vilket bygger på Anthropics publicerade villkor och inte är verifierat mot det avtal som gäller för kontot |
| Amazon Web Services, Bedrock (när `AI_PROVIDER=bedrock`) | Ja: AI-bearbetning | Samma som Anthropic | Den region som sätts i `BEDROCK_REGION`; ingen anropas förrän inställningen görs | Ej verifierad | Ej verifierad | Ej verifierade | Bearbetningen sker i EU med EU-inferensprofil; AWS är ett amerikanskt företag | Ej verifierad | Ej i bruk ännu |
| Vercel | Ja: drift, tekniska loggar med IP-adress | All trafik | Funktioner körs i `dub1` (Dublin) enligt `vercel.json`; CDN och loggar globalt | Ej verifierad | Ej verifierad | Ej verifierade | Möjlig | Ej verifierad | Kontrollera |
| Resend | Ja: e-post | E-postadress, namn, jobbtitel och status i notismejl | Ej verifierat i koden (registret anger EU-region för sändning; kontrollera i Resends panel) | Ej verifierad | Ej verifierad | Ej verifierade | Möjlig | Ej verifierad | Kontrollera |
| Arbetsförmedlingen (JobTech) | Nej | Sökord och ort, från servern | Sverige | – | Behövs inte | – | Nej | – | Ingen åtgärd |

## Att kontrollera per leverantör

1. Vilken juridisk enhet kontot tecknats med (t.ex. irländskt eller amerikanskt bolag).
2. Att personuppgiftsbiträdesavtalet är accepterat för kontot, och spara en kopia.
3. Listan över underbiträden och hur ändringar meddelas.
4. Om leverantören är certifierad under EU–USA Data Privacy Framework: sök på
   dataprivacyframework.gov. Gäller certifieringen inte, ska standardavtalsklausuler finnas i DPA:n.
5. För Anthropic och AWS: lagringstid för anrop och att data inte används för träning, enligt det
   avtal som faktiskt gäller för kontot.
6. Om en överföringskonsekvensbedömning (TIA) behövs för överföringar till USA.
