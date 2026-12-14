<?php
/**
 * Saving ship variants (SHIP_VARIANTS_PLAN.md step 4): the rules around the tables, over DBManager's queries.
 *
 * - Making variants needs the 'make_variants' permission (player_permission) or accesslevel 5 (admin).
 * - Only the owner saves a variant's versions. Every save is a new immutable version, unless the definition
 *   is the same as the latest (then the latest is returned and nothing is written).
 * - A definition must pass ShipVariant::check(), name the variant's base class, and stay under the limits.
 * - An id a variant added in an earlier version and dropped later is retired: no later version may add
 *   it again (a game may hold rows for the old system under that id).
 *
 * Every refusal is a ShipVariantException listing all the problems.
 */
class ShipVariantStore
{
    const PERMISSION = 'make_variants';
    const ADMIN_ACCESS = 5;
    const MAX_DEFINITION_BYTES = 65536;
    const MAX_VARIANTS_PER_PLAYER = 50;
    const MAX_VERSIONS_PER_VARIANT = 500;
    const MAX_NAME = 100;
    const MAX_NOTE = 255;

    /** @var DBManager */
    private $db;

    public function __construct($db) { $this->db = $db; }

    public function canMakeVariants($playerId)
    {
        return $this->db->getPlayerAccessLevel($playerId) === self::ADMIN_ACCESS
            || $this->db->hasPlayerPermission((int)$playerId, self::PERMISSION);
    }

    /** A new variant with its first version: ['variant' => id, 'version' => id]. */
    public function create($playerId, $name, array $definition, $note = null)
    {
        $this->refuseUnless($this->canMakeVariants($playerId), 'you may not make ship variants');
        $name = $this->cleanName($name);
        $this->refuseUnless(count($this->db->getShipVariantsOwnedBy($playerId)) < self::MAX_VARIANTS_PER_PLAYER,
            'you have ' . self::MAX_VARIANTS_PER_PLAYER . ' variants already');
        $json = $this->checkedJson($definition, array());

        $this->db->startTransaction();
        try {
            $variantId = $this->db->insertShipVariant((int)$playerId, $definition['base'], $name);
            $versionId = $this->db->insertShipVariantVersion($variantId, (int)$playerId, $json, hash('sha256', $json), $this->cleanNote($note));
            $this->db->endTransaction(false, true);
        } catch (\Throwable $e) {
            $this->db->endTransaction(true);
            throw $e;
        }
        return array('variant' => $variantId, 'version' => $versionId);
    }

    /** Checks a variant's latest version against today's classes and records the result in `broken`
        (SHIP_VARIANTS_PLAN.md: a broken variant cannot be bought until its owner saves a fixed version).
        Returns the problems (none: an empty array). */
    public function recheck(array $variant)
    {
        $versions = $this->db->getShipVariantDefinitions($variant['id']);
        $problems = $versions ? ShipVariant::check(end($versions)['definition']) : array('it has no version');
        $text = $problems ? mb_substr(implode('; ', $problems), 0, 500) : null;
        if ($text !== $variant['broken']) $this->db->setShipVariantBroken($variant['id'], $text);
        return $problems;
    }

    /** A new version of the player's own variant; returns its id (the latest's when nothing changed). */
    public function save($playerId, $variantId, array $definition, $note = null)
    {
        $this->refuseUnless($this->canMakeVariants($playerId), 'you may not make ship variants');
        $variant = $this->db->getShipVariant($variantId);
        $this->refuseUnless($variant !== null && !$variant['deleted'], "no ship variant $variantId");
        $this->refuseUnless($variant['owner_id'] === (int)$playerId, 'only its owner may change a ship variant');
        $this->refuseUnless(($definition['base'] ?? null) === $variant['base_class'],
            "a version of this variant must be based on {$variant['base_class']}");
        $versions = $this->db->getShipVariantDefinitions($variantId);
        $this->refuseUnless(count($versions) < self::MAX_VERSIONS_PER_VARIANT, 'this variant has ' . self::MAX_VERSIONS_PER_VARIANT . ' versions already');
        $json = $this->checkedJson($definition, $versions);
        if ($versions && end($versions)['hash'] === hash('sha256', $json)) {
            if ($variant['broken'] !== null) $this->db->setShipVariantBroken($variantId, null); //it checks out now
            return $variant['latest_version_id'];
        }

        $this->db->startTransaction();
        try {
            $versionId = $this->db->insertShipVariantVersion($variantId, (int)$playerId, $json, hash('sha256', $json), $this->cleanNote($note));
            if ($variant['broken'] !== null) $this->db->setShipVariantBroken($variantId, null); //the new version passed every check
            $this->db->endTransaction(false, true);
        } catch (\Throwable $e) {
            $this->db->endTransaction(true);
            throw $e;
        }
        return $versionId;
    }

