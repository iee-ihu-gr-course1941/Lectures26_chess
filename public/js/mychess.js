var me = null;
var game_status = null;

$( function() {
    // EL: Σχεδιάζει τη σκακιέρα, φορτώνει τα κομμάτια και συνδέει το κουμπί επαναφοράς.
    // EN: Draws the board, loads the pieces, and binds the reset button.
    draw_empty_board("W");
    fill_board();
    $('#chess_reset').click(reset_board);
    $('#refresh_board').click(fill_board);
    $('#game_initializer').submit(login_to_game);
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
			t += '<td class="chess_square" id="square_' + j + '_' + i + '">' + j + ',' + i + '</td>';
		}
		t += '</tr>';
	}
	t += '</table>';
	$('#chess_board').html(t);
}



function fill_board() {
	// EL: Ζητά την τρέχουσα διάταξη από το API και την εμφανίζει στη σκακιέρα.
	// EN: Fetches the current position from the API and displays it on the board.
	$.ajax(
		{	method: "get",
			url: "api.php/v1/board/", 
		 success: fill_board_by_data 
		}
		);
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
    leave_game();
    game_status = {status: 'not active', p_turn: null};
    update_info();
    fill_board_by_data(board);
}

function leave_game() {
    // EL: Καθαρίζει τα στοιχεία του παίκτη και δείχνει ξανά τη φόρμα εισόδου.
    // EN: Clears the player details and shows the join form again.
    me = null;
    $('#the_move').val('');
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
	//	$(id).addClass(o.b_color+'_square');
		$(id).addClass(o.b_color+'_square').html(im);
		
	}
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
