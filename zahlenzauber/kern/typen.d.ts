/* =====================================================================
   DENKKICK – Typen der Kern-Schnittstellen (nur für die Typprüfung, tools/typen.sh; nie im Browser geladen)
   Die Kern-Dateien mit „// @ts-check“ binden diese Datei per  /// <reference path="typen.d.ts" />  ein.
   Hier steht der Vertrag jeder Schnittstelle (DK.version, DK.klasse, DK.fach, DK.bewertung) samt Version
   (kern/version.js, SCHNITTSTELLEN). Ändert sich eine Signatur: Typ hier anpassen + Version erhöhen.
   ZZNamensraum beschreibt nur die Teile des älteren Kerns, die geprüfte Dateien lesen.
   ===================================================================== */

/* ---------- gemeinsam ---------- */
type Schulform = 'gymnasium' | 'real-gesamt';
type Saeule = 'schulstoff' | 'denken';
type Quartal = 1 | 2 | 3 | 4;
/** Zeitpunkt: Millisekunden oder Date (ungültig → TypeError) */
type Zeitpunkt = number | Date;

/** Denkspiel-Daten im Kinderprofil (p.dk), gelesen über ZZ.denkprofil */
interface DenkDaten {
  faehigkeiten?: Record<string, Record<string, number[]>>;
  /** verschiedene Messtage je Spiel und Fähigkeit (YYYY-MM-DD) */
  messtage?: Record<string, Record<string, string[]>>;
  [feld: string]: unknown;
}

interface KarteiEintrag { fach: number; faellig: string; seit: string; runde: { r: number; n: number }; zuletzt: string | null }

/** Kinderprofil, soweit der neue Kern es liest (Aufbau: kern/schema.js) */
interface KindProfil {
  id?: string;
  name?: string;
  klasse: number;
  schulform?: Schulform | null;
  schuljahr?: number | null;
  quartal?: number;
  stand?: Record<string, unknown>;
  modulWahl?: Record<string, boolean>;
  dk?: DenkDaten;
  /** Lernkartei (kern/wiederholen.js) */
  wiederholen?: Record<string, KarteiEintrag>;
  [feld: string]: unknown;
}

/* ---------- DK.version (kern/version.js) ---------- */
/** Text = Kern-Version, Objekt = Version je Schnittstelle */
type VersionsAnforderung = string | Readonly<Record<string, string>>;
interface VersionsPruefung { ok: boolean; fehler: string[] }
interface VersionsProblem { modul: string; schnittstelle: string; benoetigt: string; vorhanden: string | null; grund: string }
interface DKVersion {
  KERN: string;
  SCHNITTSTELLEN: Readonly<Record<string, string>>;
  lesen(text: unknown): [number, number, number] | null;
  vertraeglich(benoetigt: string, vorhanden: string): boolean;
  pruefen(benoetigt: VersionsAnforderung, vorhanden?: Readonly<Record<string, string>>): VersionsPruefung;
  melden(modul: string, benoetigt: VersionsAnforderung): VersionsPruefung;
  probleme(): VersionsProblem[];
}

/* ---------- DK.klasse (kern/klasse.js) ---------- */
interface KindKlasse {
  klasse: number;
  schulform?: Schulform | null;
  schuljahr?: number | null;
  /** 1–4 von Eltern fest eingestellt, sonst (fehlt/null) nach Datum */
  quartal?: number | null;
}
interface Wechsel {
  /** Klasse jetzt (höchstens 10) */
  klasse: number;
  /** Startjahr des aktuellen Schuljahrs */
  schuljahr: number;
  schulform: Schulform | null;
  /** um so viele Klassen weiter (0 = keine Änderung) */
  gewechselt: number;
  /** Klasse ≥ 5, aber keine Schulform gewählt → Eltern fragen */
  schulformFehlt: boolean;
  /** Klasse 10 abgeschlossen (Klasse bleibt 10) */
  fertig: boolean;
  /** Klasse gewechselt und Quartal war fest eingestellt → profil.quartal zurücksetzen (wieder nach Datum) */
  quartalZuruecksetzen: boolean;
}
type KlasseGesetzt =
  | { ok: true; klasse: number; schulform: Schulform | null; schuljahr: number }
  | { ok: false; fehler: string };
