<?php
/**
 * Ship editor (shipEditor.php): saving what the game's client reads about the 3D models (the server
 * itself uses none of it): a ship class's model, scale, height, material colours, spinning part and system positions, its entry in
 * img/3d/ships.json (client-ts/renderer/shipModelCatalog.ts). The editor saves through shipEditorSave.php.
 *
 * This writes into the public folder, so it is for a local server only:
 *   - the shipEditorSave feature flag must be on in varconfig.php (Features.php; absent = off, so
 *     a server whose varconfig does not set it, the live one, never writes);
 *   - and the request must be addressed to localhost / 127.0.0.1 (a second guard: the host name
 *     comes from the request, so the flag is what really keeps it off elsewhere).
 * The caller checks the login; the entry is merged into what the file already holds.
 *
 * Where: $ship_editor_public_dir in varconfig.php if set (the local Docker's PHP runs on a synced
 * copy of the repo, so it points at the repo itself), else the public folder PHP runs from.
 */
class ShipEditorSaving
{
    const LOCAL_HOSTS = array('localhost', '127.0.0.1', '[::1]');
    const MAX_MATERIALS = 64;
    const MAX_NAME = 128;
    /** As MAX_SPIN_RPM in client-ts/renderer/shipModelCatalog.ts. */
    const MAX_SPIN_RPM = 60;
    const MAX_SYSTEMS = 500;
    /** Farthest a system may sit from the model's origin, in model units. */
    const MAX_SYSTEM_COORDINATE = 100000;
    const CATALOG = 'img/3d/ships.json';
    // .gltf (the editor lists only those: shared textures), and .glb for the classes already on one
    const MODEL_PATH = '#^img/3d/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.(?:glb|gltf)$#';

    /** The public folder to save under. */
    public static function publicDir($fallback)
    {
        global $ship_editor_public_dir;
        return isset($ship_editor_public_dir) && is_string($ship_editor_public_dir) && is_dir($ship_editor_public_dir)
            ? $ship_editor_public_dir : $fallback;
    }

    /** Is saving allowed for this request? */
    public static function canSave($host = null): bool
    {
        if (!Features::enabled('shipEditorSave')) return false;
        if ($host === null) $host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '';
        $name = strtolower(preg_replace('/:\d+$/', '', (string)$host));
        return in_array($name, self::LOCAL_HOSTS, true);
    }

