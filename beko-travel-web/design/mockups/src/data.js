/* Real Beko data for the mockups: the Durrës ↔ Ventimiglia timetable (Flyway V14). */
(function () {
  const B = (window.BEKO = window.BEKO || {});
  // [city, country, arrival offset min, departure offset min]
  B.OUT = [
    ["Durrës", "AL", null, 0], ["Tiranë", "AL", 40, 45], ["Lezhë", "AL", 105, 110], ["Shkodër", "AL", 150, 155],
    ["Trieste", "IT", 945, 950], ["Udine", "IT", 1010, 1015], ["Pordenone", "IT", 1080, 1085],
    ["Portogruaro", "IT", 1115, 1120], ["Treviso", "IT", 1170, 1175], ["Venezia", "IT", 1205, 1210],
    ["Padova", "IT", 1250, 1255], ["Vicenza", "IT", 1290, 1295], ["Verona", "IT", 1345, 1350],
    ["Brescia", "IT", 1405, 1410], ["Dalmine", "IT", 1465, 1470], ["Bergamo", "IT", 1480, 1485],
    ["Milano", "IT", 1535, 1540], ["Varese", "IT", 1580, 1585], ["Alessandria", "IT", 1695, 1700],
    ["Asti", "IT", 1730, 1735], ["Torino", "IT", 1775, 1780], ["Genova", "IT", 1900, 1905],
    ["Savona", "IT", 1950, 1955], ["Sanremo", "IT", 2040, 2045], ["Ventimiglia", "IT", 2075, null],
  ];
  B.RET = [
    ["Ventimiglia", "IT", null, 0], ["Sanremo", "IT", 30, 35], ["Savona", "IT", 120, 125], ["Genova", "IT", 170, 175],
    ["Torino", "IT", 295, 300], ["Asti", "IT", 340, 345], ["Alessandria", "IT", 375, 380], ["Varese", "IT", 490, 495],
    ["Milano", "IT", 535, 540], ["Bergamo", "IT", 590, 595], ["Dalmine", "IT", 605, 610], ["Brescia", "IT", 665, 670],
    ["Verona", "IT", 725, 730], ["Vicenza", "IT", 780, 785], ["Padova", "IT", 820, 825], ["Venezia", "IT", 865, 870],
    ["Treviso", "IT", 900, 905], ["Portogruaro", "IT", 955, 960], ["Pordenone", "IT", 990, 995], ["Udine", "IT", 1060, 1065],
    ["Trieste", "IT", 1125, 1130], ["Shkodër", "AL", 1920, 1925], ["Lezhë", "AL", 1965, 1970], ["Tiranë", "AL", 2030, 2035],
    ["Durrës", "AL", 2075, null],
  ];
  // Border crossings: [label, offset min] (not passenger stops).
  B.BORDERS_OUT = [
    ["AL → MNE", "Muriqan / Sukobin", 170], ["MNE → BIH", "Vraćenovići / Deleuša", 360],
    ["BIH → HR", "Bijača / Nova Sela", 525], ["HR → SLO", "Pasjak / Starod", 865], ["SLO → IT", "Kozina / Pesek", 910],
  ];
  B.BORDERS_RET = [
    ["IT → SLO", "Pesek / Kozina", 1150], ["SLO → HR", "Starod / Pasjak", 1190], ["HR → BIH", "Nova Sela / Bijača", 1530],
    ["BIH → MNE", "Deleuša / Vraćenovići", 1675], ["MNE → AL", "Sukobin / Muriqan", 1885],
  ];
  B.PRICE = 80; // placeholder until the real fares are decided

  // 18:00 Albanian time (UTC+1 in December) on a given date.
  B.at = (iso) => new Date(iso + "T17:00:00Z");
  B.plus = (date, min) => new Date(date.getTime() + min * 60000);
  // Upcoming departures as of Monday 7 December 2026 (placeholder days: out Mon/Thu, return Wed/Sat).
  B.DEPS_OUT = ["2026-12-10", "2026-12-14", "2026-12-17", "2026-12-21", "2026-12-24"].map((d, i) => ({
    id: "o" + i, date: B.at(d), seats: [9, 31, 44, 52, 50][i],
  }));
  B.DEPS_RET = ["2026-12-09", "2026-12-12", "2026-12-16", "2026-12-19", "2026-12-23"].map((d, i) => ({
    id: "r" + i, date: B.at(d), seats: [3, 27, 40, 52, 0][i],
  }));
  B.stop = (line, city) => line.find((s) => s[0] === city);

  // Seats meter markup (10 bars).
  B.seatsMeter = (left, cap = 52) => {
    const on = Math.round((left / cap) * 10);
    const cls = left === 0 ? "full" : left < 12 ? "low" : "";
    return `<span class="seats ${cls}" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i < on ? "on" : ""}"></i>`).join("")}</span>`;
  };
})();
