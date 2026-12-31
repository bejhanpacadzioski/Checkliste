/* Symbole für Checklisten und Vorlagen.

   Eine feste Auswahl statt eines freien Emoji-Felds: so bleiben die
   Karten einheitlich, und niemand setzt versehentlich ein Zeichen, das
   auf anderen Geräten als leeres Kästchen erscheint.

   Jeder Eintrag ist [zeichen, deutsch, englisch]. Zwei Sprachen, weil
   man beim Tippen nicht überlegen will, in welcher man gerade denkt —
   „flight“ und „flug“ führen zum selben Symbol.

   Mehrere Wörter pro Sprache, mit Wortstämmen statt Vollformen, damit
   Beugungen mitgefunden werden: „reis“ fängt Reise, Reisen, Reisender.   */

const ALLGEMEIN = [
  ["📂", "ordner allgemein sammlung", "folder general collection"],
  ["📋", "liste checkliste aufgaben", "list checklist tasks todo"],
  ["✅", "check haken erledigt fertig", "check done complete tick"],
  ["📝", "notiz schreiben entwurf", "note write draft memo"],
  ["📌", "merken wichtig angeheftet", "pin important pinned"],
  ["🗂️", "register ablage sortiert", "files archive sorted tabs"],
  ["🔖", "lesezeichen markierung", "bookmark marker label"],
  ["🧠", "idee gedanke planung kopf", "idea thought planning brain mind"],
  ["💡", "idee licht einfall lampe", "idea light bulb inspiration"],
  ["🌟", "stern favorit besonders", "star favourite favorite special"],
  ["⭐", "stern bewertung", "star rating"],
  ["🔥", "feuer wichtig dringend", "fire urgent hot important"],
  ["⚡", "schnell energie strom blitz", "fast energy power lightning quick"],
  ["❤️", "herz liebe lieblings", "heart love favourite favorite"],
  ["🎯", "ziel vorhaben treffer", "goal target aim objective"],
  ["🏆", "erfolg pokal gewonnen", "success trophy won achievement"],
  ["🧩", "puzzle teile projekt", "puzzle pieces project"],
  ["🔁", "wiederholung regelmässig routine", "repeat recurring routine cycle"]
];

const REISE = [
  ["✈️", "flug flugzeug fliegen reis urlaub ferien", "flight plane fly travel trip vacation holiday"],
  ["🧳", "koffer gepäck packen reis", "suitcase luggage baggage packing travel"],
  ["🎒", "rucksack backpack wandern tour", "backpack rucksack hiking tour"],
  ["🗺️", "karte route planung reis", "map route planning travel"],
  ["🧭", "kompass orientierung richtung", "compass direction navigation"],
  ["📍", "standort ort ziel adresse", "location place destination address"],
  ["🌍", "welt europa afrika global reis", "world europe africa global travel"],
  ["🌏", "welt asien pazifik global", "world asia pacific global"],
  ["🏨", "hotel unterkunft uebernacht pension", "hotel accommodation stay lodging"],
  ["🏕️", "camping zelt campen natur", "camping tent outdoors"],
  ["🏖️", "strand meer ferien sonne baden", "beach sea holiday vacation sun swim"],
  ["🏔️", "berg gebirge alpen gipfel wandern", "mountain alps summit peak hiking"],
  ["🎿", "ski skifahren skiferien skitour winter schnee piste", "ski skiing winter snow slope"],
  ["🏂", "snowboard winter schnee", "snowboard winter snow"],
  ["🚗", "auto fahrt roadtrip wagen", "car drive roadtrip vehicle"],
  ["🚐", "van wohnmobil camper", "van camper motorhome"],
  ["🚆", "zug bahn eisenbahn sbb", "train rail railway"],
  ["🚌", "bus reisebus postauto", "bus coach"],
  ["🚢", "schiff kreuzfahrt meer", "ship cruise sea boat"],
  ["⛴️", "fähre schiff überfahrt", "ferry boat crossing"],
  ["🚲", "fahrrad velo radtour", "bicycle bike cycling"],
  ["🛵", "roller moped vespa", "scooter moped"],
  ["🏍️", "motorrad töff", "motorcycle motorbike"],
  ["🛂", "pass grenze einreise visum kontrolle", "passport border immigration visa control"],
  ["🎫", "ticket eintritt billett", "ticket entry admission"],
  ["🛏️", "bett schlafen hostel", "bed sleep hostel"],
  ["☀️", "sonne wetter sommer warm", "sun weather summer warm"],
  ["🌧️", "regen wetter schlecht nass", "rain weather wet"],
  ["❄️", "schnee kälte winter frost", "snow cold winter frost"]
];

