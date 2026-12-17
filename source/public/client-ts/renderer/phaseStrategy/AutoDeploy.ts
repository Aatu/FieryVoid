// Port of client/renderer/phaseStrategy/AutoDeploy.js (published as window.AutoDeploy).
//
// A singleton module, as in the legacy file: createAutoDeploy() is the legacy IIFE (private state, returns an
// object of functions). Legacy globals are read from window at call time.
// Ported by the checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 14).

// --- The legacy file's header ---
/**
 * AutoDeploy - the "Auto-Deploy" button of the Deployment phase (TACTICAL_AI_PLAN.md section 5.2).
 *
 * The button sits at the bottom of #iniGui beside Deploy Minefield (gamedata.drawIniGUI draws it
 * while isOffered() says so). It asks the server where its FleetDeployer would stand the player's
 * fleet (autoDeploy.php - the same service the CPU opponent deploys with) and puts the units
 * there THROUGH THE SAME FUNCTIONS A MANUAL PLACEMENT USES, so each one looks and behaves exactly
 * as if the player had clicked it into place.
 *
 * ⭐ IT NEVER COMMITS THE PHASE. Nothing is written on the server; the player can move any unit,
 * change facing and speed, press Auto-Deploy again, and commits by hand as always.
 *
 * Not placed by it (FleetDeployer has the same list): mines - they have Deploy Minefield - bases,
 * OSATs, terrain, reinforcements arriving from hyperspace, and craft queued to start docked.
 *
 * The feature flag reaches the page as window.fvFeatures.autoDeploy (game.php prints it only when
 * the flag is on for this player); the server checks it again on every request.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { Ship } from '../../model/ship';
type Any = any;

/** One unit's place in autoDeploy.php's plan (FleetDeployer: hex x/y, facing, speed, group). */
interface AutoDeployPlacement {
    shipid: number;
    x: number;
    y: number;
    facing: number;
    speed: number;
    group: number;
}

/** autoDeploy.php's answer: the plan, or an error (with a log id). */
interface AutoDeployReply {
    placements?: AutoDeployPlacement[];
    error?: string;
    logid?: number | string;
}

