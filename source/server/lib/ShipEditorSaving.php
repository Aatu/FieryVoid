<?php
/**
 * Ship editor (shipEditor.php): saving a model's material colours to the JSON file next to the
 * model (img/3d/narn/gquan.glb -> img/3d/narn/gquan.json), which the game's client reads when it
 * loads the model (client-ts/renderer/modelColours.ts). The editor saves through shipEditorSave.php.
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
        if (!is_string($modelPath) || !preg_match('#^img/3d/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.glb$#', $modelPath)) {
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

        $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";
        if (@file_put_contents($file, $json, LOCK_EX) === false) {
            return array(500, array('error' => 'Could not write ' . $relative . '.'));
        }
        return array(200, array('file' => $relative, 'materials' => (object)$materials));
    }
}
