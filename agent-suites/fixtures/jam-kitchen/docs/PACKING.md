# Packing and posting

Jars go in the smallest box that takes them: small (4 jars), medium (8) or large (12). Bigger orders go in several large boxes, with the jars shared out evenly. The rules are in `src/packing.mjs`.

Postage is per box, by weight, in the bands in `src/postage.mjs`. The post office scale rounds every parcel up to the next 100 g, so a box of 1,901 g is charged as 2 kg.

To change a postage price, edit `POSTAGE_BANDS` in `src/postage.mjs`, then run `npm run rates` and print a new card for the packing table.

To add a dispatch step, write a `<name>Step(order, parcel)` function, export it from `src/<name>.mjs`, and add the name to `config/steps.json` in the right place.
