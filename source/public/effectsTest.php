<?php
/* The effects test page: game.php showing a made-up game (server/lib/EffectsTestScenario.php) whose
   current turn has one of each weapon effect, in its replay - press Play. Nothing is read from or
   written to the database. ?webgl1=1 tries the WebGL 1 board, V the 3D view, as in a game.
   The console lists each test case and what plays it; a case no ship class meets any more is a
   console error (scripts/effects-check.mjs fails on it). */
define('FV_EFFECTS_TEST', true);
require __DIR__ . '/game.php';
?>
<script>
window.fvEffectsTest = <?php echo json_encode(array('cases' => EffectsTestScenario::cases(), 'missing' => (object)EffectsTestScenario::missing())); ?>;
console.info('Effects test cases', window.fvEffectsTest.cases);
for (const [testCase, need] of Object.entries(window.fvEffectsTest.missing)) {
    console.error('Effects test: no ship class has what the case "' + testCase + '" needs: ' + need);
}
</script>
