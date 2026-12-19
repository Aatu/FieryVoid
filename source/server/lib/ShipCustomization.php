<?php declare(strict_types=1);
/**
 * A player's customization of one ship's look (the lobby's Appearance), stored per ship in tac_ship_customization and
 * sent with the ship as $ship->customization (client-ts/renderer/playerEditable.ts ShipCustomization):
 *
 *     { "materials": { "Narn striped hull": "#7f3021" },
 *       "decal": { "Narn symbols": { "symbol": 45, "colour": "#e0c040", "clear": true }, "Ship number": { "text": "042" } } }
 *
 * A player may set only what img/3d/ships.json marks player-editable for the ship's class, else its faction ("player"
 * marks, set in the ship editor and the showcase): allowedMaterials, decalFieldAllowed. validate() checks a customization against them.
 */
class ShipCustomization
{
    /** The longest customization stored (its JSON). */
    const MAX_JSON = 8192;
    const MAX_NAME = 128;
    const FACTIONS_ENTRY = '_factions';
    /** The highest symbol number (a 32x32 sheet, modelDecal.ts DECAL_GRID_LIMITS); the client keeps it inside the sheet. */
    const MAX_SYMBOL = 1023;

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
    public static function setCatalog($catalog): void
    {
        self::$catalog = $catalog;
    }

    /** A mark of the class (its own, else its faction's), under a path in "player": array('materials', name) or array('decal', name, field). */
    private static function mark($phpclass, $faction, array $path)
    {
        $catalog = self::catalog();
        foreach (array(isset($catalog[$phpclass]['player']) ? $catalog[$phpclass]['player'] : null,
            isset($catalog[self::FACTIONS_ENTRY][$faction]['player']) ? $catalog[self::FACTIONS_ENTRY][$faction]['player'] : null) as $level) {
            foreach ($path as $key) $level = is_array($level) && array_key_exists($key, $level) ? $level[$key] : null;
            if (is_bool($level)) return $level;
        }
        return false;
    }

    /** The materials whose colour a player may set on the class: its own mark, else its faction's (true). */
    public static function allowedMaterials($phpclass, $faction): array
    {
        $catalog = self::catalog();
        $names = array();
        foreach (array(isset($catalog[$phpclass]['player']['materials']) ? $catalog[$phpclass]['player']['materials'] : null,
            isset($catalog[self::FACTIONS_ENTRY][$faction]['player']['materials']) ? $catalog[self::FACTIONS_ENTRY][$faction]['player']['materials'] : null) as $marks) {
            if (is_array($marks)) $names = array_merge($names, array_keys($marks));
        }
        $allowed = array();
        foreach (array_unique($names) as $name) if (self::mark($phpclass, $faction, array('materials', (string)$name))) $allowed[] = (string)$name;
        sort($allowed);
        return $allowed;
    }

    /** May a player set this field of a material's symbol on the class (symbol, colour, clear)? */
    public static function decalFieldAllowed($phpclass, $faction, $name, $field)
    {
        return self::mark($phpclass, $faction, array('decal', $name, $field));
    }

