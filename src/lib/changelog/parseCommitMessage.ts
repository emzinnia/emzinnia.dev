const types = [
	'build',
	'chore',
	'ci',
	'docs',
	'feature',
	'fix',
	'perf',
	'refactor',
	'revert',
	'style',
	'test'
] as const;
export type ChangelogChangeType = (typeof types)[number];

const CONVENTIONAL_COMMIT_PREFIX = /^([a-z]+)(?:\([^)]+\))?!?:\s*(.*)$/i;

export function parseCommitMessage(rawMessage: string) {
	const subject = rawMessage.split('\n', 1)[0].trim() || 'Untitled commit';
	const match = subject.match(CONVENTIONAL_COMMIT_PREFIX);
	const prefix = match?.[1].toLowerCase();
	const type: ChangelogChangeType = types.find((type) => type === prefix) ?? 'feature';
	return { type, message: match?.[2].trim() || subject };
}
