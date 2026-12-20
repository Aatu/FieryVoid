<?php declare(strict_types=1);
/**
 * Created by PhpStorm.
 * User: aatur
 * Date: 09/01/2018
 * Time: 0.25
 */

class PhaseFactory
{
    public static function get(?int $phase) {
        switch($phase) {
            case -2:
                return new BuyingGamePhase();
            case -1:
                return new DeploymentGamePhase();
            case 1:
                return new InitialOrdersGamePhase();
            case 2:
                return new MovementGamePhase();
            case 5: //Note - added later so out of normal order.
                return new PreFiringGamePhase();                
            case 3:
                return new FireGamePhase();
            default:
                throw new Exception("Unrecognized phase '$phase'");
        }
    return null; }
}