    /**
     * Saves a class's entry in img/3d/ships.json: $input = { phpclass, model: "img/3d/...glb" or null,
     * scale, height, materials: { name: "#rrggbb" }, spin, systems: { systemId: [x, y, z] } }. systems
     * not sent keeps the entry's. A null model takes the class's model away (its image is drawn) with
     * its scale, height, colours, spin and system positions (which are in the model's frame); what
     * else the entry holds is kept. Returns array(httpStatus, replyArray).
     */
    public static function saveShip($publicDir, $input): array
    {
        $phpclass = is_array($input) && isset($input['phpclass']) ? $input['phpclass'] : null;
        if (!is_string($phpclass) || !preg_match('/^[A-Za-z0-9_]{1,100}$/', $phpclass) || $phpclass === self::FACTIONS_ENTRY) {
            return array(400, array('error' => 'Not a ship class.'));
        }
        // the fighters' launch path (img/3d/ships.json "launch", renderer/shipModelCatalog.ts LaunchSettings);
        // "_default" is no class: its entry holds only the defaults' launch
        // ...and their docking path ("dock": the same settings, kept apart)
        $paths = array(); //'launch' / 'dock' => the settings sent (null: none), for those sent
        foreach (array('launch', 'dock') as $pathKey) {
            if (!array_key_exists($pathKey, $input)) continue;
            list($error, $paths[$pathKey]) = self::launch($input[$pathKey]);
            if ($error) return array(400, array('error' => $error));
        }
        // the procedural asteroids' look (client-ts/renderer/asteroids3D.ts AsteroidSettings): "_default"'s the default,
        // an asteroid class's its own over it (only what differs). Sent alone it changes nothing else of the entry.
        $asteroidsSent = array_key_exists('asteroids', $input);
        if ($asteroidsSent) {
            list($error, $asteroids) = self::asteroids($input['asteroids']);
            if ($error) return array(400, array('error' => $error));
        }
        $model = isset($input['model']) ? $input['model'] : null;
        $modelSent = array_key_exists('model', $input);
        if ($phpclass === self::DEFAULT_ENTRY) $model = null;
        if ($model !== null) {
            if (!is_string($model) || !preg_match(self::MODEL_PATH, $model)) {
                return array(400, array('error' => 'Not a model path under img/3d.'));
            }
            if (!is_file($publicDir . '/' . $model)) return array(404, array('error' => 'No such model: ' . $model));
            $scale = isset($input['scale']) ? $input['scale'] : null;
            $height = isset($input['height']) ? $input['height'] : null;
            if ((!is_int($scale) && !is_float($scale)) || !is_finite($scale) || $scale <= 0 || $scale > 100) {
                return array(400, array('error' => 'Scale must be a number above 0, at most 100.'));
            }
            if ((!is_int($height) && !is_float($height)) || !is_finite($height) || abs($height) > 1000) {
                return array(400, array('error' => 'Height must be a number from -1000 to 1000.'));
            }
            list($error, $materials) = self::materials(isset($input['materials']) ? $input['materials'] : array());
            if ($error) return array(400, array('error' => $error));
            list($error, $spin) = self::spin(isset($input['spin']) ? $input['spin'] : null);
            if ($error) return array(400, array('error' => $error));
            $camoSent = array_key_exists('camo', $input);
            if ($camoSent) {
                list($error, $camo) = self::camo($input['camo']);
                if ($error) return array(400, array('error' => $error));
            }
            $decalSent = array_key_exists('decal', $input);
            if ($decalSent) {
                list($error, $decal) = self::decal($input['decal']);
                if ($error) return array(400, array('error' => $error));
            }
            $textSent = array_key_exists('text', $input);
            if ($textSent) {
                list($error, $text) = self::text($input['text']);
                if ($error) return array(400, array('error' => $error));
            }
            $pearlSent = array_key_exists('pearl', $input);
            if ($pearlSent) {
                list($error, $pearl) = self::pearl($input['pearl']);
                if ($error) return array(400, array('error' => $error));
            }
            $playerSent = array_key_exists('player', $input);
            if ($playerSent) {
                list($error, $player) = self::player($input['player']);
                if ($error) return array(400, array('error' => $error));
            }
            $systemsSent = array_key_exists('systems', $input);
            if ($systemsSent) {
                list($error, $systems) = self::systems($input['systems']);
                if ($error) return array(400, array('error' => $error));
            }
        }

        $file = $publicDir . '/' . self::CATALOG;
        $catalog = array();
        if (is_file($file)) {
            $old = json_decode((string)file_get_contents($file), true);
            if (is_array($old)) $catalog = $old;
        }
        $entry = isset($catalog[$phpclass]) && is_array($catalog[$phpclass]) ? $catalog[$phpclass] : array();
        if ($phpclass === self::DEFAULT_ENTRY) {
            foreach ($paths as $pathKey => $settings) {
                if ($settings) $entry[$pathKey] = $settings;
                else unset($entry[$pathKey]);
            }
        } else if ($model === null && !$modelSent && $asteroidsSent) {
            // the look alone: the entry's model settings kept
        } else if ($model === null) {
            unset($entry['model'], $entry['scale'], $entry['height'], $entry['materials'], $entry['spin'], $entry['systems'], $entry['launch'], $entry['dock'], $entry['camo'], $entry['decal'], $entry['text'], $entry['pearl'], $entry['player']);
        } else {
            foreach ($paths as $pathKey => $settings) {
                if ($settings) $entry[$pathKey] = $settings;
                else unset($entry[$pathKey]);
            }
            $entry['model'] = $model;
            $entry['scale'] = $scale;
            $entry['height'] = $height;
            if ($materials) $entry['materials'] = $materials;
            else unset($entry['materials']);
            if ($spin) $entry['spin'] = $spin;
            else unset($entry['spin']);
            if ($systemsSent) {
                if ($systems) $entry['systems'] = $systems;
                else unset($entry['systems']);
            }
            if ($camoSent) {
                if ($camo) $entry['camo'] = $camo;
                else unset($entry['camo']);
            }
            if ($decalSent) {
                if ($decal) $entry['decal'] = $decal;
                else unset($entry['decal']);
            }
            if ($textSent) {
                if ($text) $entry['text'] = $text;
                else unset($entry['text']);
            }
            if ($pearlSent) {
                if ($pearl) $entry['pearl'] = $pearl;
                else unset($entry['pearl']);
            }
            if ($playerSent) {
                if ($player) $entry['player'] = $player;
                else unset($entry['player']);
            }
        }
        if ($asteroidsSent) {
            if ($asteroids) $entry['asteroids'] = $asteroids;
            else unset($entry['asteroids']);
        }
        if ($entry) $catalog[$phpclass] = $entry;
        else unset($catalog[$phpclass]);
        ksort($catalog);
        // ids 0, 1, 2... would otherwise be written as a list
        foreach ($catalog as $class => $kept) {
            if (is_array($kept) && isset($kept['systems']) && is_array($kept['systems'])) $catalog[$class]['systems'] = (object)$kept['systems'];
        }

        if (!self::write($file, (object)$catalog)) return array(500, array('error' => 'Could not write ' . self::CATALOG . '.'));
        return array(200, array('file' => self::CATALOG, 'entry' => $entry ? $entry : null));
    }

