<?php
ob_start();

header('Content-Type: application/json; charset=utf-8');

require_once 'global.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$playerid = $_SESSION['user'] ?? null;
session_write_close();

if (!$playerid) {
    http_response_code(401);
    if (ob_get_length()) ob_clean();
    echo json_encode(['error' => 'Unauthorized'], JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Determine faction tier from docs/factions-tiers.html ratings.
 * Returns '1', '2', '3', 'ancient', or 'other'.
 */
function resolveFactionTier(string $faction, bool $isCustom): string
{
    $f = strtolower(trim($faction));

    // Ancient Factions only (docs/factions-tiers.html "Ancient Factions" group)
    $ancient = [
        'ancients',
        'first ones',
        'kirishiac lords',
        'mindriders',
        'the mindriders',
        'shadow association',
        'shadows',
        'thirdspace',
        'torvalus speculators',
        'the triad',
        'triad',
        'vorlon empire',
        'walkers of sigma-957',
    ];
    if (in_array($f, $ancient, true)) return 'ancient';

    // Tier 1 - High
    $tier1 = [
        'centauri republic',
        'dilgar imperium',
        'drakh',
        'drazi freehold',
        'earth alliance',
        'gaim intelligence',
        'hyach gerontocracy',
        'kor-lyan kingdoms',
        'llort',
        'minbari federation',
        'minbari protectorate',
        'narn regime',
        'orieni imperium',
        'torata regency',
        'vree conglomerate',
        'yolu confederation',
    ];
    if (in_array($f, $tier1, true)) return '1';

    // Tier 3 - Low (check before Tier 2 so WotCR/Early variants don't match base names)
    $tier3 = [
        'abbai matriarchate (wotcr)',
        'centauri republic (wotcr)',
        'earth alliance (early)',
        'grome autocracy',
        'hurr republic',
        'ipsha baronies',
        'markab theocracy',
        'rogolon dynasty',
        'usuuth coalition',
        'escalation wars blood sword raiders',
        'blood sword raiders',
        'escalation wars chouka raiders',
        'chouka raiders',
    ];
    if (in_array($f, $tier3, true)) return '3';

    // Tier 2 - Medium
    $tier2 = [
        'abbai matriarchate',
        'balosian underdwellers',
        'barada imperium',
        'belt alliance',
        'brakiri syndicracy',
        'cascor commonwealth',
        "ch'lonas cooperative",
        'corillani theocracy',
        'deneth tribes',
        'descari committees',
        'drazi freehold (wotcr)',
        "pak'ma'ra confederacy",
        'raiders & privateers',
        'raiders',
        'escalation wars chouka theocracy',
        'chouka theocracy',
        'escalation wars circasian empire',
        'circasian empire',
        'escalation wars kastan monarchy',
        'kastan monarchy',
        "escalation wars sshel'ath alliance",
        "sshel'ath alliance",
        'nexus brixadii clans',
        'brixadii clans',
        'nexus craytan union',
        'craytan union',
        'nexus dalithorn commonwealth',
        'dalithorn commonwealth',
        'nexus makar federation',
        'makar federation',
        'nexus sal-bez coalition',
        'sal-bez coalition',
        'nexus velrax republic',
        'velrax republic',
    ];
    if (in_array($f, $tier2, true)) return '2';

    // Substring fallbacks for Escalation Wars / Nexus / WotCR / Early / Other
    if ($isCustom || strpos($f, 'custom') !== false) {
        return 'other';
    }
    if (strpos($f, 'early') !== false || strpos($f, 'raiders') !== false) return '3';
    if (strpos($f, 'nexus') !== false || strpos($f, 'escalation') !== false) return '2';

    return 'other';
}

try {
    $names = ShipLoader::getShipClassnames();
    $factionStats = [];
    $count = 0;

    foreach ($names as $name) {
        if (!class_exists($name)) continue;
        $count++;
        $ship = new $name($count, 0, "", 0, 0, false, false, []);
        $faction = trim((string)$ship->faction);
        if ($faction === '') continue;

        if (!isset($factionStats[$faction])) {
            $factionStats[$faction] = [
                'total' => 0,
                'customCount' => 0,
            ];
        }
        $factionStats[$faction]['total']++;
        if ($ship->unofficial === true) {
            $factionStats[$faction]['customCount']++;
        }
    }

    $result = [];
    foreach ($factionStats as $faction => $stats) {
        $isCustom = ($stats['total'] > 0 && $stats['customCount'] === $stats['total'])
            || stripos($faction, 'custom') !== false;
        $result[] = [
            'name' => $faction,
            'isCustom' => $isCustom,
            'tier' => resolveFactionTier($faction, $isCustom),
        ];
    }

    usort($result, function ($a, $b) {
        return strcasecmp($a['name'], $b['name']);
    });

    if (ob_get_length()) ob_clean();
    echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR);
} catch (Throwable $e) {
    $logid = Debug::error($e);
    http_response_code(500);
    if (ob_get_length()) ob_clean();
    echo json_encode([
        'error' => Debug::clientMessage($e),
        'code' => $e->getCode(),
        'logid' => $logid,
    ], JSON_UNESCAPED_UNICODE);
}
exit;
