# Förståelsekontroller i en lokal RSVP-/Markdown-läsare

**Syfte.** Detta underlag gäller korta förståelsekontroller ("checkpoints") i en lokal app för RSVP-läsning och Markdown, för barn i skolåldern och vuxna. Målet är både läsförståelse och långsiktig inlärning, utan att göra läsningen till ett prov eller splittra en berättelse. Rekommendationerna är produktregler, inte diagnos eller betygsunderlag.

**Evidensnivå och avgränsning.** Starkast stöd gäller retrieval practice/aktiv återkallning, återkoppling och fördelad repetition i lärande i allmänhet. Det finns betydligt svagare direkt evidens för en exakt, optimal checkpoint-frekvens i RSVP-läsning, särskilt för yngre barn. Siffror för kadens nedan är därför konservativa designgränser som ska valideras med användartest, inte påstådda universella optimum.

## Vad forskningen motiverar

### Aktiv återkallning, inte bara återläsning

I ett kontrollerat experiment gav upprepad fri återkallning bättre långtidsbevarande än upprepad studie, även när återläsning upplevdes som mer produktiv [1]. En stor meta-analys finner en positiv testeffekt över studier och undersöker bland annat återkoppling och ålder som moderatorer [2]. För appen talar detta för att ibland låta läsaren hämta ett centralt innehåll ur minnet innan hen får se svaret eller texten igen.

**Produktföljd:** en kort, frivillig fråga med eget svar eller val bland få alternativ är mer meningsfull än ett "Läste du?"-klick. Frågan ska handla om den lästa texten, inte allmänkunskap som kan besvaras utan den.

### Återkoppling ska vara snabb, specifik och återställa orientering

Återkoppling efter försök gör att felaktiga svar kan korrigeras och är särskilt viktig när frågan också används som övning, inte bara mätning. Meta-analysen om retrieval practice pekar på återkoppling som en relevant moderator [2]. Vid läsavbrott indikerar ett experiment med e-text att en kort förhandsöversikt efter avbrottet kan stödja förståelsen bättre än enbart återblick; deltagarna föredrog dock återblicken [3].

**Produktföljd:** visa direkt efter svar: (1) korrekt svar, (2) en mycket kort förklaring med ord/mening från texten och (3) en knapp för att återgå till exakt läsposition. Vid osäkerhet/fel: erbjud "se stycket igen" och därefter ett nytt försök senare, utan poängstraff.

### Fördela och blanda återkomster, men blanda inte avbrott med läsning

En kvantitativ syntes av 254 studier visar att fördelad övning generellt förbättrar senare återkallning; lämpligt intervall beror på hur länge kunskapen ska behållas [4]. En forskningsöversikt bedömer practice testing och distributed practice som tekniker med hög användbarhet, medan interleaving har mer situationsberoende stöd [5].

**Produktföljd:** låt en tidigare nyckelidé återkomma i en *senare* lugn paus, nästa session eller vid dagens slut. Blanda inte flera nya, orelaterade frågor mitt i samma korta textstycke. Interleaving passar bättre mellan tydligt åtskilda texter, ämnen eller begrepp än som täta hopp inom en narrativ text.

### Frågor måste hålla den kognitiva lasten låg

Kognitiv belastningsteori beskriver att arbetsminnet är begränsat och att undervisningsupplägg kan lägga till onödig belastning [6]. RSVP gör dessutom tempo och ordningsföljd till centrala gränssnittsfaktorer. En lång fråga, många svarsalternativ, nytt vokabulär eller krav på att minnas flera detaljer samtidigt konkurrerar med läsarens mentala modell av texten.

**Produktföljd:** en uppgift åt gången; korta, konkreta formuleringar; högst 2--3 plausibla svarsalternativ för yngre barn och 3--4 för äldre barn/vuxna när flerval behövs. Undvik timer, poänganimation, dubbelnegation och frågor som kräver att läsaren växlar mellan flera stycken. I RSVP ska appen alltid kunna sänka hastigheten, backa och visa den relevanta passagen.

### Läsförståelse är strategi och mening, inte bara fakta

IES/WWC rekommenderar för K--3 bland annat explicita förståelsestrategier (stark evidens), textstruktur och meningsfullt, motiverande lässammanhang [7]. För årskurs 4--9 rekommenderar WWC med stark evidens återkommande förståelsebyggande arbetssätt: bygga ord- och omvärldskunskap, fråga och besvara frågor, ta ut huvudtanken i ett kort avsnitt samt övervaka egen förståelse [8].

