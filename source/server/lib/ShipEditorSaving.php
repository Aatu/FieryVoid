<?php
/**
 * Ship editor (shipEditor.php): saving what the game's client reads about the 3D models (the server
 * itself uses none of it). The editor saves through shipEditorSave.php.
 *   - save():     a model's material colours, to the JSON file next to the model
 *                 (img/3d/narn/gquan.glb -> img/3d/narn/gquan.json; client-ts/renderer/modelColours.ts);
 *   - saveShip(): a ship class's model, scale and height, its entry in img/3d/ships.json
 *                 (client-ts/renderer/shipModelCatalog.ts).
 *
 * This writes into the public folder, so it is for a local server only:
 *   - the shipEditorSave feature flag must be on in varconfig.php (Features.php; absent = off, so
 *     a server whose varconfig does not set it, the live one, never writes);
 *   - and the request must be addressed to localhost / 127.0.0.1 (a second guard: the host name
 *     comes from the request, so the flag is what really keeps it off elsewhere).
 * The caller checks the login; the file is the colours only, merged into what the file already holds.
 *
 * Where: $ship_editor_public_dir in varconfig.php if set (the local Docker's PHP runs on a synced
 * copy of the repo, so it points at the repo itself), else the public folder PHP runs from.
 */
class ShipEditorSaving
{
    const LOCAL_HOSTS = array('localhost', '127.0.0.1', '[::1]');
    const MAX_MATERIALS = 64;
    const MAX_NAME = 128;
    const CATALOG = 'img/3d/ships.json';
    const MODEL_PATH = '#^img/3d/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.glb$#';

    /** The public folder to save under. */
    public static function publicDir($fallback)
    {
        global $ship_editor_public_dir;
        return isset($ship_editor_public_dir) && is_string($ship_editor_public_dir) && is_dir($ship_editor_public_dir)
            ? $ship_editor_public_dir : $fallback;
    }

    /** Is saving allowed for this request? */
    public static function canSave($host = null)
    {
        if (!Features::enabled('shipEditorSave')) return false;
        if ($host === null) $host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '';
        $name = strtolower(preg_replace('/:\d+$/', '', (string)$host));
        return in_array($name, self::LOCAL_HOSTS, true);
    }

    /**
     * Saves $input = { modelPath: "img/3d/<dir>/<name>.glb", materials: { name: "#rrggbb" } } under
     * $publicDir. Returns array(httpStatus, replyArray).
     */
    public static function save($publicDir, $input)
    {
        $modelPath = is_array($input) && isset($input['modelPath']) ? $input['modelPath'] : null;
        // letters, digits, _ and - in each folder and name: no "..", no other file type
        if (!is_string($modelPath) || !preg_match(self::MODEL_PATH, $modelPath)) {
            return array(400, array('error' => 'Not a model path under img/3d.'));
        }
        $model = $publicDir . '/' . $modelPath;
        if (!is_file($model)) return array(404, array('error' => 'No such model: ' . $modelPath));

        $given = isset($input['materials']) ? $input['materials'] : array();
        if (!is_array($given) || count($given) > self::MAX_MATERIALS) {
            return array(400, array('error' => 'Materials must be a list of at most ' . self::MAX_MATERIALS . ' colours.'));
        }
        $materials = array();
        foreach ($given as $name => $colour) {
            if (!is_string($name) || $name === '' || strlen($name) > self::MAX_NAME) {
                return array(400, array('error' => 'Bad material name.'));
            }
            if (!is_string($colour) || !preg_match('/^#[0-9a-fA-F]{6}$/', $colour)) {
                return array(400, array('error' => 'Bad colour for ' . $name . ': use #rrggbb.'));
            }
            $materials[$name] = strtolower($colour);
        }
        ksort($materials);

        $relative = substr($modelPath, 0, -4) . '.json';
        $file = $publicDir . '/' . $relative;
        $data = array();
        if (is_file($file)) {
            $old = json_decode((string)file_get_contents($file), true);
            if (is_array($old)) $data = $old;
        }
        $data['materials'] = (object)$materials;

        if (!self::write($file, $data)) return array(500, array('error' => 'Could not write ' . $relative . '.'));
        return array(200, array('file' => $relative, 'materials' => (object)$materials));
    }

    /**
     * Saves a class's entry in img/3d/ships.json: $input = { phpclass, model: "img/3d/...glb" or null,
     * scale, height }. A null model takes the class's model away (its image is drawn); what else the
     * entry holds (system positions, later) is kept. Returns array(httpStatus, replyArray).
     */
    public static function saveShip($publicDir, $input)
    {
        $phpclass = is_array($input) && isset($input['phpclass']) ? $input['phpclass'] : null;
        if (!is_string($phpclass) || !preg_match('/^[A-Za-z0-9_]{1,100}$/', $phpclass)) {
            return array(400, array('error' => 'Not a ship class.'));
        }
        $model = isset($input['model']) ? $input['model'] : null;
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
        }

        $file = $publicDir . '/' . self::CATALOG;
        $catalog = array();
        if (is_file($file)) {
            $old = json_decode((string)file_get_contents($file), true);
            if (is_array($old)) $catalog = $old;
        }
        $entry = isset($catalog[$phpclass]) && is_array($catalog[$phpclass]) ? $catalog[$phpclass] : array();
        if ($model === null) {
            unset($entry['model'], $entry['scale'], $entry['height']);
        } else {
            $entry['model'] = $model;
            $entry['scale'] = $scale;
            $entry['height'] = $height;
        }
        if ($entry) $catalog[$phpclass] = $entry;
        else unset($catalog[$phpclass]);
        ksort($catalog);

        if (!self::write($file, (object)$catalog)) return array(500, array('error' => 'Could not write ' . self::CATALOG . '.'));
        return array(200, array('file' => self::CATALOG, 'entry' => $entry ? $entry : null));
    }

    private static function write($file, $data)
    {
        $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";
        return @file_put_contents($file, $json, LOCK_EX) !== false;
    }
}
