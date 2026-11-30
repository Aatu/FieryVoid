/**
 * The movement UI's markup, as game.php has it (#shipMovementUI and its icons, comments dropped), for
 * the UI/shipMovement.js comparison test. Copy again from game.php if the page's markup changes.
 */
export const SHIP_MOVEMENT_MARKUP = `
<div id="shipMovementUI">
<div id="move" class="movement-icon" data-movement-type="Move">
<div class="centercontainer">
<span class="speedvalue value centercontent">00</span>
</div>
<canvas id="movecanvas" width="50" height="50"></canvas>
</div>
<div id="turnright" class="movement-icon" data-movement-type="Turn Right">
<canvas id="turnrightcanvas" width="40" height="40"></canvas>
</div>
<div id="turnleft" class="movement-icon" data-movement-type="Turn Left">
<canvas id="turnleftcanvas" width="40" height="40"></canvas>
</div>
<div id="extendTurnRight" class="movement-icon" data-movement-type="Begin Extended Turn">
<canvas id="extendTurnRightCanvas" width="40" height="40"></canvas>
</div>
<div id="extendTurnLeft" class="movement-icon" data-movement-type="Begin Extended Turn">
<canvas id="extendTurnLeftCanvas" width="40" height="40"></canvas>
</div>
<div id="completeExtendTurnRight" class="movement-icon" data-movement-type="Complete Extended Turn">
<canvas id="completeExtendTurnRightCanvas" width="40" height="40"></canvas>
</div>
<div id="completeExtendTurnLeft" class="movement-icon" data-movement-type="Complete Extended Turn">
<canvas id="completeExtendTurnLeftCanvas" width="40" height="40"></canvas>
</div>
<div id="turnIntoPivotLeft" class="movement-icon" data-movement-type="Turn Into Pivot">
<canvas id="turnIntoPivotLeftCanvas" width="40" height="40"></canvas>
</div>
<div id="turnIntoPivotRight" class="movement-icon" data-movement-type="Turn Into Pivot">
<canvas id="turnIntoPivotRightCanvas" width="40" height="40"></canvas>
</div>
<div id="graviticTurnRight" class="movement-icon" data-movement-type="Gravitic Turn Right">
<canvas id="graviticTurnRightCanvas" width="40" height="40"></canvas>
</div>
<div id="graviticTurnLeft" class="movement-icon" data-movement-type="Gravitic Turn Left">
<canvas id="graviticTurnLeftCanvas" width="40" height="40"></canvas>
</div>
<div id="slipright" class="movement-icon" data-movement-type="Slip Right">
<canvas id="sliprightcanvas" width="30" height="30"></canvas>
</div>
<div id="slipleft" class="movement-icon" data-movement-type="Slip Left">
<canvas id="slipleftcanvas" width="30" height="30"></canvas>
</div>
<div id="pivotright" class="movement-icon" data-movement-type="Pivot Right">
<canvas id="pivotrightcanvas" width="40" height="40"></canvas>
</div>
<div id="pivotRightActive" class="movement-icon" data-movement-type="Stop Pivoting">
<canvas id="pivotRightActiveCanvas" width="40" height="40"></canvas>
</div>
<div id="pivotleft" class="movement-icon" data-movement-type="Pivot Left">
<canvas id="pivotleftcanvas" width="40" height="40"></canvas>
</div>
<div id="pivotLeftActive" class="movement-icon" data-movement-type="Stop Pivoting">
<canvas id="pivotLeftActiveCanvas" width="40" height="40"></canvas>
</div>
<div id="rotateleft" class="movement-icon" data-movement-type="Port Rotation">
<canvas id="rotateleftcanvas" width="40" height="40"></canvas>
</div>
<div id="rotateright" class="movement-icon" data-movement-type="Starboard Rotation">
<canvas id="rotaterightcanvas" width="40" height="40"></canvas>
</div>
<div id="accelerate" class="movement-icon" data-movement-type="Accelerate">
<canvas id="acceleratecanvas" width="40" height="40"></canvas>
</div>
<div id="deaccelerate" class="movement-icon" data-movement-type="Decelerate">
<canvas id="deacceleratecanvas" width="40" height="40"></canvas>
</div>
<div id="morejink" class="movement-icon" data-movement-type="Increase Jinking">
<canvas id="morejinkcanvas" width="16" height="16"></canvas>
</div>
<div id="lessjink" class="movement-icon" data-movement-type="Decrease Jinking">
<canvas id="lessjinkcanvas" width="16" height="16"></canvas>
</div>
<div id="roll" class="movement-icon" data-movement-type="Roll">
<canvas id="rollcanvas" width="40" height="40"></canvas>
</div>
<div id="rollActive" class="movement-icon" data-movement-type="Roll">
<canvas id="rollActivecanvas" width="40" height="40"></canvas>
</div>
<div id="emergencyroll" class="movement-icon" data-movement-type="Emergency Roll">
<canvas id="emergencyrollcanvas" width="40" height="40"></canvas>
</div>
<div id="halfphase" class="movement-icon" data-movement-type="Half-Phase">
<canvas id="halfphasecanvas" width="50" height="50"></canvas>
</div>
<div id="charge" class="movement-icon" data-movement-type="Charge">
<canvas id="chargecanvas" width="40" height="40"></canvas>
</div>
<div id="warLeader" class="movement-icon" data-movement-type="War Leader">
<canvas id="warLeadercanvas" width="40" height="40"></canvas>
</div>
<div id="gravRotate" class="movement-icon" data-movement-type="Rotate Gravitic Drive">
<canvas id="gravRotatecanvas" width="40" height="40"></canvas>
</div>
<div id="redline" class="movement-icon" data-movement-type="Afterburners">
<canvas id="redlinecanvas" width="40" height="40"></canvas>
</div>
<div id="jink" class="movement-icon" data-movement-type="Jinking">
<div class="centercontainer">
<span class="jinkvalue value centercontent">0</span>
</div>
<canvas id="jinkcanvas" width="40" height="40"></canvas>
</div>
<div id="evade" class="movement-icon" data-movement-type="Evade">
<canvas id="evadecanvas" width="40" height="40"></canvas>
</div>
<div id="contraction" class="movement-icon" data-movement-type="Contraction">
<div class="centercontainer">
<span class="contractionvalue value centercontent">0</span>
</div>
<canvas id="contractioncanvas" width="40" height="40"></canvas>
</div>
<div id="morecontraction" class="movement-icon" data-movement-type="Increase Contraction">
<canvas id="morecontractioncanvas" width="16" height="16"></canvas>
</div>
<div id="lesscontraction" class="movement-icon" data-movement-type="Decrease Contraction">
<canvas id="lesscontractioncanvas" width="16" height="16"></canvas>
</div>
<div id="cancel" class="movement-icon" data-movement-type="Cancel Last Move">
<canvas id="cancelcanvas" width="30" height="30"></canvas>
</div>
<div id="minesweep" class="movement-icon" data-movement-type="Start Minesweeping Mode">
<canvas id="minesweepcanvas" width="40" height="40"></canvas>
</div>
<div id="detach" class="movement-icon" data-movement-type="Detach" style="filter: hue-rotate(200deg) scaleX(-1);">
<canvas id="detachcanvas" width="50" height="50"></canvas>
</div>
</div>
`;
