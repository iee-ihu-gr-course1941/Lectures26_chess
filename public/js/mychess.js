var me = null;
var game_status = null;
var board = [];
var board_request = null;
var move_pending = false;

$( function() {
    // EL: Σχεδιάζει τη σκακιέρα, φορτώνει τα κομμάτια και συνδέει το κουμπί επαναφοράς.
    // EN: Draws the board, loads the pieces, and binds the reset button.
    draw_empty_board("W");
    fill_board();
    $('#chess_reset').click(reset_board);
    $('#refresh_board').click(fill_board);
    $('#game_initializer').submit(login_to_game);
    $('#do_move').click(do_move);
    $('#the_move_src').change(update_moves_selector);
    $('#do_move2').click(do_move2);
    game_status_update();
}
);




function draw_empty_board(color) {
	// EL: Σχεδιάζει τη σκακιέρα από την πλευρά του παίκτη, με σταθερά ID ανά συντεταγμένη.
	// EN: Draws the board from the player's side, keeping coordinate IDs unchanged.
	var draw_init = {
		W: {i1: 8, i2: 0, istep: -1, j1: 1, j2: 9, jstep: 1},
		B: {i1: 1, i2: 9, istep: 1, j1: 8, j2: 0, jstep: -1}
	};
	var view = draw_init[color];
	var t = '<table id="chess_table">';
	for (var i = view.i1; i !== view.i2; i += view.istep) {
		t += '<tr>';
		for (var j = view.j1; j !== view.j2; j += view.jstep) {
			t += '<td class="chess_square" id="square_' + j + '_' + i + '">'
				+ '<span class="square_coordinates">' + j + ',' + i + '</span>'
				+ '<span class="square_piece"></span></td>';
		}
		t += '</tr>';
	}
	t += '</table>';
	$('#chess_board').html(t);
}



function fill_board() {
    // EL: Ζητά τη σκακιέρα και, όταν είναι η σειρά του παίκτη, τους διαθέσιμους προορισμούς.
    // EN: Fetches the board and, on the player's turn, the available destinations.
    if (board_request !== null) {
        board_request.abort();
    }
    board_request = $.ajax({
        method: 'GET',
        url: 'api.php/v1/board/',
        dataType: 'json',
        cache: false,
        headers: me === null ? {} : {'App-Token': me.token},
        success: fill_board_by_data
    });
}

function reset_board() {
    // EL: Ζητά από το API να επαναφέρει τη σκακιέρα και να αδειάσει τις θέσεις.
    // EN: Asks the API to reset the board and clear the player slots.
    $.ajax({
        url: 'api.php/v1/board/',
        method: 'POST',
        dataType: 'json',
        success: reset_result
    });
}

function reset_result(board) {
    // EL: Επιστρέφει στη φόρμα εισόδου και εμφανίζει την αρχική διάταξη.
    // EN: Returns to the join form and displays the starting position.
    if (board_request !== null) {
        board_request.abort();
    }
    leave_game();
    game_status = {status: 'not active', p_turn: null};
    update_info();
    fill_board_by_data(board);
}

function leave_game() {
    // EL: Καθαρίζει τα στοιχεία του παίκτη και δείχνει ξανά τη φόρμα εισόδου.
    // EN: Clears the player details and shows the join form again.
    me = null;
    board = [];
    clear_move();
    $('#login_error').empty();
    $('#game_initializer').show();
    draw_empty_board('W');
}

function fill_board_by_data(data) {
	// EL: Ενημερώνει το χρώμα κάθε τετραγώνου και την εικόνα του κομματιού από τα δεδομένα του API.
	// EN: Updates each square's color and piece image using the API response.
	for(var i=0;i<data.length;i++) {
		var o = data[i];
		var id = '#square_'+ o.x +'_' + o.y;
		var c = (o.piece!=null)?o.piece_color + o.piece:'';
        var im = (o.piece!=null)?'<img src="images/'+c+'.png" class="piece">':'';
		$(id).addClass(o.b_color+'_square').children('.square_piece').html(im);
	}
    update_moves_selector();
}

