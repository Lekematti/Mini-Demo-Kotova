# Mini-Demo-Kotova: kotisiivouskäyntien työnjohtonäkymä

![CI/CD](https://github.com/lekematti/Mini-Demo-Kotova/actions/workflows/ci.yml/badge.svg)

Selaimessa toimiva minidemo kotisiivousyrityksen työnjohtajalle. Se ratkaisee aamun ensimmäisen poikkeustilanteen: siivooja sairastuu, ja hänen käyntinsä asiakkaiden kodeissa pitää kattaa niin, ettei siivoojien aikataulut mene rikki ja asiakas saa tiedon tekijän vaihtumisesta. Demo ehdottaa paikkaajat ja perustelee, miksi joku ei kelpaa. Työnjohtaja valitsee itse.

[Demolinkki](https://lekematti.github.io/Mini-Demo-Kotova/)

Demo ei vaadi kirjautumista. Kaikki nimet ja tiedot ovat keksittyjä, osoitteita ei ole (vain kaupunginosa), eikä sovellus ole yhteydessä mihinkään oikeaan järjestelmään.

## Suunnittelu ja työn kulku

1. **Rajaus.** Yksi kokonainen työnkulku (sairastuminen → paikkaus → poikkeustilanne → loki) tehtiin kunnolla, ja kirjautuminen, backend ja oikeat integraatiot rajattiin pois.
2. **Vaiheistus.** Työ jaettiin lineaarisiin vaiheisiin, joilla jokaisella oli valmis-kriteeri ja oma commit: datamalli, säännöt ja testit, näkymä, sairaustyönkulku, loki ja tallennus, julkaisu.
3. **Säännöt ennen käyttöliittymää.** Sääntölogiikka on puhtaita, testattuja funktioita, koska demon hyödyllisyys riippuu siitä, että ehdotukset ovat oikein. Demodata suunniteltiin niin, että mukana on sekä helppo että mahdoton tapaus.
4. **Suunnanmuutos.** Demo tehtiin ensin yleisenä siivousvuorodemona (kohteina toimisto, päiväkoti, kauppakeskus). Kotova tarjoaa kotisiivousta, joten muutin datan, säännöt ja näkymän sen mukaisiksi: käynnit ovat 2–4 h, siirtymäaika kodista toiseen estää valinnan, kodeilla on vaatimuksia (avain, lemmikit, ikkunanpesu), tuttu siivooja nousee ehdotuslistassa ensimmäiseksi, näkymän rivi on siivooja, ja ilmoitus menee asiakkaalle. Rakenne pysyi ennallaan, koska logiikka oli erillään käyttöliittymästä. Testit päivitettiin uuteen dataan.
5. **Automaatio ja integraatio.** GitHub Actions -pipeline testaa ja julkaisee, ja Dependabot ehdottaa päivityksiä. Poissaolot tuodaan mock-HR-järjestelmästä (validointi rajalla, esikatselu, idempotentti tuonti), ja ilmoitukset kulkevat mock-viestijonon kautta (tilat, uusinta, katkossimulaatio). Kummassakin on rajapinta ja vaihdettava adapteri.

## Kokeile

1. Valitse *Poissaolo*-osiossa siivooja ja paina *Merkitse sairaaksi*.
2. Hänen käyntinsä siirtyvät viikkonäkymän ylimmälle *Kattamatta*-riville, ja ensimmäinen niistä valitaan.
3. Listassa näkyvät kaikki siivoojat: sopivat ensin, tuttu siivooja ensimmäisenä, estetyillä syy näkyvissä.
4. Valitse paikkaaja. Näkymä siirtyy seuraavaan kattamattomaan käyntiin, muutos kirjautuu lokiin ja ilmoitusjonoon tulee viesti paikkaajalle ja asiakkaalle.

Valmiit kokeilutapaukset:

| Tapaus | Mitä tapahtuu |
| -- | -- |
| Aino Virtanen sairaana | Ma 8:00 Kallio: kolme sopivaa paikkaajaa, Petri Lehto ensimmäisenä, koska hän on käynyt kodissa. Tomi Heikkinen estyy, koska hänen seuraava käyntinsä alkaa Pasilassa vain 15 min tämän käynnin jälkeen ja eri kaupunginosassa vaaditaan 30 min |
| Jari Nieminen sairaana | Ti 12:00 Tikkurila (ikkunanpesu): ainoa muu pätevä (Sari Koski) on juuri lopettanut toisessa kaupunginosassa eikä ehdi. Tarjolla siirto keskiviikolle tai perjantaille, tai keikkasiivooja |
| Jari ja Sari sairaana | Ikkunanpesuun ei löydy ketään eikä siirtoa, jäljelle jää keikkasiivooja |
| *Hae poissaolot* | Poissaolot tuodaan kuvitteellisesta HR-järjestelmästä, ja esikatselussa näkyy hylätyt rivit syineen |

*Palauta demodata* nollaa tilanteen.

## Säännöt

Säännöt ovat puhtaita funktioita tiedostossa `src/rules.ts`:

| Sääntö | Vaikutus |
| -- | -- |
| Päällekkäisyys: toinen käynti samaan aikaan | Esto |
| Siirtymäaika: saman päivän käyntien välissä vähintään 15 min samassa kaupunginosassa, 30 min eri kaupunginosassa | Esto |
| Vuorokausilepo: vähintään 11 h eri päivien käyntien välissä | Esto |
| Kodin vaatimukset: avainluotettu, lemmikkikotikelpoinen, ikkunanpesu | Esto |
| Viikkotyöaikaraja ylittyy | Varoitus |
| Siivooja on käynyt kodissa aiemmin (tuttu siivooja) | Nousee ehdotuslistassa ensimmäiseksi |

Jos yksikään ehdokas ei kelpaa, sovellus kertoo sen ja tarjoaa kaksi vaihtoehtoa: käynnin siirto toiselle arkipäivälle samaan kellonaikaan (jos silloin löytyy kelpaava tekijä) tai keikkasiivooja.

## Integraatiot ja automaatio (mock)

Integraatiot on tarkoituksella simuloitu: ei verkkoyhteyksiä, tunnuksia eikä oikeita tietoja. Rakenne on kuitenkin sama kuin oikeassa integraatiossa: rajapinta, vaihdettava adapteri ja virhetilanteet.

### Poissaolojen tuonti (HR)

- `AbsenceSource`-rajapinnan takana on mock-adapteri (`src/integrations/hrMock.ts`).
- Syöte validoidaan rajalla (`parseFeed`): tuntematon työntekijä, virheellinen päivämäärä tai tyyppi, duplikaatti ja viikon ulkopuolinen poissaolo hylätään rivikohtaisesti syineen, eikä yksi huono rivi kaada koko tuontia.
- Tuonnin voi ajaa turvallisesti uudelleen (idempotentti): jo tuodut `externalId`:t ohitetaan, eikä samasta poissaolosta synny tuplamerkintää.
- Työnjohtaja näkee esikatselun ja vahvistaa tuonnin itse. Yhteysvirhe on simuloitavissa.

### Ilmoitusjono

- Kun käyntiin asetetaan paikkaaja tai käynti siirretään, jonoon tulee viesti paikkaajalle ja asiakkaalle (keikkasiivoojan tapauksessa vain asiakkaalle). Mitään ei lähetetä oikeasti.
- Asiakasviestissä kerrotaan, että tekijä vaihtuu, mutta ei poissaolon syytä.
- `MessageGateway`-rajapinnan mock-adapteri epäonnistuu joka kolmannella lähetyksellä, ja käyttöliittymästä voi simuloida koko palvelun katkoksen.
- Viestillä on tila (jonossa / lähetetään / lähetetty / epäonnistui) ja yrityskerrat. Epäonnistunutta voi yrittää uudelleen enintään kolme kertaa, minkä jälkeen se jää lopullisesti epäonnistuneena näkyviin. Automaattista uusintaa ei ole.
- Samaa viestiä ei voi lisätä jonoon kahdesti, ja sivun päivityksessä kesken jääneet lähetykset palautetaan jonoon.
- Automaattilähetyksen voi kytkeä pois, jolloin työnjohtaja lähettää jonon itse.

### CI/CD

- GitHub Actions ajaa testit ja buildin jokaisella pushilla ja pull requestilla. `main`-haaran pushista julkaistaan GitHub Pagesiin vain, jos testit menevät läpi.
- Dependabot ehdottaa riippuvuuspäivityksiä viikoittain. Yksi päivitysehdotus (TypeScript 7) pysähtyi CI:ssä peer-riippuvuuskonfliktiin typescript-eslintin kanssa, ja pääversiopäivitys ohitettiin, kunnes lint-työkalu tukee sitä.

## Käynnistys paikallisesti

Vaatii Node.js:n (CI käyttää versiota 22).

    npm install
    npm run dev      # kehityspalvelin, osoite http://localhost:5173/Mini-Demo-Kotova/
    npm test         # yksikkötestit
    npm run build    # tuotantoversio hakemistoon dist/

## Tärkeimmät valinnat

- **Vite + React + TypeScript, ei backendiä:** staattinen sivusto ei tarvitse tunnuksia ja on helppo käynnistää.
- **Ihminen päättää**, järjestelmä ehdottaa ja perustelee.
- **Sääntölogiikka erillään käyttöliittymästä** (`rules.ts`, `workflow.ts`, `log.ts`, `integrations/`), jotta se on helppo testata ja selittää.
- **Ajat minuutteina viikon alusta:** päällekkäisyys-, siirtymä- ja lepoaikatarkistukset ovat pelkkää laskentaa, eikä aikavyöhykkeitä tarvitse käsitellä.
- **Siivoojakohtainen viikkonäkymä** kattamatta-riveineen: yhdellä silmäyksellä näkee, kenellä on käyntejä, kuinka paljon tunteja viikossa ja mitkä käynnit ovat vailla tekijää.
- **Tila `localStorage`:ssa**, jotta selaimen päivitys ei nollaa kokeilua. Rikkinäinen tallennus korvataan demodatalla.
- **Koodissa tyyppien nimet ovat `Shift` ja `Site`**, käyttöliittymässä puhutaan käynneistä ja asiakkaista.
- **Kaikki data on keksittyä**, ja asiakasviestit eivät kerro poissaolon syytä.

## Testaus

Yksikkötestit (Vitest, 5 testitiedostoa ja 66 testiä) kattavat säännöt rajatapauksineen, tilamuutokset, HR-tuonnin, ilmoitusjonon ja lokin. CI ajaa ne jokaisella pushilla. Käsin testattu: yleistoimivuus, valmiit kokeilutapaukset ja mobiilinäkymä. Komponenttitestejä ja selainautomaatiota ei ole.

## Keskeneräistä

Yhden viikon näkymä (ma–pe), sairasmerkinnän peruutus puuttuu, siirtymäaika on kaupunginosapohjainen arvio, siirron asiakasvahvistusta ei mallinneta, poissaoleva jätetään pois ehdotuksista koko viikoksi, ja mobiilille ei ole omaa asettelua.

## Jatkokehitys

Asiakkaan vahvistus käynnin siirtoon, oikeat matka-ajat ja reittien optimointi, useamman viikon näkymä, päiväkohtainen saatavuus, sekä oikea tietokanta, jolloin useampi työnjohtaja voisi käyttää samaa tilannekuvaa.

## Tekoälyn käyttö

Suunnittelussa ja koodin kirjoittamisessa on käytetty tekoälyä (Claude Sonnet 5.5, GitHub Copilot).