interface DKKlasse {
  KLASSEN: ReadonlyArray<number>;
  SCHULFORMEN: Readonly<Record<Schulform, Readonly<{ name: string }>>>;
  SCHULFORM_AB: number;
  gueltigeKlasse(k: unknown): boolean;
  gueltigeSchulform(s: unknown): boolean;
  schulformNoetig(klasse: number): boolean;
  schuljahr(jetzt: Zeitpunkt): number;
  quartal(jetzt: Zeitpunkt): Quartal;
  quartalVon(profil: Partial<KindKlasse> | null | undefined, jetzt: Zeitpunkt): Quartal;
  wechsel(profil: KindKlasse, jetzt: Zeitpunkt): Wechsel;
  /** Wechsel anwenden (Kopie): klasse, schuljahr; quartal = null bei quartalZuruecksetzen */
  anwenden<P extends KindKlasse>(profil: P, w: Wechsel): P;
  setzen(klasse: number, schulform: Schulform | null | undefined, jetzt: Zeitpunkt): KlasseGesetzt;
}

/* ---------- DK.fach (kern/fach.js) ---------- */
interface PlanEintrag {
  /** 1–10 */
  klasse: number;
  /** 1–4, ab diesem Quartal fällig (Standard 1; nur Schulstoff) */
  quartal?: number;
  /** nur für diese Schulform (nur Klasse ≥ 5) */
  schulform?: Schulform;
}
interface FachModulDef {
  id: string;
  titel: string;
  /** id aus bereiche */
  bereich: string;
  /** fehlt = in allen Klassen des Fachs ab Quartal 1 */
  plan?: PlanEintrag[];
  /** gemessene Denkfähigkeiten (Labor) */
  faehigkeiten?: string[];
  /** Modul IST das gleichnamige Aufgabenmodul der Engine (ZZ.modul) */
  engine?: true;
}
/** Anmeldung eines Fachs: DK.fach(def) */
interface FachDef {
  /** klein, a–z, 0–9, Bindestrich */
  id: string;
  name: string;
  saeule: Saeule;
  klassen: number[];
  schulformen?: Schulform[];
  quartale?: boolean;
  /** relativer Ordnerpfad, z. B. 'deutsch/' */
  adresse?: string;
  bereiche: { id: string; name: string }[];
  module: FachModulDef[];
  messen?: { faehigkeiten?: string[] };
  training?: { auftraege?: boolean };
  /** benötigte Kern-Version */
  kern: VersionsAnforderung;
}
interface FachPlan { readonly klasse: number; readonly quartal: number; readonly schulform: Schulform | null }
interface FachModul {
  readonly id: string;
  readonly titel: string;
  readonly bereich: string;
  readonly engine: boolean;
  readonly plan: ReadonlyArray<FachPlan>;
  readonly faehigkeiten: ReadonlyArray<string>;
}
/** angemeldetes Fach: vervollständigt und eingefroren */
interface Fach {
  readonly id: string;
  readonly name: string;
  readonly saeule: Saeule;
  readonly klassen: ReadonlyArray<number>;
  /** null = alle Schulformen */
  readonly schulformen: ReadonlyArray<Schulform> | null;
  readonly quartale: boolean;
  readonly adresse: string;
  readonly bereiche: ReadonlyArray<{ readonly id: string; readonly name: string }>;
  readonly module: ReadonlyArray<FachModul>;
  readonly messen: { readonly faehigkeiten: ReadonlyArray<string> };
  readonly training: { readonly auftraege: boolean };
  readonly kern: VersionsAnforderung;
}
interface FachFilter { klasse: number; schulform?: Schulform | null }
interface ModulFilter { klasse: number; schulform?: Schulform | null; quartal?: number }
type Anmeldung = { ok: true; fach: Fach } | { ok: false; fehler: string[] };
interface FachVerzeichnis {
  (def: FachDef): Anmeldung;
  alle(): Fach[];
  holen(id: string): Fach | null;
  fuer(filter: FachFilter): Fach[];
  module(id: string, filter: ModulFilter): FachModul[];
  zuModul(modulId: string): Fach | null;
  faellige(fach: Fach | null, filter: ModulFilter): FachModul[];
  /** Start-Quartal laut Plan (Fach ohne Quartale: 1), null = nicht in dieser Klasse */
  abQuartal(fach: Fach | null, modulId: string, filter: ModulFilter): number | null;
  fehler(): { id: string; fehler: string[] }[];
  neu(): FachVerzeichnis;
}

