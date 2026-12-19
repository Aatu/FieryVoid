<?php
// Comment guard (batch 30): the conversion must never edit comments. Aligns the comment tokens of each source/server file
// with tools/strict-types/base by index and lists the ones that differ. INS = the current text is the base text with
// insertions (a type written into commented-out code); --fix puts those back. OTHER / COUNT are hand edits: read them.
// Usage (container, repo root): php tools/strict-types/comments.php [--fix]
function cm($src){ $o=[]; foreach (@token_get_all($src) as $t) if (is_array($t) && ($t[0]==T_COMMENT||$t[0]==T_DOC_COMMENT)) $o[]=$t; return $o; }
function onlyInsertions($base,$cur){ // is base obtainable by deleting chars from cur?
  $i=0;$n=strlen($base); for($j=0;$j<strlen($cur)&&$i<$n;$j++) if($cur[$j]===$base[$i]) $i++; return $i===$n; }
$fix = in_array('--fix',$argv,true); $tot=0;
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator('source/server', FilesystemIterator::SKIP_DOTS));
foreach ($it as $f) { if ($f->getExtension()!=='php') continue; $p=$f->getPathname(); $b='tools/strict-types/base/'.$p; if(!is_file($b)) continue;
  $src=file_get_contents($p); $a=cm($src); $bb=cm(file_get_contents($b));
  if (count($a)!==count($bb)) { echo "COUNT $p ".count($a)." vs ".count($bb)."\n"; continue; }
  $repl=[];
  foreach ($a as $i=>$t) if ($t[1]!==$bb[$i][1]) { $ok=onlyInsertions($bb[$i][1],$t[1]); echo ($ok?"INS ":"OTHER ")."$p:{$t[2]}\n"; if($ok) $repl[]=[$t[1],$bb[$i][1]]; $tot++; }
  if ($fix && $repl) { $out=''; $k=0; foreach (@token_get_all($src) as $t) { $s=is_array($t)?$t[1]:$t; if (is_array($t)&&($t[0]==T_COMMENT||$t[0]==T_DOC_COMMENT) && $k<count($repl) && $s===$repl[$k][0]) { $s=$repl[$k][1]; $k++; } $out.=$s; } file_put_contents($p,$out); }
}
echo "total $tot\n";
