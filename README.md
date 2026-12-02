# MasakApa — What's in your fridge? Let's cook it tonight.

MasakApa helps you decide what to cook from the ingredients you already
have. Snap a photo of your fridge or pantry, and on-device AI spots the
food in it. MasakApa then matches Indonesian home recipes you can cook
right now — and, for the near misses, lists the one or two items you are
missing as a ready-made shopping list.

Built for **SLAY HACKS 2026**.

## The problem

Every day, home cooks stare into a fridge, cannot connect the random
ingredients inside to an actual meal, and end up ordering delivery —
while perfectly good food quietly expires. Food waste and decision
fatigue are the same problem seen from two sides.

## How it works

1. **Show your ingredients** — take or upload a fridge/pantry photo, pick
   a sample kitchen, or tap ingredients in the pantry list.
2. **On-device vision** — TensorFlow.js with the COCO-SSD model runs
   entirely in your browser and detects the food it can see (banana,
   apple, orange, broccoli, carrot). Detections become selected
   ingredients, with confidence scores shown so you can correct mistakes.
3. **Recipe matching** — a coverage-based ranking engine scores 19
   Indonesian home recipes against your ingredients, splits them into
   "cook this now" and "almost there — missing 1–2 items", and merges
   the gaps into a single shopping list.

## AI implementation

- **Computer vision:** TensorFlow.js + COCO-SSD (`@tensorflow-models/coco-ssd`),
  loaded from CDN and run 100% on-device. No photo is ever uploaded —
  there is no server, no account and no API key.
- **Recommendation:** a deterministic ingredient-coverage ranking
  algorithm (`rankRecipes` in `recipes.js`) that sorts by fewest missing
  ingredients, then coverage, then cooking time.
- **Responsible AI by design:** inference happens locally, detections are
  shown with confidence and are always editable, and the app degrades
  gracefully to manual entry when the model cannot load or sees nothing.

## Run it locally

No build step, no dependencies to install:

```bash
cd masakapa-slay
python3 -m http.server 8000
# open http://localhost:8000
```

Or simply open `index.html` in a browser (photo detection needs the
TensorFlow.js CDN, so an internet connection is required for that one
feature; everything else works offline).

## Project structure

| File         | Purpose                                                        |
|--------------|----------------------------------------------------------------|
| `index.html` | Page structure: photo step, ingredient step, results step.     |
| `style.css`  | Warm kitchen palette, mobile-first layout.                     |
| `recipes.js` | Ingredient vocabulary, 19-recipe dataset, matching engine. Pure logic — also loads in Node for unit tests. |
| `app.js`     | DOM wiring: photo detection, selection state, results rendering. |

## Testing the matching engine

```bash
node -e "const d=require('./recipes.js'); \
  console.log(d.rankRecipes(['egg','rice','garlic','shallot','soy-sauce','chili'])[0])"
# -> Nasi Goreng, coverage 1, missing []
```

## What's next

- A larger COCO/fine-tuned food vocabulary (eggs, leafy greens, tofu and
  tempeh are not COCO classes today).
- Expiry-aware ranking that promotes recipes using ingredients closest
  to spoiling.
- Bahasa Indonesia UI, portion scaling and a weekly meal-plan mode.

## License

MIT — built by Sofiie Prasetyo ([praz80](https://github.com/praz80)).