/* ---------- DK.bewertung (kern/bewertung.js) ---------- */
type Trend = 'besser' | 'gleich' | 'schlechter' | null;
interface SchulstoffModul {
  id: string;
  titel: string;
  /** Fach-Kennung oder null (keinem angemeldeten Fach zugeordnet) */
  fach: string | null;
  bereich: string;
  n: number;
  /** Quote auf der aktuellen Stufe (0–1) */
  quote: number | null;
  stufe: number;
  maxStufe: number | null;
  /** wie ZZ.lernstand.STATUS: sicher, gut, aufbau, ueben, schwer, wenig, offen */
  status: string;
  trend: Trend;
  /** laut Lehrplan jetzt dran */
  faellig: boolean;
  abgeschaltet: boolean;
  zuletztTage: number | null;
  /** Start-Quartal laut Lehrplan (Fach-Plan oder ZZ.lehrplan), null = unbekannt */
  abQuartal: number | null;
  /** Reihenfolge im Lehrplan (Modulreihenfolge), null = unbekannt */
  reihe: number | null;
  /** Aufgaben / Übungstage seit dem letzten Aufstieg (null = alter Stand ohne Zähler) */
  ohneAufstieg: number | null;
  tageOhneAufstieg: number | null;
}
interface Denkfaehigkeit {
  id: string;
  name: string;
  /** 0–100 oder null (noch kein Urteil: zu wenige Runden oder Tage) */
  wert: number | null;
  /** 0–1 */
  sicherheit: number;
  runden: number;
  /** verschiedene Messtage */
  tage: number;
  /** genug Runden an genug Tagen für ein Urteil */
  beurteilt: boolean;
  /** gesicherte Schwäche (absolut oder deutlich unter dem eigenen Mittel) */
  schwach: boolean;
  trend: Trend;
  /** Labor-Fach, das sie misst */
  fach: string | null;
}
type HeuteDranGrund = 'auftrag' | 'schwaeche' | 'wiederholen' | 'weiter' | 'auffrischen' | 'neu' | 'ausprobieren';
interface SchulstoffBeleg { aufgaben: number; ohneAufstieg: number | null; tage: number | null; text: string }
interface DenkBeleg { runden: number; tage: number; text: string }
interface HeuteDran {
  saeule: Saeule;
  art: 'modul' | 'faehigkeit';
  id: string;
  titel: string;
  fach: string | null;
  grund: HeuteDranGrund;
  /** kurze Begründung für Eltern (mit Lehrplan-Hinweis) */
  text: string;
  /** kurzer Text für das Kind */
  kindText: string;
  /** höher = dringender */
  gewicht: number;
  /** worauf das Urteil beruht (Aufgaben/Runden und Dauer), null = keine Daten */
  beleg: SchulstoffBeleg | DenkBeleg | null;
}
/** Vorschlag vor der Platzregel (mit Sortierschlüsseln) */
interface Kandidat extends HeuteDran {
  abQuartal: number | null;
  reihe: number | null;
}
interface Auftrag { art: 'modul' | 'faehigkeit'; id: string }
interface NichtErfuellbar { art: 'modul' | 'faehigkeit'; id: string; grund: 'unbekannt' | 'abgeschaltet' | 'zuviele' }
interface FachZusammenfassung { id: string; name: string; faellig: number; sicher: number; ueben: number; offen: number }
interface Bewertung {
  jetzt: number;
  klasse: number;
  schulform: Schulform | null;
  quartal: Quartal;
  schulstoff: { hatDaten: boolean; faecher: FachZusammenfassung[]; module: SchulstoffModul[] };
  denken: { hatDaten: boolean; faehigkeiten: Denkfaehigkeit[] };
  /** Platzregel: Aufträge (höchstens 2) zuerst, dann Schwäche · Wiederholung/weiter · neu/Denken */
  heuteDran: HeuteDran[];
  /** alle Vorschläge, sortiert (Gewicht, Start-Quartal, Reihenfolge) */
  kandidaten: Kandidat[];
  /** Aufträge, die nicht in „Heute dran“ können */
  auftraegeNichtErfuellbar: NichtErfuellbar[];
}
interface BewertungOptionen {
  /** Pflicht (ms) – keine versteckte Uhr */
  jetzt: number;
  /** Standard: DK.fach.fuer(profil) */
  faecher?: Fach[];
  /** fertige Auswertung von ZZ.lernstand.analysieren */
  lernstand?: LernstandErgebnis;
  auftraege?: Auftrag[];
  anzahl?: number;
  /** Lernkartei aktiv (Aufrufer: ZZ.wiederholen.aktiv(regel)); fehlt/false → keine Wiederholungen */
  wiederholenAktiv?: boolean;
}
interface BewertungsGrenzen {
  heuteDran: number;
  denkUrteilRunden: number;
  denkUrteilTage: number;
  sicherVoll: number;
  denkSchwach: number;
  denkAbstand: number;
  trendRunden: number;
  trendFenster: number;
  trendPunkte: number;
  vergessenTage: number;
  wiederholen: number;
  weiter: number;
  auffrischen: number;
  neu: number;
  neuSchulstart: number;
  ausprobieren: number;
  /** [Monat, Tag]: Schulstart vom 1.8. bis zu diesem Tag */
  schulstartBis: number[];
  maxSchwaechen: number;
  maxAuftraegeTag: number;
  maxAuftraege: number;
  denkTage: number;
  denkSchwachTaeglich: number;
}
interface DKBewertung {
  GRENZEN: Readonly<BewertungsGrenzen>;
  auswerten(profil: KindProfil, opt: BewertungOptionen): Bewertung;
  denkTrend(dk: DenkDaten | null | undefined, id: string): Trend;
}

