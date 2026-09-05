export type HomepageBlockKind =
	| 'achievement'
	| 'artwork'
	| 'disco'
	| 'doodle'
	| 'component-library'
	| 'empty'
	| 'gallery'
	| 'home'
	| 'houston'
	| 'pokemon'
	| 'redesigning-article'
	| 'spacer'
	| 'sticker'
	| 'three-moats-article'
	| 'changelog'
	| 'welcome-internet';

type HomepageGridColumnSpan = 1 | 2 | 3 | 4;
type HomepageGridRowSpan = 1 | 2 | 4;
export type HomepageGridLine = 'auto' | number;

export interface HomepageBlockPlacement {
	columnSpan: HomepageGridColumnSpan;
	rowSpan: HomepageGridRowSpan;
	columnStart?: HomepageGridLine;
	rowStart?: HomepageGridLine;
}

interface HomepageBlockLayout {
	mobileMinHeight?: string;
	desktop: HomepageBlockPlacement;
	minHeight?: string;
	overflow?: 'hidden' | 'visible';
}

interface HomepageBlockSettings {
	ariaLabel?: string;
	className?: string;
	contentClassName?: string;
	decorative?: boolean;
	labelledBy?: string;
}

interface HomepageBaseBlock {
	id: string;
	kind: HomepageBlockKind;
	layout: HomepageBlockLayout;
	settings?: HomepageBlockSettings;
}

interface HomepageDiscoBlock extends HomepageBaseBlock {
	kind: 'disco';
	settings: HomepageBlockSettings & {
		alt: string;
		caption: string;
		image: string;
	};
}

interface HomepageArtworkBlock extends HomepageBaseBlock {
	kind: 'artwork';
	settings: HomepageBlockSettings & {
		alt: string;
		image: string;
		title: string;
	};
}

interface HomepageComponentLibraryBlock extends HomepageBaseBlock {
	kind: 'component-library';
	settings: HomepageBlockSettings & {
		ariaLabel: string;
		backgroundColor: string;
	};
}

export type HomepageBlock =
	| HomepageDiscoBlock
	| HomepageArtworkBlock
	| HomepageComponentLibraryBlock
	| (HomepageBaseBlock & {
			kind: Exclude<HomepageBlockKind, 'artwork' | 'component-library' | 'disco'>;
	  });
