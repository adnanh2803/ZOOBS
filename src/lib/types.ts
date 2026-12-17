/** Liable party named by the sanction provision, in the law's own words. */
export type Ucinilac =
	| 'vozač'
	| 'putnik'
	| 'pješak'
	| 'gonič stoke'
	| 'vlasnik vozila'
	| 'instruktor vožnje'
	| 'kandidat za vozača'
	| 'preduzeće ili pravno lice'
	| 'fizičko lice (samostalna djelatnost)'
	| 'odgovorno lice'
	| 'lice';

/** One fine row of a sanction article: the same tačka can fine several parties. */
export interface KaznaPoUciniocu {
	ucinilac: Ucinilac;
	min: number;
	max: number;
	/** Paragraph of the sanction article that sets this row, e.g. "st. (2)". */
	osnov: string;
}

/** Per-article escalation when the offence caused an accident or immediate danger. */
export interface PosljedicaNesrece {
	kazna_min: number;
	kazna_max: number;
	bodovi: string;
	zabrana: string;
	clan: string;
	/** Tačke this paragraph explicitly excludes, e.g. "27" in čl. 235 st. (3). */
	iskljuceno?: string[];
}

export interface Violation {
	id: string;
	naziv: string;
	kategorija: string;
	keywords: string[];
	clan_norme: string;
	citat_norme: string;
	clan_sankcije: string;
	/** Verbatim text of the numbered tačka, e.g. "vozač koji ... (član 58. stav (1));". */
	citat_sankcije: string;
	/** Verbatim intro of the paragraph that sets the fine for that tačka. */
	uvod_sankcije?: string;
	kazna_min: number;
	kazna_max: number;
	bodovi: string;
	zabrana: string;
	zatvor: string;
	opis: string;
	source_md: string;
	status: 'potvrdjeno' | 'nacrt';
	/** Glasnik amendment that last changed this entry, e.g. "35/2026". Absent = Nov-2024 text. */
	izmjena?: string;
	/** Related ZOBS articles shown as tappable chips (each verified in source MD). */
	povezano?: string[];
	/** Fine-relevant numeric bracket, e.g. alcohol 0.8-1.5 promiles or 20-30 km/h over. */
	opseg_min?: number;
	opseg_max?: number | null;
	opseg_jedinica?: 'promil' | 'kmh';
	/** Ordered roadside procedure reminder; every step cites a verified ZOBS article. */
	postupanje?: string[];
	/** Sanction article this record belongs to, e.g. "235" or "234a". Drives filtering. */
	clan_broj: string;
	/** Party the primary fine row applies to. */
	ucinilac: Ucinilac;
	/** Every fine row when one tačka fines more than one party (čl. 232, 233, 234). */
	kazne?: KaznaPoUciniocu[];
	/** Accident / immediate-danger escalation from another paragraph of the same article. */
	posljedica_nesrece?: PosljedicaNesrece;
	/** Set when a permanent vehicle-seizure measure can be imposed; names its condition. */
	trajno_oduzimanje?: string;
	/** Set when the law orders the maximum fine of the bracket, naming the paragraph. */
	maksimalna_kazna?: string;
	/** True when the accident/danger paragraph orders a driving ban rather than allowing it. */
	zabrana_obavezna?: boolean;
	/** True when the rule-to-sanction link is not certain from the frozen text. */
	needs_human?: boolean;
	/** Why a record is a draft, or what a human must decide. */
	napomena_zakonodavca?: string;
}

export const KATEGORIJE = [
	'Brzina',
	'Alkohol',
	'Obijesna vožnja',
	'Dokumenti i registracija',
	'Signalizacija i parkiranje',
	'Pojas, kaciga i mobilni',
	'Preticanje i mimoilaženje',
	'Pješaci i bicikli',
	'Svjetla i oprema',
	'Teret i vuča',
	'Pravna lica',
	'Nezgoda i postupanje'
] as const;

export type Kategorija = (typeof KATEGORIJE)[number];