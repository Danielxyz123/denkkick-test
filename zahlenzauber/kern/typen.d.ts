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
  [feld: string]: unknown;
}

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
  /** 1–4 von Eltern fest eingestellt, sonst nach Datum */
  quartal?: number;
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
}
interface Denkfaehigkeit {
  id: string;
  name: string;
  /** 0–100 oder null (zu wenig Messungen) */
  wert: number | null;
  /** 0–1 */
  sicherheit: number;
  runden: number;
  trend: Trend;
  /** Labor-Fach, das sie misst */
  fach: string | null;
}
type HeuteDranGrund = 'auftrag' | 'schwaeche' | 'neu' | 'auffrischen' | 'ausprobieren';
interface HeuteDran {
  saeule: Saeule;
  art: 'modul' | 'faehigkeit';
  id: string;
  titel: string;
  fach: string | null;
  grund: HeuteDranGrund;
  /** kurze Begründung (für Eltern/Kind) */
  text: string;
  /** höher = dringender */
  gewicht: number;
}
interface Auftrag { art: 'modul' | 'faehigkeit'; id: string }
interface NichtErfuellbar { art: 'modul' | 'faehigkeit'; id: string; grund: 'unbekannt' | 'abgeschaltet' }
interface FachZusammenfassung { id: string; name: string; faellig: number; sicher: number; ueben: number; offen: number }
interface Bewertung {
  jetzt: number;
  klasse: number;
  schulform: Schulform | null;
  quartal: Quartal;
  schulstoff: { hatDaten: boolean; faecher: FachZusammenfassung[]; module: SchulstoffModul[] };
  denken: { hatDaten: boolean; faehigkeiten: Denkfaehigkeit[] };
  /** Aufträge der Eltern immer zuerst (auch über anzahl hinaus) */
  heuteDran: HeuteDran[];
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
}
interface BewertungsGrenzen {
  heuteDran: number;
  sicherVoll: number;
  denkenSchwach: number;
  trendPunkte: number;
  trendRunden: number;
  vergessenTage: number;
}
interface DKBewertung {
  GRENZEN: Readonly<BewertungsGrenzen>;
  auswerten(profil: KindProfil, opt: BewertungOptionen): Bewertung;
  denkTrend(dk: DenkDaten | null | undefined, id: string): Trend;
}

/* ---------- Namensraum DK ---------- */
interface DKNamensraum {
  version: DKVersion;
  klasse: DKKlasse;
  fach: FachVerzeichnis;
  bewertung: DKBewertung;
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
}
interface LernstandErgebnis { module: LernstandModul[] }
interface ZZLernstand { analysieren(profil: KindProfil, opt?: { jetzt?: number }): LernstandErgebnis }
interface ZZDenkprofil {
  FAEHIGKEITEN: Record<string, { name: string; text: string }>;
  profil(dk: DenkDaten | null | undefined, spiel?: string): Record<string, { wert: number | null; runden: number }>;
}
interface ZZNamensraum {
  module?: ZZModul[];
  lernstand?: ZZLernstand;
  denkprofil?: ZZDenkprofil;
}
declare var ZZ: ZZNamensraum;
