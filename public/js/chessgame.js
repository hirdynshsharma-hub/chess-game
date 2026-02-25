const socket = io();
const boardElement = document.getElementById("chessboard");
const statusElement = document.getElementById("status");

let draggedPiece = null;
let sourceSquare = null;
let playerRole = null;

// Initial chess board setup
const initialBoard = [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
];

let currentBoard = JSON.parse(JSON.stringify(initialBoard));

const getPieceUnicode = (piece) => {
    const unicodePieces = {
        // White pieces (uppercase)
        'P': '♙', 'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔',
        // Black pieces (lowercase)  
        'p': '♟', 'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚'
    };
    return unicodePieces[piece] || '';
};

const isWhitePiece = (piece) => {
    return piece && piece === piece.toUpperCase();
};

const renderBoard = () => {
    boardElement.innerHTML = '';
    console.log("Rendering board, playerRole:", playerRole);
    
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const squareElement = document.createElement('div');
            squareElement.classList.add('square');
            squareElement.classList.add((row + col) % 2 === 0 ? 'light' : 'dark');
            
            squareElement.dataset.row = row;
            squareElement.dataset.col = col;
            
            const piece = currentBoard[row][col];
            if (piece) {
                const pieceElement = document.createElement('div');
                pieceElement.classList.add('piece');
                pieceElement.classList.add(isWhitePiece(piece) ? 'white' : 'black');
                pieceElement.innerText = getPieceUnicode(piece);
                
                // Make piece draggable if it belongs to current player
                const pieceColor = isWhitePiece(piece) ? 'w' : 'b';
                pieceElement.draggable = playerRole === pieceColor;
                if (pieceElement.draggable) {
                    pieceElement.classList.add('draggable');
                }
                
                pieceElement.addEventListener('dragstart', (e) => {
                    if (pieceElement.draggable) {
                        draggedPiece = pieceElement;
                        sourceSquare = { row: row, col: col };
                        e.dataTransfer.setData('text/plain', '');
                        pieceElement.classList.add('dragging');
                    }
                });
                
                pieceElement.addEventListener('dragend', (e) => {
                    pieceElement.classList.remove('dragging');
                    draggedPiece = null;
                    sourceSquare = null;
                });
                
                squareElement.appendChild(pieceElement);
            }
            
            squareElement.addEventListener('dragover', (e) => {
                e.preventDefault();
            });
            
            squareElement.addEventListener('drop', (e) => {
                e.preventDefault();
                if (draggedPiece && sourceSquare) {
                    const targetSquare = {
                        row: parseInt(squareElement.dataset.row),
                        col: parseInt(squareElement.dataset.col)
                    };
                    handleMove(sourceSquare, targetSquare);
                }
            });
            
            boardElement.appendChild(squareElement);
        }
    }
    
    // Flip board for black player
    if (playerRole === 'b') {
        boardElement.classList.add('flipped');
    } else {
        boardElement.classList.remove('flipped');
    }
};

const handleMove = (source, target) => {
    const move = {
        from: `${String.fromCharCode(97 + source.col)}${8 - source.row}`,
        to: `${String.fromCharCode(97 + target.col)}${8 - target.row}`,
        promotion: 'q'
    };
    
    console.log("Attempting move:", move, "Player role:", playerRole);
    socket.emit('move', move);
};

// Socket event handlers
socket.on('playerRole', (role) => {
    console.log("Received player role:", role);
    playerRole = role;
    statusElement.textContent = `You are playing as ${role === 'w' ? 'White' : 'Black'}`;
    renderBoard();
});

socket.on('spectatorRole', () => {
    console.log("Received spectator role");
    playerRole = null;
    statusElement.textContent = 'You are spectating';
    renderBoard();
});

socket.on('boardState', (fen) => {
    console.log("Received board state:", fen);
    // For now, we'll handle moves individually rather than parsing FEN
    renderBoard();
});

socket.on('move', (move) => {
    console.log("Received move:", move);
    // Update local board state based on move
    const fromCol = move.from.charCodeAt(0) - 97;
    const fromRow = 8 - parseInt(move.from[1]);
    const toCol = move.to.charCodeAt(0) - 97;
    const toRow = 8 - parseInt(move.to[1]);
    
    // Move piece on local board
    const piece = currentBoard[fromRow][fromCol];
    currentBoard[fromRow][fromCol] = null;
    currentBoard[toRow][toCol] = piece;
    
    renderBoard();
});

socket.on('invalidMove', (move) => {
    console.log("Invalid move:", move);
    statusElement.textContent = `Invalid move: ${move.from} to ${move.to}`;
});

socket.on('connectionConfirmed', (message) => {
    console.log('Connection confirmed:', message);
});

socket.on('connect', () => {
    console.log('Connected to server');
    statusElement.textContent = 'Connected - Waiting for role assignment...';
    // Request role assignment
    socket.emit('requestRole');
});

socket.on('disconnect', () => {
    console.log('Disconnected from server');
    statusElement.textContent = 'Disconnected from server';
});

// Force role assignment after a short delay
setTimeout(() => {
    if (!playerRole) {
        console.log("No role assigned, requesting role...");
        socket.emit('forceRoleAssignment');
    }
}, 1000);

// Initial render
renderBoard();