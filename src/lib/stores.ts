import { writable } from 'svelte/store';

type ThemeMode = 'light' | 'dark';
const settingsKey = 'emzinnia:user-settings';
const { subscribe, set } = writable<ThemeMode>('light');

function applyTheme(mode: ThemeMode) {
	document.documentElement.classList.toggle('dark', mode === 'dark');
	set(mode);
}

function saveTheme(mode: ThemeMode) {
	try {
		const settings = JSON.parse(localStorage.getItem(settingsKey) ?? '{}');
		localStorage.setItem(settingsKey, JSON.stringify({ ...settings, theme: mode }));
	} catch {
		// A malformed settings record can still fall back to the legacy key.
	}
	try {
		localStorage.setItem('theme', mode);
	} catch {
		// Theme switching also works when storage is blocked.
	}
}

export const theme = {
	subscribe,
	init() {
		// The head script resolves the initial preference before first paint.
		const root = document.documentElement;
		if (!root.hasAttribute('data-system-theme')) {
			set(root.classList.contains('dark') ? 'dark' : 'light');
			return;
		}
		const media = window.matchMedia('(prefers-color-scheme: dark)');
		function followSystem() {
			if (root.hasAttribute('data-system-theme')) applyTheme(media.matches ? 'dark' : 'light');
		}
		followSystem();
		media.addEventListener('change', followSystem);
		return () => media.removeEventListener('change', followSystem);
	},
	toggle() {
		const root = document.documentElement;
		const mode = root.classList.contains('dark') ? 'light' : 'dark';
		root.removeAttribute('data-system-theme');
		applyTheme(mode);
		saveTheme(mode);
	}
};
