# AI-förordningen: krav från 2 december 2027 (bilaga III)

Inte implementerat. Lista över förberedelser. Datumet följer av förordning (EU) 2026/1744
(Digital Omnibus) och ska kontrolleras igen före planeringen.

## Leverantörens skyldigheter (Rekryo)

| Artikel | Krav | Förberedelse | Vad som redan finns |
|---|---|---|---|
| 9 | Riskhanteringssystem under hela livscykeln | Formalisera DPIA:ns riskregister till en löpande process med ansvarig och översynsintervall | DPIA.md, biastest |
| 10 | Datastyrning, inklusive undersökning av bias | Testdata för fler yrken och grupper; dokumentera prompter och modellversioner | Biastest (ett yrke), eval för känsliga uppgifter |
| 11, bilaga IV | Teknisk dokumentation | Systembeskrivning, arkitektur, modeller, prestandamått, begränsningar | Spridd i docs/compliance |
| 12, 19 | Automatisk loggning; loggar sparas minst sex månader | Behåll eller pseudonymisera AI-loggen vid kontoradering i stället för att radera den; lagringstid | AI-beslutslogg, beslutslogg för ansökningar |
| 13 | Bruksanvisning till tillhandahållaren | Skriftlig bruksanvisning: syfte, noggrannhet, begränsningar, mänsklig tillsyn | Riktlinjer, poängförklaring |
| 14 | Mänsklig tillsyn inbyggd | Utvärdera om rekryterare i praktiken granskar självständigt; eventuellt krav på att öppna CV:t före avslag | Justering med motivering, separata poäng, granskningsbegäran |
| 15 | Noggrannhet, robusthet, cybersäkerhet | Mät noggrannhet mot manuella bedömningar; skydd mot prompt injection testas löpande | Inmatning märkt som data, validering av svar, behörighetstester |
| 16, 17 | Kvalitetsledningssystem | Dokumenterade rutiner för ändringar, test och incidenter | Incidentrutin |
| 43 | Bedömning av överensstämmelse | Intern kontroll enligt bilaga VI | – |
| 47–49 | EU-försäkran, CE-märkning, registrering i EU-databasen | – | – |
| 72, 73 | Övervakning efter utsläppande, rapportering av allvarliga incidenter | Rutin och mätpunkter | Incidentrutin |

## Tillhandahållarens skyldigheter (rekryterarna), art. 26

Rekryterare som använder Rekryo blir skyldiga att använda systemet enligt bruksanvisningen, utse
personer för mänsklig tillsyn, spara loggar i minst sex månader och informera kandidater om att ett
högrisksystem används. Rekryo bör förbereda funktioner som gör detta möjligt.

## Rätt till förklaring, art. 86

Den som påverkas av ett beslut baserat på ett högrisksystem har rätt till en tydlig förklaring.
Delvis förberett: kandidaten ser poäng, motivering, kompetensgap och poängförklaring, och kan begära
mänsklig granskning.
