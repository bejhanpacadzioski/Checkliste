/* Symbole für Checklisten und Vorlagen.

   Zwei Listen, mit verschiedenen Aufgaben:

   SYMBOLE sind die von Hand gepflegten — rund 280 Zeichen mit
   geprüften Stichwörtern. NUR sie entscheiden, welches Symbol beim
   Anlegen geraten wird. Das Raten muss vorhersagbar bleiben und wird
   geprüft; mit zweitausend Zeichen und maschinellen Stichwörtern wäre
   es Glückssache.

   ALLE (in symbole-daten.js, rund 1900 Zeichen samt sämtlicher
   Länderflaggen) steht in der Auswahl zur Verfügung. Die Datei wiegt
   186 KB und wird deshalb erst geladen, wenn jemand die Auswahl
   öffnet — siehe ladeAlleSymbole().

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
  ["🔥", "feuer wichtig dringend heizung waerme brand", "fire urgent hot important heating warmth"],
  ["⚡", "schnell energie strom blitz", "fast energy power lightning quick"],
  ["❤️", "herz liebe lieblings", "heart love favourite favorite"],
  ["🎯", "ziel vorhaben treffer", "goal target aim objective"],
  ["🏆", "erfolg pokal gewonnen", "success trophy won achievement"],
  ["🧩", "puzzle teile projekt", "puzzle pieces project"],
  ["🔁", "wiederholung regelmässig routine", "repeat recurring routine cycle"]
];

const REISE = [
["🚕", "taxi transfer fahrt", "taxi transfer ride"],
  ["🛻", "anhaenger transport gepaeck", "trailer transport cargo"],
  ["🚁", "helikopter rundflug", "helicopter flight"],
  ["🏟️", "stadion veranstaltung event", "stadium event venue"],
  ["🎡", "freizeitpark attraktion ausflug", "amusement park attraction outing"],
  ["🏛️", "museum kultur sehenswuerdigkeit", "museum culture sight"],
  ["🕌", "moschee tempel religion", "mosque temple religion"],
  ["🌋", "vulkan natur wanderung", "volcano nature hike"],
  ["🏜️", "wueste sahara trocken", "desert dry"],
  ["🏝️", "insel tropen palmen", "island tropics palms"],
  ["🐘", "safari tiere wildnis", "safari wildlife animals"],
  ["🐠", "tauchen schnorcheln riff", "diving snorkeling reef"],
  ["⛵", "segeln boot wassersport", "sailing boat watersports"],
  ["🛶", "kanu kajak paddeln", "canoe kayak paddling"],
  ["🧗", "kletter klettersteig bouldern sport via ferrata berg", "climbing bouldering sport via ferrata mountain"],
  ["🪂", "gleitschirm fallschirm abenteuer", "paragliding parachute adventure"],
  ["🗼", "stadt sightseeing turm", "city sightseeing tower"],
  ["🌅", "sonnenaufgang aussicht panorama", "sunrise view panorama"],
  ["✈️", "flug flugzeug fliegen reis urlaub ferien", "flight plane fly travel trip vacation holiday"],
  ["🧳", "koffer gepäck packen packliste päckliste reis heimkehr rueckreise", "suitcase luggage baggage packing travel homecoming"],
  ["🎒", "rucksack backpack wandern tour", "backpack rucksack hiking tour"],
  ["🗺️", "karte route planung reis", "map route planning travel"],
  ["🧭", "kompass orientierung richtung", "compass direction navigation"],
  ["📍", "standort ort ziel adresse", "location place destination address"],
  ["🌍", "welt europa afrika global reis", "world europe africa global travel"],
  ["🌏", "welt asien pazifik global", "world asia pacific global"],
  ["🏨", "hotel unterkunft uebernacht pension", "hotel accommodation stay lodging"],
  ["🏕️", "camping zelt campen natur lagerfeuer pfadi jugend schlafsack isomatte gaskocher biwak outdoor", "camping tent outdoors campfire scouts youth sleeping bag mat stove"],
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
  ["🔌", "strom steckdose elektro kabel adapter stecker", "power socket electric cable adapter plug"],
  ["💧", "wasser leitung sanitaer", "water plumbing"],
  ["🪟", "fenster putzen glas", "window glass"],
  ["🚪", "tuer eingang schloss", "door entrance lock"],
  ["🧯", "sicherheit feuerloescher notfall", "safety extinguisher emergency"],
  ["🛁", "bad badezimmer dusche", "bathroom shower bath"],
  ["🪑", "stuhl tisch moebel aufbau", "chair table furniture assembly"],
  ["🖼️", "bild rahmen aufhaengen deko", "picture frame hanging decor"],
  ["🧸", "spielzeug kinderzimmer", "toys nursery kids room"],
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
["🧴", "pflege shampoo lotion drogerie", "care shampoo lotion toiletries"],
  ["🧻", "papier haushaltspapier vorrat", "paper towels supplies"],
  ["🔋", "batterie akku laden", "battery charge power"],
  ["📎", "buero material schreibwaren", "office supplies stationery"],
  ["👜", "tasche handtasche accessoire", "bag handbag accessory"],
  ["🕶️", "sonnenbrille brille", "sunglasses glasses"],
  ["⌚", "uhr armbanduhr", "watch wristwatch"],
  ["💎", "schmuck ring wertsachen", "jewellery jewelry ring valuables"],
  ["🛒", "einkauf supermarkt migros coop laden", "shopping groceries supermarket store"],
  ["🧾", "rechnung beleg quittung dokument", "receipt invoice bill document"],
  ["💰", "geld finanzen budget sparen", "money finance budget saving"],
  ["💳", "karte zahlung kreditkarte", "card payment credit"],
  ["🏷️", "preis angebot rabatt", "price offer discount sale"],
  ["🎁", "geschenk present überraschung", "gift present surprise"],
  ["👕", "kleidung hemd shirt tshirt pullover anziehen mode", "clothes shirt clothing fashion"],
  ["👟", "schuhe sneaker turnschuhe", "shoes sneakers trainers"],
  ["💄", "kosmetik schminke drogerie", "cosmetics makeup beauty"],
  ["🪥", "zahnbürste hygiene bad", "toothbrush hygiene bathroom"]
];

const ESSEN = [
["🥐", "gipfeli croissant fruehstueck baeckerei", "croissant breakfast pastry"],
  ["🧈", "butter margarine", "butter margarine"],
  ["🥚", "ei eier", "egg eggs"],
  ["🍚", "reis beilage", "rice side"],
  ["🍝", "pasta spaghetti italienisch", "pasta spaghetti"],
  ["🫕", "fondue raclette kaese schweiz", "fondue raclette cheese swiss"],
  ["🍲", "suppe eintopf warm", "soup stew warm"],
  ["🥨", "snack brezel knabberei", "snack pretzel nibbles"],
  ["🍪", "keks guetzli backen", "cookie biscuit baking"],
  ["🧊", "eis kuehlen tiefkuehl gefrier", "ice cooling frozen freezer"],
  ["🍯", "honig konfituere aufstrich", "honey jam spread"],
  ["🌶️", "gewuerz scharf wuerzen", "spice hot seasoning"],
  ["🧂", "salz gewuerze vorrat", "salt seasoning pantry"],
  ["🥛", "milch getraenk molkerei rahm joghurt", "milk drink dairy cream yoghurt"],
  ["🍵", "tee aufguss", "tea brew"],
  ["🧃", "saft getraenk kinder", "juice drink kids"],
  ["🥕", "rueebli karotte gemuese", "carrot vegetables"],
  ["🍌", "banane obst", "banana fruit"],
  ["🍇", "trauben obst beeren", "grapes fruit berries"],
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
["🖨️", "drucken drucker papier", "print printer paper"],
  ["🗃️", "archiv ablage ordnung", "archive filing order"],
  ["✍️", "notiz handschrift protokoll", "note handwriting minutes"],
  ["📠", "versand post brief", "post mail letter dispatch"],
  ["🏦", "bank konto ueberweisung", "bank account transfer"],
  ["🧮", "steuer steuern buchhaltung rechnen", "tax accounting calculation"],
  ["⚖️", "recht vertrag anwalt behoerde", "law contract lawyer authority"],
  ["🛡️", "versicherung schutz police", "insurance protection policy"],
  ["🔨", "projekt bau aufgabe", "project build task"],
  ["🚀", "start launch neu projekt", "launch start new project"],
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
["🎤", "karaoke auftritt buehne", "karaoke performance stage"],
  ["🎭", "theater kultur auffuehrung", "theatre culture show"],
  ["🖌️", "basteln malen hobby", "crafting painting hobby"],
  ["🧶", "stricken handarbeit wolle", "knitting crafts wool"],
  ["♟️", "brettspiel schach spielabend", "boardgame chess game night"],
  ["🎲", "spiel wuerfel zufall", "game dice"],
  ["⛪", "kirche taufe firmung", "church baptism confirmation"],
  ["🕯️", "kerze andacht trauer", "candle memorial mourning"],
  ["🌸", "fruehling blumen garten", "spring flowers garden"],
  ["🍂", "herbst laub jahreszeit", "autumn fall leaves season"],
  ["☂️", "regenschirm wetter schutz", "umbrella weather"],
  ["👔", "anzug krawatte formell festlich", "suit tie formal smart"],
  ["🩱", "badesachen schwimmzeug bikini", "swimwear swimsuit"],
  ["🧢", "kappe muetze kopfbedeckung", "cap hat headwear"],
  ["🧤", "handschuhe winter warm", "gloves winter warm"],
  ["🧦", "socken waesche", "socks laundry"],
  ["🪒", "rasierer koerperpflege", "razor grooming"],
  ["🩹", "pflaster erste hilfe apotheke", "plaster first aid bandage"],
  ["👓", "brille sehhilfe", "glasses eyewear"],
  ["🎧", "kopfhoerer musik unterwegs", "headphones music"],
  ["🔦", "taschenlampe stirnlampe licht notfall", "torch flashlight headlamp emergency"],
  ["🪫", "powerbank akku unterwegs", "powerbank battery"],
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
export function sucheSymbole(text, liste = SYMBOLE) {
  const teile = normal(text).split(" ").filter(Boolean);
  if (!teile.length) return liste;
  const roh = String(text).trim();

  /* Bewerten statt nur filtern. Bei knapp zweitausend Zeichen ist die
     Reihenfolge wichtiger als die Menge: „reisen“ trifft auch „Reis“,
     weil die gepflegten Stichwörter Stämme sind — der Globus soll aber
     vor dem Reiskorn stehen. */
  const bewertet = [];
  for (let i = 0; i < liste.length; i++) {
    const eintrag = liste[i];
    const [zeichen, de, en] = eintrag;
    if (zeichen === roh) { bewertet.push([eintrag, 1e6, i]); continue; }

    const heu = normal(de) + " " + normal(en);
    const stichworte = heu.split(" ");
    let note = 0, alle = true;
    for (const t of teile) {
      let beste = 0;
      for (const k of stichworte) {
        if (k === t) beste = Math.max(beste, 100);
        else if (k.startsWith(t)) beste = Math.max(beste, 50);
        /* Die Vollform auf den Stamm zurückführen: „putzen“ soll „putz“
           finden. Höchstens drei Zeichen Abstand, denn deutsche
           Endungen sind kurz (-en, -te, -ende). Ohne diese Grenze fände
           „gibtsnicht“ das Stichwort „gibt“ aus „gibt Fläschchen“. */
        else if (k.length >= 4 && t.startsWith(k) && t.length <= k.length + 3)
          beste = Math.max(beste, 20);
      }
      /* Zuletzt irgendwo im Text — das fängt Zusammensetzungen wie
         „Fensterputzen“, wiegt aber am wenigsten. */
      if (!beste && heu.includes(t)) beste = 5;
      if (!beste) { alle = false; break; }
      note += beste;
    }
    if (alle) bewertet.push([eintrag, note, i]);
  }

  // Gleiche Note: die Reihenfolge der Liste, also Gepflegte zuerst
  bewertet.sort((a, b) => b[1] - a[1] || a[2] - b[2]);
  return bewertet.map(([eintrag]) => eintrag);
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
/* Stichwörter, die zwar treffen, aber nichts aussagen. Fast jede
   Checkliste heisst irgendwie „Liste“, „Plan“ oder „Wochenende“ —
   trifft der Titel nur darauf, soll der Inhalt entscheiden dürfen. */