    /** Deletes the player's own variant: marked deleted (SHIP_VARIANTS_PLAN.md: the row and its versions stay,
        so games that bought it keep their ships); it is no longer listed, bought, or saved to. */
    public function delete($playerId, $variantId)
    {
        $this->refuseUnless($this->canMakeVariants($playerId), 'you may not make ship variants');
        $variant = $this->db->getShipVariant($variantId);
        $this->refuseUnless($variant !== null && !$variant['deleted'], "no ship variant $variantId");
        $this->refuseUnless($variant['owner_id'] === (int)$playerId, 'only its owner may delete a ship variant');
        $this->db->setShipVariantDeleted($variantId);
    }

    /* The ship editor's requests (shipVariantEdit.php, SHIP_VARIANTS_PLAN.md step 5): [HTTP status, reply].
       Every action needs the right to make variants.
         describe {phpclass}                 a class as the editor shows it (ShipVariant::describe)
         classes                             the system classes it offers to add (ShipVariant::systemClasses)
         check    {definition, name?}        every problem, and the ship it builds as the lobby would list it
         mine                                the player's variants, each with its latest definition and its problems
                                             against today's classes (rechecked: `broken` updated)
         create   {name, definition, note?}  a new variant: {variant, version}
         save     {variant, definition, note?}  a new version of one: {version}
         delete   {variant}                  deletes one of the player's own: {deleted: id} */
    public function editorRequest($playerId, $input)
    {
        if (!$this->canMakeVariants($playerId)) return array(403, array('error' => 'You may not make ship variants.'));
        if (!is_array($input) || !is_string($input['action'] ?? null)) return array(400, array('error' => 'No action.'));
        try {
            switch ($input['action']) {
                case 'describe':
                    $class = $input['phpclass'] ?? null;
                    if (!is_string($class) || !preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $class) || !class_exists($class)
                        || !is_subclass_of($class, 'BaseShip') || is_a($class, 'FighterFlight', true)) {
                        return array(400, array('error' => 'Not a ship class.'));
                    }
                    return array(200, ShipVariant::describe($class));
                case 'classes':
                    return array(200, self::cachedSystemClasses());
                case 'check':
                    $definition = $this->definitionOf($input);
                    $errors = ShipVariant::check($definition);
                    $blueprint = null;
                    $targets = null;
                    if (!$errors) {
                        $name = is_string($input['name'] ?? null) && trim($input['name']) !== '' ? trim($input['name']) : $definition['base'];
                        $blueprint = self::blueprint(array('id' => 0, 'definition' => $definition), array('base_class' => $definition['base'], 'name' => $name), '', self::POOL);
                        $targets = ShipVariant::chartTargets(ShipVariant::construct($definition['base'], array('id' => 0, 'definition' => $definition), 0, 0, '', 0));
                    }
                    return array(200, array('errors' => $errors, 'blueprint' => $blueprint, 'chartTargets' => $targets));
                case 'mine':
                    $out = array();
                    foreach ($this->db->getShipVariantsOwnedBy($playerId) as $v) {
                        $versions = $this->db->getShipVariantDefinitions($v['id']);
                        $problems = $this->recheck($v);
                        $out[] = array('id' => $v['id'], 'name' => $v['name'], 'base' => $v['base_class'], 'problems' => $problems,
                            'latestVersionId' => $v['latest_version_id'], 'versions' => count($versions),
                            'definition' => $versions ? end($versions)['definition'] : null);
                    }
                    return array(200, array('variants' => $out));
                case 'create':
                    return array(200, $this->create($playerId, $input['name'] ?? '', $this->definitionOf($input), $input['note'] ?? null));
                case 'save':
                    return array(200, array('version' => $this->save($playerId, (int)($input['variant'] ?? 0), $this->definitionOf($input), $input['note'] ?? null)));
                case 'delete':
                    $this->delete($playerId, (int)($input['variant'] ?? 0));
                    return array(200, array('deleted' => (int)$input['variant']));
            }
            return array(400, array('error' => 'Unknown action.'));
        } catch (ShipVariantException $e) {
            return array(422, array('error' => 'The variant has problems.', 'errors' => $e->errors));
        }
    }

    /** ShipVariant::systemClasses() loads every system file: cached in APCu per deploy (Manager::getCachePrefix(),
        as BlueprintCache does), six hours at most. */
    private static function cachedSystemClasses()
    {
        $apcu = function_exists('apcu_fetch') && function_exists('apcu_store') && filter_var(ini_get('apc.enabled'), FILTER_VALIDATE_BOOLEAN);
        $key = (method_exists('Manager', 'getCachePrefix') ? Manager::getCachePrefix() : '') . 'shipVariantSystemClasses2';
        if ($apcu) {
            $hit = apcu_fetch($key, $ok);
            if ($ok && is_array($hit) && isset($hit['classes'])) return $hit;
        }
        $classes = array('classes' => ShipVariant::systemClasses(), 'names' => ShipVariant::systemClassNames());
        if ($apcu) apcu_store($key, $classes, 6 * 3600);
        return $classes;
    }

    private function definitionOf($input)
    {
        if (!is_array($input['definition'] ?? null)) throw new ShipVariantException(array('no definition'));
        return $input['definition'];
    }

    /** The lobby's faction entry that lists every ship variant a player may buy (SHIP_VARIANTS_PLAN.md). */
    const POOL = 'Ship Variants';

    /** A blueprint key: a variant's static data is keyed apart from its base class's (two variants of one class). */
    public static function blueprintKey($phpclass, $versionId)
    {
        return $phpclass . '#' . (int)$versionId;
    }

    /* A version's static data, as the lobby's faction files hold a class's (ShipLoader::getAllShipsStatic,
       ShipCompactor), plus variantVersionId and the variant's name and owner. $faction: where the client
       files it - the POOL for the lobby's buy list, the base class's faction for a game's ships. */
    public static function blueprint(array $version, array $variant, $ownerName, $faction)
    {
        $ship = ShipVariant::construct($variant['base_class'], $version, 0, 0, '', 0);
        foreach ($ship->systems as $system) $system->beforeTurn($ship, 0, 0);
        Enhancements::setEnhancementOptions($ship);
        $ship->notesFill();
        $ship->variantDefinition = null; //the server's business; the client gets the built ship
        $bp = ShipCompactor::compactShipObject($ship);
        unset($bp['variantDefinition']);
        $bp['faction'] = $faction;
        $bp['variantVersionId'] = (int)$version['id'];
        $bp['variantName'] = $variant['name'];
        $bp['variantOwner'] = $ownerName;
        $bp['variantOf'] = ''; //listed on its own row in the pool, not under a base design (gamelobby.parseShips)
        if (!isset($version['definition']['ship']['shipClass'])) $bp['shipClass'] = $variant['name'];
        return $bp;
    }

    /** Ids that earlier versions added and the latest no longer has: no new version may add them. */
    public static function retiredIds(array $versions)
    {
        if (!$versions) return array();
        $ever = array();
        foreach ($versions as $v) foreach ($v['definition']['add'] ?? array() as $a) $ever[(int)$a['id']] = true;
        foreach (end($versions)['definition']['add'] ?? array() as $a) unset($ever[(int)$a['id']]);
        return array_keys($ever);
    }

    /** The definition as stored (canonical JSON), after every check. */
    private function checkedJson(array $definition, array $versions)
    {
        $errors = ShipVariant::check($definition);
        $retired = array_flip(self::retiredIds($versions));
        foreach ($definition['add'] ?? array() as $a) {
            if (is_array($a) && isset($a['id']) && isset($retired[$a['id']])) {
                $errors[] = "add {$a['id']}: id {$a['id']} was used by an earlier version and dropped - take a new id";
            }
        }
        $json = json_encode($definition, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($json === false) $errors[] = 'the definition cannot be written as JSON';
        elseif (strlen($json) > self::MAX_DEFINITION_BYTES) $errors[] = 'the definition is larger than ' . self::MAX_DEFINITION_BYTES . ' bytes';
        if ($errors) throw new ShipVariantException($errors);
        return $json;
    }

    private function cleanName($name)
    {
        $name = trim((string)$name);
        $this->refuseUnless($name !== '' && mb_strlen($name) <= self::MAX_NAME, 'a variant needs a name of 1..' . self::MAX_NAME . ' characters');
        return $name;
    }

    private function cleanNote($note)
    {
        if ($note === null) return null;
        $note = trim((string)$note);
        return $note === '' ? null : mb_substr($note, 0, self::MAX_NOTE);
    }

    private function refuseUnless($ok, $message)
    {
        if (!$ok) throw new ShipVariantException(array($message));
    }
}
