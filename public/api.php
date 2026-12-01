<?php

require_once __DIR__ . '/../lib/dbconnect.php';
require_once __DIR__ . '/../lib/board.php';
require_once __DIR__ . '/../lib/game.php';
require_once __DIR__ . '/../lib/users.php';

$method = $_SERVER['REQUEST_METHOD'];
$path = rtrim($_SERVER['PATH_INFO'] ?? '', '/');

// $path = rtrim($_SERVER['SCRIPT_NAME'] ?? '','/');
// EL: Εναλλακτική για τον ενσωματωμένο server PHP (php -S).
// EN: Alternative for the built-in PHP server (php -S).

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = [];
}
if (isset($_SERVER['HTTP_APP_TOKEN'])) {
    $input['token'] = $_SERVER['HTTP_APP_TOKEN'];
}

// EL: Κάθε έκφραση ελέγχει ολόκληρο το PATH_INFO.
// EN: Each expression matches the entire PATH_INFO value.
// EL: Οι τελικές κάθετοι αφαιρούνται πριν από τον έλεγχο.
// EN: Trailing slashes are removed before matching.

if (preg_match('#^/v1/board$#D', $path)) {
      handle_board($method, $input['token'] ?? null);
} elseif (preg_match('#^/v1/board/piece/([1-8])/([1-8])$#D', $path, $matches)) {
     handle_piece($method, (int) $matches[1], (int) $matches[2], $input);
} elseif (preg_match('#^/v1/status$#D', $path)) {
    handle_status($method);
} elseif (preg_match('#^/v1/players(?:/([BW]))?$#D', $path, $matches)) {
    handle_player($method, $matches[1] ?? null, $input);
} else {
    header('HTTP/1.1 404 Not Found');
    print '<h1>Page not found</h1>';
    exit;
}

function handle_board($method, $token) {
    // EL: Χειρίζεται την ανάγνωση της σκακιέρας με GET και την επαναφορά της με POST.
    // EN: Handles GET to read the board and POST to reset it.
    if($method=='GET') {
           show_board($token);
    } else if ($method=='POST') {
           reset_board();
    } else {
        header('HTTP/1.1 405 Method Not Allowed');
    }
}

function handle_piece($method, $x, $y, $input) {
    // EL: Διαβάζει ένα τετράγωνο με GET ή εκτελεί κίνηση με PUT.
    // EN: Reads a square with GET or plays a move with PUT.
    if ($method === 'GET') {
        show_piece($x, $y);
    } elseif ($method === 'PUT') {
        move_piece($x, $y, $input['x'] ?? null, $input['y'] ?? null, $input['token'] ?? null);
    } else {
        header('Allow: GET, PUT');
        http_response_code(405);
    }
}

function handle_player($method, $color, $input) {
    // EL: Διαβάζει παίκτες με GET ή συνδέει παίκτη στο επιλεγμένο χρώμα με PUT.
    // EN: Reads players with GET or joins the selected color with PUT.
    if ($method === 'GET') {
        show_users($color);
    } elseif ($method === 'PUT' && $color !== null) {
        set_user($color, $input);
    } else {
        header($color === null ? 'Allow: GET' : 'Allow: GET, PUT');
        header('HTTP/1.1 405 Method Not Allowed');
    }
}

function handle_status($method) {
    // EL: Επιστρέφει την κατάσταση του παιχνιδιού για αιτήματα GET.
    // EN: Returns the game status for GET requests.
    if($method=='GET') {
        show_status();
    } else {
        header('HTTP/1.1 405 Method Not Allowed');
    }
}