const NICHTSSAGEND = new Set([
  "liste", "list", "checkliste", "checklist", "zettel", "note", "notiz",
  "plan", "planung", "planning", "aufgabe", "aufgaben", "task", "tasks",
  "woche", "wochen", "week", "weekly", "tag", "day", "daily", "termin",
  "kalender", "calendar", "sachen", "dinge", "things", "stuff", "neu", "new"
]);

/* Wofür eine Gruppe steht, wenn ihre Einträge sich auf kein einzelnes
   Zeichen einigen. Nicht jede Gruppe hat eines: „Allgemein“, „Leben“
   und „Länder“ sind zu gemischt, als dass ein Zeichen sie träfe. */
const LEITSYMBOL = {
  "Reise": "🧳", "Haushalt": "🏠", "Einkauf": "🛒", "Essen": "🛒", "Arbeit": "💼"
};
const GRUPPE_VON = new Map(
  GRUPPEN.flatMap(([name, liste]) => liste.map(([zeichen]) => [zeichen, name]))
);

/* Welches Symbol passt am besten zu einem Text? Zurück kommen das
   Zeichen, die Note und das Stichwort, das den Ausschlag gab — das
   Stichwort braucht, wer wissen will, ob der Treffer etwas aussagt. */
function bewerte(text, mitFlaggen = true) {
  const worte = normal(text).split(" ").filter(Boolean);
  if (!worte.length) return [null, 0, ""];

  let treffer = null, note = 0, wort = "";
  for (const [zeichen, de, en] of SYMBOLE) {
    for (const stichwort of (normal(de) + " " + normal(en)).split(" ")) {
      if (stichwort.length < 3) continue;   // trifft sonst zufällig
      let n;
      if (worte.includes(stichwort)) {
        n = stichwort.length + 2;           // ganzes Wort wiegt schwerer
      } else if (stichwort.length >= 4 && worte.some(w => w.includes(stichwort))) {
        /* Im Deutschen steckt das Stichwort oft mitten im Wort:
           Wocheneinkauf, Putzplan, Päckliste. Erst ab vier Zeichen,
           sonst fände „eis“ sich in „Reise“ wieder. */
        n = stichwort.length;
      } else continue;
      if (mitFlaggen && FLAGGEN.has(zeichen)) n += 100;
      if (n > note) { note = n; treffer = zeichen; wort = stichwort; }
    }
  }
  return [treffer, note, wort];
}

