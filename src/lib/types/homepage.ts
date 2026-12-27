interface HomepageBlockSettings {
	ariaLabel?: string;
	labelledBy?: string;
}

export type HomepageBlock = { id: string } & (
	| {
			kind:
				| 'achievement'
				| 'disco'
				| 'doodle'
				| 'fear-and-respect'
				| 'home'
				| 'houston'
				| 'pokemon'
				| 'redesigning-article'
				| 'sticker'
				| 'changelog'
				| 'visitor-counter'
				| 'welcome-internet';
			settings?: HomepageBlockSettings;
	  }
	| {
			kind: 'artwork';
			settings: HomepageBlockSettings & {
				alt: string;
				image: string;
				previewSrcset?: string;
				title: string;
			};
	  }
);

export type HomepageBlockKind = HomepageBlock['kind'];
