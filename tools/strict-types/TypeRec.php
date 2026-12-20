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
    /** Held-object cap (env FV_TYPEREC_HOLD, 0 = none): past it the held objects' property kinds are folded in now and
        they are let go. Long runs (smoke games reload the whole game on every poll) otherwise hold every object ever
        loaded: game 0 peaked at 5.3 GB RSS instead of 150 MB and parallel jobs were OOM-killed (exit 137). */
    private static ?int $hold = null;
    /** @var array<string, array<string,int>> property kinds folded in so far */
    private static array $props = [];
    /** @var array<string, array<string,int>> */
    private static array $pel = [];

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

    /** @var array<string, string> class => its root class (element kinds are lifted to it) */
    private static array $root = [];

    /** Element kinds of an array, sampled (the first 16 elements; objects lifted to their root class): kind => 1. */
    public static function el(array $v): array
    {
        $out = [];
        $n = 0;
        foreach ($v as $x) {
            if (++$n > 16) break;
            if (is_object($x)) {
                $c = get_class($x);
                if (!isset(self::$root[$c])) { $r = $c; while (($p = get_parent_class($r)) !== false) $r = $p; self::$root[$c] = $r; }
                $out[self::$root[$c]] = 1;
            } else $out[self::t($x)] = 1;
        }
        return $out;
    }

    private static function reg(): void
    {
        if (!self::$registered) {
            self::$registered = true;
            register_shutdown_function([self::class, 'dump']);
        }
    }

    /** Entry of $key with the declared parameters' values (null for a parameter not instrumented). */
    public static function a(string $key, ?object $self, array $args): void
    {
        self::reg();
        $e = &self::$f[$key];
        if ($e === null) $e = ['c' => 0, 'p' => [], 'r' => []];
        $e['c']++;
        $cf = null;
        foreach ($args as $i => $v) {
            $t = self::t($v);
            $e['p'][$i][$t] = ($e['p'][$i][$t] ?? 0) + 1;
            if ($t === 'array') foreach (self::el($v) as $k => $_) $e['pe'][$i][$k] = 1;
            elseif ($t === 'int' || $t === 'float' || $t === 'string' || $t === 'numstr' || $t === 'bool') {
                // scalar argument kinds per CALLER file (strict_types is decided by the file a call is made from);
                // a call from a built-in (callback) has no file: '-'
                if ($cf === null) {
                    $bt = debug_backtrace(DEBUG_BACKTRACE_IGNORE_ARGS, 2);
                    $file = $bt[1]['file'] ?? null;
                    $cf = $file === null ? '-' : (($q = strpos($file, '/source/')) !== false ? substr($file, $q + 1)
                        : (($q = strpos($file, '/tests/')) !== false ? substr($file, $q + 1) : basename($file)));
                }
                $e['cf'][$cf][$i][$t] = 1;
            }
        }
        if ($self !== null) {
            $id = spl_object_id($self);
            if (!isset(self::$objs[$id]) && !isset(self::$noHold[get_class($self)])) {
                self::$objs[$id] = $self;
                self::$hold ??= (int)(getenv('FV_TYPEREC_HOLD') ?: 0);
                if (self::$hold > 0 && count(self::$objs) >= self::$hold) self::fold(intdiv(self::$hold, 2));
            }
        }
    }

    /** A returned value of $key; returns it unchanged. */
    public static function r(string $key, mixed $v): mixed
    {
        $e = &self::$f[$key];
        if ($e === null) $e = ['c' => 0, 'p' => [], 'r' => []];
        $t = self::t($v);
        $e['r'][$t] = ($e['r'][$t] ?? 0) + 1;
        if ($t === 'array') foreach (self::el($v) as $k => $_) $e['re'][$k] = 1;
        return $v;
    }

    /** @var array<string, array<string, array<string,int>>> write-site evidence: site => "DeclaringClass::$prop" => kinds */
    public static array $w = [];
    /** @var array<string, ReflectionProperty|false> */
    private static array $rp = [];

    /** A write to a property at $site (instrument.php wraps the whole write expression): $v is the expression's value,
        returned unchanged; $recv gives [object, property name] again, so the property's value after the write is read
        (compound ops, ++/--, element writes and by-reference calls included). */
    public static function w(string $site, mixed $v, \Closure $recv): mixed
    {
        self::reg();
        self::$w[$site] ??= [];
        try {
            [$o, $n] = $recv();
            if (!is_object($o) || !is_string($n)) return $v;
            $k = get_class($o) . '::' . $n;
            if (!isset(self::$rp[$k])) {
                $rc = new ReflectionClass($o);
                self::$rp[$k] = $rc->hasProperty($n) && !$rc->getProperty($n)->isStatic() ? $rc->getProperty($n) : false;
            }
            $rp = self::$rp[$k];
            if ($rp === false || !$rp->isInitialized($o)) return $v;
            $pid = $rp->getDeclaringClass()->getName() . '::$' . $n;
            $t = self::t($rp->getValue($o));
            self::$w[$site][$pid][$t] = (self::$w[$site][$pid][$t] ?? 0) + 1;
        } catch (\Throwable $e) {
        }
        return $v;
    }

    /** Property kinds of the held objects (their values now) into $props / $pel; the objects are let go. With $n, only
        the $n held longest: the newest may still be in their constructor (untyped properties still null). */
    private static function fold(?int $n = null): void
    {
        $objs = $n === null ? self::$objs : array_slice(self::$objs, 0, $n, true);
        foreach ($objs as $o) {
            $ro = new ReflectionObject($o);
            foreach ($ro->getProperties() as $p) {
                if ($p->isStatic() || !$p->isDefault()) continue;
                if (!$p->isInitialized($o)) continue;
                $key = $p->getDeclaringClass()->getName() . '::$' . $p->getName();
                $t = self::t($p->getValue($o));
                self::$props[$key][$t] = (self::$props[$key][$t] ?? 0) + 1;
                if ($t === 'array') foreach (self::el($p->getValue($o)) as $k => $_) self::$pel[$key][$k] = 1;
            }
        }
        self::$objs = $n === null ? [] : array_slice(self::$objs, $n, null, true);
    }

    public static function dump(): void
    {
        self::fold();
        $props = self::$props; $pel = self::$pel;
        $dir = getenv('FV_TYPEREC_OUT') ?: '/tmp/fvtypes/out';
        if (!is_dir($dir)) @mkdir($dir, 0777, true);
        @file_put_contents($dir . '/' . getmypid() . '-' . bin2hex(random_bytes(4)) . '.json',
            json_encode(['f' => self::$f, 'p' => $props, 'pe' => $pel, 'w' => self::$w]));
    }
}