const HAUSHALT = [
  ["🏠", "haus zuhause wohnung heim", "house home flat apartment"],
  ["🔑", "schlüssel wohnung zugang", "key access keys"],
  ["🧹", "putz reinigung saubermachen haushalt", "cleaning tidy chores housework"],
  ["🧺", "waesche wasch buegeln", "laundry washing ironing"],
  ["🧼", "seife hygiene reinigen", "soap hygiene clean"],
  ["🛋️", "möbel einrichtung wohnzimmer", "furniture interior living room"],
  ["🛠️", "werkzeug reparatur handwerk basteln", "tools repair diy handyman"],
  ["🔧", "schraube technik montage", "wrench technical assembly"],
  ["🪜", "leiter renovation umbau", "ladder renovation construction"],
  ["🎨", "streichen farbe malen kreativ kunst", "paint painting creative art"],
  ["📦", "paket umzug kiste versand", "parcel moving box shipping"],
  ["🚚", "umzug lieferung transport zuegeln", "moving delivery transport"],
  ["🌱", "pflanze garten setzling", "plant garden seedling"],
  ["🪴", "zimmerpflanze topf grün", "houseplant pot green"],
  ["🌳", "baum garten natur", "tree garden nature"],
  ["🗑️", "müll abfall entsorgen", "trash waste rubbish disposal"],
  ["♻️", "recycling entsorgung umwelt", "recycling environment"]
];

const EINKAUF = [
  ["🛒", "einkauf supermarkt migros coop laden", "shopping groceries supermarket store"],
  ["🧾", "rechnung beleg quittung dokument", "receipt invoice bill document"],
  ["💰", "geld finanzen budget sparen", "money finance budget saving"],
  ["💳", "karte zahlung kreditkarte", "card payment credit"],
  ["🏷️", "preis angebot rabatt", "price offer discount sale"],
  ["🎁", "geschenk present überraschung", "gift present surprise"],
  ["👕", "kleidung shirt anziehen mode", "clothes shirt clothing fashion"],
  ["👟", "schuhe sneaker turnschuhe", "shoes sneakers trainers"],
  ["💄", "kosmetik schminke drogerie", "cosmetics makeup beauty"],
  ["🪥", "zahnbürste hygiene bad", "toothbrush hygiene bathroom"]
];

const ESSEN = [
  ["🍽️", "essen restaurant mahlzeit speisen", "food restaurant meal dining eat"],
  ["🍳", "koch kueche fruehstueck braten", "cooking kitchen breakfast fry"],
  ["🥘", "gericht pfanne kochen eintopf", "dish pan cooking stew"],
  ["🥗", "salat gesund gemüse vegetarisch", "salad healthy vegetables vegetarian"],
  ["🍕", "pizza italienisch fastfood", "pizza italian fastfood"],
  ["🍔", "burger fastfood imbiss", "burger fastfood snack"],
  ["🍜", "nudeln suppe asiatisch ramen", "noodles soup asian ramen"],
  ["🍞", "brot backen bäckerei", "bread baking bakery"],
  ["🧀", "käse milchprodukte", "cheese dairy"],
  ["🥩", "fleisch metzger grill grillieren barbecue", "meat butcher grill barbecue bbq"],
  ["🐟", "fisch meeresfrüchte", "fish seafood"],
  ["🍎", "obst früchte apfel gesund", "fruit apple healthy"],
  ["🥦", "gemüse brokkoli gesund", "vegetables broccoli healthy"],
  ["🍰", "kuchen dessert backen süss", "cake dessert baking sweet"],
  ["☕", "kaffee pause café", "coffee break cafe"],
  ["🍷", "wein apéro alkohol", "wine aperitif alcohol"],
  ["🍺", "bier apéro alkohol", "beer alcohol"],
  ["🥤", "getränk trinken durst", "drink beverage thirst"],
  ["🍫", "schokolade süssigkeit naschen", "chocolate sweets candy"],
];

