<?php
/**
 * A player's customization of one ship's look (the lobby's Appearance), stored per ship in tac_ship_customization and
 * sent with the ship as $ship->customization (client-ts/renderer/playerEditable.ts ShipCustomization):
 *
 *     { "materials": { "Narn striped hull": "#7f3021" } }
 *
 * A player may set only what img/3d/ships.json marks player-editable for the ship's class, else its faction ("player"
 * marks, set in the ship editor and the showcase): allowed(). validate() checks a customization against them.
 */
class ShipCustomization
{
    /** The longest customization stored (its JSON). */
    const MAX_JSON = 8192;
    const MAX_NAME = 128;
    const FACTIONS_ENTRY = '_factions';

    /** img/3d/ships.json, read once per request. */
    private static $catalog = null;

    private static function catalog()
    {
        if (self::$catalog === null) {
            $file = dirname(__DIR__, 2) . '/public/img/3d/ships.json';
            $json = is_file($file) ? json_decode((string)file_get_contents($file), true) : null;
            self::$catalog = is_array($json) ? $json : array();
        }
        return self::$catalog;
    }

    /** For tests: the catalog to check against (null: the file again). */
    public static function setCatalog($catalog)
    {
        self::$catalog = $catalog;
    }

    /** The materials whose colour a player may set on the class: its own mark, else its faction's (true). */
    public static function allowedMaterials($phpclass, $faction)
    {
        $catalog = self::catalog();
        $own = isset($catalog[$phpclass]['player']['materials']) && is_array($catalog[$phpclass]['player']['materials'])
            ? $catalog[$phpclass]['player']['materials'] : array();
        $factionMarks = isset($catalog[self::FACTIONS_ENTRY][$faction]['player']['materials'])
            && is_array($catalog[self::FACTIONS_ENTRY][$faction]['player']['materials'])
            ? $catalog[self::FACTIONS_ENTRY][$faction]['player']['materials'] : array();
        $allowed = array();
        foreach (array_unique(array_merge(array_keys($factionMarks), array_keys($own))) as $name) {
            $mark = array_key_exists($name, $own) ? $own[$name] : $factionMarks[$name];
            if ($mark === true) $allowed[] = (string)$name;
        }
        sort($allowed);
        return $allowed;
    }

    /**
     * Checks a customization for a ship of the class: array(error or null, the customization as stored: materials
     * sorted by name; nothing set: an empty array). null is none.
     */
    public static function validate($phpclass, $faction, $given)
    {
        if ($given === null) return array(null, array());
        if (!is_array($given)) return array('A customization must be { materials: { name: "#rrggbb" } }.', null);
        foreach (array_keys($given) as $key) {
            if ($key !== 'materials') return array('A customization holds only material colours for now.', null);
        }
        $materials = isset($given['materials']) ? $given['materials'] : array();
        if (!is_array($materials)) return array('Customization materials must be { name: "#rrggbb" }.', null);
        $allowed = self::allowedMaterials($phpclass, $faction);
        $out = array();
        foreach ($materials as $name => $colour) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if (!in_array($name, $allowed, true)) return array('The colour of ' . $name . ' is not player-editable on this ship.', null);
            if (!is_string($colour) || !preg_match('/^#[0-9a-fA-F]{6}$/', $colour)) return array('Colour of ' . $name . ' must be #rrggbb.', null);
            $out[$name] = strtolower($colour);
        }
        ksort($out);
        return array(null, $out ? array('materials' => $out) : array());
    }

    /** The class's faction, as the game names it (a throwaway instance's). */
    public static function factionOf($phpclass)
    {
        if (!ShipPayload::isShipClass($phpclass)) return null;
        $ship = new $phpclass(-1, -1, '', 0);
        return isset($ship->faction) ? $ship->faction : null;
    }

    /** The customization of a ship about to be stored (validated; refused or empty: null, as JSON). */
    public static function forStoring($ship)
    {
        $claim = isset($ship->customization) ? $ship->customization : null;
        if (!$claim) return null;
        list($error, $clean) = self::validate($ship->phpclass, isset($ship->faction) ? $ship->faction : null, $claim);
        if ($error || !$clean) return null;
        $json = json_encode($clean);
        return strlen($json) <= self::MAX_JSON ? $json : null;
    }
}
