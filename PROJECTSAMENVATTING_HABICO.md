# Habico — projectcontext voor een HBO-ICT-portfolio

Dit document beschrijft het Habico-project op basis van de repository. Het is bedoeld als context voor een AI-assistent die helpt bij het schrijven van een portfolio-realisatie. De code laat zien wat er technisch is gebouwd, maar niet wie welk onderdeel heeft gemaakt, welke keuzes persoonlijk zijn gemaakt of wat er tijdens het project is geleerd. Vul die persoonlijke informatie zelf aan; laat die niet invullen op basis van aannames.

## 1. Korte projectsamenvatting

Habico is een prototype van een digitaal platform voor studentenhuizen. Het combineert een webdashboard voor het dagelijks beheer van een gedeeld huis met een concept voor een slimme afvalbak. Bewoners kunnen in het dashboard onder andere huishoudelijke taken, boodschappen, gezamenlijke activiteiten, huisgenoten, energie en meldingen bekijken of beheren. De hardware is bedoeld om met sensoren het gewicht en vulniveau van een afvalbak te meten en die gegevens naar de webapp te sturen.

Het project bestaat uit drie samenhangende delen:

1. **Webapp:** een Nederlandstalige dashboardervaring voor bewoners.
2. **Backend en database:** PostgreSQL, ontwikkel-API-routes en een endpoint voor afvalbakmetingen.
3. **Hardware en firmware:** een ESP32-C6, sensordrivers, Wi-Fi-communicatie en een 3D-model voor onderdelen rond de load cell.

De repository bevat zowel uitgewerkte implementaties als prototypes en demo-functionaliteit. Het geheel moet daarom niet worden beschreven alsof alle functies al productie-klaar of volledig op echte hardware geïntegreerd zijn.

## 2. Beoogde gebruikers en waarde

De beoogde gebruikers zijn bewoners van een studentenhuis. Habico probeert informatie en terugkerende huishoudelijke afspraken op één plek inzichtelijk te maken. Het dashboard geeft bijvoorbeeld overzicht van taken, boodschappen, agenda-items, huisgenoten en energie. De slimme afvalbak voegt daar meetgegevens aan toe, zodat bewoners de status van afval kunnen volgen.

Dit is een beschrijving van de projectrichting en de functionaliteit in de repository; er is geen bewijs in de code dat het product bij echte bewoners is uitgerold of met gebruikers is gevalideerd.

## 3. Webapp

### Technologie en structuur

- Next.js 16 met de App Router, React 19 en TypeScript.
- Tailwind CSS 4 voor styling; Lucide React voor pictogrammen.
- Vitest voor unit tests van onder andere berekeningen en validatiefuncties.
- De interface en domeintermen zijn grotendeels Nederlandstalig. Er is een localization provider en er zijn onderdelen voor taalinstellingen.
- Herbruikbare interfaceonderdelen staan in `webapp/components/`. Routegebonden onderdelen en logica staan grotendeels bij de pagina's onder `webapp/app/dashboard/`.

### Dashboardpagina's

De applicatie bevat onder andere:

- **Dashboard:** begroeting en samenvattende kaarten voor budget, huishoudelijke bijdragen, agenda, boodschappen, afval en huisgenoten.
- **Takenlijst:** huishoudelijke taken en registraties van bijdragen/minuten.
- **Boodschappenlijst:** producten, prijzen, gekochte status, bijdragen en voorstellen voor de gezamenlijke inleg.
- **Activiteiten en kalender:** gedeelde activiteiten met datum, tijd, locatie, organisator en deelname-informatie.
- **Huisgenoten en huis wisselen:** bewonersinformatie en een interface om van huidig huis te wisselen.
- **Afval:** afvalbakstatus, vulgraad, gewicht en dekselstatus.
- **Energie:** jaar- en maandweergave van gas- en elektriciteitskosten en een thermostaatkaart.
- **Meldingen:** formulier om een melding vast te leggen, informatie over de huisbaas en recente meldingen.
- **Profiel en instellingen:** profielweergave en onder andere taalkeuze.
- **Login en registratie:** gebruikersinterfaces voor inloggen en registreren.

De dashboardlayout bevat onder meer een sidebar, topbar, mobiele navigatie, profielprovider en themaprovider. De vormgeving is opgezet voor verschillende schermgroottes.

### Datastatus en authenticatie

Een belangrijk onderscheid voor een portfolio-beschrijving:

- Verschillende dashboardfuncties gebruiken start-/dummydata en browseropslag (`localStorage`). Dit geldt onder meer voor activiteiten, boodschappen, taakregistraties en profiel- of huisinstellingen.
- De browseropslag is lokaal voor de gebruiker en is geen gedeelde, server-side opslag voor alle bewoners.
- De login is een demo en geen volwaardige authenticatie. De repository moet niet worden beschreven alsof er al een veilig gebruikers- en autorisatiesysteem is.
- Energie- en sommige dashboardgegevens zijn als prototypeschermen aanwezig; de actuele dashboardpagina's zijn volgens de README nog niet aangesloten op de database-API.

