import { expect, it } from 'vitest';
import { parseCommitMessage } from './parseCommitMessage';

it.each([
	['fix(artwork)!: align the title\n\nLonger explanation', 'fix', 'align the title'],
	['feat: add stickers', 'feature', 'add stickers'],
	['DOCS: update setup', 'docs', 'update setup'],
	['Update the homepage', 'feature', 'Update the homepage'],
	['  ', 'feature', 'Untitled commit']
])('formats %j for the changelog', (subject, type, message) => {
	expect(parseCommitMessage(subject)).toEqual({ type, message });
});
