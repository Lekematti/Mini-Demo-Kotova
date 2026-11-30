# Mini-Demo-Kotova: siivousvuorojen työnjohtonäkymä

Selaimessa toimiva minidemo, joka helpottaa siivousyrityksen työnjohtajan aamun ensimmäistä ongelmaa: työntekijä ilmoittautuu sairaaksi, ja hänen vuoronsa pitää kattaa niin, ettei samalla rikota työaika- tai pätevyyssääntöjä.
![CI/CD](https://github.com/Lekematti/Mini-Demo-Kotova/actions/workflows/ci.yml/badge.svg)
**Demo:** [Demolinkki](https://lekematti.github.io/Mini-Demo-Kotova/)
**Lähdekoodi:** [GitHub](https://github.com/Lekematti/Mini-Demo-Kotova)

Demo ei vaadi kirjautumista. Kaikki data on kuvitteellista, eikä sovellus ole yhteydessä mihinkään ulkoiseen järjestelmään.

## Ratkaistava ongelma

Kun joku sairastuu, työnjohtaja selvittää yleensä käsin, kuka voi paikata, kenellä on tarvittava pätevyys ja kuka ei ylitä lepoaika- tai työaikarajoja. Demo tekee selvittelyn puolesta ja jättää päätöksen työnjohtajalle: järjestelmä ehdottaa ja perustelee, ihminen valitsee.

## Kokeile

1. Valitse *Poissaolo*-osiossa työntekijä ja paina *Merkitse sairaaksi*.
2. Hänen vuoronsa muuttuvat punaisiksi (kattamatta), ja ensimmäinen niistä valitaan.
3. Listassa näkyvät kaikki työntekijät: sopivat ensin, estetyillä syy näkyvissä.
4. Valitse paikkaaja. Näkymä siirtyy seuraavaan kattamattomaan vuoroon, ja muutos kirjautuu lokiin.

Valmiit kokeilutapaukset:

| Tapaus | Mitä tapahtuu |
| --- | --- |
| Aino Virtanen sairaana | Ma ja ke Kamppi: useita sopivia paikkaajia |
| Jari Nieminen sairaana | Ti Kuulokeskus: ainoa muu pätevä (Sari Koski) on jo töissä samaan aikaan, joten paikkaajaa ei löydy. Tarjolla vuoron siirto muulle päivälle tai ostopalvelu |
| Jari ja Sari sairaana | Kuulokeskuksen vuoroille ei löydy pätevää tekijää eikä siirtoa, jäljelle jää ostopalvelu |

*Palauta demodata* nollaa tilanteen.

## Integraatiot (mock)

Poissaolot voi tuoda kuvitteellisesta HR-järjestelmästä. Integraatio on tarkoituksella simuloitu: ei verkkoyhteyksiä, tunnuksia eikä oikeita tietoja.

- `AbsenceSource`-rajapinnan takana on mock-adapteri (`src/integrations/hrMock.ts`). Oikeaan järjestelmään siirtyminen vaihtaisi vain adapterin.
- Syöte validoidaan rajalla (`parseFeed`): tuntematon työntekijä, virheellinen päivämäärä tai tyyppi, duplikaatti ja viikon ulkopuolinen poissaolo hylätään rivikohtaisesti syineen, eikä yksi huono rivi kaada koko tuontia.
- Ei aiheuta tuplakirjauksia: jo tuodut `externalId`:t ohitetaan.
- Työnjohtaja näkee esikatselun ja vahvistaa tuonnin itse.
- Simuloitu yhteysvirhe on kokeiltavissa käyttöliittymästä.

### Ilmoitusjono

Kun vuoroon asetetaan paikkaaja tai vuoro siirretään, järjestelmä lisää jonoon simuloidut tekstiviestit paikkaajalle ja kohteen yhteyshenkilölle (ostopalvelutapauksessa vain yhteyshenkilölle). Mitään ei lähetetä oikeasti.

- `MessageGateway`-rajapinnan takana on mock-adapteri (`src/integrations/gatewayMock.ts`), joka epäonnistuu joka kolmannella lähetyksellä. Käyttöliittymästä voi lisäksi simuloida viestipalvelun katkoksen.
- Viestillä on tila (jonossa / lähetetään / lähetetty / epäonnistui) ja yrityskerrat. Epäonnistunutta voi yrittää uudelleen enintään kolme kertaa, minkä jälkeen se jää lopullisesti epäonnistuneena näkyviin. Automaattista uusintaa ei ole.
- Samaa viestiä ei voi lisätä jonoon kahdesti (`dedupeKey`).
- Sivun päivityksessä kesken jääneet lähetykset palautetaan jonoon.
- Automaattilähetyksen voi kytkeä pois, jolloin työnjohtaja lähettää jonon itse.

## Säännöt

Säännöt ovat puhtaita funktioita tiedostossa `src/rules.ts`:

- **Päällekkäisyys:** työntekijää ei voi valita, jos hänellä on samaan aikaan toinen vuoro (esto)
- **Lepoaika:** vähintään 11 h edellisen tai seuraavan vuoron välissä (esto)
- **Pätevyys:** kohde voi vaatia avainkortin, hygieniapassin tai kuulovammaisten tilan pätevyyden (esto)
- **Viikkotyöaika:** raja ylittyy → varoitus, ei estoa

Poikkeustilanne ("ei sopivaa paikkaajaa") tarjoaa kaksi vaihtoehtoa: vuoron siirto toiselle arkipäivälle samaan kellonaikaan (jos siellä on kelpaava paikkaaja) tai ostopalvelu.

## Käynnistys paikallisesti

Vaatii Node.js:n (20 tai uudempi).

    npm install
    npm run dev      # kehityspalvelin
    npm test         # yksikkötestit
    npm run build    # tuotantoversio hakemistoon dist/

## Tärkeimmät valinnat

- **Vite + React + TypeScript, ei backendiä.** Demon arvo on työnkulussa ja säännöissä, ei infrastruktuurissa. Staattinen sivusto ei tarvitse tunnuksia, ja demoympäristö on erillään oikeista järjestelmistä jo rakenteensa vuoksi.
- **Sääntölogiikka erillään käyttöliittymästä** (`rules.ts`, `workflow.ts`, `log.ts`). Funktiot ovat puhtaita, joten ne on helppo testata ja selittää.
- **Ajat minuutteina viikon alusta.** Päällekkäisyys- ja lepoaikatarkistukset ovat pelkkää laskentaa, eikä Date-olioiden aikavyöhykkeitä tarvitse käsitellä.
- **Ihminen päättää.** Järjestelmä ei koskaan aseta paikkaajaa itse, vaan työnjohtaja valitsee, ja estetyn valinnan syy näytetään.
- **Tila `localStorage`:ssa**, jotta selaimen päivitys ei nollaa kokeilua. Rikkinäinen tallennus korvataan demodatalla.

## Testaus

- Yksikkötestit (Vitest) kattavat säännöt (pätevyys, päällekkäisyys, lepoaika rajatapauksineen, viikkoraja), paikkaajien järjestyksen, sairastapauksen tilamuutokset, vuoron siirtoehdotukset ja lokin.
- Demodata on suunniteltu niin, että testit ajavat sekä helpon että mahdottoman paikkaustapauksen läpi.
- Käyttöliittymä on testattu käsin työkulun osalta (sairastuminen, paikkaus, siirto, ostopalvelu, reset, rikkinäinen tallennus). Komponenttitestejä tai selainautomaatiota ei ole.

## Keskeneräistä ja rajauksia

- Ei kirjautumista, backendiä, ilmoituksia (SMS/push) eikä palkka- tai työaikalaskentaa.
- Näkymä kattaa yhden viikon (ma–pe), eikä viikkoja voi selata.
- Sairasmerkintää ei voi perua yksittäin, vain *Palauta demodata* nollaa kaiken.
- Säännöt on yksinkertaistettu: viikkotyöaika lasketaan vain näkymän viikosta, eikä yövuoro- tai tauotussääntöjä ole.
- Mobiilissa taulukko vierii sivusuunnassa. Erillistä mobiiliasettelua ei ole tehty.

## Jatkokehitys

Vuoron siirron hyväksyntä, työntekijöiden vahvistukset ilmoituksella, useamman viikon näkymä ja oikea tietokanta, jolloin useampi työnjohtaja voisi käyttää samaa tilannekuvaa.