    /** The launch settings' keys and their ranges (shipModelCatalog.ts LAUNCH_LIMITS). */
    const LAUNCH_LIMITS = array(
        'run' => array(0, 500), 'approach' => array(0, 500), 'curve' => array(0, 2), 'lift' => array(-500, 500), 'flightMs' => array(100, 10000),
        'gapMs' => array(0, 5000), 'startSize' => array(0.01, 1), 'settle' => array(0, 1), 'ease' => array(1, 8)
    );
    const DEFAULT_ENTRY = '_default';
    /** The factions' palettes (shipModelCatalog.ts FACTIONS_ENTRY): { faction: { materials: { name: "#rrggbb" } } }. */
    const FACTIONS_ENTRY = '_factions';

    /**
     * Saves a faction's palette and camo defaults (the showcase, client-ts/editor/factionPalette.ts): $input = { faction,
     * palette: { name: "#rrggbb" }, camo: { name: { random, turn, mirror, scale } }, decal: { name: { grid, symbol, colour,
     * clear } } }, into img/3d/ships.json's
     * "_factions". Either not sent is kept; an empty one taken away (and the faction's entry, if nothing is left); the
     * other factions and every class are kept. Returns array(httpStatus, replyArray).
     */
    public static function saveFaction($publicDir, $input): array
    {
        $faction = is_array($input) && isset($input['faction']) ? $input['faction'] : null;
        if (!is_string($faction) || $faction === '' || strlen($faction) > self::MAX_NAME || preg_match('/[\x00-\x1f\x7f]/', $faction)) {
            return array(400, array('error' => 'Not a faction name.'));
        }
        $paletteSent = array_key_exists('palette', $input);
        if ($paletteSent) {
            list($error, $materials) = self::materials($input['palette'] === null ? array() : $input['palette']);
            if ($error) return array(400, array('error' => $error));
        }
        $camoSent = array_key_exists('camo', $input);
        if ($camoSent) {
            list($error, $camo) = self::camo($input['camo']);
            if ($error) return array(400, array('error' => $error));
        }
        $decalSent = array_key_exists('decal', $input);
        if ($decalSent) {
            list($error, $decal) = self::decal($input['decal']);
            if ($error) return array(400, array('error' => $error));
        }
        $playerSent = array_key_exists('player', $input);
        if ($playerSent) {
            list($error, $player) = self::player($input['player']);
            if ($error) return array(400, array('error' => $error));
        }
        $textSent = array_key_exists('text', $input);
        if ($textSent) {
            list($error, $text) = self::text($input['text']);
            if ($error) return array(400, array('error' => $error));
        }
        $pearlSent = array_key_exists('pearl', $input);
        if ($pearlSent) {
            list($error, $pearl) = self::pearl($input['pearl']);
            if ($error) return array(400, array('error' => $error));
        }

        $file = $publicDir . '/' . self::CATALOG;
        $catalog = array();
        if (is_file($file)) {
            $old = json_decode((string)file_get_contents($file), true);
            if (is_array($old)) $catalog = $old;
        }
        $palettes = isset($catalog[self::FACTIONS_ENTRY]) && is_array($catalog[self::FACTIONS_ENTRY]) ? $catalog[self::FACTIONS_ENTRY] : array();
        $own = isset($palettes[$faction]) && is_array($palettes[$faction]) ? $palettes[$faction] : array();
        if ($paletteSent) {
            if ($materials) $own['materials'] = $materials;
            else unset($own['materials']);
        }
        if ($camoSent) {
            if ($camo) $own['camo'] = $camo;
            else unset($own['camo']);
        }
        if ($decalSent) {
            if ($decal) $own['decal'] = $decal;
            else unset($own['decal']);
        }
        if ($textSent) {
            if ($text) $own['text'] = $text;
            else unset($own['text']);
        }
        if ($pearlSent) {
            if ($pearl) $own['pearl'] = $pearl;
            else unset($own['pearl']);
        }
        if ($playerSent) {
            if ($player) $own['player'] = $player;
            else unset($own['player']);
        }
        if ($own) $palettes[$faction] = $own;
        else unset($palettes[$faction]);
        ksort($palettes);
        if ($palettes) $catalog[self::FACTIONS_ENTRY] = $palettes;
        else unset($catalog[self::FACTIONS_ENTRY]);
        ksort($catalog);
        foreach ($catalog as $class => $kept) {
            if (is_array($kept) && isset($kept['systems']) && is_array($kept['systems'])) $catalog[$class]['systems'] = (object)$kept['systems'];
        }

        if (!self::write($file, (object)$catalog)) return array(500, array('error' => 'Could not write ' . self::CATALOG . '.'));
        return array(200, array('file' => self::CATALOG, 'faction' => $own ? $own : null));
    }