function login_to_game(event) {
    // EL: Στέλνει το όνομα του παίκτη με PUT στη διαδρομή του επιλεγμένου χρώματος.
    // EN: Sends the username with PUT to the selected color's route.
    event.preventDefault();
    var username = $('#username').val().trim();
    if (username === '') {
        $('#login_error').text('Enter a username.');
        return;
    }

    var color = $('#pcolor').val();
    $('#login_error').empty();
    $('#chess_login').prop('disabled', true);
    $.ajax({
        url: 'api.php/v1/players/' + color,
        method: 'PUT',
        contentType: 'application/json',
        dataType: 'json',
        data: JSON.stringify({username: username}),
        success: login_result,
        error: login_error,
        complete: enable_login_button
    });
}

function enable_login_button() {
    // EL: Ενεργοποιεί ξανά το κουμπί όταν ολοκληρωθεί το αίτημα εισόδου.
    // EN: Re-enables the button when the join request finishes.
    $('#chess_login').prop('disabled', false);
}

function login_result(data) {
    // EL: Κρατά την απόκριση εισόδου και σχεδιάζει τη σκακιέρα για το χρώμα του παίκτη.
    // EN: Stores the join response and draws the board for the player's color.
    me = data[0];
    $('#game_initializer').hide();
    draw_empty_board(me.piece_color);
    fill_board();
    update_info();
}

function login_error(request) {
    // EL: Εμφανίζει το μήνυμα σφάλματος του API δίπλα στη φόρμα.
    // EN: Displays the API error next to the form.
    var response = request.responseJSON;
    $('#login_error').text(response && response.errormesg
        ? response.errormesg : 'Could not join the game.');
}

function update_info() {
    // EL: Εμφανίζει τα στοιχεία του παίκτη και, όταν υπάρχει, την κατάσταση του παιχνιδιού.
    // EN: Displays the player details and the game state when available.
    var info = '';
    if (me !== null) {
        info = "I am Player: " + me.piece_color + ", my name is " + me.username + ", Token=" + me.token;
    }

    if (game_status !== null) {
        if (info !== '') {
            info += "\n";
        }
        info += "Game state: " + game_status.status;
        if (game_status.p_turn !== null) {
            info += ", " + game_status.p_turn + " must play now.";
        }
    }

    $('#game_info').text(info);

    // EL: Δείχνει τη φόρμα κίνησης μόνο όταν παίζει ο συνδεδεμένος παίκτης.
    // EN: Shows the move form only when it is the signed-in player's turn.
    var can_move = me !== null && game_status !== null
        && game_status.status === 'started'
        && game_status.p_turn === me.piece_color;
    $('#move_div').prop('hidden', !can_move);
}

function game_status_update() {
    // EL: Ζητά την κατάσταση του παιχνιδιού και πριν από την είσοδο.
    // EN: Requests the game state even before the player joins.
    $.ajax({
        url: 'api.php/v1/status/',
        dataType: 'json',
        cache: false,
        success: update_status,
        complete: schedule_status_update
    });
}

function schedule_status_update() {
    // EL: Προγραμματίζει τον επόμενο έλεγχο τέσσερα δευτερόλεπτα μετά την απόκριση.
    // EN: Schedules the next poll four seconds after the request finishes.
    setTimeout(game_status_update, 4000);
}

function update_status(data) {
    // EL: Ενημερώνει την ένδειξη κατάστασης και ανανεώνει τη σκακιέρα όταν αλλάξει η σειρά ή η κατάσταση.
    // EN: Updates the game status display and reloads the board when the state or turn changes.
    if (data.length === 0) {
        return;
    }

    var status = data[0];
    if (me !== null && (status.status === 'not active' || status.status === 'aborted')) {
        leave_game();
        game_status = null;
    }

    if (game_status === null || game_status.status !== status.status
        || game_status.p_turn !== status.p_turn || game_status.last_change !== status.last_change) {
        fill_board();
    }
    game_status = status;
    update_info();
}

function do_move() {
    // EL: Διαβάζει τις τέσσερις συντεταγμένες από το πεδίο κίνησης.
    // EN: Reads the four coordinates from the move field.
    var coords = $('#the_move').val().trim();
    if (!/^[1-8](?:\s+[1-8]){3}$/.test(coords)) {
        $('#move_error').text('Enter four coordinates between 1 and 8.');
        return;
    }

    send_move(coords.split(/\s+/));
}

