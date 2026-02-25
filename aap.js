const express = require("express");
const socket = require("socket.io");
const http = require ("http");
const {Chess} = require ("chess.js")
const path = require("path");

const app = express();


const Server = http.createServer(app);
 const io = socket(Server);

 const chess = new Chess();
 let players = {};
 let currentPlayer = "w";

 app.set("view engine","ejs");
 app.use(express.static(path.join(__dirname,"public")));

 app.get("/",(req,res)=>{
    res.render("index",{title:"Chess Game"});
 });

 io.on("connection", function(uniquesocket){
 console.log("connected - socket id:", uniquesocket.id)
 
 // Send a test event to confirm connection
 uniquesocket.emit("connectionConfirmed", "Connection successful");

 if(!players.white){
   players.white= uniquesocket.id;
   console.log("Assigned white player:", uniquesocket.id);
   uniquesocket.emit("playerRole","w");
   // Send initial board state
   uniquesocket.emit("boardState", chess.fen());
 }
 else if(!players.black){
   players.black=uniquesocket.id;
   console.log("Assigned black player:", uniquesocket.id);
   uniquesocket.emit("playerRole","b");
   // Send initial board state
   uniquesocket.emit("boardState", chess.fen());
 }
 else{
   console.log("Assigned spectator:", uniquesocket.id);
   uniquesocket.emit("spectatorRole");
   // Send initial board state
   uniquesocket.emit("boardState", chess.fen());
 }

 uniquesocket.on("forceRoleAssignment", () => {
   console.log("Force role assignment requested");
   if(!players.white){
     players.white= uniquesocket.id;
     console.log("Force assigned white player:", uniquesocket.id);
     uniquesocket.emit("playerRole","w");
   }
   else if(!players.black){
     players.black=uniquesocket.id;
     console.log("Force assigned black player:", uniquesocket.id);
     uniquesocket.emit("playerRole","b");
   }
   else{
     console.log("Force assigned spectator:", uniquesocket.id);
     uniquesocket.emit("spectatorRole");
   }
 });

uniquesocket.on("disconnect",function(){
   console.log("Player disconnected:", uniquesocket.id);
   if(uniquesocket.id=== players.white){
      console.log("White player disconnected");
      delete players.white;
   }
   else if(uniquesocket.id === players.black){
      console.log("Black player disconnected");
      delete players.black;
   }
 });

 uniquesocket.on("move",(move)=>{
   console.log("Move received:", move, "from player:", uniquesocket.id);
   console.log("Current turn:", chess.turn());
   console.log("White player:", players.white, "Black player:", players.black);
   
   try {
      if(chess.turn()=== "w" && uniquesocket.id !== players.white) {
         console.log("Not white player's turn");
         return;
      }
      if(chess.turn()=== "b" && uniquesocket.id !== players.black) {
         console.log("Not black player's turn");
         return;
      }

      const result = chess.move(move);
      if(result){
         console.log("Valid move made:", result);
         currentPlayer = chess.turn();
         io.emit("move",move);
         io.emit("boardState",chess.fen())
      }
      else{
         console.log("invalid move :",move);
         uniquesocket.emit("invalidMove",move);
      }
   } catch (error) {
      console.log("Move error:", error);
      uniquesocket.emit("invalidMove",move)
   }
 })
 });

 

 Server.listen(3000,function(){
    console.log("listening on port 3000");
 });