    /** The asteroids' look: each number's range (asteroids3D.ts ASTEROID_LIMITS), and colour "#rrggbb". */
    const ASTEROID_LIMITS = array(
        'bumps' => array(0, 0.6), 'lumpiness' => array(0.3, 5), 'craters' => array(0, 20), 'craterSize' => array(0.05, 0.8),
        'craterDepth' => array(0, 0.6), 'rocks' => array(0.2, 3), 'size' => array(0.1, 6), 'elongation' => array(0, 0.8), 'detail' => array(0.3, 2), 'bodyHeight' => array(0.1, 2),
        'grain' => array(0, 4), 'grainScale' => array(0.05, 1.5)
    );

    /** Checks an asteroid look: array(error or null, the look or null). null (or empty) is none: the code's defaults. */
    private static function asteroids($given): array
    {
        if ($given === null) return array(null, null);
        if (!is_array($given)) return array('Asteroids must be an object.', null);
        $look = array();
        foreach ($given as $key => $value) {
            if ($key === 'colour') {
                if (!is_string($value) || !preg_match('/^#[0-9a-fA-F]{6}$/', $value)) return array('Asteroid colour must be #rrggbb.', null);
                $look[$key] = strtolower($value);
                continue;
            }
            if (!isset(self::ASTEROID_LIMITS[$key])) return array('Unknown asteroid setting: ' . $key . '.', null);
            list($min, $max) = self::ASTEROID_LIMITS[$key];
            if ((!is_int($value) && !is_float($value)) || !is_finite($value) || $value < $min || $value > $max) {
                return array('Asteroid ' . $key . ' must be a number from ' . $min . ' to ' . $max . '.', null);
            }
            $look[$key] = $value;
        }
        return array(null, $look ? $look : null);
    }

    /**
     * Checks launch settings { run, approach, ... } (any of LAUNCH_LIMITS' keys, each a number in its range):
     * array(error or null, the settings or null). null (or an empty object) is none.
     */
    private static function launch($given): array
    {
        if ($given === null) return array(null, null);
        if (!is_array($given)) return array('Launch must be an object of numbers.', null);
        $launch = array();
        foreach ($given as $key => $value) {
            if (!isset(self::LAUNCH_LIMITS[$key])) return array('Unknown launch setting: ' . $key . '.', null);
            list($min, $max) = self::LAUNCH_LIMITS[$key];
            if ((!is_int($value) && !is_float($value)) || !is_finite($value) || $value < $min || $value > $max) {
                return array('Launch ' . $key . ' must be a number from ' . $min . ' to ' . $max . '.', null);
            }
            $launch[$key] = $value;
        }
        return array(null, $launch ? $launch : null);
    }

    /**
     * Checks a spinning part { node, axis: "x" | "y" | "z", rpm }: array(error or null, the spin or null).
     * null (or nothing sent) is no spin.
     */
    private static function spin($given): array
    {
        if ($given === null) return array(null, null);
        if (!is_array($given)) return array('Spin must be { node, axis, rpm }.', null);
        $node = isset($given['node']) ? $given['node'] : null;
        $axis = isset($given['axis']) ? $given['axis'] : null;
        $rpm = isset($given['rpm']) ? $given['rpm'] : null;
        if (!is_string($node) || $node === '' || strlen($node) > self::MAX_NAME) return array('Bad spin part name.', null);
        if (!in_array($axis, array('x', 'y', 'z'), true)) return array('Spin axis must be x, y or z.', null);
        if ((!is_int($rpm) && !is_float($rpm)) || !is_finite($rpm) || abs($rpm) > self::MAX_SPIN_RPM) {
            return array('Spin rpm must be a number from -' . self::MAX_SPIN_RPM . ' to ' . self::MAX_SPIN_RPM . '.', null);
        }
        return array(null, array('node' => $node, 'axis' => $axis, 'rpm' => $rpm));
    }