function do_move2() {
    // EL: Χρησιμοποιεί το επιλεγμένο κομμάτι και τον προορισμό από τη λίστα.
    // EN: Uses the selected piece and the destination from the list.
    var destination = $('#the_move_dest').val();
    if (destination !== null) {
        $('#the_move').val($('#the_move_src').val().trim() + ' ' + destination);
        do_move();
    }
}

function send_move(coords) {
    // EL: Στέλνει την κίνηση με PUT και το token στο App-Token.
    // EN: Sends the move with PUT and the token in App-Token.
    if (me === null || $('#move_div').prop('hidden') || move_pending) {
        return;
    }

    var [x1, y1, x2, y2] = coords.map(Number);
    move_pending = true;
    $('#move_error').empty();
    $('#do_move, #do_move2, #chess_reset').prop('disabled', true);
    $.ajax({
        url: 'api.php/v1/board/piece/' + x1 + '/' + y1,
        method: 'PUT',
        contentType: 'application/json',
        dataType: 'json',
        headers: {'App-Token': me.token},
        data: JSON.stringify({x: x2, y: y2}),
        success: move_result,
        error: move_error,
        complete: finish_move
    });
}

function move_result(data) {
    // EL: Εμφανίζει τη νέα διάταξη και καθαρίζει τη φόρμα μετά την κίνηση.
    // EN: Shows the new board and clears the form after the move.
    if (board_request !== null) {
        board_request.abort();
    }
    clear_move();
    if (me !== null && game_status !== null && game_status.status === 'started'
        && game_status.p_turn === me.piece_color) {
        game_status.p_turn = me.piece_color === 'W' ? 'B' : 'W';
    }
    update_info();
    fill_board_by_data(data);
}

function finish_move() {
    // EL: Ενεργοποιεί ξανά τα κουμπιά μετά την ολοκλήρωση του αιτήματος.
    // EN: Re-enables the buttons after the request completes.
    move_pending = false;
    $('#do_move, #chess_reset').prop('disabled', false);
    $('#do_move2').prop('disabled', $('#the_move_dest').val() === null);
}

function move_error(request) {
    // EL: Εμφανίζει το μήνυμα αποτυχίας δίπλα στα πεδία κίνησης.
    // EN: Displays the error next to the move fields.
    $('#move_error').text(request.responseJSON?.errormesg ?? 'Could not play the move.');
}

function clear_move() {
    // EL: Καθαρίζει τις συντεταγμένες, τα χρώματα επιλογής και το μήνυμα κίνησης.
    // EN: Clears the coordinates, highlights, and move message.
    $('#the_move, #the_move_src').val('');
    $('#move_error').empty();
    update_moves_selector();
}

function update_moves_selector() {
    // EL: Γεμίζει τους προορισμούς και χρωματίζει τα αντίστοιχα τετράγωνα.
    // EN: Fills the destination list and highlights the matching squares.
    var source = $('#the_move_src').val().trim();
    var select = $('#the_move_dest');
    var selected = select.val();
    select.empty();
    $('.chess_square').removeClass('pmove tomove');
    $('#do_move2').prop('disabled', true);
    if (!/^[1-8]\s+[1-8]$/.test(source)) {
        return;
    }

    var [x, y] = source.split(/\s+/).map(Number);
    var square = board.find(square => Number(square.x) === x && Number(square.y) === y);
    if (!square?.moves?.length) {
        return;
    }

    $('#square_' + x + '_' + y).addClass('tomove');
    for (var move of square.moves) {
        var coords = move.x + ' ' + move.y;
        select.append($('<option>').val(coords).text(coords));
        $('#square_' + move.x + '_' + move.y).addClass('pmove');
    }
    if (square.moves.some(move => move.x + ' ' + move.y === selected)) {
        select.val(selected);
    }
    $('#do_move2').prop('disabled', move_pending);
}

function click_on_piece() {
    // EL: Χρησιμοποιεί τις συντεταγμένες του τετραγώνου που επιλέχθηκε.
    // EN: Uses the coordinates of the clicked square.
    if ($('#move_div').prop('hidden')) {
        return;
    }

    var [, x, y] = this.id.split('_');
    $('#the_move_src').val(x + ' ' + y);
    update_moves_selector();
}
