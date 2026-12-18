<?php
declare(strict_types=1);

class SystemData
{
    private static $allData = Array();
    private static $currentTurn = null;
    private static $currentGameId = null;

    public ?int $systemid = null;
    public ?int $subsystem = null;
    public ?int $shipid = null;
    public int|string|null $gameid = null;
    public int|string|null $turn = null;
    public array $data = Array();

    public function __construct(int $systemid, int $subsystem, ?int $shipid, int|string $gameid, int|string $turn)
    {
        $this->systemid = $systemid;
        $this->subsystem = $subsystem;
        $this->shipid = $shipid;
        $this->gameid = $gameid;
        $this->turn = $turn;
    }

    public function addData(string $data): void {
        $this->data[] = $data;
    }

    public function toJSON(): string
    {
        $json = "{".implode(",", $this->data)."}";
        return $json;
    }

    public static function getAndPurgeAllSystemData(): array {
        $data = self::$allData;
        self::$allData = [];
        return $data;
    }

    public static function initSystemData(int|float|string|null $currentTurn, int|string|null $currentGameId): void {
        self::$currentTurn = $currentTurn;
        self::$currentGameId = $currentGameId;
    }

    public static function addDataForSystem(?int $systemid, int $subsystem, ?int $shipid, string $data, $turn = null): void
    {
        if (self::$currentTurn === null || self::$currentGameId === null) {
            throw new Exception("Systemdata is not initialized");
        }

        if ($turn === null) {
            $turn = self::$currentTurn;
        }

        // with new dualWeapon implementation: ignore subsystem - Not removed with other dualWeapon code - DK
        if (!isset(self::$allData[$systemid."_0_".$shipid."_".$turn]))
        {
            $systemdata = new SystemData($systemid, $subsystem, $shipid, self::$currentGameId, $turn);
            $systemdata->addData($data);
            self::$allData[] = $systemdata;
        }
        else
        {
            self::$allData[$systemid."_0_".$shipid]->addData($data);
        }
    }
}