    /**
     * Checks system positions { systemId: [x, y, z] } (model frame): array(error or null, the positions
     * keyed by id as text, in id order). null is none.
     */
    private static function systems($given): array
    {
        if ($given === null) return array(null, array());
        if (!is_array($given) || count($given) > self::MAX_SYSTEMS) {
            return array('Systems must be a list of at most ' . self::MAX_SYSTEMS . ' positions.', null);
        }
        $systems = array();
        foreach ($given as $id => $at) {
            $id = (string)$id;
            if (!preg_match('/^[A-Za-z0-9_-]{1,64}$/', $id)) return array('Bad system id.', null);
            if (!is_array($at) || array_keys($at) !== array(0, 1, 2)) return array('System ' . $id . ': position must be [x, y, z].', null);
            foreach ($at as $value) {
                if ((!is_int($value) && !is_float($value)) || !is_finite($value) || abs($value) > self::MAX_SYSTEM_COORDINATE) {
                    return array('System ' . $id . ': x, y and z must be numbers from -' . self::MAX_SYSTEM_COORDINATE . ' to ' . self::MAX_SYSTEM_COORDINATE . '.', null);
                }
            }
            $systems[$id] = $at;
        }
        uksort($systems, 'strnatcmp');
        return array(null, $systems);
    }

    /** As CAMO_SCALE_LIMITS in client-ts/renderer/modelCamo.ts. */
    const CAMO_SCALE = array(0.05, 20);