export function rateSymbol(titel) {
  return bewerte(titel)[0];
}

/* Dasselbe, aber der Inhalt darf mitreden.

   Der Titel hat Vorrang, solange er etwas aussagt: wer „Reise nach
   Australien“ schreibt, meint Australien, auch wenn in der Liste
   dreimal Kleidung steht. Heisst die Checkliste dagegen nur „Liste“
   oder „Wochenende“, stimmen die Einträge ab — „Zelt, Schlafsack,
   Gaskocher“ weiss mehr als „Wochenende“.

   Im Inhalt zählen Flaggen nicht besonders. Eine Flagge ist eine
   Aussage über die ganze Liste, und die trifft der Titel, nicht ein
   einzelner Eintrag: sonst machte ein „Adapter Italien“ aus einer
   Packliste eine Italienreise.

   Eine einzelne Stimme entscheidet nur bei sehr kurzen Listen. Sonst
   bestimmte ein Wort unter dreissig das Symbol der ganzen Checkliste. */
export function rateSymbolAusInhalt(titel, zeilen = []) {
  const [ausTitel, , stichwort] = bewerte(titel);
  if (ausTitel && !NICHTSSAGEND.has(stichwort)) return ausTitel;

  const stimmen = new Map();
  for (const zeile of zeilen) {
    const [zeichen] = bewerte(zeile, false);
    if (zeichen) stimmen.set(zeichen, (stimmen.get(zeichen) || 0) + 1);
  }

  const noetig = zeilen.length > 2 ? 2 : 1;
  let sieger = null, meiste = 0;
  for (const [zeichen, n] of stimmen) if (n > meiste) { meiste = n; sieger = zeichen; }
  if (meiste >= noetig) return sieger;

  /* Zweite Stufe: die Einträge treffen verschiedene Zeichen, aber
     vielleicht dieselbe Gruppe. „Milch, Brot, Butter, Eier“ trifft vier
     verschiedene Symbole — und ist eindeutig ein Einkauf. */
  const nachGruppe = new Map();
  for (const [zeichen, n] of stimmen) {
    const g = GRUPPE_VON.get(zeichen);
    if (LEITSYMBOL[g]) nachGruppe.set(g, (nachGruppe.get(g) || 0) + n);
  }
  let gruppe = null, gMeiste = 0;
  for (const [g, n] of nachGruppe) if (n > gMeiste) { gMeiste = n; gruppe = g; }
  if (gMeiste >= noetig) return LEITSYMBOL[gruppe];

  // Der Inhalt war sich nicht einig — dann lieber doch der Titel.
  return ausTitel;
}

