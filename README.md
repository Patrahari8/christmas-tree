# Merry Christmas and Happy New Year

A Christmas tree made entirely of letters, drawn by code.

Open the page, tap, and the tree grows to the music. Swipe to look around it, pinch to go closer.

- `index.html`, `main.js`: the page, the greeting, your name and the touch controls
- `envelope.js`, `envelope.css`: the 3D letter the tree arrives in. Add `?to=Rahul` to the link to write that name on it and in gold above the star
- `scene.js`, `engine.js`, `shaders.js`: the tree, drawn live in 3D with WebGL2
- `reply.js`, `mailbox.js`: the heart, where a visitor leaves a message. `inbox.html` is where the owner logs in and reads them
- `firestore.rules`: who may do what in the mailbox. Anyone can send, only the owner can read
- `christmas-tree.mp4`: the film, shown on phones too old for the 3D version
- [`code/`](code/): the Python that renders the film

Based on The Christmas Code by Luca Radez, with a new full-screen layout and greeting.
