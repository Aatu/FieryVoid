// The lobby's read-only stand-ins for game-only code, shared by gamelobby.php and the ship editor
// (shipEditor.php), which both open the React ship window outside a game. Moved here from
// gamelobby.php's inline script; loaded as a plain synchronous script at the same point.

/* Lobby weaponManager stub: predicate/data functions the React
   SystemIcon + SystemInfo render paths call. The lobby is read-only,
   so everything reads as idle/unloaded-order and the action functions
   are no-ops (SystemIcon's action branches are additionally gated off
   by gamephase -2 / gamedata.waiting).

   ⚠ THIS LIST DRIFTS. gamelobby.php does NOT bundle weaponManager.js -
   this object is the whole of `weaponManager` on this page. Any NEW
   `weaponManager.x()` call added to reactJs/system/* that is not behind
   a `gamedata.gamephase === -2` early return has to be added here too,
   or the lobby ship window dies with "x is not a function" and React
   reports "Ship window render failed for <ship>".

   SystemInfoButtons is safe by construction: canDoAnything, hasStyledMenu
   and render all return at gamephase -2 before reading any of this.
   SystemIcon is NOT - it calls straight through on every render. */
window.weaponManager =
{
    hasFiringOrder: function(){return false},
    isLoaded: function(){return true},
    isLoadedAlternate: function(){return false},
    isSelectedWeapon: function(){return false},
    getFiringOrder: function(){return null},
    getCalledShotInfo: function(){return null},
    selectAllWeapons: function(){}, //right-click select-all: nothing to select pre-game
    //Manual interception (MANUAL_INTERCEPTION_PLAN.md). Both are read by
    //SystemIcon with NO phase guard in front of them:
    //  isInterceptOnly       - the green "committed to defence" icon state,
    //                          evaluated for every system on every render (§11.3).
    //  canManuallyInterceptWith - the last clause of the weapon-select gate, and
    //                          `||` reaches it once the three phase clauses ahead
    //                          of it are false, which at gamephase -2 they always
    //                          are (Stage 4, §4.7a).
    //Nothing is declared pre-game, so both are flatly false.
    isInterceptOnly: function(){return false},
    canManuallyInterceptWith: function(){return false},
    //Meteor Defence (METEOR_DEFENCE_PLAN.md) - SystemIcon's amber "committed" state, read on
    //every render with no phase guard. Nothing is declared pre-game.
    hasMeteorDefence: function(){return false},
    getWeaponCurrentLoading: function(weapon)
    {
        /* Weapons enter the game fully loaded, so the icon load counter
           shows the ready state ("1/1", or "2/2" for normalload weapons).
           Plain normalload (the old stub) read "0/1" on standard weapons. */
        return weapon.normalload > 0 ? weapon.normalload : weapon.loadingtime;
    },
}

$(function(){
    window.shipManager.movement.isRolled = function(ship)
    {
        return false;
    }
});


$(function(){
    /* Lobby: your own purchased mines are always identified — there is
       no reveal mechanic pre-game, and blueprint ships have no .team so
       the game-side check would render every mine as an unknown "?". */
    if (window.MineStealth) {
        MineStealth.prototype.isMineRevealed = function () { return true; };
    }
});
