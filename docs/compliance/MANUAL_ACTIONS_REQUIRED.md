# Åtgärder som kräver projektägaren

Senast uppdaterat: 2026-12-10. I prioritetsordning.

## Nu, före lansering

1. **Kör migrationerna 0029–0034 i Supabase SQL Editor, i nummerordning.** 0031 är kritisk: utan den
   kan vilken jobbsökare som helst göra sig till godkänd rekryterare (SECURITY_AUDIT.md, S1).
   Kör därefter kontrollfrågorna längst ner i 0031.
2. **Kontrollera att alla äldre migrationer (0001–0028) är körda.** 0024 visade sig saknas.
3. **Kör `npm run test:security`** mot den lokala servern efter migrationerna. Alla 30 ska godkännas.
4. **Pusha koden** först efter steg 1. (Koden tål att migrationerna saknas, men skydden gäller inte
   förrän de körts.)
5. **Ange personuppgiftsansvarig.** Policyn visar i dag "Rekryos grundare" (`OPERATOR_NAME`).
   Art. 13 kräver identitet och kontaktuppgifter: namn eller företag med organisationsnummer.
   Sätt `OPERATOR_NAME` i Vercel och fyll i RECORD_OF_PROCESSING.md.
6. **Leverantörsavtal (DPA)** för Supabase, Vercel, Resend, Anthropic och, om Bedrock används, AWS:
   acceptera, spara kopia, kontrollera juridisk enhet, underbiträden och överföringsmekanism
   (DATA_PROCESSORS.md).
7. **Kontrollera DPF-certifiering** per leverantör på dataprivacyframework.gov, eller att SCC finns.

## Beslut

8. **Gallring av ansökningar** efter avslutad rekrytering, och av inaktiva konton
   (DATA_RETENTION.md). Kontrollera preskriptionstiden i diskrimineringslagen innan en tid väljs.
9. **Utläst CV-text:** sluta spara den och rensa befintliga texter? Minskar känsliga uppgifter,
   påverkar befintliga användares data.
10. **Rekryterares radering av ansökningar:** ska ansökningar till en raderad rekryterares annonser
    raderas direkt, som i dag, eller sparas en tid?
11. **AI-leverantör:** byta till Bedrock EU (guide i commit `feat(ai)`; kräver AWS-konto, aktiverade
    modeller och miljövariablerna `AI_PROVIDER`, `BEDROCK_REGION`, `BEDROCK_ACCESS_KEY_ID`,
    `BEDROCK_SECRET_ACCESS_KEY`, `BEDROCK_MODEL_SONNET`, `BEDROCK_MODEL_HAIKU`).
12. **Åldersintervall i stället för födelseår** för rättviseanalysen: minskar uppgifterna men
    kräver att befintliga värden konverteras.

## Juridisk bedömning

13. **Art. 9:** rättslig grund för känsliga uppgifter som användare själva lägger i CV:n, och om
    CV-texten får skickas till AI-leverantören.
14. **Art. 22:** om rangordningen i praktiken gör rekryterarens beslut "enbart automatiserat".
15. **Ansvarsfördelning:** är Rekryo biträde åt rekryterarna (art. 28) eller gemensamt ansvarig
    (art. 26) för matchning och ansökningar? Kräver avtal i villkoren.
16. **Rättsliga grunder** markerade [JURIDISK BEDÖMNING] i RECORD_OF_PROCESSING.md.
17. **Förhandssamråd med IMY** (DPIA.md, punkt 17).
18. **Dataskyddsombud:** krävs det (art. 37)?
19. **Art. 50:** ska AI-skrivna kontaktmeddelanden märkas för mottagaren?

## Inställningar och test

20. Supabase Pro för skydd mot läckta lösenord.
21. Testa i webbläsare att coachens konversation rensas vid utloggning.
22. Dokumentera genomförd AI-kunnighetsutbildning (AI_ACT_CURRENT_REQUIREMENTS.md) med datum.
23. Radera testkontot inforekryo@gmail.com när det inte behövs längre.