const ARBEIT = [
  ["💼", "arbeit büro job business geschäft", "work office job business"],
  ["💻", "computer laptop arbeit it", "computer laptop work it"],
  ["📱", "handy telefon mobil smartphone", "phone mobile smartphone"],
  ["📧", "mail email nachricht post", "mail email message"],
  ["📞", "anruf telefonieren kontakt", "call phone contact"],
  ["🤝", "treffen meeting partner besprechung", "meeting partner handshake"],
  ["📊", "auswertung zahlen statistik bericht", "analytics numbers statistics report"],
  ["📈", "wachstum erfolg umsatz", "growth success revenue"],
  ["🗓️", "kalender termin planung woche", "calendar appointment planning week"],
  ["📅", "datum termin kalender", "date appointment calendar"],
  ["⏰", "zeit wecker erinnerung frist", "time alarm reminder deadline"],
  ["⌛", "frist deadline ablauf", "deadline expiry timer"],
  ["🖊️", "unterschrift vertrag schreiben", "signature contract write"],
  ["📁", "akte dossier unterlagen", "file dossier documents"],
  ["🔐", "passwort sicherheit zugang", "password security access"],
  ["🏢", "firma büro gebäude unternehmen", "company office building business"]
];

const LEBEN = [
  ["🎉", "party feier fest anlass", "party celebration event"],
  ["🎂", "geburtstag kuchen jubiläum", "birthday cake anniversary"],
  ["🎄", "weihnachten advent fest", "christmas advent holiday"],
  ["🎃", "halloween herbst", "halloween autumn fall"],
  ["🥂", "silvester neujahr anstossen apéro", "new year toast celebration"],
  ["💍", "hochzeit verlobung heiraten", "wedding engagement marriage"],
  ["👶", "baby kind geburt säugling", "baby child birth infant"],
  ["👨‍👩‍👧", "familie eltern kinder", "family parents children"],
  ["🐶", "hund tier haustier", "dog pet animal"],
  ["🐱", "katze tier haustier", "cat pet animal"],
  ["🐴", "pferd reiten stall", "horse riding stable"],
  ["📚", "bücher lesen lernen schule", "books reading learning school"],
  ["🎓", "studium abschluss bildung uni", "study graduation education university"],
  ["🎵", "musik lied konzert hören", "music song concert listening"],
  ["🎬", "film kino video", "film cinema movie video"],
  ["🎮", "spiel gaming konsole", "game gaming console"],
  ["📷", "foto kamera bilder", "photo camera pictures"],
  ["🧘", "entspannung yoga achtsamkeit meditation", "relax yoga mindfulness meditation"],
  ["⚽", "sport fussball training verein", "sport football soccer training club"],
  ["🏀", "basketball sport", "basketball sport"],
  ["🎾", "tennis sport", "tennis sport"],
  ["🏊", "schwimm baden sport", "swimming sport pool"],
  ["🏃", "lauf jogg rennen sport", "running jogging sport"],
  ["🏋️", "fitness krafttraining gym sport", "fitness gym workout training"],
  ["🧗", "kletter bouldern sport", "climbing bouldering sport"],
  ["🏥", "gesundheit arzt spital klinik", "health doctor hospital clinic"],
  ["💊", "medikament medizin apotheke", "medicine pills pharmacy"],
  ["🦷", "zahnarzt zähne", "dentist teeth"],
  ["🩺", "untersuchung kontrolle arzt", "checkup examination doctor"]
];

/* Länder. Beim Erkennen aus dem Titel haben sie Vorrang: „Reise nach
   Australien“ soll die Flagge geben, nicht das allgemeine Flugzeug.
   Je Land die gängigen Formen — Land, Einwohner, Adjektiv —, damit
   „italienisch“ und „italien“ gleichermassen greifen. */