export function createAutoDeploy() {

    let _busy = false;

    /* Shuffle: Deploy always gives the standard layout (seed 0), so pressing it twice changes
       nothing. Shuffle asks for the next variant instead - the server mirrors the wings, changes
       which battlegroup stands where and re-deals the places among hulls of one size class - and
       lays the WHOLE fleet out again, since a variant of only the units not yet placed would not
       be one. Counts up, so each press differs from the one before. */
    let _shuffleSeed = 0;

    function _strategy() {
        return window.webglScene && window.webglScene.phaseDirector && window.webglScene.phaseDirector.phaseStrategy;
    }

    //The player's units Auto-Deploy may place this phase, placed already or not.
    function _units() {
        return window.gamedata.ships.filter(function (ship: Ship) {
            if (!window.gamedata.isMyShip(ship) || window.shipManager.isDestroyed(ship)) return false;
            if (ship.mine || ship.base || ship.smallBase || ship.osat) return false;
            if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return false;
            if (window.shipManager.getTurnPlaced(ship) != window.gamedata.turn) return false;
            if (window.shipManager.isArrivingReinforcement(ship)) return false;
            if (ship.pendingDeployDock || ship.pendingLcvDeployDock || ship.removed) return false;
            return !!(ship.movement && ship.movement.length);
        });
    }

    function isOffered() {
        if (!window.fvFeatures || !window.fvFeatures.autoDeploy) return false;
        if (window.gamedata.gamephase !== -1 || window.gamedata.waiting || window.gamedata.replay) return false;
        if (window.gamedata.status && window.gamedata.status !== "ACTIVE") return false;
        return _units().length > 0;
    }

    /* How many battlegroups the fleet can form - the server's rule (FleetDeployer anchors): one
       per Capital or Enormous hull, or with none, per hull of the largest size present. Only a
       hint for the panel: the server clamps whatever is asked, slot by slot. */
    function _maxGroups(units: Ship[]) {
        let most = 1;
        let bySlot: Record<string, number[]> = {}; // slot -> size classes
        units.forEach(function (ship: Ship) {
            if (ship.flight) return;
            (bySlot[ship.slot] = bySlot[ship.slot] || []).push(ship.shipSizeClass);
        });
        Object.keys(bySlot).forEach(function (slot) {
            let sizes = bySlot[slot] as number[]; // a key of bySlot
            let anchor = Math.min(3, Math.max.apply(null, sizes));
            most = Math.max(most, sizes.filter(function (size: number) { return size >= anchor; }).length);
        });
        return most;
    }

    function onButtonClicked() {
        if (_busy || !isOffered()) return;

        let units = _units();
        let maxGroups = _maxGroups(units);
        let anyPlaced = units.some(function (ship: Ship) { return !!ship.deploymove; });

        //Nothing to choose: one possible battlegroup and nothing placed yet.
        if (maxGroups <= 1 && !anyPlaced) {
            _request(1, false, 0);
            return;
        }

        _showPanel(maxGroups, anyPlaced);
    }

    function _closePanel() {
        let panel = document.getElementById('autoDeployDialog');
        if (panel) (panel.parentNode as Node).removeChild(panel); // in the document
    }

    function _showPanel(maxGroups: number, anyPlaced?: boolean) {
        _closePanel();

        let panel = document.createElement('div');
        panel.id = 'autoDeployDialog';

        let html = '<div class="mine-deploy-dialog-inner">'
            + '<p class="mine-deploy-title">AUTO-DEPLOY</p>'
            + '<p class="mine-deploy-sub">Places your fleet in formation. You can adjust it afterwards, and you commit as usual. Shuffle lays the whole fleet out again in a different arrangement.</p>';

        if (maxGroups > 1) {
            html += '<div class="mine-deploy-row">'
                + '<div class="mine-deploy-name">Battlegroups</div>'
                + '<div class="mine-deploy-controls-sm">'
                + '<button type="button" class="mine-deploy-btn-sm" data-step="-1">&#8722;</button>'
                + '<input type="text" class="mine-deploy-count" id="autoDeployGroups" value="1" readonly aria-label="Battlegroups">'
                + '<button type="button" class="mine-deploy-btn-sm" data-step="1">&#43;</button>'
                + '<button type="button" class="mine-deploy-btn-sm btn-max" data-step="max">Max (' + maxGroups + ')</button>'
                + '</div></div>';
        }

        if (anyPlaced) {
            html += '<label class="auto-deploy-check"><input type="checkbox" id="autoDeployReplace"> Replace units I have already placed</label>';
        }

        html += '<div class="mine-deploy-actions">'
            + '<button type="button" id="autoDeployConfirm" class="mine-deploy-btn">Deploy</button>'
            + '<button type="button" id="autoDeployShuffle" class="mine-deploy-btn" title="Lay the whole fleet out again in a different arrangement. Press again for another.">Shuffle</button>'
            + '<button type="button" id="autoDeployCancel" class="mine-deploy-btn mine-deploy-btn-cancel">Cancel</button>'
            + '</div></div>';

        panel.innerHTML = html;
        document.body.appendChild(panel);

        let groupsInput = document.getElementById('autoDeployGroups') as HTMLInputElement; // TYPE-ODDITY: null when maxGroups <= 1 (no step buttons then; the confirm handlers check it)
        Array.prototype.forEach.call(panel.querySelectorAll('[data-step]'), function (button) {
            button.addEventListener('click', function () {
                let step = button.getAttribute('data-step');
                let value = parseInt(groupsInput.value, 10) || 1;
                value = (step === 'max') ? maxGroups : value + parseInt(step, 10);
                groupsInput.value = Math.max(1, Math.min(maxGroups, value)) as unknown as string; // TYPE-ODDITY: a number, the DOM stringifies it
            });
        });

        document.getElementById('autoDeployCancel')!.addEventListener('click', _closePanel);
        document.getElementById('autoDeployConfirm')!.addEventListener('click', function () {
            let groups = groupsInput ? (parseInt(groupsInput.value, 10) || 1) : 1;
            let replaceBox = document.getElementById('autoDeployReplace') as HTMLInputElement | null; // only when a unit is placed
            let replace = !!(replaceBox && replaceBox.checked);
            _closePanel();
            _request(groups, replace, 0);
        });
        //Shuffle keeps the panel open, so the player can press it until a layout suits them.
        document.getElementById('autoDeployShuffle')!.addEventListener('click', function () {
            if (_busy) return; //a press while a plan is out would count the seed and drop the request, skipping a layout
            let groups = groupsInput ? (parseInt(groupsInput.value, 10) || 1) : 1;
            _shuffleSeed++;
            _request(groups, true, _shuffleSeed);
        });
    }

    function _request(groups: number, replace: boolean | undefined, seed: number) {
        if (_busy) return; //one plan at a time - Shuffle can be pressed faster than the server answers
        let units = _units();
        let ids: number[] = [];
        let occupied: { q: number; r: number; flight: boolean }[] = [];

        units.forEach(function (ship: Ship) {
            if (ship.deploymove && !replace) return;
            ids.push(ship.id);
        });

        /* What stands where already and is NOT in the database yet: every unit of the player's
           own that has been placed this phase and is staying put - kept units of this list, and
           the mines, bases and OSATs Auto-Deploy never moves. */
        let moving: Record<string, boolean> = {};
        ids.forEach(function (id) { moving[id] = true; });
        window.gamedata.ships.forEach(function (ship: Ship) {
            if (!window.gamedata.isMyShip(ship) || !ship.deploymove || moving[ship.id]) return;
            let hex = new window.hexagon.Offset(ship.deploymove.position);
            occupied.push({ q: hex.q, r: hex.r, flight: !!(ship.flight || ship.mine) });
        });

        if (ids.length === 0) {
            _toast('Every unit is already placed. Tick "Replace units I have already placed" to lay the fleet out again.');
            return;
        }

        _busy = true;
        window.$.ajax({
            type: 'POST',
            url: 'autoDeploy.php',
            contentType: 'application/json; charset=utf-8',
            dataType: 'json',
            data: JSON.stringify({ gameid: window.gamedata.gameid, groups: groups, seed: seed || 0, ships: ids, occupied: occupied }),
            timeout: 20000
        }).done(function (response: AutoDeployReply | null) {
            _busy = false;
            if (!response || response.error || !response.placements) {
                _toast((response && response.error) ? String(response.error) : 'Auto-Deploy failed.');
                return;
            }
            _apply(response.placements, ids.length, seed > 0);
        }).fail(function () {
            _busy = false;
            _toast('Auto-Deploy could not reach the server.');
        });
    }

    /* Put the units where the plan says - each through shipManager.movement.deploy and
       onShipMovementChanged, the two calls a hex click makes (DeploymentPhaseStrategy.onHexClicked).
       Facing and speed are then written onto the unit's own deploy move, which is what the
       deployment turn / speed arrows edit. */
    function _apply(placements: AutoDeployPlacement[], asked: number, shuffled?: boolean) {
        if (window.gamedata.gamephase !== -1 || window.gamedata.waiting) return; //the phase moved on while the request was out

        let strategy = _strategy();
        let allowed: Record<string, Ship> = {};
        _units().forEach(function (ship: Ship) { allowed[ship.id] = ship; });

        let placed = 0;
        placements.forEach(function (place: AutoDeployPlacement) {
            let ship = allowed[place.shipid];
            if (!ship) return;

            window.shipManager.movement.deploy(ship, new window.hexagon.Offset(place.x, place.y));
            if (!ship.deploymove) return;

            ship.deploymove.facing = place.facing;
            ship.deploymove.heading = place.facing;
            ship.deploymove.speed = place.speed;

            if (strategy && strategy.onShipMovementChanged && strategy.shipIconContainer && strategy.shipIconContainer.getByShip(ship)) {
                strategy.onShipMovementChanged({ ship: ship });
            }
            placed++;
        });

        if (strategy) {
            //The selected unit's facing / speed arrows have to follow it to its new hex.
            if (strategy.selectedShip && allowed[strategy.selectedShip.id] && typeof strategy.drawMovementUI === 'function') {
                strategy.drawMovementUI(strategy.selectedShip);
            }

            //The commit button is armed exactly as a manual placement arms it: only once every
            //unit that must be placed this phase validly is.
            if (strategy.deploymentSprites && window.validateAllDeploymentGlobal
                && window.validateAllDeploymentGlobal(window.gamedata, strategy.deploymentSprites)) {
                window.gamedata.showCommitButton();
            }
        }

        if (placed === 0) {
            _toast('Auto-Deploy found no room for your units in the deployment zone.');
        } else if (placed < asked) {
            _toast('Fleet auto-deployed, but ' + (asked - placed) + ' unit(s) found no room - place them by hand, then commit.', 6000);
        } else {
            _toast(shuffled ? 'Fleet shuffled - press Shuffle again for another layout.' : 'Fleet auto-deployed - adjust and commit when ready.');
        }
    }

    //A passive notice: fades by itself, takes no clicks (the Deploy Minefield toast's look).
    function _toast(message: string, duration?: number) {
        let existing = document.getElementById('autoDeployToast');
        if (existing) (existing.parentNode as Node).removeChild(existing); // in the document

        let toast = document.createElement('div');
        toast.id = 'autoDeployToast';
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(function () {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, duration || 4000);
    }

    return {
        isOffered: isOffered,
        onButtonClicked: onButtonClicked,
        close: _closePanel
    };
}
