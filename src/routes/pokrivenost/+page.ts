import { violations } from '$lib/search';
import { extraktPokrivenosti } from '$lib/pokrivenost';
import type { PageLoad } from './$types';

export const load: PageLoad = () => {
	const report = extraktPokrivenosti();
	const nacrti = violations.filter((v) => v.status === 'nacrt');
	return { report, nacrti };
};