/* ---------- DK.speicher (kern/speicher.js) ---------- */
type SpeicherArtName = 'indexeddb' | 'localstorage' | 'ram';
/** interne Speicherart (gleiche Form für IndexedDB, localStorage, RAM); Werte sind JSON-Texte */
interface SpeicherArt {
  art: SpeicherArtName;
  alle(): Promise<[string, string][]>;
  lesen(k: string): Promise<string | null>;
  /** lesen, rechne(roh) → { neu?: Text | null (entfernen), ergebnis }, schreiben – in einem Schritt (IndexedDB: eine Transaktion) */
  aendern(k: string, rechne: (roh: string | null) => { neu?: string | null; ergebnis: any }): Promise<any>;
  schliessen(): void;
}
interface SpeicherOptionen {
  /** Datenbank-Name (Standard „denkkick“) */
  name?: string;
  /** null = ohne IndexedDB */
  idb?: IDBFactory | { open(name: string, version?: number): any } | null;
  /** Ersatz-Speicher; null = keiner (dann RAM) */
  ls?: Storage | any | null;
  /** Quelle alter Stände für den Umzug */
  alt?: Storage | any | null;
  maxBytes?: number;
  oeffnenMs?: number;
  /** Zeitstempel der Einträge (Standard Date.now) */
  uhr?: () => number;
}
interface SpeicherErgebnis { ok: boolean; grund?: 'voll' | 'fehler' | 'ungueltig'; wert?: unknown }
type SpeicherLesen = { ok: true; wert: any } | { ok: false; grund: 'fehler' | 'ungueltig' };
interface SpeicherBereich {
  /** fehlt → { ok: true, wert: undefined }; kaputt/Lesefehler → { ok: false, grund: 'fehler' } */
  lesen(k: string): Promise<SpeicherLesen>;
  /** wie lesen, aber nur der Wert (fehlt oder Fehler → undefined) */
  holen(k: string): Promise<any>;
  setzen(k: string, wert: unknown): Promise<SpeicherErgebnis>;
  loeschen(k: string): Promise<SpeicherErgebnis>;
  liste(): Promise<string[]>;
  /** lesen, fn anwenden, schreiben – am Stück (keine verlorenen Änderungen) */
  aendern(k: string, fn: (alt: any) => unknown): Promise<SpeicherErgebnis>;
}
interface Umzugsergebnis {
  art: SpeicherArtName;
  /** Umzug abgeschlossen (aufruferUmgestellt) */
  schon: boolean;
  uebernommen: string[];
  fehlerhaft: string[];
  voll: string[];
  /** Ziel vom Kern geändert → nicht überschrieben */
  behalten: string[];
}
interface SpeicherZustand { art: SpeicherArtName | null; bytes: number | null; voll: boolean; fehler: string | null }
interface SpeicherInstanz {
  bereit(): Promise<SpeicherArtName>;
  bereich(name: string): SpeicherBereich;
  umziehen(): Promise<Umzugsergebnis>;
  /** Aufrufer lesen/schreiben jetzt über DK.speicher: Umzug abschließen (alter Stand wird nicht mehr übernommen) */
  aufruferUmgestellt(): Promise<SpeicherErgebnis>;
  zustand(): SpeicherZustand;
  schliessen(): void;
}
interface DKSpeicher {
  VERSION: number;
  GRENZEN: Readonly<{ maxBytes: number; oeffnenMs: number }>;
  UMZUG: ReadonlyArray<{ alt: string; bereich: string; schluessel: string; json: boolean }>;
  neu(opt?: SpeicherOptionen): SpeicherInstanz;
  dauerhaft(): Promise<boolean>;
  bereit(): Promise<SpeicherArtName>;
  bereich(name: string): SpeicherBereich;
  umziehen(): Promise<Umzugsergebnis>;
  aufruferUmgestellt(): Promise<SpeicherErgebnis>;
  zustand(): SpeicherZustand;
}