**Produktföljd:** variera mellan bokstavlig återkallning, huvudidé, enkel slutsats och självövervakning. En checkpoint ska kunna fånga "jag tappade tråden" lika legitimt som ett rätt svar.

## Risker och skyddsräcken

1. **Avbruten narrativ/koncentration.** Varje obligatorisk fråga byter uppgift och kan bryta sammanhanget. Det finns inte tillräcklig direkt forskning för att rättfärdiga ett hårt minutintervall. Använd naturliga strukturgränser och mjuka förslag, inte tvångsstopp.
2. **Falsk precision och gissning.** Flervalsfrågor kan besvaras genom gissning eller förkunskap. Skriv frågor vars svar är belagt i den visade texten; författaren/testsviten ska kunna besvara dem med texten dold som kvalitetskontroll.
3. **Överbelastning och skam.** Låg läsflyt, dyslexi, språkstödbehov, trötthet och RSVP-hastighet kan sänka resultatet utan att innehållsförståelsen saknas. Visa resultat privat, undvik röda felmarkeringar och låt svaret vara "vet inte än".
4. **Mätning blir målet.** Täta frågor premierar detaljminne och kan tränga undan läslust, inferens och helhetsförståelse. Begränsa antalet och använd en separat, valfri repetitionsvy för lärande.
5. **Ogrundad anpassning.** Ett enstaka fel är brus. Ändra inte nivå eller tempo kraftigt på en fråga; beakta mönster, frågetyp och om läsaren valde att se om stycket.

## Rekommenderade produktregler

### Grundläge och kadens

| Regel | Rekommendation |
| --- | --- |
| Standard | Checkpoints är **avstängda som avbrott** tills läsaren eller vårdnadshavare/lärare väljer läge. I studieläge är de alltid överhoppningsbara. |
| Placering | Föreslå endast vid rubrik, styckesgrupp, scenbyte eller avslutat argument. Avbryt inte mitt i mening, dialog, lista eller animation. |
| Barn ca 6--8 år | Högst en mycket enkel, frivillig kontroll efter en kort, tydligt avslutad idé; som startpunkt 50--120 ord eller ungefär 1--2 minuters faktisk läsning. Föredra muntligt svar, bildstöd eller 2 alternativ. |
| Barn ca 9--12 år | Högst en fråga per idéblock; som startpunkt 100--250 ord eller 2--4 minuter. |
| Tonåringar och vuxna | Högst en fråga per 1--2 idéblock; som startpunkt 200--500 ord eller 3--6 minuter. Prioritera sammanfattning och slutsats framför detaljfrågor. |
| Längre text | Högst tre checkpoints per sammanhängande läspass innan appen föreslår "fortsätt läsa" eller en frivillig paus. |
| RSVP | Beräkna mot faktisk lästid och läsarens valda WPM, men håll placeringen semantisk. Sänk eller pausa RSVP före frågan; återuppta först efter explicit val. |

Ord- och tidsintervallen är **startvärden för produktutvärdering**, inte evidensbaserade trösklar. För korta berättelser och svåra avsnitt är färre frågor normalt bättre.

### Frågeformat och antal

1. Ställ noll eller en fråga i en checkpoint. Använd inte en följdfråga som standard.
2. Fördela ungefär: 40 % huvudidé/sammanhang, 30 % bokstavlig men central information, 20 % enkel inferens med tydligt textstöd och 10 % metakognition ("Vilken del vill du se igen?"). Anpassa efter texttyp; fakta- och instruktionstext kan ha fler textstrukturfrågor.
3. Börja med återkallning med låg svarströskel, exempelvis "Vad är huvudidén hittills?" med kort fritext, tal-till-text eller valfri knapp "Visa ledtråd". För yngre barn och vid tillgänglighetsbehov: bild-/symbolstöd och två val.
4. Använd flerval när automatisk rättning behövs, men gör distraktorer tydligt fel utifrån texten och sakligt/tonmässigt neutrala. Undvik "alla ovan" och negativa frågor.
5. Kräv aldrig stavning, snabb motorik eller exakta formuleringar för att visa förståelse. Spara inte fri text för adaptionsprofilering utan tydligt lokalt samtycke och möjlighet att radera den.

### Adaptiv svårighet och gränsvärden

