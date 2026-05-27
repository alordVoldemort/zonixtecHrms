<?php
/**
 * GeoHelper
 * Haversine distance calculation and office geofence check.
 */
class GeoHelper
{
    const OFFICE_LATITUDE     = 18.556063806553446;
    const OFFICE_LONGITUDE    = 73.7739451656583;
    const MAX_DISTANCE_METERS = 50;

    /**
     * Haversine distance between two GPS coordinates (metres).
     */
    public static function distanceMeters(
        float $lat1, float $lon1,
        float $lat2, float $lon2
    ): float {
        $R  = 6371000;
        $φ1 = deg2rad($lat1);
        $φ2 = deg2rad($lat2);
        $Δφ = deg2rad($lat2 - $lat1);
        $Δλ = deg2rad($lon2 - $lon1);
        $a  = sin($Δφ / 2) ** 2 + cos($φ1) * cos($φ2) * sin($Δλ / 2) ** 2;
        return $R * 2 * atan2(sqrt($a), sqrt(1 - $a));
    }

    public static function distanceFromOffice(float $lat, float $lon): float
    {
        return self::distanceMeters($lat, $lon, self::OFFICE_LATITUDE, self::OFFICE_LONGITUDE);
    }

    public static function isWithinOffice(float $lat, float $lon): bool
    {
        return self::distanceFromOffice($lat, $lon) <= self::MAX_DISTANCE_METERS;
    }
}