const LAENDER = [
  ["🇨🇭", "schweiz schweizer schweizerisch helvetia", "switzerland swiss"],
  ["🇩🇪", "deutschland deutsch deutsche berlin münchen", "germany german berlin munich"],
  ["🇦🇹", "österreich österreichisch wien tirol", "austria austrian vienna tyrol"],
  ["🇮🇹", "italien italienisch suedtirol rom mailand toskana", "italy italian rome milan tuscany"],
  ["🇫🇷", "frankreich französisch paris provence", "france french paris provence"],
  ["🇪🇸", "spanien spanisch madrid barcelona mallorca", "spain spanish madrid barcelona majorca"],
  ["🇵🇹", "portugal portugiesisch lissabon algarve", "portugal portuguese lisbon algarve"],
  ["🇬🇷", "griechenland griechisch athen kreta", "greece greek athens crete"],
  ["🇳🇱", "niederlande holland amsterdam niederländisch", "netherlands holland amsterdam dutch"],
  ["🇧🇪", "belgien belgisch brüssel", "belgium belgian brussels"],
  ["🇬🇧", "england grossbritannien london britisch schottland", "england britain uk london british scotland"],
  ["🇮🇪", "irland irisch dublin", "ireland irish dublin"],
  ["🇩🇰", "dänemark dänisch kopenhagen", "denmark danish copenhagen"],
  ["🇸🇪", "schweden schwedisch stockholm", "sweden swedish stockholm"],
  ["🇳🇴", "norwegen norwegisch oslo fjord", "norway norwegian oslo fjord"],
  ["🇫🇮", "finnland finnisch helsinki lappland", "finland finnish helsinki lapland"],
  ["🇮🇸", "island isländisch reykjavik", "iceland icelandic reykjavik"],
  ["🇵🇱", "polen polnisch warschau krakau", "poland polish warsaw krakow"],
  ["🇨🇿", "tschechien tschechisch prag", "czechia czech prague"],
  ["🇭🇺", "ungarn ungarisch budapest", "hungary hungarian budapest"],
  ["🇭🇷", "kroatien kroatisch istrien dalmatien", "croatia croatian istria dalmatia"],
  ["🇸🇮", "slowenien slowenisch ljubljana", "slovenia slovenian ljubljana"],
  ["🇷🇸", "serbien serbisch belgrad", "serbia serbian belgrade"],
  ["🇷🇴", "rumänien rumänisch bukarest", "romania romanian bucharest"],
  ["🇧🇬", "bulgarien bulgarisch sofia", "bulgaria bulgarian sofia"],
  ["🇹🇷", "türkei türkisch istanbul antalya", "turkey turkish istanbul antalya"],
  ["🇬🇪", "georgien georgisch tiflis", "georgia georgian tbilisi"],
  ["🇲🇦", "marokko marokkanisch marrakesch", "morocco moroccan marrakesh"],
  ["🇪🇬", "ägypten ägyptisch kairo", "egypt egyptian cairo"],
  ["🇹🇳", "tunesien tunesisch", "tunisia tunisian"],
  ["🇿🇦", "südafrika kapstadt", "south africa cape town"],
  ["🇰🇪", "kenia kenianisch safari nairobi", "kenya kenyan safari nairobi"],
  ["🇹🇿", "tansania sansibar kilimandscharo", "tanzania zanzibar kilimanjaro"],
  ["🇺🇸", "usa amerika amerikanisch newyork kalifornien florida", "usa america american new york california florida"],
  ["🇨🇦", "kanada kanadisch toronto vancouver", "canada canadian toronto vancouver"],
  ["🇲🇽", "mexiko mexikanisch cancun", "mexico mexican cancun"],
  ["🇧🇷", "brasilien brasilianisch rio", "brazil brazilian rio"],
  ["🇦🇷", "argentinien argentinisch patagonien", "argentina argentinian patagonia"],
  ["🇨🇱", "chile chilenisch santiago", "chile chilean santiago"],
  ["🇵🇪", "peru peruanisch machupicchu", "peru peruvian machu picchu"],
  ["🇨🇴", "kolumbien kolumbianisch bogota", "colombia colombian bogota"],
  ["🇨🇺", "kuba kubanisch havanna", "cuba cuban havana"],
  ["🇯🇵", "japan japanisch tokio kyoto", "japan japanese tokyo kyoto"],
  ["🇨🇳", "china chinesisch peking shanghai", "china chinese beijing shanghai"],
  ["🇰🇷", "südkorea koreanisch seoul", "south korea korean seoul"],
  ["🇮🇳", "indien indisch delhi goa", "india indian delhi goa"],
  ["🇹🇭", "thailand thailändisch bangkok phuket", "thailand thai bangkok phuket"],
  ["🇻🇳", "vietnam vietnamesisch hanoi", "vietnam vietnamese hanoi"],
  ["🇮🇩", "indonesien bali jakarta", "indonesia bali jakarta"],
  ["🇸🇬", "singapur", "singapore"],
  ["🇵🇭", "philippinen manila", "philippines manila"],
  ["🇦🇪", "emirate dubai abudhabi", "emirates dubai abu dhabi"],
  ["🇮🇱", "israel israelisch jerusalem", "israel israeli jerusalem"],
  ["🇦🇺", "australien australisch sydney melbourne", "australia australian sydney melbourne"],
  ["🇳🇿", "neuseeland auckland", "new zealand auckland"],
  ["🇪🇺", "europa europäisch eu", "europe european eu"]
];

