<?php
/**
 * The database seam of the snapshot tests: a stand-in for the mysqli connection DBManager holds.
 *
 * DBManager talks to the database only through $this->connection (prepare / query / autocommit / commit / rollback /
 * real_escape_string / insert_id / affected_rows / error), so an object with the same methods can take its place.
 *
 *   record  wraps a real mysqli; every statement goes to MySQL and is written to the tape with what came back
 *           (the rows, affected_rows, insert_id).
 *   replay  no database at all: each statement must be the next one on the tape (same SQL, same parameters) and is
 *           answered from it. A different statement, or one too many, throws TapeMismatch.
 *
 * Either way every statement is logged, and the writes (INSERT / UPDATE / DELETE / REPLACE and the transaction
 * calls) make up part of each step's snapshot.
 */
class TapeMismatch extends Exception {}

class Tape
{
    public $mode;          // 'record' | 'replay'
    public $real;          // mysqli in record mode
    public $events = [];   // the tape: one entry per statement, in order
    public $pos = 0;       // replay cursor
    public $paused = false; // record mode only: statements pass through unlogged (the order-deciding reads)
    public $writes = [];   // writes since the last takeWrites()
    public $mismatch = null; // replay: the first TapeMismatch, kept because the server's own catch blocks may swallow it

    public function __construct($mode, $real = null, array $events = [])
    {
        $this->mode = $mode;
        $this->real = $real;
        $this->events = $events;
    }

    public static function normaliseSql($sql)
    {
        return trim(preg_replace('/\s+/', ' ', (string)$sql));
    }

    public static function isWrite($sql)
    {
        return (bool)preg_match('/^\s*(INSERT|UPDATE|DELETE|REPLACE)\b/i', $sql);
    }

    public static function paramsAsStrings(array $params)
    {
        return array_map(function ($v) { return $v === null ? null : (string)$v; }, $params);
    }

    /* Record mode: log an event. Replay mode: return the next event, after checking it is this one. */
    public function next($kind, $sql, array $params, callable $live)
    {
        $sql = self::normaliseSql($sql);
        $params = self::paramsAsStrings($params);

        if ($this->mode === 'record') {
            $result = $live();
            if ($this->paused) return $result;
            $event = ['kind' => $kind, 'sql' => $sql, 'params' => $params] + $result;
            $this->events[] = $event;
        } else {
            if (!isset($this->events[$this->pos])) {
                throw $this->fail("Tape ended: statement #{$this->pos} not on the tape: $kind $sql " . json_encode($params));
            }
            $event = $this->events[$this->pos];
            if ($event['kind'] !== $kind || $event['sql'] !== $sql || $event['params'] !== $params) {
                throw $this->fail("Statement #{$this->pos} differs from the tape.\n  tape: {$event['kind']} {$event['sql']} "
                    . json_encode($event['params']) . "\n  now:  $kind $sql " . json_encode($params));
            }
            $this->pos++;
        }

        if ($kind === 'tx' || self::isWrite($sql)) {
            $this->writes[] = ['sql' => $sql, 'params' => $params];
        }
        return $event;
    }

    private function fail($message)
    {
        $e = new TapeMismatch($message);
        if ($this->mismatch === null) $this->mismatch = $e;
        return $e;
    }

    public function takeWrites()
    {
        $w = $this->writes;
        $this->writes = [];
        return $w;
    }
}

/* What DBManager sees as $this->connection. */
class TapeConnection
{
    public string|int $insert_id = 0;
    public string|int $affected_rows = 0;
    public string $error = '';
    public int $errno = 0;
    private $tape;

    public function __construct(Tape $tape)
    {
        $this->tape = $tape;
    }

    public function tape() { return $this->tape; }
    public function real() { return $this->tape->real; }

    /* mysqli_real_escape_string for a utf8 connection, done here so record and replay escape alike. */
    public function real_escape_string(string $string): string
    {
        return strtr($string, ["\\" => "\\\\", "\0" => "\\0", "\n" => "\\n", "\r" => "\\r", "'" => "\\'", '"' => '\\"', "\x1a" => "\\Z"]);
    }

    public function prepare(string $query): TapeStatement|false
    {
        return new TapeStatement($this, $query);
    }

