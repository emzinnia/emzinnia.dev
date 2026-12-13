// Schedule another frame only while the scene is in view and has work to do.
export function visibleFrames(element: Element, draw: (time: number, delta: number) => boolean) {
	let visible = false;
	let frame = 0;
	let previous = 0;

	function tick(time: number) {
		frame = 0;
		const delta = previous ? Math.min(time - previous, 100) : 0;
		previous = time;
		if (draw(time, delta)) wake();
		else previous = 0;
	}

	function wake() {
		if (visible && !document.hidden) {
			if (!frame) frame = requestAnimationFrame(tick);
		} else {
			cancelAnimationFrame(frame);
			frame = previous = 0;
		}
	}

	const observer = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		wake();
	});
	observer.observe(element);
	document.addEventListener('visibilitychange', wake);

	return {
		wake,
		dispose() {
			visible = false;
			observer.disconnect();
			document.removeEventListener('visibilitychange', wake);
			cancelAnimationFrame(frame);
		}
	};
}
