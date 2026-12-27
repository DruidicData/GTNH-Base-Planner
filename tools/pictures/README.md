# The galleries' pictures

`src/main/resources/assets/baseplanner/pictures` holds the planner's example pictures as JPEG, and the drawings of the room and the building.
After the planner's pictures change (or a new design needs one):

1. `node tools/pictures/serve.mjs ../Base-Generator` (the planner's folder), and open <http://127.0.0.1:8775/>.
2. Wait for "Done". `gradlew test` checks that every choice the core offers has its picture.
