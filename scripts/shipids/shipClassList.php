<?php
/**
 * Every ship class the game can load: the BaseShip subclasses in the autoloader's class map under
 * server/model/ships/ (source/autoload.php). That is wider than ShipLoader's and checkShipData's
 * "file name == class name" list: a class whose file is named otherwise (lacannaReev.php declares
 * LacannaReeva) is not offered in the lobby, but an old game can still load it by its phpclass.
 * A file whose class name is mapped to ANOTHER file (Altarus_old.php declares Altarus too) is never
 * loaded and is left out.
 *
 * Returns array(class name => path relative to the repository root), sorted by class name.
 */
function shipClassList() {
    $root = dirname(__DIR__, 2);
    $map = file_get_contents($root . '/source/autoload.php');
    preg_match_all("#'([a-z0-9_]+)' => '(/server/model/ships/[^']+)'#", $map, $m, PREG_SET_ORDER);
    $classes = array();
    foreach ($m as $entry) {
        ob_start(); //some ship files echo stray bytes after their closing tag
        $ok = class_exists($entry[1]) && is_subclass_of($entry[1], 'BaseShip');
        ob_end_clean();
        if (!$ok) continue;
        $reflection = new ReflectionClass($entry[1]);
        if ($reflection->isAbstract()) continue;
        $classes[$reflection->getName()] = 'source' . $entry[2];
    }
    ksort($classes, SORT_STRING | SORT_FLAG_CASE);
    return $classes;
}
