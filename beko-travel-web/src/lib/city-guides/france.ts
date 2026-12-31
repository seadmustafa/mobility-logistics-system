import type { CityGuide } from "./types";

// Annemasse → Roanne: the France line (Genève is in Switzerland).
export const FRANCE: CityGuide[] = [
  {
    code: "ANM",
    slug: "annemasse",
    text: {
      sq: {
        intro:
          "Annemasse është qytet francez ngjitur me Gjenevën, në Savoja të Epërme. Më i lirë se Zvicra, i lidhur mirë me trena dhe me malin Salève përballë.",
        morning:
          "Merr teleferikun e Salève-s, nga stacioni pranë kufirit: në pak minuta je mbi 1100 metra, me pamje mbi Gjenevën, liqenin dhe, kur është kthjellët, Mont Blanc-un.",
        noon: "Drekë savojarde në qendër të Annemasse-s, rreth sheshit të Bashkisë: «tartiflette» ose një pjatë me djathë reblochon.",
        afternoon:
          "Me trenin Léman Express je në qendër të Gjenevës në rreth 20 minuta. Ose shko te fshati mesjetar Yvoire, buzë liqenit, rreth 25 km larg.",
        evening:
          "Kthehu për darkë në Annemasse, ku çmimet janë më të ulëta se në Gjenevë, me një «fondue savoyarde» në muajt e ftohtë.",
        taste:
          "«Tartiflette», «fondue», raklet, djathërat reblochon dhe tomme de Savoie, verëra të bardha savojarde.",
        tip: "Annemasse është zgjedhje e mirë për të fjetur kur viziton Gjenevën: hotelet kushtojnë më pak dhe paguhet në euro.",
      },
      en: {
        intro:
          "Annemasse is a French town right next to Geneva, in Haute-Savoie. Cheaper than Switzerland, well connected by train and facing Mont Salève.",
        morning:
          "Ride the Salève cable car from its station by the border: in a few minutes you are above 1,100 metres, looking over Geneva, the lake and, on clear days, Mont Blanc.",
        noon: "Savoyard lunch in central Annemasse, around the town hall square: «tartiflette» or a dish with reblochon cheese.",
        afternoon:
          "The Léman Express train takes you to central Geneva in about 20 minutes. Or visit the medieval lakeside village of Yvoire, about 25 km away.",
        evening:
          "Come back for dinner in Annemasse, where prices are lower than in Geneva, with a «fondue savoyarde» in the cold months.",
        taste:
          "«Tartiflette», fondue, raclette, reblochon and tomme de Savoie cheeses, and Savoie white wines.",
        tip: "Annemasse is a good place to sleep when visiting Geneva: hotels cost less and you pay in euros.",
      },
      it: {
        intro:
          "Annemasse è una cittadina francese attaccata a Ginevra, nell'Alta Savoia. Più economica della Svizzera, ben collegata in treno e di fronte al monte Salève.",
        morning:
          "Prendi la funivia del Salève, con la stazione vicino al confine: in pochi minuti sei oltre i 1.100 metri, con vista su Ginevra, sul lago e, nelle giornate limpide, sul Monte Bianco.",
        noon: "Pranzo savoiardo nel centro di Annemasse, attorno alla piazza del municipio: tartiflette o un piatto con il reblochon.",
        afternoon:
          "Con il treno Léman Express sei nel centro di Ginevra in circa 20 minuti. Oppure vai a Yvoire, borgo medievale sul lago, a circa 25 km.",
        evening:
          "Torna a cena ad Annemasse, dove i prezzi sono più bassi che a Ginevra, con una fonduta savoiarda nei mesi freddi.",
        taste:
          "Tartiflette, fonduta, raclette, reblochon e tomme de Savoie, vini bianchi della Savoia.",
        tip: "Annemasse è una buona scelta per dormire quando visiti Ginevra: gli hotel costano meno e si paga in euro.",
      },
      de: {
        intro:
          "Annemasse ist eine französische Stadt direkt neben Genf, in Hochsavoyen. Günstiger als die Schweiz, gut mit der Bahn erreichbar und mit dem Salève vor der Tür.",
        morning:
          "Fahr mit der Seilbahn auf den Salève, die Talstation liegt an der Grenze: In wenigen Minuten bist du über 1.100 Meter hoch, mit Blick auf Genf, den See und bei klarem Wetter den Mont Blanc.",
        noon: "Savoyardisches Mittagessen im Zentrum von Annemasse rund um den Rathausplatz: «Tartiflette» oder ein Gericht mit Reblochon.",
        afternoon:
          "Mit dem Léman Express bist du in etwa 20 Minuten im Zentrum von Genf. Oder besuche Yvoire, ein mittelalterliches Dorf am See, etwa 25 km entfernt.",
        evening:
          "Zurück zum Abendessen nach Annemasse, wo die Preise niedriger sind als in Genf, in der kalten Jahreszeit mit einem «Fondue savoyarde».",
        taste:
          "«Tartiflette», Fondue, Raclette, Reblochon und Tomme de Savoie, dazu Weißweine aus Savoyen.",
        tip: "Annemasse ist ein guter Übernachtungsort für Genf-Besuche: Die Hotels sind günstiger, und du zahlst in Euro.",
      },
    },
  },
  {
    code: "GNV",
    slug: "geneve",
    text: {
      sq: {
        intro:
          "Gjeneva është qyteti ndërkombëtar i Zvicrës: liqeni, Jet d'Eau, qyteti i vjetër mbi kodër dhe selia evropiane e Kombeve të Bashkuara.",
        morning:
          "Fillo në qytetin e vjetër me Katedralen e Shën Pjetrit: ngjitu në kulla për pamjen mbi liqen. Pastaj zbrit në Parc des Bastions, te Muri i Reformacionit.",
        noon: "Shko buzë liqenit te Jet d'Eau, shatërvani 140 metra i lartë, dhe Ora me Lule në Jardin Anglais. Drekë me fileto peshku të liqenit.",
        afternoon:
          "Viziton Palais des Nations dhe karrigen gjigante me një këmbë të thyer përballë tij, ose CERN Science Gateway, qendra shkencore falas e CERN-it.",
        evening:
          "Shëtitje në Carouge, lagjja me atmosferë mesdhetare, ose në Bains des Pâquis buzë liqenit. Darkë me «fondue moitié-moitié».",
        taste:
          "«Fondue moitié-moitié», fileto peshku «perche», sallam «longeole» dhe çokollatë zvicerane.",
        tip: "Gjeneva është në Zvicër: merr me vete pasaportën ose letërnjoftimin, kontrollo roaming-un dhe ki parasysh frangën zvicerane. Kush fle në hotel merr kartë falas për transportin publik.",
      },
      en: {
        intro:
          "Geneva is Switzerland's international city: the lake, the Jet d'Eau, the old town on its hill and the European seat of the United Nations.",
        morning:
          "Start in the old town at St Pierre Cathedral: climb the towers for the view over the lake. Then walk down to the Parc des Bastions and the Reformation Wall.",
        noon: "Head to the lakeside for the Jet d'Eau, a 140-metre fountain, and the Flower Clock in the Jardin Anglais. Lunch on lake perch fillets.",
        afternoon:
          "Visit the Palais des Nations and the giant Broken Chair in front of it, or the CERN Science Gateway, CERN's free science centre.",
        evening:
          "Stroll through Carouge, the district with a Mediterranean feel, or the Bains des Pâquis on the lake. Dinner with a «fondue moitié-moitié».",
        taste: "«Fondue moitié-moitié», perch fillets, «longeole» sausage and Swiss chocolate.",
        tip: "Geneva is in Switzerland: bring your passport or ID card, check your mobile roaming and plan for Swiss francs. Hotel guests get a free public transport card.",
      },
      it: {
        intro:
          "Ginevra è la città internazionale della Svizzera: il lago, il Jet d'Eau, la città vecchia sulla collina e la sede europea delle Nazioni Unite.",
        morning:
          "Comincia dalla città vecchia con la Cattedrale di San Pietro: sali sulle torri per la vista sul lago. Poi scendi al Parc des Bastions e al Muro dei Riformatori.",
        noon: "Vai sul lungolago per il Jet d'Eau, la fontana alta 140 metri, e l'Orologio Fiorito del Jardin Anglais. Pranzo con i filetti di pesce persico.",
        afternoon:
          "Visita il Palazzo delle Nazioni e la grande sedia con la gamba spezzata davanti, oppure il CERN Science Gateway, il centro scientifico gratuito del CERN.",
        evening:
          "Passeggiata a Carouge, il quartiere dall'aria mediterranea, o ai Bains des Pâquis sul lago. Cena con la fondue moitié-moitié.",
        taste:
          "Fondue moitié-moitié, filetti di persico, salsiccia longeole e cioccolato svizzero.",
        tip: "Ginevra è in Svizzera: porta passaporto o carta d'identità, controlla il roaming e considera il franco svizzero. Chi dorme in hotel riceve gratis la carta dei trasporti.",
      },
      de: {
        intro:
          "Genf ist die internationale Stadt der Schweiz: der See, der Jet d'Eau, die Altstadt auf dem Hügel und der europäische Sitz der Vereinten Nationen.",
        morning:
          "Beginne in der Altstadt an der Kathedrale St. Peter: Auf den Türmen liegt dir der See zu Füßen. Dann hinunter zum Parc des Bastions und zur Reformationsmauer.",
        noon: "Am Seeufer der Jet d'Eau, eine 140 Meter hohe Fontäne, und die Blumenuhr im Jardin Anglais. Mittags Barschfilets aus dem See.",
        afternoon:
          "Besuche den Palais des Nations und den riesigen Stuhl mit dem gebrochenen Bein davor, oder das CERN Science Gateway, das kostenlose Wissenschaftszentrum des CERN.",
        evening:
          "Bummel durch Carouge, das Viertel mit mediterranem Flair, oder zu den Bains des Pâquis am See. Abendessen mit «Fondue moitié-moitié».",
        taste: "«Fondue moitié-moitié», Barschfilets, «Longeole»-Wurst und Schweizer Schokolade.",
        tip: "Genf liegt in der Schweiz: Pass oder Ausweis mitnehmen, Roaming prüfen und an Schweizer Franken denken. Hotelgäste erhalten eine kostenlose Karte für den Nahverkehr.",
      },
    },
  },
  {
    code: "BOU",
    slug: "bourg-en-bresse",
    text: {
      sq: {
        intro:
          "Bourg-en-Bresse është një qytet i vogël francez, i njohur për Manastirin Mbretëror të Brout dhe për pulën e Bresse-s, ndoshta më e famshmja në Francë.",
        morning:
          "Viziton Manastirin Mbretëror të Brout, kryevepër e gotikut të vonë, e ndërtuar nga Margarita e Austrisë, me varret e saj prej mermeri dhe një çati me pllaka shumëngjyrëshe.",
        noon: "Drekë me «poulet de Bresse à la crème», pulë e Bresse-s me salcë kremi, specialiteti i zonës.",
        afternoon:
          "Shëtit në qendrën e vjetër me shtëpitë me trarë druri dhe Kishën e Notre-Dame. Të mërkurën dhe të shtunën në mëngjes ka treg.",
        evening:
          "Aperitiv në sheshet e qendrës me një verë nga Bugey-i aty pranë, dhe darkë në një bistro.",
        taste:
          "Pula e Bresse-s, krem dhe gjalpë Bresse, «galette bressane» dhe verëra të Bugey-it.",
        tip: "Parku i Zogjve në Villars-les-Dombes, rreth 30 km larg, është ideal për familjet. Brou është rreth 20 minuta më këmbë nga qendra.",
      },
      en: {
        intro:
          "Bourg-en-Bresse is a small French town known for the Royal Monastery of Brou and for Bresse chicken, perhaps the most famous in France.",
        morning:
          "Visit the Royal Monastery of Brou, a masterpiece of late Gothic built by Margaret of Austria, with her marble tomb and a roof of glazed coloured tiles.",
        noon: "Lunch on «poulet de Bresse à la crème», Bresse chicken in cream sauce, the local speciality.",
        afternoon:
          "Stroll the old centre with its half-timbered houses and the church of Notre-Dame. There is a market on Wednesday and Saturday mornings.",
        evening:
          "Aperitivo on a square in the centre with a wine from the nearby Bugey, then dinner in a bistro.",
        taste: "Bresse chicken, Bresse cream and butter, «galette bressane» and Bugey wines.",
        tip: "The Bird Park at Villars-les-Dombes, about 30 km away, is great for families. Brou is about a 20-minute walk from the centre.",
      },
      it: {
        intro:
          "Bourg-en-Bresse è una piccola città francese nota per il Monastero Reale di Brou e per il pollo di Bresse, forse il più famoso di Francia.",
        morning:
          "Visita il Monastero Reale di Brou, capolavoro del gotico flamboyant voluto da Margherita d'Austria, con la sua tomba di marmo e un tetto di tegole smaltate colorate.",
        noon: "Pranzo con il poulet de Bresse à la crème, il pollo di Bresse alla panna, specialità della zona.",
        afternoon:
          "Passeggia nel centro antico con le case a graticcio e la chiesa di Notre-Dame. Il mercoledì e il sabato mattina c'è il mercato.",
        evening:
          "Aperitivo in una piazza del centro con un vino del vicino Bugey, poi cena in un bistrot.",
        taste: "Pollo di Bresse, panna e burro di Bresse, galette bressane e vini del Bugey.",
        tip: "Il Parco degli Uccelli di Villars-les-Dombes, a circa 30 km, è perfetto per le famiglie. Brou è a circa 20 minuti a piedi dal centro.",
      },
      de: {
        intro:
          "Bourg-en-Bresse ist eine kleine französische Stadt, bekannt für das Königliche Kloster Brou und das Bresse-Huhn, vielleicht das berühmteste Frankreichs.",
        morning:
          "Besuche das Königliche Kloster Brou, ein Meisterwerk der Spätgotik, erbaut von Margarete von Österreich, mit ihrem Marmorgrab und einem Dach aus bunt glasierten Ziegeln.",
        noon: "Mittagessen mit «Poulet de Bresse à la crème», Bresse-Huhn in Sahnesoße, der Spezialität der Gegend.",
        afternoon:
          "Spaziere durch die Altstadt mit Fachwerkhäusern und der Kirche Notre-Dame. Mittwoch- und Samstagvormittag ist Markt.",
        evening:
          "Aperitif auf einem Platz im Zentrum mit einem Wein aus dem nahen Bugey, danach Abendessen im Bistro.",
        taste:
          "Bresse-Huhn, Sahne und Butter aus der Bresse, «Galette bressane» und Weine aus dem Bugey.",
        tip: "Der Vogelpark in Villars-les-Dombes, etwa 30 km entfernt, ist ideal für Familien. Brou liegt etwa 20 Gehminuten vom Zentrum.",
      },
    },
  },
  {
    code: "LYO",
    slug: "lyon",
    text: {
      sq: {
        intro:
          "Lioni është kryeqyteti gastronomik i Francës, ndërtuar ku takohen lumenjtë Rona dhe Sona. Qytet romak, mesjetar dhe modern, krejt në UNESCO.",
        morning:
          "Ngjitu me funikular në Fourvière, te bazilika e bardhë dhe teatrot romake. Pastaj zbrit në Vieux Lyon dhe kërko «traboules», kalimet e fshehta mes oborreve.",
        noon: "Drekë në një «bouchon lyonnais», restorant tradicional me pjata të forta dhe shtëpiake, ose në tregun e mbuluar Halles de Lyon Paul Bocuse.",
        afternoon:
          "Shëtit në Presqu'île: Place Bellecour, Place des Terreaux dhe Muzeu i Arteve të Bukura. Pastaj ngjitu në Croix-Rousse, lagjja e vjetër e endësve të mëndafshit.",
        evening:
          "Perëndimi buzë lumit Sona dhe aperitiv në bregun e Ronës. Në dhjetor, rreth datës 8, Festa e Dritave ndriçon gjithë qytetin.",
        taste:
          "«Quenelle» me salcë karavidhesh, «saucisson brioché», «cervelle de canut» (djathë i freskët me barishte) dhe torta me praline rozë.",
        tip: "Lyon City Card përfshin transportin, funikularët dhe shumicën e muzeve. Në «bouchon» rezervo për darkë, sidomos në fundjavë.",
      },
      en: {
        intro:
          "Lyon is the gastronomic capital of France, built where the Rhône and the Saône meet. Roman, medieval and modern, its historic centre is a UNESCO site.",
        morning:
          "Take the funicular up to Fourvière for the white basilica and the Roman theatres. Then go down to Vieux Lyon and look for the «traboules», secret passages between courtyards.",
        noon: "Lunch in a «bouchon lyonnais», a traditional restaurant with hearty home-style dishes, or at the covered market, Les Halles de Lyon Paul Bocuse.",
        afternoon:
          "Stroll the Presqu'île: Place Bellecour, Place des Terreaux and the Museum of Fine Arts. Then climb to the Croix-Rousse, the old silk weavers' district.",
        evening:
          "Sunset by the Saône and aperitivo on the banks of the Rhône. In December, around the 8th, the Festival of Lights illuminates the whole city.",
        taste:
          "«Quenelle» with crayfish sauce, «saucisson brioché», «cervelle de canut» (fresh cheese with herbs) and pink praline tart.",
        tip: "The Lyon City Card includes transport, the funiculars and most museums. Book bouchons for dinner, especially at weekends.",
      },
      it: {
        intro:
          "Lione è la capitale gastronomica della Francia, costruita dove si incontrano il Rodano e la Saona. Romana, medievale e moderna, con il centro storico patrimonio UNESCO.",
        morning:
          "Sali in funicolare a Fourvière, alla basilica bianca e ai teatri romani. Poi scendi a Vieux Lyon e cerca le «traboules», i passaggi segreti tra i cortili.",
        noon: "Pranzo in un «bouchon lyonnais», trattoria tipica con piatti sostanziosi, oppure al mercato coperto Les Halles de Lyon Paul Bocuse.",
        afternoon:
          "Passeggia nella Presqu'île: Place Bellecour, Place des Terreaux e il Museo delle Belle Arti. Poi sali alla Croix-Rousse, l'antico quartiere dei tessitori di seta.",
        evening:
          "Tramonto sulla Saona e aperitivo sulle rive del Rodano. A dicembre, intorno all'8, la Festa delle Luci illumina tutta la città.",
        taste:
          "Quenelle con salsa di gamberi di fiume, saucisson brioché, cervelle de canut e torta alle pralines rosa.",
        tip: "La Lyon City Card include trasporti, funicolari e gran parte dei musei. Nei bouchons prenota la cena, soprattutto nel fine settimana.",
      },
      de: {
        intro:
          "Lyon ist die Hauptstadt der französischen Küche, erbaut am Zusammenfluss von Rhône und Saône. Römisch, mittelalterlich und modern, mit einer Altstadt im UNESCO-Welterbe.",
        morning:
          "Mit der Standseilbahn hinauf nach Fourvière zur weißen Basilika und zu den römischen Theatern. Dann hinunter nach Vieux Lyon und die «Traboules» suchen, geheime Durchgänge zwischen den Höfen.",
        noon: "Mittagessen in einem «Bouchon lyonnais», einem traditionellen Lokal mit deftiger Hausmannskost, oder in der Markthalle Les Halles de Lyon Paul Bocuse.",
        afternoon:
          "Bummel über die Presqu'île: Place Bellecour, Place des Terreaux und das Museum der Schönen Künste. Dann hinauf zur Croix-Rousse, dem alten Viertel der Seidenweber.",
        evening:
          "Sonnenuntergang an der Saône und Aperitif am Ufer der Rhône. Im Dezember, um den 8., taucht das Lichterfest die ganze Stadt in Licht.",
        taste:
          "«Quenelle» mit Flusskrebssoße, «Saucisson brioché», «Cervelle de canut» (Frischkäse mit Kräutern) und Tarte mit rosa Pralinen.",
        tip: "Die Lyon City Card umfasst Nahverkehr, Standseilbahnen und die meisten Museen. Im Bouchon abends reservieren, vor allem am Wochenende.",
      },
    },
  },
  {
    code: "STE",
    slug: "saint-etienne",
    text: {
      sq: {
        intro:
          "Saint-Étienne është ish-qytet minierash që u bë «qytet i dizajnit» i UNESCO-s. I sinqertë, me çmime të arsyeshme dhe me shumë për të zbuluar.",
        morning:
          "Viziton Cité du Design në ish-fabrikën e armëve, pastaj Muzeun e Minierës, Puits Couriot, ku zbret në galeritë e një miniere të vërtetë.",
        noon: "Drekë në qendër, rreth Place Jean-Jaurès me kioskën e muzikës, me një «râpée», petull patateje, specialitet vendas.",
        afternoon:
          "Muzeu i Artit Modern dhe Bashkëkohor (MAMC+) ka një nga koleksionet më të mëdha në Francë. Arkitektura e Le Corbusier në Firminy, rreth 12 km larg, është pjesë e UNESCO-s.",
        evening:
          "Nëse luan ekipi AS Saint-Étienne, «të gjelbrit», atmosfera në stadiumin Geoffroy-Guichard është legjendare. Përndryshe, darkë në një bistro të qendrës.",
        taste:
          "«Râpée», «bugnes» (petulla të ëmbla) dhe çokollata Weiss, prodhim i qytetit që nga 1882.",
        tip: "Qyteti ka tramvaj që lidh stacionin me qendrën dhe muzetë. Lioni është rreth 1 orë me tren, nëse do të kombinosh dy qytetet.",
      },
      en: {
        intro:
          "Saint-Étienne is a former mining town that became a UNESCO «City of Design». Down to earth, affordable and full of things to discover.",
        morning:
          "Visit the Cité du Design in the former arms factory, then the Mining Museum at Puits Couriot, where you go down into the galleries of a real mine.",
        noon: "Lunch in the centre, around Place Jean-Jaurès and its bandstand, with a «râpée», a potato pancake that is a local speciality.",
        afternoon:
          "The Museum of Modern and Contemporary Art (MAMC+) holds one of the largest collections in France. Le Corbusier's architecture in Firminy, about 12 km away, is a UNESCO site.",
        evening:
          "If AS Saint-Étienne, «les Verts», are playing, the atmosphere at the Geoffroy-Guichard stadium is legendary. Otherwise, dinner in a bistro in the centre.",
        taste:
          "«Râpée», «bugnes» (sweet fritters) and Weiss chocolate, made in the city since 1882.",
        tip: "A tram line links the station to the centre and the museums. Lyon is about an hour away by train if you want to combine both cities.",
      },
      it: {
        intro:
          "Saint-Étienne è un'ex città mineraria diventata «Città del Design» UNESCO. Genuina, economica e tutta da scoprire.",
        morning:
          "Visita la Cité du Design nell'ex manifattura d'armi, poi il Museo della Miniera al Puits Couriot, dove si scende nelle gallerie di una vera miniera.",
        noon: "Pranzo in centro, attorno a Place Jean-Jaurès e al suo chiosco della musica, con una «râpée», la frittella di patate tipica.",
        afternoon:
          "Il Museo d'Arte Moderna e Contemporanea (MAMC+) ha una delle collezioni più grandi di Francia. Le opere di Le Corbusier a Firminy, a circa 12 km, sono patrimonio UNESCO.",
        evening:
          "Se gioca l'AS Saint-Étienne, «les Verts», l'atmosfera dello stadio Geoffroy-Guichard è leggendaria. Altrimenti, cena in un bistrot del centro.",
        taste: "Râpée, bugnes (frittelle dolci) e cioccolato Weiss, prodotto in città dal 1882.",
        tip: "Il tram collega la stazione al centro e ai musei. Lione è a circa un'ora di treno, se vuoi abbinare le due città.",
      },
      de: {
        intro:
          "Saint-Étienne ist eine ehemalige Bergbaustadt, die zur UNESCO-«Stadt des Designs» wurde. Bodenständig, günstig und voller Entdeckungen.",
        morning:
          "Besuche die Cité du Design in der ehemaligen Waffenfabrik, dann das Bergbaumuseum Puits Couriot, wo du in die Stollen eines echten Bergwerks hinabsteigst.",
        noon: "Mittagessen im Zentrum rund um die Place Jean-Jaurès mit ihrem Musikpavillon, mit einer «Râpée», dem lokalen Kartoffelpuffer.",
        afternoon:
          "Das Museum für moderne und zeitgenössische Kunst (MAMC+) besitzt eine der größten Sammlungen Frankreichs. Le Corbusiers Bauten in Firminy, etwa 12 km entfernt, sind UNESCO-Welterbe.",
        evening:
          "Spielt die AS Saint-Étienne, «les Verts», ist die Stimmung im Stadion Geoffroy-Guichard legendär. Sonst Abendessen in einem Bistro im Zentrum.",
        taste:
          "«Râpée», «Bugnes» (süßes Schmalzgebäck) und Weiss-Schokolade, seit 1882 in der Stadt hergestellt.",
        tip: "Eine Straßenbahn verbindet den Bahnhof mit dem Zentrum und den Museen. Lyon ist mit dem Zug etwa eine Stunde entfernt.",
      },
    },
  },
  {
    code: "ROA",
    slug: "roanne",
    text: {
      sq: {
        intro:
          "Roanne është një qytet i qetë mbi lumin Loire, në mes të Francës, me një port kanali, vreshta përreth dhe një traditë të madhe gastronomike.",
        morning:
          "Shëtit në portin e Roanne-s, ku fillon kanali drejt Digoin-it, me varkat e lumit. Pastaj vazhdo drejt Bashkisë dhe qendrës.",
        noon: "Roanne është i njohur në botë për kuzhinën e familjes Troisgros: edhe në bistrotë e thjeshta hahet mirë. Provo një pjatë me peshk lumi ose mish nga Charolais.",
        afternoon:
          "Muzeu Joseph-Déchelette ka koleksione arkeologjie dhe qeramike. Ose dil drejt grykave të Loire-s dhe liqenit të Villerest-it.",
        evening:
          "Aperitiv me një verë Côte Roannaise, e kuqe nga rrushi gamay, dhe darkë në qendër.",
        taste:
          "«Praluline», briosh me praline rozë e krijuar në Roanne, verëra Côte Roannaise dhe mish Charolais.",
        tip: "Fshati mesjetar Saint-Jean-Saint-Maurice-sur-Loire, mbi liqenin e Villerest-it, është vetëm 15 km larg dhe ofron pamje të bukura.",
      },
      en: {
        intro:
          "Roanne is a quiet town on the Loire in the heart of France, with a canal port, vineyards all around and a great culinary tradition.",
        morning:
          "Wander around Roanne's port, where the canal to Digoin begins, with its river boats. Then carry on to the town hall and the centre.",
        noon: "Roanne is world-famous for the Troisgros family's cooking: even simple bistros serve good food. Try a river fish dish or Charolais beef.",
        afternoon:
          "The Joseph-Déchelette Museum has archaeology and ceramics collections. Or head out to the Loire gorges and Lake Villerest.",
        evening:
          "Aperitif with a Côte Roannaise wine, a red made from gamay grapes, and dinner in the centre.",
        taste:
          "The «Praluline», a brioche with pink pralines created in Roanne, Côte Roannaise wines and Charolais beef.",
        tip: "The medieval village of Saint-Jean-Saint-Maurice-sur-Loire, above Lake Villerest, is only 15 km away and has lovely views.",
      },
      it: {
        intro:
          "Roanne è una tranquilla città sulla Loira, nel cuore della Francia, con un porto sul canale, vigneti intorno e una grande tradizione gastronomica.",
        morning:
          "Passeggia al porto di Roanne, dove comincia il canale verso Digoin, tra le barche fluviali. Poi prosegui verso il municipio e il centro.",
        noon: "Roanne è famosa nel mondo per la cucina della famiglia Troisgros: anche nei bistrot semplici si mangia bene. Prova un piatto di pesce di fiume o carne Charolais.",
        afternoon:
          "Il Museo Joseph-Déchelette ha collezioni di archeologia e ceramica. Oppure esci verso le gole della Loira e il lago di Villerest.",
        evening: "Aperitivo con un vino Côte Roannaise, un rosso da uve gamay, e cena in centro.",
        taste:
          "La Praluline, brioche con pralines rosa nata a Roanne, vini Côte Roannaise e carne Charolais.",
        tip: "Il borgo medievale di Saint-Jean-Saint-Maurice-sur-Loire, sopra il lago di Villerest, è a soli 15 km e offre viste bellissime.",
      },
      de: {
        intro:
          "Roanne ist eine ruhige Stadt an der Loire im Herzen Frankreichs, mit einem Kanalhafen, Weinbergen ringsum und einer großen kulinarischen Tradition.",
        morning:
          "Spaziere durch den Hafen von Roanne, wo der Kanal nach Digoin beginnt, zwischen den Flussbooten. Dann weiter zum Rathaus und ins Zentrum.",
        noon: "Roanne ist weltberühmt für die Küche der Familie Troisgros: Auch in einfachen Bistros isst man gut. Probier Flussfisch oder Charolais-Rind.",
        afternoon:
          "Das Musée Joseph-Déchelette zeigt Archäologie und Keramik. Oder fahr hinaus zu den Loire-Schluchten und zum See von Villerest.",
        evening:
          "Aperitif mit einem Côte Roannaise, einem Rotwein aus Gamay-Trauben, und Abendessen im Zentrum.",
        taste:
          "Die «Praluline», eine in Roanne erfundene Brioche mit rosa Pralinen, Côte-Roannaise-Weine und Charolais-Rind.",
        tip: "Das mittelalterliche Dorf Saint-Jean-Saint-Maurice-sur-Loire über dem See von Villerest ist nur 15 km entfernt und bietet herrliche Ausblicke.",
      },
    },
  },
];
