<?php

class ChatMessage
{
    public ?int $id = null;
    public ?int $userid = null;
    public ?string $username = null;
    public ?int $gameid = null;
    public ?string $message = null;
    public ?string $time = null;
    
    public function __construct(int $id, int $userid, string $username, int $gameid, string $message, string $time) {
        $this->id = $id;
        $this->userid = $userid;
        $this->username = $username;
        $this->gameid = $gameid;
        $this->message = $message;
        $this->time = $time;
    }
}