    public function query(string $query, int $result_mode = 0): TapeResult|bool
    {
        $sql = $query;
        $tape = $this->tape;
        $event = $tape->next('query', $sql, [], function () use ($sql) {
            $answer = $this->real()->query($sql);
            $out = ['ok' => $answer !== false, 'insert_id' => $this->real()->insert_id, 'affected_rows' => $this->real()->affected_rows];
            if ($answer instanceof mysqli_result) {
                $rows = [];
                while ($row = $answer->fetch_assoc()) $rows[] = $row;
                $out['rows'] = $rows;
            }
            return $out;
        });
        $this->insert_id = $event['insert_id'];
        $this->affected_rows = $event['affected_rows'];
        if (!$event['ok']) return false;
        if (isset($event['rows'])) return new TapeResult($event['rows']);
        return true;
    }

    private function tx($label, callable $live)
    {
        $this->tape->next('tx', $label, [], function () use ($live) { $live(); return []; });
        return true;
    }

    public function autocommit(bool $enable): bool { $on = $enable; return $this->tx($on ? 'autocommit on' : 'autocommit off', function () use ($on) { $this->real()->autocommit($on); }); }
    public function commit(int $flags = 0, ?string $name = null): bool { return $this->tx('commit', function () { $this->real()->commit(); }); }
    public function rollback(int $flags = 0, ?string $name = null): bool { return $this->tx('rollback', function () { $this->real()->rollback(); }); }
    public function close(): true { return true; }
}

/* fetch_object() over recorded rows: what DBManager::query() reads. Values stay strings, as mysqli gives them. */
class TapeResult
{
    private $rows;
    public function __construct(array $rows) { $this->rows = $rows; }
    public function fetch_object(string $class = 'stdClass', array $constructor_args = []): object|false|null
    {
        $row = array_shift($this->rows);
        return $row === null ? null : (object)$row;
    }
}

/* A prepared statement. The result set is fetched whole at execute(), so fetch() serves it in both modes. */
class TapeStatement
{
    public string|int $insert_id = 0;
    public string|int $affected_rows = 0;
    public string|int $num_rows = 0;
    public string $error = '';
    public int $errno = 0;
    private $conn;
    private $sql;
    private $types = '';
    private $params = [];
    private $out = [];
    private $rows = [];

    public function __construct(TapeConnection $conn, $sql)
    {
        $this->conn = $conn;
        $this->sql = $sql;
    }

    public function bind_param(string $types, mixed &...$vars): bool
    {
        $this->types = $types;
        $this->params = [];
        foreach ($vars as $k => &$v) $this->params[$k] = &$v;
        return true;
    }

    public function bind_result(mixed &...$vars): bool
    {
        $this->out = [];
        foreach ($vars as $k => &$v) $this->out[$k] = &$v;
        return true;
    }

    public function execute(?array $params = null): bool
    {
        $values = [];
        foreach ($this->params as $k => $v) $values[$k] = $v;
        $types = $this->types;
        $sql = $this->sql;
        $event = $this->conn->tape()->next('stmt', $sql, $values, function () use ($sql, $types, $values) {
            $real = $this->conn->real();
            $stmt = $real->prepare($sql);
            if (count($values) > 0) $stmt->bind_param($types, ...$values);
            $ok = $stmt->execute();
            $out = ['ok' => $ok, 'insert_id' => $stmt->insert_id, 'affected_rows' => $stmt->affected_rows];
            $meta = $stmt->result_metadata();
            if ($meta) {
                $n = $meta->field_count;
                $buf = array_fill(0, $n, null);
                $refs = [];
                for ($i = 0; $i < $n; $i++) $refs[$i] = &$buf[$i];
                $stmt->bind_result(...$refs);
                $rows = [];
                while ($stmt->fetch()) {
                    $row = [];
                    for ($i = 0; $i < $n; $i++) $row[] = $buf[$i];
                    $rows[] = $row;
                }
                $out['rows'] = $rows;
            }
            $stmt->close();
            return $out;
        });
        $this->insert_id = $event['insert_id'];
        $this->affected_rows = $event['affected_rows'];
        $this->conn->insert_id = $event['insert_id'];
        $this->conn->affected_rows = $event['affected_rows'];
        $this->rows = $event['rows'] ?? [];
        $this->num_rows = count($this->rows);
        return $event['ok'];
    }

    public function fetch(): ?bool
    {
        if (count($this->rows) === 0) return null;
        $row = array_shift($this->rows);
        foreach ($this->out as $i => &$ref) $ref = $row[$i] ?? null;
        return true;
    }

    public function store_result(): bool { return true; }
    public function close(): true { return true; }
}
