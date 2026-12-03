/** Legacy patches for the ts-client-fixes "ballistic" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

const FILE = 'client/renderer/icon/BallisticIconContainer.js';

export const ballisticFixes: LegacyFix[] = [
    {
        file: FILE,
        why: 'consumeGamedata: generateBallisticLines once (the second call only re-applied the same show/hide)',
        find: `		generateBallisticLines.call(this);

		generateBallisticLines.call(this);`,
        replace: `		generateBallisticLines.call(this);`
    },
    {
        file: FILE,
        why: 'createOrUpdateBallisticLines: a replay or Split order with a line already drawn refreshes that line in place',
        find: `			if (replay) {
				createBallisticLineIcon.call(this, ballistic, iconContainer, turn, this.scene, true);
			} else {
				updateBallisticLineIcon.call(this, icon, ballistic, iconContainer, turn);
			}
		} else if (ballistic.notes !== 'PersistentEffect' && ballistic.damageclass !== 'PersistentEffectPlasma') {
			createBallisticLineIcon.call(this, ballistic, iconContainer, turn, this.scene, replay);
		}`,
        replace: `			if (replay) {
				refreshBallisticLineIcon.call(this, icon, ballistic, iconContainer, turn, true);
			} else {
				updateBallisticLineIcon.call(this, icon, ballistic, iconContainer, turn);
			}
		} else if (ballistic.notes !== 'PersistentEffect' && ballistic.damageclass !== 'PersistentEffectPlasma') {
			if (icon) refreshBallisticLineIcon.call(this, icon, ballistic, iconContainer, turn, replay);
			else createBallisticLineIcon.call(this, ballistic, iconContainer, turn, this.scene, replay);
		}`
    },
    {
        file: FILE,
        why: 'createBallisticLineIcon: the line data is worked out by getBallisticLine (its early returns give undefined: no line)',
        find: `	function createBallisticLineIcon(ballistic, iconContainer, turn, scene, replay = false) {`,
        replace: `	function getBallisticLine(ballistic, iconContainer, turn, replay = false) {`
    },
    {
        file: FILE,
        why: 'one icon per ballistic line, refreshed in place (updateBallisticLineIcon pushed a second icon and kept the old one with a destroyed sprite)',
        find: `		const lineSprite = new BallisticLineSprite(
			launchPosition,
			targetPosition,
			3 * this.zoomScale,
			-5, // Render above terrain but below ships
			getLineColorByType(type),
			0.5
		);

		const isFriendly = gamedata.isMyOrTeamOneShip(shooter);

		this.ballisticLineIcons.push({
			id: ballistic.id,
			shooterId: ballistic.shooterid,
			targetId: ballistic.targetid,
			lineSprite: lineSprite,
			used: true,
			isFriendly: isFriendly
		});

		scene.add(lineSprite.mesh);

		// Control line visibility based on explicit toggle state
		const currentIcon = this.ballisticLineIcons.find(icon => icon.id === ballistic.id);
		if (currentIcon) {
			const shouldBeVisible = isFriendly ? this.friendlyLinesVisible : this.enemyLinesVisible;
			if (shouldBeVisible) {
				currentIcon.lineSprite.show();
			} else {
				currentIcon.lineSprite.hide();
			}
			currentIcon.lineSprite.isVisible = shouldBeVisible;
		}
	}


	function updateBallisticLineIcon(lineIcon, ballistic, iconContainer, turn) {
		lineIcon.used = true;
		if (ballistic.targetid === -1) return;

		const wasVisible = lineIcon.lineSprite.isVisible;
		lineIcon.lineSprite.destroy();
		this.scene.remove(lineIcon.lineSprite.mesh);

		createBallisticLineIcon.call(this, ballistic, iconContainer, gamedata.turn, this.scene);

		lineIcon.lineSprite[wasVisible ? 'show' : 'hide']();
		lineIcon.lineSprite.isVisible = wasVisible;
	}`,
        replace: `		return { start: launchPosition, end: targetPosition, color: getLineColorByType(type), isFriendly: gamedata.isMyOrTeamOneShip(shooter) };
	}

	function newBallisticLineSprite(line) {
		return new BallisticLineSprite(line.start, line.end, 3 * this.zoomScale, -5, line.color, 0.5);
	}

	function applyLineVisibility(lineIcon) {
		const shouldBeVisible = lineIcon.isFriendly ? this.friendlyLinesVisible : this.enemyLinesVisible;
		if (shouldBeVisible) {
			lineIcon.lineSprite.show();
		} else {
			lineIcon.lineSprite.hide();
		}
		lineIcon.lineSprite.isVisible = shouldBeVisible;
	}

	function createBallisticLineIcon(ballistic, iconContainer, turn, scene, replay = false) {
		const line = getBallisticLine.call(this, ballistic, iconContainer, turn, replay);
		if (!line) return;

		const lineSprite = newBallisticLineSprite.call(this, line);
		const lineIcon = {
			id: ballistic.id,
			shooterId: ballistic.shooterid,
			targetId: ballistic.targetid,
			lineSprite: lineSprite,
			used: true,
			isFriendly: line.isFriendly
		};
		this.ballisticLineIcons.push(lineIcon);

		scene.add(lineSprite.mesh);

		applyLineVisibility.call(this, lineIcon);
	}

	function refreshBallisticLineIcon(lineIcon, ballistic, iconContainer, turn, replay = false) {
		const line = getBallisticLine.call(this, ballistic, iconContainer, turn, replay);

		if (!line) {
			this.scene.remove(lineIcon.lineSprite.mesh);
			lineIcon.lineSprite.destroy();
			this.ballisticLineIcons = this.ballisticLineIcons.filter(icon => icon !== lineIcon);
			return;
		}

		lineIcon.used = true;
		lineIcon.shooterId = ballistic.shooterid;
		lineIcon.targetId = ballistic.targetid;
		lineIcon.isFriendly = line.isFriendly;

		const sprite = lineIcon.lineSprite;
		if (!sameLinePoint(sprite.start, line.start) || !sameLinePoint(sprite.end, line.end) || sprite.color !== line.color || sprite.width !== 3 * this.zoomScale) {
			this.scene.remove(sprite.mesh);
			sprite.destroy();
			lineIcon.lineSprite = newBallisticLineSprite.call(this, line);
			this.scene.add(lineIcon.lineSprite.mesh);
		}
	}

	function sameLinePoint(a, b) {
		return a.x === b.x && a.y === b.y && a.z === b.z;
	}

	function updateBallisticLineIcon(lineIcon, ballistic, iconContainer, turn) {
		lineIcon.used = true;
		if (ballistic.targetid === -1) return;

		refreshBallisticLineIcon.call(this, lineIcon, ballistic, iconContainer, gamedata.turn);
	}`
    }
];