    /**
     * Checks a level's pattern fields by material name { name: { random?, turn?, mirror?: boolean, scale?: number } }
     * (client-ts/renderer/modelCamo.ts: a field left out takes the level under it): array(error or null, the fields
     * sorted by name, a material with none left out). null is none.
     */
    private static function camo($given): array
    {
        if ($given === null) return array(null, array());
        if (!is_array($given) || count($given) > self::MAX_MATERIALS) {
            return array('Pattern must be a list of at most ' . self::MAX_MATERIALS . ' materials.', null);
        }
        $camo = array();
        foreach ($given as $name => $settings) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if (!is_array($settings)) return array('Pattern of ' . $name . ' must be { random, turn, mirror, scale }, each optional.', null);
            $out = array();
            foreach (array('random', 'turn', 'mirror') as $flag) {
                if (!array_key_exists($flag, $settings)) continue;
                if (!is_bool($settings[$flag])) return array('Pattern ' . $flag . ' of ' . $name . ' must be true or false.', null);
                $out[$flag] = $settings[$flag];
            }
            if (array_key_exists('scale', $settings)) {
                $scale = $settings['scale'];
                if ((!is_int($scale) && !is_float($scale)) || !is_finite($scale) || $scale < self::CAMO_SCALE[0] || $scale > self::CAMO_SCALE[1]) {
                    return array('Pattern scale of ' . $name . ' must be a number from ' . self::CAMO_SCALE[0] . ' to ' . self::CAMO_SCALE[1] . '.', null);
                }
                $out['scale'] = $scale;
            }
            if ($out) $camo[$name] = $out;
        }
        ksort($camo);
        return array(null, $camo);
    }

    /** As DECAL_GRID_LIMITS in client-ts/renderer/modelDecal.ts. */
    const DECAL_GRID = array(1, 32);

    /**
     * Checks a level's symbol fields by material name { name: { show?: boolean, grid?: 1..32, symbol?: 0..grid*grid-1
     * (grid: its own, else 32), colour?: "#rrggbb" or null, clear?: boolean, opacity?: 0..1 } } (client-ts/renderer/modelDecal.ts: a
     * field left out takes the level under it; an older class's null for a material: { show: false }): array(error or
     * null, the fields sorted by name, a material with none left out). null is none.
     */
    private static function decal($given): array
    {
        if ($given === null) return array(null, array());
        if (!is_array($given) || count($given) > self::MAX_MATERIALS) {
            return array('Symbols must be a list of at most ' . self::MAX_MATERIALS . ' materials.', null);
        }
        $decals = array();
        foreach ($given as $name => $settings) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if ($settings === null) $settings = array('show' => false);
            if (!is_array($settings)) return array('Symbol of ' . $name . ' must be { show, grid, symbol, colour, clear, opacity }, each optional.', null);
            $out = array();
            foreach (array('show', 'clear') as $flag) {
                if (!array_key_exists($flag, $settings)) continue;
                if (!is_bool($settings[$flag])) return array('Symbol ' . $flag . ' of ' . $name . ' must be true or false.', null);
                $out[$flag] = $settings[$flag];
            }
            $grid = self::DECAL_GRID[1];
            if (array_key_exists('grid', $settings)) {
                $grid = $settings['grid'];
                if (!is_int($grid) || $grid < self::DECAL_GRID[0] || $grid > self::DECAL_GRID[1]) {
                    return array('Symbol grid of ' . $name . ' must be a whole number from ' . self::DECAL_GRID[0] . ' to ' . self::DECAL_GRID[1] . '.', null);
                }
                $out['grid'] = $grid;
            }
            if (array_key_exists('symbol', $settings)) {
                $symbol = $settings['symbol'];
                if (!is_int($symbol) || $symbol < 0 || $symbol >= $grid * $grid) {
                    return array('Symbol of ' . $name . ' must be a whole number from 0 to ' . ($grid * $grid - 1) . '.', null);
                }
                $out['symbol'] = $symbol;
            }
            if (array_key_exists('colour', $settings)) {
                $colour = $settings['colour'];
                if ($colour !== null && (!is_string($colour) || !preg_match('/^#[0-9a-fA-F]{6}$/', $colour))) {
                    return array('Symbol colour of ' . $name . ' must be #rrggbb or none.', null);
                }
                $out['colour'] = $colour === null ? null : strtolower($colour);
            }
            if (array_key_exists('opacity', $settings)) {
                $opacity = $settings['opacity'];
                if ((!is_int($opacity) && !is_float($opacity)) || $opacity < 0 || $opacity > 1) {
                    return array('Symbol opacity of ' . $name . ' must be a number from 0 to 1.', null);
                }
                $out['opacity'] = $opacity;
            }
            if ($out) $decals[$name] = $out;
        }
        ksort($decals);
        return array(null, $decals);
    }

    /** The fonts a text may use (client-ts/renderer/modelText.ts TEXT_FONTS). */
    const TEXT_FONTS = array('Black Ops One', 'Saira Stencil One', 'Allerta Stencil', 'Orbitron', 'Arial', 'Verdana', 'Georgia', 'Times New Roman', 'Courier New', 'Impact');
    /** The most characters of a free text (modelText.ts TEXT_MAX; ShipCustomization the same). */
    const TEXT_MAX = 5;
    /** The number fields' ranges (modelText.ts TEXT_LIMITS). */
    const TEXT_LIMITS = array('strokeWidth' => array(0, 0.5), 'spacing' => array(-0.2, 1), 'margin' => array(0, 0.45), 'opacity' => array(0, 1));

    /** Is it a free text as it may be: a string of at most TEXT_MAX characters, no control characters? */
    public static function freeText($value): bool
    {
        return is_string($value) && mb_check_encoding($value, 'UTF-8') && mb_strlen($value, 'UTF-8') <= self::TEXT_MAX
            && !preg_match('/[\x00-\x1f\x7f]/', $value);
    }

    /**
     * Checks a level's text fields by material name (client-ts/renderer/modelText.ts): { name: { source?: none|name|free,
     * text?, font?, bold?, italic?, colour?, stroke? (#rrggbb or null), strokeWidth?, align?, spacing?, margin?, mirror?,
     * flip? } }: array(error or null, the fields sorted by name, a material with none left out). null is none.
     */
    private static function text($given): array
    {
        if ($given === null) return array(null, array());
        if (!is_array($given) || count($given) > self::MAX_MATERIALS) {
            return array('Texts must be a list of at most ' . self::MAX_MATERIALS . ' materials.', null);
        }
        $texts = array();
        foreach ($given as $name => $settings) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if (!is_array($settings)) return array('Text of ' . $name . ' must be { source, text, font, ... }, each optional.', null);
            $out = array();
            foreach ($settings as $field => $value) {
                $bad = 'Text ' . $field . ' of ' . $name . ' ';
                switch ($field) {
                    case 'source':
                        if (!in_array($value, array('none', 'name', 'free'), true)) return array($bad . 'must be none, name or free.', null);
                        break;
                    case 'text':
                        if (!self::freeText($value)) return array($bad . 'must be at most ' . self::TEXT_MAX . ' characters.', null);
                        break;
                    case 'font':
                        if (!in_array($value, self::TEXT_FONTS, true)) return array($bad . 'is not a font offered.', null);
                        break;
                    case 'bold': case 'italic': case 'mirror': case 'flip':
                        if (!is_bool($value)) return array($bad . 'must be true or false.', null);
                        break;
                    case 'colour':
                        if (!is_string($value) || !preg_match('/^#[0-9a-fA-F]{6}$/', $value)) return array($bad . 'must be #rrggbb.', null);
                        $value = strtolower($value);
                        break;
                    case 'stroke':
                        if ($value !== null && (!is_string($value) || !preg_match('/^#[0-9a-fA-F]{6}$/', $value))) return array($bad . 'must be #rrggbb or none.', null);
                        if ($value !== null) $value = strtolower($value);
                        break;
                    case 'align':
                        if (!in_array($value, array('left', 'center', 'right'), true)) return array($bad . 'must be left, center or right.', null);
                        break;
                    case 'strokeWidth': case 'spacing': case 'margin': case 'opacity':
                        list($min, $max) = self::TEXT_LIMITS[$field];
                        if (!(is_int($value) || is_float($value)) || $value < $min || $value > $max) return array($bad . 'must be from ' . $min . ' to ' . $max . '.', null);
                        break;
                    default:
                        return array('A text has no ' . $field . '.', null);
                }
                $out[$field] = $value;
            }
            ksort($out);
            if ($out) $texts[$name] = $out;
        }
        ksort($texts);
        return array(null, $texts);
    }

    /** The pearl fields' ranges (client-ts/renderer/modelPearl.ts PEARL_LIMITS). */
    const PEARL_LIMITS = array('iridescence' => array(0, 1), 'filmMin' => array(0, 2000), 'filmMax' => array(0, 2000), 'tint' => array(0, 1),
        'swirls' => array(0.1, 50), 'roughness' => array(0, 1), 'reflections' => array(0, 50), 'noseLength' => array(0, 1), 'noseStrength' => array(0, 1),
        'layers' => array(0, 4), 'size' => array(0.1, 200), 'cover' => array(0, 1), 'softness' => array(0, 0.5), 'strength' => array(0, 1));

    /** Whether $value is a number in the pearl limit $limit. */
    private static function pearlNumber($value, $limit): bool
    {
        list($min, $max) = self::PEARL_LIMITS[$limit];
        return (is_int($value) || is_float($value)) && is_finite($value) && $value >= $min && $value <= $max;
    }

    /**
     * Checks a level's pearl fields { name: { on, iridescence, filmMin, filmMax, tint, swirls, roughness, reflections, nose,
     * noseColour, noseLength, noseStrength, layers, blotches: { "0".."3": { colour, size, cover, softness, strength } } } },
     * each optional (client-ts/renderer/modelPearl.ts PearlOverrides): array(error or null, the fields sorted by name;
     * none: an empty array). null is none.
     */
    private static function pearl($given): array
    {
        if ($given === null) return array(null, array());
        if (!is_array($given) || count($given) > self::MAX_MATERIALS) {
            return array('Pearl must be a list of at most ' . self::MAX_MATERIALS . ' materials.', null);
        }
        $hex = '/^#[0-9a-fA-F]{6}$/';
        $pearls = array();
        foreach ($given as $name => $settings) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if (!is_array($settings)) return array('Pearl of ' . $name . ' must be { on, iridescence, ... }, each optional.', null);
            $out = array();
            foreach ($settings as $field => $value) {
                $bad = 'Pearl ' . $field . ' of ' . $name . ' ';
                switch ($field) {
                    case 'on': case 'nose':
                        if (!is_bool($value)) return array($bad . 'must be true or false.', null);
                        break;
                    case 'noseColour':
                        if (!is_string($value) || !preg_match($hex, $value)) return array($bad . 'must be #rrggbb.', null);
                        $value = strtolower($value);
                        break;
                    case 'layers':
                        if (!is_int($value) || !self::pearlNumber($value, 'layers')) return array($bad . 'must be a whole number from 0 to 4.', null);
                        break;
                    case 'iridescence': case 'filmMin': case 'filmMax': case 'tint': case 'swirls': case 'roughness': case 'reflections':
                    case 'noseLength': case 'noseStrength':
                        if (!self::pearlNumber($value, $field)) {
                            list($min, $max) = self::PEARL_LIMITS[$field];
                            return array($bad . 'must be from ' . $min . ' to ' . $max . '.', null);
                        }
                        break;
                    case 'blotches':
                        if (!is_array($value)) return array($bad . 'must be { "0".."3": { colour, size, cover, softness, strength } }.', null);
                        $layers = array();
                        foreach ($value as $index => $layer) {
                            if (!in_array((string)$index, array('0', '1', '2', '3'), true) || !is_array($layer)) {
                                return array($bad . 'must be { "0".."3": { colour, size, cover, softness, strength } }.', null);
                            }
                            $fields = array();
                            foreach ($layer as $f => $v) {
                                if ($f === 'colour') {
                                    if (!is_string($v) || !preg_match($hex, $v)) return array($bad . $index . ' colour must be #rrggbb.', null);
                                    $v = strtolower($v);
                                } else if (in_array($f, array('size', 'cover', 'softness', 'strength'), true)) {
                                    if (!self::pearlNumber($v, $f)) {
                                        list($min, $max) = self::PEARL_LIMITS[$f];
                                        return array($bad . $index . ' ' . $f . ' must be from ' . $min . ' to ' . $max . '.', null);
                                    }
                                } else {
                                    return array('A blotch layer has no ' . $f . '.', null);
                                }
                                $fields[$f] = $v;
                            }
                            ksort($fields);
                            if ($fields) $layers[(string)$index] = $fields;
                        }
                        ksort($layers);
                        if (!$layers) continue 2;
                        // an object even for layer 0 alone (JSON_FORCE_OBJECT would reach the whole file)
                        $value = (object)$layers;
                        break;
                    default:
                        return array('A pearl material has no ' . $field . '.', null);
                }
                $out[$field] = $value;
            }
            ksort($out);
            if ($out) $pearls[$name] = $out;
        }
        ksort($pearls);
        return array(null, $pearls);
    }

    /** The symbol fields a player can be let set (ShipCustomization; client-ts/renderer/playerEditable.ts). */
    const PLAYER_DECAL_FIELDS = array('symbol', 'colour', 'clear', 'text', 'pearlNose', 'pearlBlotches');

    /**
     * Checks player-editable marks { materials: { name: boolean }, decal: { name: { symbol|colour|clear: boolean } } }
     * (client-ts/renderer/playerEditable.ts): array(error or null, the marks sorted by name; none: an empty array).
     * null is none.
     */
    public static function player($given): array
    {
        if ($given === null) return array(null, array());
        if (!is_array($given)) return array('Player marks must be { materials: {...}, decal: {...} }.', null);
        foreach (array_keys($given) as $key) {
            if ($key !== 'materials' && $key !== 'decal') return array('Player marks hold only materials and decal.', null);
        }
        $out = array();
        $materials = isset($given['materials']) ? $given['materials'] : array();
        if (!is_array($materials) || count($materials) > self::MAX_MATERIALS) {
            return array('Player marks must be a list of at most ' . self::MAX_MATERIALS . ' materials.', null);
        }
        foreach ($materials as $name => $editable) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if (!is_bool($editable)) return array('Player mark of ' . $name . ' must be true or false.', null);
            $out['materials'][$name] = $editable;
        }
        $decal = isset($given['decal']) ? $given['decal'] : array();
        if (!is_array($decal) || count($decal) > self::MAX_MATERIALS) {
            return array('Player symbol marks must be a list of at most ' . self::MAX_MATERIALS . ' materials.', null);
        }
        foreach ($decal as $name => $fields) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if (!is_array($fields)) return array('Player symbol marks of ' . $name . ' must be { field: true or false }.', null);
            foreach ($fields as $field => $editable) {
                if (!in_array($field, self::PLAYER_DECAL_FIELDS, true)) return array('Players cannot be let set a symbol\'s ' . $field . '.', null);
                if (!is_bool($editable)) return array('Player mark of ' . $name . ' ' . $field . ' must be true or false.', null);
                $out['decal'][$name][$field] = $editable;
            }
        }
        foreach (array('materials', 'decal') as $key) if (isset($out[$key])) ksort($out[$key]);
        return array(null, $out);
    }

    /** Checks colours { name: "#rrggbb" }: array(error or null, the colours lower case, sorted by name). */
    private static function materials($given): array
    {
        if (!is_array($given) || count($given) > self::MAX_MATERIALS) {
            return array('Materials must be a list of at most ' . self::MAX_MATERIALS . ' colours.', null);
        }
        $materials = array();
        foreach ($given as $name => $colour) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) return array('Bad material name.', null);
            if (!is_string($colour) || !preg_match('/^#[0-9a-fA-F]{6}$/', $colour)) {
                return array('Bad colour for ' . $name . ': use #rrggbb.', null);
            }
            $materials[$name] = strtolower($colour);
        }
        ksort($materials);
        return array(null, $materials);
    }

    private static function write(string $file, $data): bool
    {
        $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";
        return @file_put_contents($file, $json, LOCK_EX) !== false;
    }
}