/* ── Die vollständige Auswahl ──────────────────────────────────────────

   Erst bei Bedarf geladen. Die gepflegten Stichwörter werden dabei an
   die maschinellen angehängt: sonst fände „Migros“, „Päckliste“ oder
   „Gipfeli“ nichts mehr — diese Wörter stehen in keiner Unicode-Tabelle.

   Innerhalb jeder Gruppe stehen die gepflegten Zeichen vorn. Wer die
   Flaggen öffnet, sieht zuerst die Schweiz, Deutschland, Österreich —
   und danach die übrigen 213 in der Reihenfolge von Unicode. */
let geladen = null;

export async function ladeAlleSymbole() {
  if (geladen) return geladen;

  const {ALLE, GRUPPENNAMEN} = await import("./symbole-daten.js");
  const gepflegt = new Map(SYMBOLE.map(([z, de, en]) => [z, de + " " + en]));
  const rang = new Map(SYMBOLE.map(([z], i) => [z, i]));

  const liste = ALLE.map(([z, de, en, g]) => {
    const extra = gepflegt.get(z);
    return [z, extra ? de + " " + extra : de, en, g];
  });

  const nachGruppe = new Map();
  for (const eintrag of liste) {
    const name = GRUPPENNAMEN[eintrag[3]];
    if (!name) continue;
    if (!nachGruppe.has(name)) nachGruppe.set(name, []);
    nachGruppe.get(name).push(eintrag);
  }
  for (const eintraege of nachGruppe.values()) {
    eintraege.sort((a, b) => {
      const ra = rang.has(a[0]) ? rang.get(a[0]) : Infinity;
      const rb = rang.has(b[0]) ? rang.get(b[0]) : Infinity;
      return ra - rb;   // stabil: Ungepflegte behalten die Unicode-Folge
    });
  }

  geladen = {liste, gruppen: [...nachGruppe.entries()]};
  return geladen;
}