export const SYMBOLE = [
  ...ALLGEMEIN, ...REISE, ...HAUSHALT, ...EINKAUF,
  ...ESSEN, ...ARBEIT, ...LEBEN, ...LAENDER
];

/* Nur die Flaggen — beim Erkennen aus dem Titel haben sie Vorrang. */
const FLAGGEN = new Set(LAENDER.map(([z]) => z));

export const GRUPPEN = [
  ["Allgemein", ALLGEMEIN], ["Reise", REISE], ["Haushalt", HAUSHALT],
  ["Einkauf", EINKAUF], ["Essen", ESSEN], ["Arbeit", ARBEIT],
  ["Leben", LEBEN], ["Länder", LAENDER]
];

/* Umlaute und ß zusätzlich in der ausgeschriebenen Form, damit
   „Oesterreich“ und „Osterreich“ genauso gefunden werden wie
   „Österreich“ — auf fremden Tastaturen tippt man das so. */
function normal(text) {
  return String(text || "").toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

/* Suche: alle getippten Wörter müssen vorkommen, in einer der beiden
   Sprachen. So findet „flug koffer“ nichts Unsinniges, und ein
   einzelnes „car“ führt zum Auto. */
export function sucheSymbole(text) {
  const teile = normal(text).split(" ").filter(Boolean);
  if (!teile.length) return SYMBOLE;
  return SYMBOLE.filter(([zeichen, de, en]) => {
    const heu = normal(de) + " " + normal(en);
    return teile.every(t => heu.includes(t)) || zeichen === String(text).trim();
  });
}

/* Aus einem Titel ein Symbol raten.

   Zwei Regeln, damit es nicht danebengreift:

   1. Nur an Wortgrenzen. Ein Stichwort muss am Anfang eines Wortes im
      Titel stehen. Ohne das fände „eis“ sich in „Reise“ wieder und
      „Reise nach Rom“ bekäme ein Speiseeis.

   2. Das längste Stichwort gewinnt, Flaggen vor allem anderen. „Reise
      nach Australien“ trifft „reis“ (Flugzeug) und „australien“ — die
      Flagge ist die genauere Antwort.

   Gibt null zurück, wenn nichts sicher genug passt. Lieber kein Symbol
   als ein falsches: ändern kann man es immer noch selbst.            */
export function rateSymbol(titel) {
  const worte = normal(titel).split(" ").filter(Boolean);
  if (!worte.length) return null;

  let besterTreffer = null, besteNote = 0;
  for (const [zeichen, de, en] of SYMBOLE) {
    for (const stichwort of (normal(de) + " " + normal(en)).split(" ")) {
      if (stichwort.length < 3) continue;   // trifft sonst zufällig
      let note;
      if (worte.includes(stichwort)) {
        note = stichwort.length + 2;        // ganzes Wort wiegt schwerer
      } else if (stichwort.length >= 4 && worte.some(w => w.includes(stichwort))) {
        /* Im Deutschen steckt das Stichwort oft mitten im Wort:
           Wocheneinkauf, Putzplan, Päckliste. Erst ab vier Zeichen,
           sonst fände „eis“ sich in „Reise“ wieder. */
        note = stichwort.length;
      } else continue;
      note += FLAGGEN.has(zeichen) ? 100 : 0;
      if (note > besteNote) { besteNote = note; besterTreffer = zeichen; }
    }
  }
  return besterTreffer;
}
