# Issue #71 — MVP functionele checklist en testplan

## Implementatiestatus

De huidige implementatie op `feature/attraction-storage-foundation` dekt de I/O-opslagfase, factory-panelopslag, factory-circuitmigratie en factory-resetopslag:
- [x] Legacy `io.yml` wordt niet-destructief gekopieerd naar één YAML-bestand per I/O-punt onder `io-groups/<GroupId>/`.
- [x] Groepen krijgen een `_group.yml` marker; groepscreatie heeft geen factory-owner nodig.
- [x] Runtime I/O load/save gebruikt de nieuwe bestanden en schrijft bij een wijziging alleen het gewijzigde I/O-punt; andere puntbestanden blijven onaangeroerd.
- [x] Het renderen van legacy panes schrijft geen oude `io-panes.yml`-coördinaten terug naar de nieuwe I/O-puntbestanden.
- [x] Migratie schrijft `migrations/issue-71-io.yml` met SHA-256 bronchecksums en read-back-validatie.
- [x] Legacy I/O-bestanden blijven behouden; ongewijzigde legacybronnen worden niet opnieuw afgespeeld.
- [x] I/O-migratie registreert per groep en per I/O-ID of de nieuwe bestemming leidend is; bewerken, verplaatsen en verwijderen worden niet teruggedraaid door een later gewijzigde legacybron.
- [x] Een beschadigd I/O-migratiemanifest wordt niet stilzwijgend overschreven; de migratie stopt veilig met behoud van de legacybron.
- [x] Slab display type (`PANEL`/`PANE`), I/O-groepreferentie en pane-layout worden in `panels/main.yml` opgeslagen.
- [x] Factory PANE-instanties renderen de slots van de gekoppelde slab; meerdere instanties kunnen dezelfde I/O-groep delen.
- [x] BUTTON-slots zijn interactief; SENSOR- en OUTPUT-slots zijn read-only.
- [x] PANE-buttoninteracties gebruiken dezelfde inputconditions, permissies, claim-, toggle/pulse- en cooldown-afhandeling als PANEL-slots.
- [x] Legacy pane-rendering wordt onderdrukt en oude groepscommando's worden omgeleid zodra een factory-slab de groep beheert.
- [x] `migrations/pane-layouts-v1.yml` registreert éénmalig dat de factoryconfiguratie leidend is; behouden legacy panebestanden kunnen latere wijzigingen niet terugdraaien.
- [x] Embedded paneldata wordt vóór migratie byte-for-byte bewaard als `factory.yml.legacy`; actieve `factory.yml` wordt read-back-gevalideerd en atomair vervangen.
- [x] Factory-circuits worden gemigreerd, geverifieerd en met rollbackarchief vastgelegd.
- [x] Factory verwijderen verplaatst geneste circuitbestanden byte-for-byte naar standalone circuits onder `circuits/orphaned/`; bestaande bestemmingen worden niet overschreven. Unit-regressietests toegevoegd.
- [ ] Op een live server verifiëren dat actieve circuits na factory deletion onder hun nieuwe pad blijven draaien en gestopte circuits gestopt blijven.
- [x] Resetregels worden per factory opgeslagen; legacybron en checksummanifest blijven behouden.
- [x] Reset read-back controleert target-channel, triggerkanaal/status en lifecycle-events zonder afhankelijkheid van YAML-mapvolgorde.
- [x] Light recovery blijft bewust pluginbreed in `lights.yml`, met gedeelde owner-referenties, atomische writes en behoud van posities voor niet-geladen werelden.
- [x] Paper-integratietest rendert een factory-PANE met backing, outline, button, label en hitbox; hide ruimt entities op zonder de I/O-groep te verwijderen; verborgen status overleeft een procesrestart en show bouwt de pane opnieuw op.
- [x] MockBukkit-test controleert dat factory-PANE-hitboxes dezelfde permissie- en inputcondition-afhandeling gebruiken als normale panelknoppen.
- [ ] Pane-runtime visueel en functioneel op een live server valideren (backing, spacing, outlines, labels, verlichting, interacties en entity cleanup/rebuild).
- [ ] Legacy `io-panes.yml` fallback pas verwijderen na bewezen parity voor bestaande installaties.
- [ ] Volledige migration-manifestdekking voor paneldata en alle gemigreerde resources afronden.
- [ ] Geautomatiseerde tests en volledige Gradle build uitvoeren.
- [ ] Controleer in de gebouwde JAR dat `plugin.yml` exact dezelfde versie bevat als `gradle.properties`; `processResources` moet de build laten falen bij een mismatch.
- [x] Een beschadigd `panels/main.yml`-bestand wordt, wanneer een rollbackbron bestaat, uit `factory.yml.legacy`/legacydata hersteld; de oorspronkelijke rollbackbron blijft behouden. Regression test toegevoegd.
- [ ] Staging-migratiechecklist inclusief tweede serverstart uitvoeren.

