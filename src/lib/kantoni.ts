import { sklopi } from './tekst';
import ksPodaci from './data/kantoni/ks.json';

/** The 10 cantons of the Federation of Bosnia and Herzegovina. */
export interface Kanton {
	id: string;
	naziv: string;
	kratica: string;
}

export const KANTONI: Kanton[] = [
	{ id: 'usk', naziv: 'Unsko-sanski kanton', kratica: 'USK' },
	{ id: 'pk', naziv: 'Posavski kanton', kratica: 'PK' },
	{ id: 'tk', naziv: 'Tuzlanski kanton', kratica: 'TK' },
	{ id: 'zdk', naziv: 'Zeničko-dobojski kanton', kratica: 'ZDK' },
	{ id: 'bpk', naziv: 'Bosansko-podrinjski kanton Goražde', kratica: 'BPK' },
	{ id: 'sbk', naziv: 'Srednjobosanski kanton', kratica: 'SBK' },
	{ id: 'hnk', naziv: 'Hercegovačko-neretvanski kanton', kratica: 'HNK' },
	{ id: 'zhk', naziv: 'Zapadnohercegovački kanton', kratica: 'ZHK' },
	{ id: 'ks', naziv: 'Kanton Sarajevo', kratica: 'KS' },
	{ id: 'k10', naziv: 'Kanton 10', kratica: 'K10' }
];

export interface KantonalniIzvor {
	id: string;
	naslov: string;
	vrsta: string;
	glasnik: string;
	url: string;
	dokument: string;
}

export interface KantonalnaKazna {
	min: number;
	max: number;
	odredba: string;
	citat: string;
}

export interface KantonalnaStavka {
	id: string;
	izvor: string;
	odredba: string;
	naslov: string;
	opis: string;
	citat: string;
	vrsta: 'pravilo' | 'kazna' | 'postupak';
	kazna?: KantonalnaKazna;
	prekrsaji?: string[];
	clanovi?: string[];
	status: 'potvrđeno' | 'nacrt';
	needs_human?: boolean;
	napomena_zakonodavca?: string;
}

export interface KantonPodaci {
	kanton: string;
	izvori: KantonalniIzvor[];
	stavke: KantonalnaStavka[];
}

/**
 * Per-canton files. Only cantons with entered sources appear here; the others
 * are still selectable and show an empty handbook page.
 */
const PODACI: Record<string, KantonPodaci> = {
	ks: ksPodaci as unknown as KantonPodaci
};

export function nadjiKanton(id: string): Kanton | undefined {
	return KANTONI.find((k) => k.id === id);
}

export function jeKanton(id: string): boolean {
	return KANTONI.some((k) => k.id === id);
}

export function podaciKantona(id: string): KantonPodaci | undefined {
	return PODACI[id];
}

export function izvorKantona(id: string, izvorId: string): KantonalniIzvor | undefined {
	return PODACI[id]?.izvori.find((i) => i.id === izvorId);
}

export function stavkeKantona(id: string): KantonalnaStavka[] {
	return PODACI[id]?.stavke ?? [];
}

export function brojStavki(id: string): number {
	return stavkeKantona(id).length;
}

export function stavkeZaPrekrsaj(id: string, prekrsajId: string): KantonalnaStavka[] {
	return stavkeKantona(id).filter((s) => s.prekrsaji?.includes(prekrsajId));
}

export function stavkeZaClan(id: string, clan: string): KantonalnaStavka[] {
	return stavkeKantona(id).filter((s) => s.clanovi?.includes(clan));
}

/** Full-text match over a canton's entries (diacritics folded). */
export function pretraziKanton(id: string, upit: string): KantonalnaStavka[] {
	const rijeci = sklopi(upit.trim())
		.split(/\s+/)
		.filter((r) => r.length >= 2);
	if (rijeci.length === 0) return [];
	return stavkeKantona(id).filter((s) => {
		const tekst = sklopi([s.naslov, s.opis, s.citat, s.odredba, s.opis].join(' '));
		return rijeci.every((r) => tekst.includes(r));
	});
}
