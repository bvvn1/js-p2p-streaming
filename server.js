const express= require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

app.use(express.static('Client'));

const rooms = {};

io.on('connection', socket => {
    console.log('client connected', socket.id);

    socket.on('join', roomId => {
        socket.join(roomId);

        if(!rooms[roomId]) rooms[roomId] = new Set();
        rooms[roomId].add(socket.id);

        // send the existing peers
        const others = Array.from(rooms[roomId]).filter(id => id !== socket.id);
        io.to(socket.id).emit('existing-peers', others);

        // notify others
        socket.to(roomId).emit('peer-joined', socket.id);
        socket.on('send-to', ({targetId, type, payload}) => {
            io.to(targetId).emit('signal', {fromId: socket.id, type, payload});
        });

        socket.on('disconnect', () => {
            console.log('Client disconneted', socket.id);
            if (rooms[roomId]){
                rooms[roomId].delete(socket.id);
                socket.to(roomId).emit('peer-left', socket.id);
                if (rooms[roomId].size === 0) delete rooms[roomId];
            }
        });

    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log('Server listening on port: ${PORT}', PORT));