### Slab visibility (issue #74)

Slab visibility is stored as `slabs.<id>.visible`; missing values default to `true` for backwards compatibility.

- [ ] Run `/tcl panel slab visibility <factory> <slab> hide` and confirm the slab disappears.
- [ ] Confirm the remaining visible PANEL slabs reflow without an empty slot.
- [ ] Confirm a hidden PANE slab's rendered entities and hitboxes are removed.
- [ ] Confirm hidden slab slots remain in `panels/main.yml` and continue to drive/receive circuit and I/O state.
- [ ] Run `/tcl panel sync <factory>`; confirm the hidden state remains unchanged.
- [ ] Run `/tcl panel slab visibility <factory> <slab> show`; confirm the slab returns.
- [ ] Restart and rebuild the panel; confirm visibility persists.
- [ ] Confirm `/tcl panel slab list <factory>` reports `visible` or `hidden`.

**Belangrijk:** deze branch is nog geen volledige issue #71-release en mag nog niet als productie-upgrade worden gebruikt. Gebruik de volledige handmatige checklist pas wanneer alle open punten hierboven zijn afgevinkt.

Dit document is het acceptatieplan voor de opslagrefactor uit issue #71. Het plan test niet alleen of de nieuwe directories bestaan, maar vooral of data, relaties en bestaande bediening na migratie intact blijven.

## 1. MVP-afbakening

### Moet in de MVP zitten

1. **Factory-owned panelconfiguratie**
   - Iedere attraction/show bewaart panelconfiguratie onder `factories/<type>/<FactoryId>/panels/`.
   - Panelbestanden bevatten slabs, slots, displaytype en pane-instellingen.
   - Een slab kan `PANEL` of `PANE` zijn.
2. **Onafhankelijke I/O-groepen**
   - Groepen staan onder `io-groups/<IOGroupId>/`.
   - Elk I/O-punt heeft een eigen YAML-bestand: `<IOId>.yml`.
   - Een groep heeft geen factory-owner. Een slab kan naar een groep verwijzen.
3. **Pane als slab-weergavetype**
   - Pane-instellingen horen bij de slab in het panelbestand; er komt geen aparte factory `panes/`-map of globale `io-panes.yml` als nieuwe opslagbron.
   - Positie, oriëntatie, breedte, hoogte, kolommen en alle bestaande rendering-/interactie-instellingen blijven behouden.
4. **Veilige migratie**
   - Bestaande installaties worden automatisch en herhaalbaar gemigreerd.
   - Bestaande IDs, groepen, kanalen, types, formules, plaatsingen, rotaties, afmetingen en relaties blijven gelijk.
   - Bronbestanden worden niet verwijderd voordat de doeldata is teruggelezen en gevalideerd.
5. **Runtime volledig omschakelen**
   - Laden, opslaan, bewerken, renderen en circuit-/panelgebruik lezen en schrijven naar de nieuwe opslag.
   - Alle bestaande gebruikerscommando's blijven werken, tenzij een expliciete vervanging is afgesproken.

### Buiten scope van deze MVP

