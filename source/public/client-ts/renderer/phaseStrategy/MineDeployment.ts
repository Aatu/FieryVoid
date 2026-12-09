// Port of client/renderer/phaseStrategy/MineDeployment.js (published as window.MineDeployment).
//
// A singleton module, as in the legacy file: createMineDeployment() is the legacy IIFE (private state, returns an
// object of functions). Legacy globals are read from window at call time.
// Ported by the checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 14).

// --- The legacy file's header ---
/**
 * MineDeployment — handles the "Deploy Mines" mode during the Deployment Phase.
 *
 * When active, the player can click-drag a rectangle on the map canvas.
 * On release, a confirm dialog shows how many of their available mines they
 * want to place. Mines are then randomly deployed across valid hexes inside
 * the drawn area, respecting validateMineDeploymentHex() (mine zone rules).
 *
 * Called by gamedata.drawIniGUI() — button appears if areMinesPresent &&
 * player owns at least one deployable mine.
 */

import type { Ship } from '../../model/ship';
import { itemAt } from '../../model/accessors';
import type { Offset } from '../../model/hexagon/Offset';
import type { DeploymentSprite } from './DeploymentPhaseStrategy';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createMineDeployment() {

    let _active = false;
    let _deploymentSprites: DeploymentSprite[] | null = null; // Set by DeploymentPhaseStrategy when it activates

    // Drag state
    let _dragging = false;
    let _startX = 0;          // container-relative (for overlay div)
    let _startY = 0;
    let _currentX = 0;
    let _currentY = 0;
    let _startClientX = 0;    // viewport-absolute (for coordinate conversion)
    let _startClientY = 0;
    let _currentClientX = 0;
    let _currentClientY = 0;
    let _rectEl: HTMLDivElement | null = null;

    // ─── Pointer event handlers (stored so we can removeEventListener) ───────────

    function _onPointerDown(e: PointerEvent) {
        if (!_active) return;
        // Only handle primary pointer / left mouse button
        if (e.button !== undefined && e.button !== 0) return;

        _dragging = true;

        let pageContainer = document.getElementById('pagecontainer') as HTMLElement; // always on game.php
        let rect = pageContainer.getBoundingClientRect();
        // Store both: container-relative for the overlay div, and viewport-absolute for coordinate conversion
        _startX = e.clientX - rect.left;
        _startY = e.clientY - rect.top;
        _currentX = _startX;
        _currentY = _startY;
        // Viewport-absolute coords for coordinate conversion
        _startClientX = e.clientX;
        _startClientY = e.clientY;
        _currentClientX = e.clientX;
        _currentClientY = e.clientY;

        // Create the visual rectangle overlay
        if (!_rectEl) {
            _rectEl = document.createElement('div');
            _rectEl.id = 'mineDeployRect';
            pageContainer.appendChild(_rectEl);
        }
        _rectEl.style.display = 'block';
        _updateRect();

        // Prevent native browser scrolling/selecting (which causes inverted drags)
        e.preventDefault();

        // Do NOT stopPropagation here! We want the canvas to register the initially 'down' 
        // in case this ends up being a tiny click on a ship rather than a drag.
    }

    function _onPointerMove(e: PointerEvent) {
        if (!_active || !_dragging) return;

        let pageContainer = document.getElementById('pagecontainer') as HTMLElement; // always on game.php
        let rect = pageContainer.getBoundingClientRect();
        _currentX = e.clientX - rect.left;
        _currentY = e.clientY - rect.top;
        _currentClientX = e.clientX;
        _currentClientY = e.clientY;
        _updateRect();

        e.preventDefault();
        e.stopPropagation(); // Stop propagation on move so the WebGL map doesn't pan under us.
    }

    function _onPointerUp(e: PointerEvent) {
        if (!_active || !_dragging) return;
        _dragging = false;

        if (_rectEl) {
            _rectEl.style.display = 'none';
        }

        let dx = Math.abs(_currentX - _startX);
        let dy = Math.abs(_currentY - _startY);

        // Ignore accidental tiny drags (treat as clicks — don't open dialog)
        if (dx < 8 && dy < 8) {
            // It's a click! Deactivate mine deployment so they can naturally click off to a ship.
            deactivate();

            // Fire the click artificially straight into the Strategy pipeline as gracefully requested!
            let strategy = window.webglScene && window.webglScene.phaseDirector && window.webglScene.phaseDirector.phaseStrategy;
            if (strategy && typeof strategy.onClickEvent === 'function') {
                let pageContainer = document.getElementById('pagecontainer') as HTMLElement; // always on game.php
                let rect = pageContainer.getBoundingClientRect();
                let viewPos = {
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top
                };
                let gamePos = window.coordinateConverter.fromViewPortToGame(viewPos);
                // @ts-expect-error -- legacy passes a second argument the function ignores
                let hexPos = window.coordinateConverter.fromGameToHex(gamePos, true);

                let payload = {
                    view: viewPos,
                    game: gamePos,
                    hex: hexPos,
                    button: e.button !== undefined ? e.button : 0
                };

                strategy.onClickEvent(payload);
            }
            return;
        }

        e.preventDefault();
        e.stopPropagation(); // Stop propagation on a real drag so the map ignores it completely.

        _onAreaSelected();
    }

    function _updateRect() {
        if (!_rectEl) return;
        let x = Math.min(_startX, _currentX);
        let y = Math.min(_startY, _currentY);
        let w = Math.abs(_currentX - _startX);
        let h = Math.abs(_currentY - _startY);
        _rectEl.style.left = x + 'px';
        _rectEl.style.top = y + 'px';
        _rectEl.style.width = w + 'px';
        _rectEl.style.height = h + 'px';
    }

    // ─── Core logic ──────────────────────────────────────────────────────────────

    /**
     * Convert viewport-space rectangle into a list of valid mine-deployment hex positions.
     * coordinateConverter.fromViewPortToGame expects viewport coords (clientX/clientY).
     */
    function _getValidHexesInRect() {
        // Game-space corners of the drawn rectangle
        let gameTopLeft = window.coordinateConverter.fromViewPortToGame({
            x: Math.min(_startClientX, _currentClientX),
            y: Math.min(_startClientY, _currentClientY)
        });
        let gameBottomRight = window.coordinateConverter.fromViewPortToGame({
            x: Math.max(_startClientX, _currentClientX),
            y: Math.max(_startClientY, _currentClientY)
        });

        // Note: fromViewPortToGame flips the Y axis (screen Y increases down,
        // game Y increases up), so bottom-right in screen = lowest Y in game space.
        let gameMinX = Math.min(gameTopLeft.x, gameBottomRight.x);
        let gameMaxX = Math.max(gameTopLeft.x, gameBottomRight.x);
        let gameMinY = Math.min(gameTopLeft.y, gameBottomRight.y);
        let gameMaxY = Math.max(gameTopLeft.y, gameBottomRight.y);

        let hexWidth = window.HexagonMath.getHexWidth();
        let hexRowHeight = window.HexagonMath.getHexRowHeight();

        let validHexes: Offset[] = [];
        let seen: Record<string, boolean> = {};

        // Step through game-space points and snap each to the nearest hex
        let stepX = hexWidth * 0.6;
        let stepY = hexRowHeight * 0.6;

        for (let gx = gameMinX; gx <= gameMaxX; gx += stepX) {
            for (let gy = gameMinY; gy <= gameMaxY; gy += stepY) {
                let hex = window.coordinateConverter.fromGameToHex({ x: gx, y: gy });
                if (!hex) continue;

                let key = hex.q + '_' + hex.r;
                if (seen[key]) continue;
                seen[key] = true;

                // Double-check hex centre is inside the game bounds
                let hexGame = window.coordinateConverter.fromHexToGame(hex);
                if (hexGame.x < gameMinX || hexGame.x > gameMaxX ||
                    hexGame.y < gameMinY || hexGame.y > gameMaxY) {
                    continue;
                }

                // Validate against mine deployment rules
                if (_deploymentSprites && window.validateMineDeploymentHex) {
                    if (!window.validateMineDeploymentHex(hex, _deploymentSprites)) continue;
                }

                validHexes.push(hex);
            }
        }

        return validHexes;
    }

    /**
     * Collect the player's own un-destroyed mines, sorted so un-deployed ones come first.
     */
    function _getPlayerMines() {
        return window.gamedata.ships.filter(function (ship: Ship) {
            return ship.mine &&
                ship.userid == window.gamedata.thisplayer &&
                !window.shipManager.isDestroyed(ship) &&
                window.gamedata.turn == 1 &&
                ship.spawned == -1 &&
                //PLACEMENT turn: a turn-2 mine slot picks its hexes during Turn 1's Deployment
                //phase, so it belongs in the bulk placement tool alongside the turn-1 mines.
                window.shipManager.getTurnPlaced(ship) <= window.gamedata.turn;
        }).sort(function (a, b) {
            // Prefer mines without a deploy move (not yet placed)
            let aHasDeploy = !!a.deploymove ? 1 : 0;
            let bHasDeploy = !!b.deploymove ? 1 : 0;
            return aHasDeploy - bHasDeploy;
        });
    }

    /**
     * Called when the player finishes drawing the rectangle.
     */
    function _onAreaSelected() {
        let validHexes = _getValidHexesInRect();

        if (validHexes.length === 0) {
            _showToast('No valid mine deployment hexes in drawn area.');
            return;
        }

        let mines = _getPlayerMines();

        if (mines.length === 0) {
            _showToast('You have no mines available to deploy.');
            return;
        }

        _showCountDialog(mines, validHexes);
    }

    /**
     * Show a dialog asking how many of each mine class to deploy.
     */
    function _showCountDialog(mines: Ship[], validHexes: Offset[]) {
        let existing = document.getElementById('mineDeployDialog');
        if (existing) (existing.parentNode as Node).removeChild(existing); // in the document

        // Group mines by class
        let groups: Any = {}; // Any: class name -> { name, mines, max, current }, read by key all over the dialog
        for (let i = 0; i < mines.length; i++) {
            let m = itemAt(mines, i);
            let c = m.shipClass;
            if (!groups[c]) groups[c] = { name: c, mines: [], max: 0, current: 0 };
            groups[c].mines.push(m);
            groups[c].max++;
        }

        let classNames = Object.keys(groups);
        classNames.sort();

        // Default: 0 per class, up to validHexes limit
        let initialTotal = 0;
        for (let j = 0; j < classNames.length; j++) {
            let g = groups[classNames[j]!];
            if (initialTotal < validHexes.length && g.max > 0) {
                g.current = 0;
                initialTotal++;
            } else {
                g.current = 0; // Area too small, starts at 0
            }
        }

        let dialog = document.createElement('div');
        dialog.id = 'mineDeployDialog';

        let html =
            '<div class="mine-deploy-dialog-inner">' +
            '<p class="mine-deploy-title">DEPLOY MINEFIELD</p>' +
            '<p class="mine-deploy-sub">Valid hexes in area: <strong>' + validHexes.length + '</strong></p>' +
            '<p class="mine-deploy-sub">Total available mines: <strong>' + mines.length + '</strong></p>' +
            '<div class="mine-deploy-group-list">';

        for (let k = 0; k < classNames.length; k++) {
            let gName = classNames[k]!;
            let grp = groups[gName];
            let safeId = gName.replace(/[^a-zA-Z0-9]/g, '');
            html +=
                '<div class="mine-deploy-row">' +
                '<div class="mine-deploy-name">' + gName + '</div>' +
                '<div class="mine-deploy-controls-sm">' +
                '<button class="mine-deploy-btn-sm btn-minus" data-class="' + gName + '">&#8722;</button>' +
                '<input type="text" class="mine-deploy-count" id="count_' + safeId + '" data-class="' + gName + '" value="' + grp.current + '">' +
                '<button class="mine-deploy-btn-sm btn-plus" data-class="' + gName + '">&#43;</button>' +
                '<button class="mine-deploy-btn-sm btn-max" data-class="' + gName + '">Max (' + grp.max + ')</button>' +
                '</div>' +
                '</div>';
        }

        html +=
            '</div>' +
            '<div class="mine-deploy-actions">' +
            '<button id="mineDeployConfirm" class="mine-deploy-btn">Deploy Selected</button>' +
            '<button id="mineDeployAll"     class="mine-deploy-btn" style="margin: 0 5px;">Deploy All</button>' +
            '<button id="mineDeployCancel"  class="mine-deploy-btn mine-deploy-btn-cancel">Cancel</button>' +
            '</div>' +
            '</div>';

        dialog.innerHTML = html;
        document.body.appendChild(dialog);

        // Bind events
        let minusBtns = dialog.querySelectorAll('.btn-minus');
        let plusBtns = dialog.querySelectorAll('.btn-plus');
        let countInputs = dialog.querySelectorAll('.mine-deploy-count');

        function _getTotalCurrent() {
            let t = 0;
            for (let c in groups) t += groups[c].current;
            return t;
        }

        function _updateDisplay(className: string) {
            let safeId = className.replace(/[^a-zA-Z0-9]/g, '');
            (document.getElementById('count_' + safeId) as HTMLInputElement).value = groups[className].current;
        }

        for (let mIdx = 0; mIdx < minusBtns.length; mIdx++) {
            (minusBtns[mIdx] as Element).addEventListener('click', function (e: Event) { // index < length
                let cName = (e.target as HTMLElement).getAttribute('data-class') as string; // the buttons carry data-class
                if (groups[cName].current > 0) {
                    groups[cName].current--;
                    _updateDisplay(cName);
                }
            });
        }

        for (let pIdx = 0; pIdx < plusBtns.length; pIdx++) {
            (plusBtns[pIdx] as Element).addEventListener('click', function (e: Event) { // index < length
                let cName = (e.target as HTMLElement).getAttribute('data-class') as string; // the buttons carry data-class
                if (groups[cName].current < groups[cName].max) {
                    groups[cName].current++;
                    _updateDisplay(cName);
                }
            });
        }

        let maxBtns = dialog.querySelectorAll('.btn-max');
        for (let maxIdx = 0; maxIdx < maxBtns.length; maxIdx++) {
            (maxBtns[maxIdx] as Element).addEventListener('click', function (e: Event) { // index < length
                let cName = (e.target as HTMLElement).getAttribute('data-class') as string; // the buttons carry data-class
                groups[cName].current = groups[cName].max;
                _updateDisplay(cName);
            });
        }

        for (let iIdx = 0; iIdx < countInputs.length; iIdx++) {
            let countEl = countInputs[iIdx] as HTMLInputElement; // iIdx < length

            // Handle free-typing
            countEl.addEventListener('input', function (e: Event) {
                let cName = (e.target as HTMLInputElement).getAttribute('data-class') as string; // the inputs carry data-class
                let val = parseInt((e.target as HTMLInputElement).value, 10);

                if (isNaN(val) || val < 0) val = 0;

                // Clamp to the max available for this type
                if (val > groups[cName].max) val = groups[cName].max;

                groups[cName].current = val;
                _updateDisplay(cName); // Restores properly formatted/clamped value
            });

            // Auto-select text on focus or double-click to easily overwrite
            function selectAll(e: Event) {
                (e.target as HTMLInputElement).select();
            }
            countEl.addEventListener('focus', selectAll);
            countEl.addEventListener('dblclick', selectAll);

            // Handle mouse wheel
            countEl.addEventListener('wheel', function (e: WheelEvent) {
                e.preventDefault();
                let cName = (e.target as HTMLInputElement).getAttribute('data-class') as string; // the inputs carry data-class

                if (e.deltaY < 0) {
                    // Scroll up = plus
                    if (groups[cName].current < groups[cName].max) {
                        groups[cName].current++;
                        _updateDisplay(cName);
                    }
                } else if (e.deltaY > 0) {
                    // Scroll down = minus
                    if (groups[cName].current > 0) {
                        groups[cName].current--;
                        _updateDisplay(cName);
                    }
                }
            }, { passive: false });
        }

        document.getElementById('mineDeployCancel')!.addEventListener('click', function () {
            _closeDialog();
        });

        document.getElementById('mineDeployAll')!.addEventListener('click', function () {
            for (let i = 0; i < classNames.length; i++) {
                let cName = classNames[i]!;
                groups[cName].current = groups[cName].max;
            }

            _closeDialog();

            let minesToDeploy: Ship[] = [];
            for (let c in groups) {
                let count = groups[c].current;
                let list = groups[c].mines;
                for (let j = 0; j < count; j++) {
                    minesToDeploy.push(list[j]);
                }
            }
            if (minesToDeploy.length > 0) {
                _deployMines(minesToDeploy, validHexes);
            }
        });

        document.getElementById('mineDeployConfirm')!.addEventListener('click', function () {
            _closeDialog();

            // Build the final array of exact mines to deploy
            let minesToDeploy: Ship[] = [];
            for (let c in groups) {
                let count = groups[c].current;
                let list = groups[c].mines;
                for (let i = 0; i < count; i++) {
                    minesToDeploy.push(list[i]);
                }
            }
            if (minesToDeploy.length > 0) {
                _deployMines(minesToDeploy, validHexes);
            }
        });
    }

    function _closeDialog() {
        let d = document.getElementById('mineDeployDialog');
        if (d) (d.parentNode as Node).removeChild(d); // in the document
    }

    /**
     * Place `minesToDeploy` randomly across `validHexes`, respecting no-stack preference.
     */
    function _deployMines(minesToDeploy: Ship[], validHexes: Offset[]) {
        let count = minesToDeploy.length;

        // Shuffle validHexes (Fisher-Yates)
        let shuffled: Any[] = validHexes.slice(); // Any: hexes (Offset) swapped and read by index
        for (let i = shuffled.length - 1; i > 0; i--) {
            let j = Math.floor(Math.random() * (i + 1));
            let tmp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = tmp;
        }

        // Build list of hexes to use (avoid stacking where possible)
        let usedKeys: Record<string, boolean> = {};
        let hexAssignments: (Offset | null)[] = []; // one entry per mine to deploy

        for (let m = 0; m < count; m++) {
            let assigned: Offset | null = null;

            // First pass: find a hex not yet used
            for (let h = 0; h < shuffled.length; h++) {
                let key = shuffled[h].q + '_' + shuffled[h].r;
                if (!usedKeys[key]) {
                    usedKeys[key] = true;
                    assigned = shuffled[h];
                    break;
                }
            }

            // Second pass: area too small — allow stacking, pick any
            if (!assigned) {
                assigned = shuffled[m % shuffled.length];
            }

            hexAssignments.push(assigned);
        }

        // Deploy each mine
        for (let k = 0; k < minesToDeploy.length; k++) {
            let mine = minesToDeploy[k];
            let hex = hexAssignments[k] as Offset; // TYPE-ODDITY: null/undefined only with no valid hex (shuffled empty)

            window.shipManager.movement.deploy(mine as Ship, hex); // k < minesToDeploy.length

            // Notify the active phase strategy so it can refresh the ship's movement UI
            let strategy = window.webglScene &&
                window.webglScene.phaseDirector &&
                window.webglScene.phaseDirector.phaseStrategy;
            if (strategy && strategy.onShipMovementChanged) {
                strategy.onShipMovementChanged({ ship: mine as Ship }); // k < minesToDeploy.length
            }
        }

        // Only show the commit button when ALL ships are validly deployed —
        // mirrors the check in DeploymentPhaseStrategy.onHexClicked
        let strategy = window.webglScene &&
            window.webglScene.phaseDirector &&
            window.webglScene.phaseDirector.phaseStrategy;
        let sprites = strategy && strategy.deploymentSprites;

        if (sprites && window.validateAllDeploymentGlobal) {
            if (window.validateAllDeploymentGlobal(window.gamedata, sprites)) {
                window.gamedata.showCommitButton();
            }
        }

        _showToast(minesToDeploy.length + ' mine(s) deployed. You can still move them individually.');

        // Unselect the currently selected mine (as requested)
        if (strategy && strategy.selectedShip && typeof strategy.deselectShip === 'function') {
            strategy.deselectShip(strategy.selectedShip);
        }
    }

    /**
     * Quick non-blocking status toast.
     */
    function _showToast(msg: string, duration?: number) {
        let existing = document.getElementById('mineDeployToast');
        if (existing) (existing.parentNode as Node).removeChild(existing); // in the document

        let toast = document.createElement('div');
        toast.id = 'mineDeployToast';
        toast.textContent = msg;
        document.body.appendChild(toast);

        let timeout = duration || 3000;
        setTimeout(function () {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, timeout);
    }

    // ─── Public API ───────────────────────────────────────────────────────────────

    /**
     * Set the deploymentSprites reference (called by DeploymentPhaseStrategy.activate).
     */
    function setDeploymentSprites(sprites: DeploymentSprite[] | null) {
        _deploymentSprites = sprites;
    }

    /**
     * Toggle mine-deployment mode on/off.
     */
    function toggle() {
        if (_active) {
            deactivate();
        } else {
            activate();
        }
    }

    function activate() {
        if (_active) return;
        _active = true;

        let btn = document.getElementById('mineDeployBtn');
        if (btn) btn.classList.add('active');

        _showToast('Select the area you wish to deploy mines by dragging the mouse.', 3000);

        let pageContainer = document.getElementById('pagecontainer');
        if (pageContainer) {
            pageContainer.addEventListener('pointerdown', _onPointerDown, { capture: true });
            pageContainer.addEventListener('pointermove', _onPointerMove, { capture: true, passive: false });
            pageContainer.addEventListener('pointerup', _onPointerUp, { capture: true });
        }

        // Automatically select an undeployed mine so its valid hexes (DeploymentIcon) display
        let mines = _getPlayerMines();
        if (mines.length > 0) {
            let strategy = window.webglScene &&
                window.webglScene.phaseDirector &&
                window.webglScene.phaseDirector.phaseStrategy;
            if (strategy && typeof strategy.setSelectedShip === 'function') {
                strategy.setSelectedShip(mines[0] as Ship); // mines.length > 0
            }
        }
    }

    function deactivate() {
        if (!_active) return;
        _active = false;
        _dragging = false;

        let btn = document.getElementById('mineDeployBtn');
        if (btn) btn.classList.remove('active');

        let pageContainer = document.getElementById('pagecontainer');
        if (pageContainer) {
            pageContainer.removeEventListener('pointerdown', _onPointerDown, { capture: true });
            pageContainer.removeEventListener('pointermove', _onPointerMove, { capture: true });
            pageContainer.removeEventListener('pointerup', _onPointerUp, { capture: true });
        }

        if (_rectEl) {
            _rectEl.style.display = 'none';
        }

        _closeDialog();

        let strategy = window.webglScene &&
            window.webglScene.phaseDirector &&
            window.webglScene.phaseDirector.phaseStrategy;

        if (strategy && strategy.selectedShip && typeof strategy.deselectShip === 'function') {
            strategy.deselectShip(strategy.selectedShip);
        }
    }

    function isActive() {
        return _active;
    }

    return {
        activate: activate,
        deactivate: deactivate,
        toggle: toggle,
        isActive: isActive,
        setDeploymentSprites: setDeploymentSprites
    };

}