    /**
     * Checks a customization for a ship of the class: array(error or null, the customization as stored: sorted by name;
     * nothing set: an empty array). null is none. { materials: { name: "#rrggbb" }, decal: { name: { symbol: 0..1023,
     * colour: "#rrggbb", clear: bool } } }, each only where ships.json lets a player set it.
     */
    public static function validate($phpclass, $faction, $given): array
    {
        if ($given === null) return array(null, array());
        if (!is_array($given)) return array('A customization must be { materials: {...}, decal: {...} }.', null);
        foreach (array_keys($given) as $key) {
            if ($key !== 'materials' && $key !== 'decal') return array('A customization holds only material colours and symbols.', null);
        }
        $out = array();
        $materials = isset($given['materials']) ? $given['materials'] : array();
        if (!is_array($materials)) return array('Customization materials must be { name: "#rrggbb" }.', null);
        $allowed = self::allowedMaterials($phpclass, $faction);
        foreach ($materials as $name => $colour) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if (!in_array($name, $allowed, true)) return array('The colour of ' . $name . ' is not player-editable on this ship.', null);
            if (!is_string($colour) || !preg_match('/^#[0-9a-fA-F]{6}$/', $colour)) return array('Colour of ' . $name . ' must be #rrggbb.', null);
            $out['materials'][$name] = strtolower($colour);
        }
        $decal = isset($given['decal']) ? $given['decal'] : array();
        if (!is_array($decal)) return array('Customization symbols must be { name: { symbol, colour, clear } }.', null);
        foreach ($decal as $name => $fields) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if (!is_array($fields)) return array('The symbol of ' . $name . ' must be { symbol, colour, clear }.', null);
            foreach ($fields as $field => $value) {
                if (!in_array($field, ShipEditorSaving::PLAYER_DECAL_FIELDS, true)) return array('A symbol has no ' . $field . ' a player can set.', null);
                if (!self::decalFieldAllowed($phpclass, $faction, $name, $field)) return array('The symbol ' . $field . ' of ' . $name . ' is not player-editable on this ship.', null);
                if ($field === 'symbol' && (!is_int($value) || $value < 0 || $value > self::MAX_SYMBOL)) return array('Symbol of ' . $name . ' must be 0..' . self::MAX_SYMBOL . '.', null);
                if ($field === 'colour' && (!is_string($value) || !preg_match('/^#[0-9a-fA-F]{6}$/', $value))) return array('Symbol colour of ' . $name . ' must be #rrggbb.', null);
                if ($field === 'clear' && !is_bool($value)) return array('Transparent background of ' . $name . ' must be true or false.', null);
                if ($field === 'text' && !ShipEditorSaving::freeText($value)) return array('Text of ' . $name . ' must be at most ' . ShipEditorSaving::TEXT_MAX . ' characters.', null);
                // a pearl skin's colours (client-ts/renderer/modelPearl.ts): the nose's; the blotch layers' by index 0..3
                if ($field === 'pearlNose') {
                    if (!is_string($value) || !preg_match('/^#[0-9a-fA-F]{6}$/', $value)) return array('Nose colour of ' . $name . ' must be #rrggbb.', null);
                    $value = strtolower($value);
                }
                if ($field === 'pearlBlotches') {
                    if (!is_array($value) || !$value) return array('Blotch colours of ' . $name . ' must be { "0".."3": "#rrggbb" }.', null);
                    $colours = array();
                    foreach ($value as $index => $colour) {
                        if (!in_array((string)$index, array('0', '1', '2', '3'), true) || !is_string($colour) || !preg_match('/^#[0-9a-fA-F]{6}$/', $colour)) {
                            return array('Blotch colours of ' . $name . ' must be { "0".."3": "#rrggbb" }.', null);
                        }
                        $colours[(string)$index] = strtolower($colour);
                    }
                    ksort($colours);
                    $value = (object)$colours; // an object even for layer 0 alone
                }
                $out['decal'][$name][$field] = $field === 'colour' ? strtolower($value) : $value;
            }
            if (isset($out['decal'][$name])) ksort($out['decal'][$name]);
        }
        foreach (array('materials', 'decal') as $key) if (isset($out[$key])) ksort($out[$key]);
        return array(null, $out);
    }

    /** The class's faction, as the game names it (a throwaway instance's). */
    public static function factionOf(string $phpclass)
    {
        if (!ShipPayload::isShipClass($phpclass)) return null;
        $ship = new $phpclass(-1, -1, '', 0);
        return isset($ship->faction) ? $ship->faction : null;
    }

    /** The customization of a ship about to be stored (validated; refused or empty: null, as JSON). */
    public static function forStoring(BaseShip $ship)
    {
        $claim = isset($ship->customization) ? $ship->customization : null;
        if (!$claim) return null;
        list($error, $clean) = self::validate($ship->phpclass, isset($ship->faction) ? $ship->faction : null, $claim);
        if ($error || !$clean) return null;
        $json = json_encode($clean);
        return strlen($json) <= self::MAX_JSON ? $json : null;
    }
}