- Nieuwe pane-rendering of een nieuw visueel ontwerp.
- Nieuwe I/O-types of nieuwe circuitlogica.
- Playbook/AUTO-orchestrator-functionaliteit (issue #75).
- Slab visibility (issue #74), behalve dat de nieuwe opslag geen toekomstige zichtbaarheidinstelling mag blokkeren.
- Verwijderen van legacybestanden als opruimactie. Dat kan pas in een latere, afzonderlijk geteste cleanup.

## 2. Testomgeving en uitgangssituatie

Voer deze tests eerst uit op een kopie/stagingserver, nooit als eerste run op productie.

- [ ] Maak een volledige backup van `plugins/TrainCartsLogic/`.
- [ ] Noteer pluginversie, serverversie en gebruikte afhankelijkheden.
- [ ] Zorg dat de testwereld en alle werelden met panelen/panes geladen zijn.
- [ ] Noteer bestaande factories: `/tcl factory list`.
- [ ] Noteer per factory de panel-/slabconfiguratie: `/tcl factory info <factory>`.
- [ ] Noteer bestaande groepen: `/tcl group list`.
- [ ] Noteer bestaande I/O-punten en hun IDs/kanalen/types via de bestaande beheerinformatie en de legacy YAML-bestanden.
- [ ] Kies minimaal één factory met een normaal panel en minimaal één bestaande pane-configuratie met meerdere I/O-punten.
- [ ] Bewaar kopieën/hashes van de legacybestanden `io.yml`, `groups.yml`, `io-panes.yml`, panel-/factorybestanden, circuits, resetregels en light-recoverydata.

**Verwachte uitkomst:** er is een reproduceerbare nulmeting. Dezelfde gegevens kunnen na migratie met de backup en nulmeting worden vergeleken.

## 3. Functionele testchecklist

### A. Schone installatie en directory-indeling

- [ ] Start de plugin met een lege test-datamap.
- [ ] Controleer dat factory-opslag de mappen `factories/attractions/` en `factories/shows/` gebruikt.
- [ ] Maak één attraction en één show aan.
- [ ] Controleer dat beide hun eigen `panels/`, `circuits/`, `playbooks/` en `resets/`-mappen krijgen.
- [ ] Controleer dat globaal `io-groups/`, `migrations/` en `runtime/` bestaan.
- [ ] Controleer dat geen nieuwe factory-`io/` of factory-`panes/`-map wordt aangemaakt.
- [ ] Herstart de server en controleer dat de directorystructuur ongewijzigd blijft.

**Geslaagd wanneer:** de mappen kloppen, opnieuw opstarten geen duplicaten of fouten veroorzaakt en er geen I/O- of panegegevens in factory-eigen mappen worden aangemaakt.

### B. I/O-groep onafhankelijk aanmaken en opslaan

- [ ] Voer `/tcl group create MVP_Group` uit.
- [ ] Controleer dat de groep verschijnt bij `/tcl group list`.
- [ ] Controleer dat `plugins/TrainCartsLogic/io-groups/MVP_Group/` is aangemaakt.
- [ ] Controleer dat groepscreatie geen factory/attraction-owner vraagt.
- [ ] Maak een testkanaal aan via de bestaande power-channel bediening.
- [ ] Maak een I/O-punt aan met `/tcl io create MVP_Button <channel> FLAT N`.
- [ ] Koppel het punt aan de groep met `/tcl io group MVP_Button MVP_Group`.
- [ ] Controleer dat precies één bestand `io-groups/MVP_Group/MVP_Button.yml` de definitie bevat.
- [ ] Controleer dat ID, kanaal, type, mount, positie en oriëntatie in dat bestand correct zijn.
- [ ] Maak een tweede I/O-punt aan en koppel dit aan dezelfde groep.
- [ ] Controleer dat er twee afzonderlijke YAML-bestanden bestaan en geen gecombineerd groepsbestand de bron van waarheid is.
- [ ] Wijzig `io-groups/dispatch/second.yml` handmatig en voer daarna een wijziging uit op een ander I/O-punt; controleer dat `second.yml` byte-inhoudelijk/inhoudelijk ongewijzigd blijft.
- [ ] Herstart de server.
- [ ] Controleer `/tcl group list` en de I/O-lijst; beide punten moeten exact eenmaal geladen zijn.

**Geslaagd wanneer:** groepen zelfstandig bestaan, I/O-punten per stuk worden opgeslagen en een herstart geen punten verliest of dupliceert.

### C. Slab als normaal panel gebruiken

- [ ] Maak een testfactory aan of gebruik een lege testfactory.
- [ ] Maak een slab aan met `/tcl panel slab create <factory> MVP_Slab`.
- [ ] Configureer de slab via de bestaande slabcommando's en voeg de gebruikelijke panelbuttons toe.
- [ ] Controleer dat het slab-displaytype standaard `PANEL` is.
- [ ] Controleer dat de slab op het fysieke panel wordt weergegeven zoals vóór de refactor.
- [ ] Herstart de server en controleer positie, indeling, labels, buttons en interacties.
- [ ] Controleer dat de panelconfiguratie in `factories/<type>/<FactoryId>/panels/` staat.

**Geslaagd wanneer:** een gewone panel-slab functioneel identiek blijft en alle configuratie factory-scoped wordt opgeslagen.

### D. Slab als pane gebruiken

Deze test valideert de nieuwe relatie tussen slab en I/O-groep. De implementatie moet hiervoor een beheerhandeling bieden om het slab-displaytype op `PANE` te zetten en de I/O-groep aan die slab te koppelen. Dit zijn functionele handelingen; de exacte nieuwe commandosyntax wordt bij implementatie in de commandodocumentatie vastgelegd.

- [ ] Zet `MVP_Slab` op displaytype `PANE`.
- [ ] Koppel `MVP_Group` aan `MVP_Slab`.
- [ ] Configureer pane-positie en oriëntatie.
- [ ] Stel breedte en hoogte in op waarden met één decimaal, bijvoorbeeld 2.5 breed en 3.5 hoog.
- [ ] Stel de kolomindeling in.
- [ ] Zet de twee test-I/O-punten in de pane-weergave.
- [ ] Controleer dat beide punten op de juiste plek worden gerenderd.
- [ ] Controleer de backing, button displays, outlines, labels, lighting en interaction hitboxes.
- [ ] Activeer een interactieve input en controleer dat het gekoppelde power channel verandert.
- [ ] Controleer een read-only/sensorweergave en bevestig dat deze niet onbedoeld interactief wordt.
- [ ] Controleer dat het pane bij dezelfde slab hoort; er is geen los panebestand of los pane-object als tweede eigenaar.
- [ ] Koppel een tweede PANE-slab (eventueel in een andere factory) aan dezelfde I/O-groep en controleer dat beide instanties alle groepspunten tonen zonder I/O-definities te dupliceren.
- [ ] Verwijder op staging een I/O-groep die door slabs in meerdere factories wordt gebruikt; controleer dat elke eigenaar een waarschuwing krijgt, de slabreferenties behouden blijven en het opnieuw aanmaken van de groep de PANE-weergaven herstelt.
- [ ] Voeg een I/O-punt toe aan de gedeelde groep, wijzig een displaynaam/type en verwijder een punt; controleer dat alle PANE-instanties automatisch de actuele groepsinhoud tonen zonder handmatige `panel sync`.
- [ ] Laat een oude `io-panes.yml`-config bestaan, wijzig de nieuwe `panels/main.yml`-panepositie en herstart; controleer dat de nieuwe positie wint.
- [ ] Verwijder daarna bewust de pane-layout uit `panels/main.yml`, herstart opnieuw en controleer dat de oude positie niet terug wordt geïmporteerd.
- [ ] Verwijder een gemigreerde PANE-slab volledig terwijl `io-panes.yml` behouden blijft; herstart en controleer dat de oude legacy-paneweergave niet terugkomt.
- [ ] Herstart de server en controleer dat type, groepskoppeling, afmetingen, oriëntatie, layout en rendering behouden blijven.

**Geslaagd wanneer:** een slab als pane alle bestaande pane-functies behoudt en zijn pane-instellingen in het panelbestand van de factory bewaart.

### E. Pane verplaatsen en afmetingen wijzigen

Gebruik de factory-slabcommando's als regressietest; de oude groepscommando's worden na ownership door de factory bewust omgeleid:

- [ ] Verplaats het pane naar je huidige positie met `/tcl panel slab pane <factory> <slab> move`.
- [ ] Verplaats het pane met expliciete oriëntatie, bijvoorbeeld `/tcl panel slab pane <factory> <slab> move facing NORTH`.
- [ ] Verplaats het pane gecentreerd met `/tcl panel slab pane <factory> <slab> move facing NORTH center`.
- [ ] Verplaats het pane naar exacte coördinaten met `/tcl panel slab pane <factory> <slab> move facing NORTH 100.5 64.0 -20.5`.
- [ ] Stel oriëntatie apart in met `/tcl panel slab pane <factory> <slab> orientation EAST`.
- [ ] Stel kolommen in met `/tcl panel slab pane <factory> <slab> columns 3`; controleer dat de breedte op 1.5 blok wordt gezet.
- [ ] Stel afmetingen in met `/tcl panel slab pane <factory> <slab> size 2.5 3.5`.
- [ ] Controleer na iedere wijziging de fysieke positie, rotatie, afmetingen, knopindeling en outlines.
- [ ] Herstart de server na de laatste wijziging en controleer alle waarden opnieuw.

**Geslaagd wanneer:** alle bewegingen en afmetingen exact behouden blijven, inclusief decimalen, en na iedere wijziging de correcte weergave opnieuw wordt opgebouwd.

### F. Migratie van een bestaande installatie

Voer dit uit op de stagingkopie met echte legacybestanden uit de nulmeting.

- [ ] Start de nieuwe pluginversie voor de eerste keer met de bestaande datamap.
- [ ] Controleer de serverlog op migratiestart, migratieresultaat en eventuele waarschuwingen.
- [ ] Controleer dat ieder bestaand I/O-punt is gemigreerd naar het juiste `io-groups/<GroupId>/<IOId>.yml`.
- [ ] Vergelijk het aantal groepen en I/O-punten met de nulmeting.
- [ ] Vergelijk per I/O-punt ID, kanaal, type, mount, positie, rotatie, group membership en eventuele formule-/outputconfiguratie.
- [ ] Controleer dat bestaande panelen, slabs, slots en pane-instellingen aan de juiste factory zijn gekoppeld.
- [ ] Vergelijk pane-breedte, -hoogte, kolommen, positie en oriëntatie met de nulmeting.
- [ ] Controleer dat iedere factory-circuitreferentie naar `factories/<type>/<factory>/circuits/` is omgezet.
- [ ] Vergelijk formules, inputs (inclusief types en conditions), outputs, output-delays en external actions met de nulmeting.
- [ ] Controleer `migrations/circuits-v1.yml` en bevestig dat de oude circuitbestanden onder `migrations/legacy-circuits/` als rollback-kopie bestaan.
- [ ] Controleer dat niet-gerefereerde rootcircuits op hun oude locatie blijven staan.
- [ ] Controleer per factory de resetregels in `resets/panel-input-resets.yml` en vergelijk triggers, target-channels en lifecycle-events met de nulmeting.
- [ ] Controleer `migrations/panels-v1.yml`: per gemigreerde factory moeten bronpad/-checksum, doelpad/-checksum en status aanwezig zijn.
- [ ] Controleer `migrations/panel-input-resets-v1.yml` en bevestig dat de legacy `panel-input-resets.yml` behouden blijft.
- [ ] Controleer dat light-recoverydata nog beschikbaar is.
- [ ] Controleer dat legacybestanden nog bestaan zolang de migratie niet aantoonbaar gevalideerd is.
- [ ] Herstart de server een tweede keer.
- [ ] Controleer dat de tweede start geen dubbele bestanden, dubbele I/O-punten of gewijzigde configuratie veroorzaakt.
- [ ] Vergelijk de nieuwe opslag opnieuw met de nulmeting.

**Geslaagd wanneer:** alle gegevens inhoudelijk overeenkomen, de tweede migratierun idempotent is en geen legacydata voortijdig is verwijderd.

### F2. Circuitpaden in commands

- [ ] Voer `/tcl circuit circuits/4d/dispatch info` uit zonder aanhalingstekens.
- [ ] Voer `/tcl circuit circuits/4d/dispatch reload` uit zonder aanhalingstekens.
- [ ] Voeg een input/output toe op een slash-pad zonder quotes.
- [ ] Controleer dat een pad met spaties tussen quotes nog steeds wordt geaccepteerd.
- [ ] Controleer dat subcommands na het pad correct worden herkend en niet als onderdeel van het pad worden gelezen.

**Geslaagd wanneer:** slash-delimited circuitpaden zonder quotes werken in alle circuitcommands; quotes blijven alleen optioneel voor paden met spaties.

### G. Relaties en foutafhandeling

- [ ] Probeer een slab aan een bestaande I/O-groep te koppelen; dit moet slagen.
- [ ] Probeer een slab aan een niet-bestaande groep te koppelen; dit moet een duidelijke fout geven en de bestaande koppeling ongemoeid laten.
- [ ] Probeer een groep te verwijderen terwijl een slab ernaar verwijst; verwijderen moet worden geblokkeerd of expliciet om bevestiging/een veilige herverdeling vragen.
- [ ] Controleer dat een mislukte opslagactie geen halfgeschreven of leeg YAML-bestand achterlaat.
- [ ] Maak een ongeldige YAML-kopie in de stagingmap; controleer dat de plugin een bruikbare fout logt en andere groepen/factories niet stilzwijgend wist.
- [ ] Controleer dat onbekende of niet-gemigreerde legacydata behouden blijft.

**Geslaagd wanneer:** ongeldige relaties en schrijffouten geen stille dataverwijdering of corruptie veroorzaken.

### H. Bestaande functionaliteit end-to-end

- [ ] Test een normale panelbutton: interactie verandert het juiste kanaal.
- [ ] Test een sensor/read-only I/O: waarde wordt getoond zonder ongewenste interactie.
- [ ] Test een circuit dat een I/O-output gebruikt.
- [ ] Test een resetregel op een bestaande input.
- [ ] Test een pane met meerdere knoppen en controleer alle interacties.
- [ ] Test een factory met meer dan één slab/panel; controleer dat groepen en pane-instellingen niet door elkaar lopen.
- [ ] Herstart de server en herhaal minimaal één test per bovenstaande categorie.

**Geslaagd wanneer:** opslagverandering geen regressie veroorzaakt in panelen, I/O, circuits, resets of interacties.

## 4. Release-gate / Definition of Done

Issue #71 is pas MVP-klaar als alle onderstaande punten waar zijn:

- [ ] Nieuwe opslagstructuur wordt op een schone installatie correct aangemaakt.
- [ ] Runtime leest en schrijft I/O-groepen en individuele I/O-punten uitsluitend via de nieuwe opslag.
- [ ] Panel/slabconfiguratie wordt factory-scoped opgeslagen.
- [ ] Pane is een slab-displaytype en verwijst naar een onafhankelijke I/O-groep.
- [ ] Alle bestaande pane-mogelijkheden uit sectie D en E werken.
- [ ] Migratie van legacydata is aantoonbaar volledig, gevalideerd en idempotent.
- [ ] Factory-circuitmigratie is gevalideerd op gedeelde legacyreferenties, bestaande bestemmingen en ongeldige YAML.
- [ ] Er is geen verlies of duplicatie van IDs, configuratie of relaties.
- [ ] Alle tests in sectie G en H slagen.
- [ ] Geautomatiseerde tests en volledige Gradle build slagen.
- [ ] Commandodocumentatie en opslagdocumentatie beschrijven de daadwerkelijk geïmplementeerde structuur.
- [ ] De PR vermeldt welke tests daadwerkelijk zijn uitgevoerd en met welk resultaat.

**Geen merge naar productie** wanneer migratie, pane-regressietests of data-integriteitscontroles nog openstaan.