/* ---------- DK.rahmen (kern/rahmen.js, gehört zu kern/rahmen.css) ---------- */
type RahmenWelt = 'plattform' | 'zauber' | 'agenten' | 'labor';
interface DKRahmen {
  readonly WELTEN: ReadonlyArray<RahmenWelt>;
  /** data-welt setzen (Standard <html>); false = unbekannte Welt, nichts geändert */
  welt(name: string, ziel?: Element): boolean;
  /** data-alter="jung" setzen oder mit null entfernen; false = unbekannter Wert */
  alter(wert: 'jung' | null, ziel?: Element): boolean;
  /** Kl. 1–4 → 'jung', sonst null */
  alterFuerKlasse(klasse: unknown): 'jung' | null;
  /** kann der Browser <dialog>.showModal()? (Safari 15.0–15.3 nicht) */
  dialogNativ(): boolean;
  /** modal öffnen (nativ oder Ersatz mit Fokusfalle und Esc); opt.ersatz erzwingt den Ersatz */
  oeffnen(dialog: HTMLElement, opt?: { ersatz?: boolean }): void;
  /** schließen, Fokus zurück auf den Auslöser, Ereignis „close“ */
  schliessen(dialog: HTMLElement): void;
}

/* ---------- Namensraum DK ---------- */
interface DKNamensraum {
  version: DKVersion;
  klasse: DKKlasse;
  fach: FachVerzeichnis;
  bewertung: DKBewertung;
  speicher: DKSpeicher;
  rahmen: DKRahmen;
}
declare var DK: DKNamensraum;

/* ---------- älterer Kern ZZ (nur die gelesenen Teile, Quelle: kern/engine.js, lernstand.js, denkprofil.js) ---------- */
interface ZZModul { id: string; titel: string; bereich: string; klassen: number[] }
/** ein Modul-Eintrag von ZZ.lernstand.analysieren (nur die gelesenen Felder) */
interface LernstandModul {
  id: string;
  titel: string;
  bereich?: string;
  n?: number;
  quote?: number | null;
  stufe?: number;
  maxStufe?: number;
  status?: string;
  trend?: { delta: number } | null;
  faellig?: boolean;
  abgeschaltet?: boolean;
  zuletztTage?: number | null;
  abQuartal?: number;
  reihe?: number;
  ohneAufstieg?: number | null;
  tageOhneAufstieg?: number | null;
  karteiFach?: number | null;
}
interface LernstandErgebnis { module: LernstandModul[] }
interface ZZLernstand {
  analysieren(profil: KindProfil, opt?: { jetzt?: number; wiederholenAktiv?: boolean }): LernstandErgebnis;
  /** Dringlichkeit einer Schwäche (0 = keine) */
  bedarf(x: LernstandModul): number;
}
interface ZZWiederholen { faellige(profil: KindProfil, tag?: string): string[] }
interface ZZDenkprofil {
  FAEHIGKEITEN: Record<string, { name: string; text: string }>;
  profil(dk: DenkDaten | null | undefined, spiel?: string): Record<string, { wert: number | null; runden: number }>;
  /** verschiedene Messtage einer Fähigkeit */
  tage(dk: DenkDaten | null | undefined, faehigkeit: string, spiel?: string): number;
}
interface ZZNamensraum {
  module?: ZZModul[];
  lernstand?: ZZLernstand;
  denkprofil?: ZZDenkprofil;
  wiederholen?: ZZWiederholen;
}
declare var ZZ: ZZNamensraum;