1. Anpassa på ett glidande underlag av minst fyra relevanta, besvarade frågor. Skilj på fråga om detalj, huvudidé och inferens; blanda inte ihop dem i en enda "nivå".
2. Vid **minst 80 %** korrekta på fyra eller fler jämförbara frågor, erbjud nästa steg: en något öppnare huvudidé- eller inferensfråga, inte högre RSVP-hastighet automatiskt.
3. Vid **50--79 %**, behåll nivå och ge kort textanknuten återkoppling. Repetera högst en nyckelidé efter ett fördelat intervall, inte omedelbart flera gånger.
4. Vid **under 50 %** eller upprepade "vet inte", förenkla formatet, visa/repetera relevant stycke och föreslå långsammare RSVP. Sänk inte boknivå eller märk läsaren som svag baserat på detta ensamt.
5. Fel, överhoppning och avbruten session ska inte ge negativ poäng eller låsa fortsatt läsning. Behandla överhoppning som en signal om friktion, inte som fel.

Trösklarna 80 % och 50 % är styrregler för stabil och varsam UI-anpassning, inte kliniska eller pedagogiska diagnosgränser. Utvärdera dem separat per åldersgrupp och texttyp.

### Återkoppling, repetition och valfrihet

1. Bekräfta ansträngning neutralt; visa sedan rätt svar, kort motivering och länken/knappen "Tillbaka till texten".
2. Vid rätt svar: erbjud en senare repetitionsfråga efter minst en annan läsaktivitet eller vid nästa session. Vid fel: ge textstöd först och lägg möjligen en enklare återkomst senare.
3. Erbjud alltid `Hoppa över`, `Svara senare`, `Visa stycket`, `Stäng av frågor för denna text` och `Avsluta läsningen`. Ingen av dem får blockera progress.
4. Separera läsläge från övningsläge. I läsläge visas högst diskreta markörer som kan öppnas efter ett naturligt stopp; i övningsläge får läsaren begära fler frågor.
5. Ge användaren/ansvarig kontroll över frekvens, frågaformat, ljud/talstöd, storlek/kontrast, RSVP-hastighet och om resultat sparas lokalt. Tillhandahåll tydlig radering/export av lokal historik.

## Utvärdering före bred aktivering

Testa minst tre lägen: inga frågor under läsning, mjuka frågor vid strukturgräns och obligatoriska frågor. Mät både direkt och fördröjd förståelse, frivillig fortsatt läsning, överhoppning, återläsning, subjektiv störning och tid. Bryt ned resultaten på åldersband, texttyp, förvalt läge och tillgänglighetsinställning. En förbättring i rättsvar som samtidigt minskar fortsatt läsning eller ökar rapporterad störning ska inte räknas som en entydig produktvinst.

## Källor

1. Karpicke, J. D. & Roediger, H. L. (2008). *The Critical Importance of Retrieval for Learning*. **Science, 319**(5865), 966--968. Primärstudie. https://doi.org/10.1126/science.1152408
2. Adesope, O. O., Trevisan, D. A. & Sundararajan, N. (2017). *Rethinking the Use of Tests: A Meta-Analysis of Practice Testing*. **Review of Educational Research, 87**(3), 659--701. Systematisk meta-analys. https://doi.org/10.3102/0034654316689306
3. Srivastava, N., Jain, R., Healey, J., Bylinskii, Z. & Dingler, T. (2021). *Mitigating the Effects of Reading Interruptions by Providing Reviews and Previews*. **Extended Abstracts of the 2021 CHI Conference on Human Factors in Computing Systems**, 1--6. Primärstudie. https://doi.org/10.1145/3411763.3451610
4. Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T. & Rohrer, D. (2006). *Distributed Practice in Verbal Recall Tasks: A Review and Quantitative Synthesis*. **Psychological Bulletin, 132**(3), 354--380. Meta-analys. https://doi.org/10.1037/0033-2909.132.3.354
5. Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J. & Willingham, D. T. (2013). *Improving Students' Learning With Effective Learning Techniques*. **Psychological Science in the Public Interest, 14**(1), 4--58. Evidensöversikt. https://doi.org/10.1177/1529100612453266
6. Sweller, J. (1988). *Cognitive Load During Problem Solving: Effects on Learning*. **Cognitive Science, 12**(2), 257--285. Teoretisk/experimentell grund. https://doi.org/10.1207/s15516709cog1202_4
7. What Works Clearinghouse, Institute of Education Sciences. (2010). *Improving Reading Comprehension in Kindergarten Through 3rd Grade*. Auktoritativ evidensguide. https://ies.ed.gov/ncee/wwc/PracticeGuide/14
8. What Works Clearinghouse, Institute of Education Sciences. (2022). *Providing Reading Interventions for Students in Grades 4--9*. Auktoritativ evidensguide. https://ies.ed.gov/ncee/wwc/practiceguide/29