## 4. Backend en PostgreSQL

### Datamodel

De seed bevat tabellen voor onder andere panden (`propertie`), kamers, studenten, kamerbewoning, taken, afvalbakken, metingen, energie, reviews en waarschuwingen. De PostgreSQL-laag gebruikt Node's `pg`-client en controleert de databasehost op een allowlist.

### API-routes

- `GET /api/db/health` controleert de databaseverbinding.
- `GET /api/db/overview` geeft een overzicht van een geconfigureerd pand, bewoners, taken, afvalbakken/meting en energie. Deze ontwikkelroute is alleen beschikbaar voor lokale ontwikkelrequests.
- `POST /api/bin/measurements` ontvangt een meting van de afvalbak, controleert een bearer-token, valideert de invoer en slaat onder andere gewicht, vulgraad, dekselstatus en diepte op in PostgreSQL.
- `GET /api/bin/measurements` geeft de meest recente meting voor de geconfigureerde afvalbak terug.

De afvalpagina vraagt de laatste meting periodiek op. De firmwarepayload kan een matrix met afstandswaarden bevatten; de API berekent daaruit een mediaan/diepte voor opslag. De webapp bewaart die ruwe matrix dus niet via dit endpoint.

De database-overzichtsroute is read-only. De metingen-POST-route schrijft wel data naar de tabel `measurement`. Boodschappen en activiteiten hebben in het huidige schema geen bijbehorende tabellen en blijven daarom prototype-/browserdata.

### Ontwikkel- en deploymentvoorzieningen

Er zijn Docker-configuraties voor de database en webapp, een SQL-seedbestand, een Dockerfile en een Caddy-configuratie. De seed wordt bij de eerste initialisatie van een lege PostgreSQL-datavolume geladen; in de README staat dat er geen migratiesysteem is ingericht. Aanwezige deploymentbestanden bewijzen op zichzelf niet dat de applicatie publiek is gedeployed.

## 5. Hardware en firmware

### Hardwareconcept

De hardware is gericht op een slimme afvalbak met:

- Een **load cell** voor het meten van gewicht, aangesloten via een HX711.
- Een **ToF-afstandssensor** voor het meten van afstand en het schatten van het vulniveau. De firmware bevat een integratie voor de multizone VL53L7CX.
- Een **ESP32-C6** als microcontroller met Wi-Fi.
- Een OpenSCAD-model voor een load-cellhouder/constructie en een demonstratiebak.

Het OpenSCAD-bestand modelleert onder meer houders, een brug-/steundeel, kabelruimte en een demo-container. Een aantal maatvoeringen is in het model expliciet als schatting gemarkeerd; presenteer ze dus niet als definitief gevalideerde productiematen.

### Firmwaretechnologie en werking

- Embedded Rust, `no_std`/`no_main`, `esp-hal` en Embassy-taken.
- Logging via `defmt` over RTT.
- Een taak leest periodiek het gewicht; de firmware tare't de load cell na opwarming en berekent vervolgens grammen op basis van een kalibratiefactor.
- Een taak leest afstandsdata, selecteert geldige sensorzones, schat het vulpercentage en probeert te herkennen of het deksel open is.
- Wi-Fi/netwerktaken verzorgen verbinding en netwerktoegang.
- De logging-/API-laag vormt sensorresultaten, RSSI, uptime en fouten om tot JSON en verstuurt die als HTTPS POST naar `/api/bin/measurements`.
- De meet- en verzendintervallen zijn in de huidige configuratie één seconde.

De VL53L7CX-driver van ST is als C-code vendored en wordt met clang/bindgen gebouwd; de platformlaag voor onder andere I2C is in Rust aanwezig. Daarnaast bestaat een apart sensorprototype met een register-level Rust-driver voor de VL6180X en een apart HX711/load-cell-prototype.

### Belangrijke statusnuance

De concrete firmwarebibliotheek bevat taken voor echte sensoren, maar de huidige `hardware/firmware/src/bin/main.rs` start mock-sensoren (`MockScale` en `MockVl53l7cx`). De actieve firmware-entrypoint gebruikt die mocks dus in plaats van de echte sensorimplementaties. Schrijf daarom niet dat de huidige firmware-entrypoint aantoonbaar met beide fysieke sensoren meet. De repository bevat wel de drivers en de logica om die sensoren te gebruiken.

In de firmware-TLS-configuratie is certificaatverificatie uitgeschakeld, omdat de gebruikte `no_std`-TLS-configuratie die niet uitvoert. Dit is een beperking van de huidige prototype-implementatie, geen bewijs van een productiebeveiligingsniveau.

## 6. Datastroom in het prototype

