<?php
// Untyped params by method name and position (batch 30), with the typed declarations of the same name/position.
// Usage (container, repo root): php -d memory_limit=-1 tools/strict-types/landscape.php [N rows]
require __DIR__ . '/lib.php';
use PhpParser\Node; use PhpParser\NodeFinder; use PhpParser\ParserFactory;
$parser=(new ParserFactory)->createForNewestSupportedVersion(); $pp=new PhpParser\PrettyPrinter\Standard; $finder=new NodeFinder;
$it=new RecursiveIteratorIterator(new RecursiveDirectoryIterator('source/server',FilesystemIterator::SKIP_DOTS));
$fam=[];
foreach($it as $f){ if($f->getExtension()!=='php')continue; $src=file_get_contents($f->getPathname()); try{$ast=$parser->parse($src);}catch(Throwable $e){continue;}
 foreach($finder->findInstanceOf($ast,Node\Stmt\ClassMethod::class) as $m){ $n=strtolower($m->name->toString());
  foreach($m->params as $i=>$p){ $t=$p->type?$pp->prettyPrint([$p->type]):null; $fam["$n#$i"][]=$t; } } 
 foreach($finder->findInstanceOf($ast,Node\Stmt\Function_::class) as $m){ $n='fn:'.strtolower($m->name->toString());
  foreach($m->params as $i=>$p){ $t=$p->type?$pp->prettyPrint([$p->type]):null; $fam["$n#$i"][]=$t; } } }
$rows=[]; foreach($fam as $k=>$ts){ $u=count(array_filter($ts,fn($t)=>$t===null)); if(!$u)continue; $typed=array_count_values(array_filter($ts,fn($t)=>$t!==null)); arsort($typed); $rows[]=[$u,$k,$typed]; }
usort($rows,fn($a,$b)=>$b[0]<=>$a[0]); $tot=0; foreach($rows as $r)$tot+=$r[0]; echo "total $tot\n";
foreach(array_slice($rows,0,(int)($argv[1]??80)) as $r){ echo str_pad($r[0],4)," $r[1]  "; foreach($r[2] as $t=>$c) echo "$t x$c; "; echo "\n"; }
