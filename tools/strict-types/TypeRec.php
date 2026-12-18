<?php
/* Runtime half of the type recorder. instrument.php rewrites a COPY of source/server so that every function and
   method calls TypeRec::a() on entry (its declared parameters) and returns through TypeRec::r(). Nothing here
   may warn or throw: the server's error handler turns warnings into exceptions. At shutdown the counts, plus the
   property types of every object a method ran on, go to $FV_TYPEREC_OUT/<pid>-<random>.json (merge.php sums them). */
final class TypeRec
{
    /** @var array<string, array{c:int, p:array<int, array<string,int>>, r:array<string,int>}> */
    public static array $f = [];
    /** @var array<int, object> objects seen as $this, held to shutdown so their final property values can be read */
    public static array $objs = [];
    /** @var array<string, bool> classes not to hold (they have a destructor) */
    public static array $noHold = ['DBManager' => true];
    public static bool $registered = false;

    public static function t(mixed $v): string
    {
        if (is_int($v)) return 'int';
        if (is_string($v)) return is_numeric($v) ? 'numstr' : 'string';
        if (is_float($v)) return 'float';
        if (is_bool($v)) return 'bool';
        if ($v === null) return 'null';
        if (is_array($v)) return 'array';
        if (is_object($v)) return get_class($v);
        return 'other';
    }

    /** Entry of $key with the declared parameters' values (null for a parameter not instrumented). */
    public static function a(string $key, ?object $self, array $args): void
    {
        if (!self::$registered) {
            self::$registered = true;
            register_shutdown_function([self::class, 'dump']);
        }
        $e = &self::$f[$key];
        if ($e === null) $e = ['c' => 0, 'p' => [], 'r' => []];
        $e['c']++;
        foreach ($args as $i => $v) {
            $t = self::t($v);
            $e['p'][$i][$t] = ($e['p'][$i][$t] ?? 0) + 1;
        }
        if ($self !== null) {
            $id = spl_object_id($self);
            if (!isset(self::$objs[$id]) && !isset(self::$noHold[get_class($self)])) self::$objs[$id] = $self;
        }
    }

    /** A returned value of $key; returns it unchanged. */
    public static function r(string $key, mixed $v): mixed
    {
        $e = &self::$f[$key];
        if ($e === null) $e = ['c' => 0, 'p' => [], 'r' => []];
        $t = self::t($v);
        $e['r'][$t] = ($e['r'][$t] ?? 0) + 1;
        return $v;
    }

    public static function dump(): void
    {
        $props = [];
        foreach (self::$objs as $o) {
            $ro = new ReflectionObject($o);
            foreach ($ro->getProperties() as $p) {
                if ($p->isStatic() || !$p->isDefault()) continue;
                if (!$p->isInitialized($o)) continue;
                $key = $p->getDeclaringClass()->getName() . '::$' . $p->getName();
                $t = self::t($p->getValue($o));
                $props[$key][$t] = ($props[$key][$t] ?? 0) + 1;
            }
        }
        $dir = getenv('FV_TYPEREC_OUT') ?: '/tmp/fvtypes/out';
        if (!is_dir($dir)) @mkdir($dir, 0777, true);
        @file_put_contents($dir . '/' . getmypid() . '-' . bin2hex(random_bytes(4)) . '.json',
            json_encode(['f' => self::$f, 'p' => $props]));
    }
}