1. De load-cell- en ToF-logica leveren meetresultaten aan firmwaretaken.
2. De firmware verzamelt de laatste waarden, Wi-Fi-signaalsterkte, uptime en eventuele sensorfouten.
3. De firmware maakt een HTTPS POST met bearer-token naar `/api/bin/measurements`.
4. De webapp-API valideert de meting en schrijft de ondersteunde velden weg naar PostgreSQL.
5. De afvalpagina haalt de laatst opgeslagen meting op en toont onder andere vulgraad, gewicht en dekselstatus.

De sensortaken kunnen afzonderlijk vaker meten dan data versturen; in de huidige configuratie staan beide intervallen op één seconde. Controleer bij een beschrijving van een specifieke test of demonstratie altijd of echte sensoren of de mocks zijn gebruikt.

## 7. Technische aandachtspunten en grenzen van wat bekend is

- De webapp is gedeeltelijk een werkend prototype, gedeeltelijk dummy-/browserfunctionaliteit.
- De databasekoppeling bestaat, maar de meeste dashboardpagina's halen hun gegevens nog niet uit de database.
- De demo-login is geen server-side authenticatie.
- De firmware-entrypoint gebruikt mocks; daadwerkelijke hardware-inbedrijfstelling, sensorcalibratie en end-to-end werking moeten alleen als gerealiseerd worden beschreven als daar eigen testbewijs voor is.
- De load-cell-kalibratiefactor en bin-diepte zijn configuratiewaarden; de repository alleen bewijst niet dat ze met een definitieve afvalbak zijn gekalibreerd.
- De hardware-README en diagram/documentatie kunnen afwijken van de code. Voor het actuele verzendinterval is de firmwareconfiguratie leidend: één seconde.
- De code geeft geen betrouwbare informatie over de persoonlijke taakverdeling, projectplanning, gebruikersfeedback, individuele bijdrage, behaalde leeruitkomsten of daadwerkelijke deployment. Voeg die feiten alleen toe als ze uit eigen projectervaring of ander bewijs komen.

## 8. Bouwen en testen

Webapp-commando's moeten vanuit `webapp/` worden uitgevoerd:

- `npm install`
- `npm run dev`
- `npm test`
- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`

In de projectinstructies staat dat lint bestaande fouten kan rapporteren. Rapporteer voor een portfolio alleen test- of buildresultaten die je zelf op de relevante commit hebt uitgevoerd.

Firmwarechecks moeten vanuit de betreffende Cargo-projectmap worden uitgevoerd, niet vanaf de repositoryroot. Voor `hardware/firmware/` zijn bij build/clippy omgevingsvariabelen nodig voor API-URL, device-ID, device-token en Wi-Fi-instellingen. Voor de VL53L7CX-build zijn clang/libclang nodig. Deel nooit echte tokens, Wi-Fi-wachtwoorden of `.env`-waarden in een portfolio of met een AI-assistent.

## 9. Aanvullen voor een persoonlijke portfolio-realisatie

Vul voordat je een definitieve reflectie schrijft minimaal deze projectfeiten zelf aan:

- Wat was jouw persoonlijke rol en welke onderdelen heb jij zelf gebouwd?
- Met wie werkte je samen en hoe was het werk verdeeld?
- Wat was de projectperiode, opdracht en eventuele opdrachtgever?
- Welke concrete technische of organisatorische uitdaging heb jij opgelost?
- Welke alternatieven heb je overwogen en waarom koos je voor de uiteindelijke aanpak?
- Welke tests, metingen, demo's of gebruikersfeedback heb je zelf uitgevoerd? Wat waren de resultaten?
- Wat werkte aantoonbaar wel en wat bleef prototype of toekomstwerk?
- Welke HBO-ICT-leeruitkomsten of competenties moet de realisatie aantonen?
- Welk bewijs mag worden opgenomen (screenshots, code, schema's, meetresultaten, feedback)?
- Welke lengte, structuur en schrijfstijl verlangt jouw opleiding of beoordelaar?

## 10. Prompt om samen met dit bestand te gebruiken

> Gebruik de bijgevoegde projectcontext om mij te helpen een authentieke realisatie voor mijn HBO-ICT-portfolio te schrijven. Verzin geen persoonlijke bijdragen, resultaten, planning, samenwerking, feedback of leerervaringen. Stel eerst gerichte vragen over de ontbrekende persoonlijke feiten en over de eisen van mijn opleiding. Maak daarna een concept in de ik-vorm dat duidelijk onderscheid maakt tussen wat ik zelf heb gedaan, wat het team/project bevat en wat nog prototype is. Beschrijf waar passend de aanleiding, mijn aanpak, technische keuzes, onderbouwing, resultaat, validatie, beperkingen en reflectie. Neem geen geheimen, tokens, wachtwoorden of privégegevens over. Markeer claims waarvoor bewijs nodig is en houd je aan de opgegeven portfolio-eisen.
