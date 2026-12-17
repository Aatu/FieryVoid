// The nebula's look (gamedata.rules.nebula): one tile of gas painted on a canvas, seamless, the same every load. In 2D
// it is laid over the whole board in two layers (BallisticIconContainer generateNebula, NEBULA_LAYERS); in 3D it is
// the sky (SkyDome.setNebula), the same two layers wrapped round the view. The electromagnetic storm uses the same
// painting in blues (getStormCanvas), with lightning in its 3D sky (skyLightning.ts).
export const NEBULA_TEXTURE_SIZE = 1024;
export const NEBULA_LAYERS = [
	{ tile: 26, rotation: 0.35, opacity: 0.6 },
	{ tile: 41.3, rotation: 2.2, opacity: 0.45 }
];
export const NEBULA_HUES = [[150, 90, 220], [205, 95, 200], [70, 175, 200], [95, 105, 235]]; //violet, magenta, teal, blue

/** The electromagnetic storm's gas (gamedata.rules.emStorm): the same painting in blues, from a seed of its own. */
export const STORM_HUES = [[80, 130, 250], [55, 100, 225], [110, 175, 255], [70, 85, 215]];

/** A painting's colours and seed. */
interface NebulaPalette { seed: number; hues: number[][]; veil: string; lanes: number[]; stars: string }
const NEBULA_PALETTE: NebulaPalette = { seed: 52711, hues: NEBULA_HUES, veil: 'rgba(110,80,180,0.07)', lanes: [12, 8, 28], stars: '255,240,255' };
const STORM_PALETTE: NebulaPalette = { seed: 81353, hues: STORM_HUES, veil: 'rgba(60,95,190,0.07)', lanes: [6, 10, 30], stars: '235,245,255' };

const painted = new Map<NebulaPalette, HTMLCanvasElement>();

/** The nebula's tile (painted once). */
export function getNebulaCanvas(): HTMLCanvasElement {
	return paint(NEBULA_PALETTE);
}

/** The electromagnetic storm's tile: the nebula's painting in blues (painted once). */
export function getStormCanvas(): HTMLCanvasElement {
	return paint(STORM_PALETTE);
}

/* The gas, on a transparent tile that repeats seamlessly: every shape is drawn again one tile over in
   every direction, so whatever crosses an edge comes back in on the other side. A shape is a radial glow
   squashed to `stretch` of its width along its own angle - round for a bank, thin for a filament. */
function paint(palette: NebulaPalette): HTMLCanvasElement {
	const done = painted.get(palette);
	if (done) return done;

	const size = NEBULA_TEXTURE_SIZE;
	const canvas = window.AbstractCanvas.create(size, size);
	const context = canvas.getContext('2d')!;
	let seed = palette.seed;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; //the same nebula every load

	const glow = (x: number, y: number, radius: number, stretch: number, angle: number, rgb: number[], alpha: number) => {
		for (let dx = -size; dx <= size; dx += size) {
			for (let dy = -size; dy <= size; dy += size) {
				context.save();
				context.translate(x + dx, y + dy);
				context.rotate(angle);
				context.scale(1, stretch);
				const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);
				gradient.addColorStop(0, 'rgba(' + rgb.join(',') + ',' + alpha + ')');
				gradient.addColorStop(1, 'rgba(' + rgb.join(',') + ',0)');
				context.fillStyle = gradient;
				context.fillRect(-radius, -radius, radius * 2, radius * 2);
				context.restore();
			}
		}
	};
	const hue = () => palette.hues[Math.floor(random() * palette.hues.length)] as number[]; // random() < 1

	//A faint violet veil, so no part of the map is clear of it, then the banks at every scale.
	context.fillStyle = palette.veil;
	context.fillRect(0, 0, size, size);
	for (let i = 0; i < 90; i++) {
		glow(random() * size, random() * size, 80 + Math.pow(random(), 1.4) * 360, 0.5 + random() * 0.5,
			random() * Math.PI, hue(), 0.04 + random() * 0.09);
	}
	//Darker lanes between them, for structure.
	for (let i = 0; i < 25; i++) {
		glow(random() * size, random() * size, 60 + random() * 160, 0.3 + random() * 0.5,
			random() * Math.PI, palette.lanes, 0.08 + random() * 0.08);
	}
	//Bright filaments.
	for (let i = 0; i < 60; i++) {
		const rgb = hue()!.map(c => Math.min(255, c + 40));
		glow(random() * size, random() * size, 60 + random() * 160, 0.12 + random() * 0.18,
			random() * Math.PI, rgb, 0.06 + random() * 0.08);
	}
	//Embedded stars.
	for (let i = 0; i < 160; i++) {
		context.fillStyle = 'rgba(' + palette.stars + ',' + (0.25 + random() * 0.5) + ')';
		context.fillRect(Math.floor(random() * size), Math.floor(random() * size), 1 + Math.round(random()), 1 + Math.round(random()));
	}

	painted.set(palette, canvas);
	return canvas;
}

