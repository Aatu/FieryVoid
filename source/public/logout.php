<?php
	//It no longer switches error display on (ERROR_DISCLOSURE_PLAN.md Task 6): this page has no global.php, so it was
	//the one page that forced errors - with server paths - into the response whatever the host had set.
	session_start();


	session_destroy();
	session_unset();
	
	
	header('Location: index.php');
	

?>