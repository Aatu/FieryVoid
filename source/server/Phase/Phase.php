<?php

interface Phase {

    public function advance(TacGamedata $gameData, DBManager $dbManager): void;

    public function process(TacGamedata $gameData, DBManager $dbManager, Array $ships);

}