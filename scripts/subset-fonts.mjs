import { mkdir, readFile, writeFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

// Run npm run fonts when the fixed display copy or its font packages change.
// The full Fontsource faces remain available in CSS for any additional characters.
const labels = [
	['wordmark', 'emzinnia', '@fontsource/dm-serif-text', 'dm-serif-text-latin-400-normal'],
	[
		'article',
		'Redesigning This Website, Again',
		'@fontsource/im-fell-english',
		'im-fell-english-latin-400-normal'
	],
	['fear', 'Fear', '@fontsource/metal-mania', 'metal-mania-latin-400-normal'],
	['respect', 'Respect', '@fontsource/great-vibes', 'great-vibes-latin-400-normal'],
	[
		'welcome',
		'my internet',
		'@fontsource-variable/libre-baskerville',
		'libre-baskerville-latin-wght-italic'
	],
	['disco', 'DISCO', '@fontsource-variable/noto-sans', 'noto-sans-latin-wght-italic']
];

const output = 'src/lib/assets/fonts';
await mkdir(output, { recursive: true });
const notices = [];
for (const [name, text, source, file] of labels) {
	const dir = 'node_modules/' + source;
	const bytes = await readFile(dir + '/files/' + file + '.woff2');
	const subset = await subsetFont(bytes, text, { targetFormat: 'woff2' });
	await writeFile(output + '/' + name + '.woff2', subset);
	const license = await readFile(dir + '/LICENSE', 'utf8');
	notices.push(file + ' via ' + source + ' (' + name + ' subset)\n\n' + license.trim());
}
await writeFile('static/fonts/display-font-licenses.txt', notices.join('\n\n') + '\n');
