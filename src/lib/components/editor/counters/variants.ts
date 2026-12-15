const variants = [
	{ id: 'pixel', name: 'Minimal pixel' },
	{ id: 'badge', name: 'Achievement' },
	{ id: 'ticket', name: 'Admit One' }
] as const;

export type CounterVariant = (typeof variants)[number]['id'];

// Keep the editor's artwork and variant list out of the production homepage.
export const counterEditor = import.meta.env.DEV
	? { Preview: (await import('./CounterPreview.svelte')).default, variants }
	: null;
