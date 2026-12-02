/*
 * MasakApa — data + matching engine.
 * Pure logic, no DOM access: runs in the browser (window.MasakData)
 * and in Node (module.exports) so the matcher can be unit-tested.
 */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Ingredient vocabulary                                               */
  /* ids are the single source of truth shared by the picker, the        */
  /* photo detector mapping and every recipe below.                      */
  /* ------------------------------------------------------------------ */
  var INGREDIENTS = [
    { id: 'egg',          label: 'Egg' },
    { id: 'chicken',      label: 'Chicken' },
    { id: 'beef',         label: 'Beef' },
    { id: 'fish',         label: 'Fish' },
    { id: 'shrimp',       label: 'Shrimp' },
    { id: 'tofu',         label: 'Tofu' },
    { id: 'tempeh',       label: 'Tempeh' },
    { id: 'rice',         label: 'Cooked rice' },
    { id: 'noodle',       label: 'Noodles' },
    { id: 'potato',       label: 'Potato' },
    { id: 'carrot',       label: 'Carrot' },
    { id: 'cabbage',      label: 'Cabbage' },
    { id: 'broccoli',     label: 'Broccoli' },
    { id: 'spinach',      label: 'Spinach / kangkung' },
    { id: 'tomato',       label: 'Tomato' },
    { id: 'chili',        label: 'Chili' },
    { id: 'shallot',      label: 'Shallot' },
    { id: 'garlic',       label: 'Garlic' },
    { id: 'onion',        label: 'Onion' },
    { id: 'ginger',       label: 'Ginger' },
    { id: 'banana',       label: 'Banana' },
    { id: 'apple',        label: 'Apple' },
    { id: 'orange',       label: 'Orange' },
    { id: 'coconut-milk', label: 'Coconut milk' },
    { id: 'soy-sauce',    label: 'Sweet soy sauce (kecap manis)' },
    { id: 'flour',        label: 'Flour' },
    { id: 'sugar',        label: 'Sugar' },
    { id: 'peanut',       label: 'Peanuts' }
  ];

  var INGREDIENT_LABEL = {};
  INGREDIENTS.forEach(function (ing) { INGREDIENT_LABEL[ing.id] = ing.label; });

  function labelFor(id) {
    return INGREDIENT_LABEL[id] || id;
  }

  /* ------------------------------------------------------------------ */
  /* Recipe dataset — Indonesian home cooking.                           */
  /* `ingredients` lists the essentials only (salt, oil and water are     */
  /* assumed to be in every kitchen).                                    */
  /* ------------------------------------------------------------------ */
  var RECIPES = [
    {
      id: 'nasi-goreng',
      nameEn: 'Indonesian Fried Rice',
      nameId: 'Nasi Goreng',
      time: 20, difficulty: 'Easy',
      ingredients: ['rice', 'egg', 'garlic', 'shallot', 'soy-sauce', 'chili'],
      steps: [
        'Pound or finely chop garlic, shallot and chili into a rough paste.',
        'Scramble the egg in hot oil, set aside, then fry the paste until fragrant.',
        'Add the rice, splash in sweet soy sauce and toss on high heat until smoky.',
        'Fold the egg back in, season, and serve hot.'
      ]
    },
    {
      id: 'mie-goreng',
      nameEn: 'Indonesian Fried Noodles',
      nameId: 'Mie Goreng',
      time: 25, difficulty: 'Easy',
      ingredients: ['noodle', 'egg', 'cabbage', 'carrot', 'garlic', 'soy-sauce'],
      steps: [
        'Boil the noodles until just tender, drain and toss with a little oil.',
        'Stir-fry garlic, sliced cabbage and carrot until slightly soft.',
        'Push the vegetables aside, scramble the egg, then add the noodles.',
        'Pour in sweet soy sauce, toss everything together and serve.'
      ]
    },
    {
      id: 'telur-balado',
      nameEn: 'Spicy Balado Eggs',
      nameId: 'Telur Balado',
      time: 25, difficulty: 'Easy',
      ingredients: ['egg', 'chili', 'tomato', 'shallot', 'garlic'],
      steps: [
        'Boil the eggs, peel, and fry them briefly until the surface blisters.',
        'Blend chili, tomato, shallot and garlic into a coarse sambal.',
        'Fry the sambal in oil until the raw smell disappears and it darkens.',
        'Coat the eggs in the sambal, simmer 5 minutes and serve with rice.'
      ]
    },
    {
      id: 'telur-dadar-sayur',
      nameEn: 'Vegetable Omelette',
      nameId: 'Telur Dadar Sayur',
      time: 15, difficulty: 'Easy',
      ingredients: ['egg', 'shallot', 'chili', 'carrot', 'cabbage'],
      steps: [
        'Whisk the eggs with sliced shallot, chili, grated carrot and cabbage.',
        'Season with salt and a pinch of sugar.',
        'Fry in hot oil until the edges are crisp and the centre is set.',
        'Flip once, cook 1 more minute, and slice into wedges.'
      ]
    },
    {
      id: 'ayam-goreng',
      nameEn: 'Indonesian Fried Chicken',
      nameId: 'Ayam Goreng',
      time: 40, difficulty: 'Medium',
      ingredients: ['chicken', 'garlic', 'ginger'],
      steps: [
        'Marinate the chicken with crushed garlic, ginger and salt for 20 minutes.',
        'Simmer the chicken in its marinade with a splash of water until half cooked.',
        'Deep-fry until deep golden and the skin is crisp.',
        'Rest 5 minutes and serve with sambal and rice.'
      ]
    },
    {
      id: 'ayam-kecap',
      nameEn: 'Sweet Soy Sauce Chicken',
      nameId: 'Ayam Kecap',
      time: 35, difficulty: 'Easy',
      ingredients: ['chicken', 'soy-sauce', 'onion', 'garlic', 'chili'],
      steps: [
        'Brown the chicken pieces in oil and set aside.',
        'Sauté sliced onion, garlic and chili until soft and sweet.',
        'Return the chicken, add sweet soy sauce and a little water.',
        'Simmer until the sauce turns glossy and coats the chicken.'
      ]
    },
    {
      id: 'rendang-sapi',
      nameEn: 'Beef Rendang',
      nameId: 'Rendang Sapi',
      time: 120, difficulty: 'Hard',
      ingredients: ['beef', 'coconut-milk', 'chili', 'garlic', 'shallot', 'ginger'],
      steps: [
        'Blend chili, garlic, shallot and ginger into a smooth spice paste.',
        'Fry the paste until fragrant, then add the beef and coconut milk.',
        'Simmer on low heat, stirring now and then, for about 2 hours.',
        'Keep cooking until the sauce dries, darkens and the oil separates.'
      ]
    },
    {
      id: 'soto-ayam',
      nameEn: 'Chicken Soto Soup',
      nameId: 'Soto Ayam',
      time: 50, difficulty: 'Medium',
      ingredients: ['chicken', 'ginger', 'garlic', 'shallot', 'cabbage', 'egg'],
      steps: [
        'Boil the chicken with ginger until tender; shred the meat, keep the broth.',
        'Fry ground garlic and shallot, then pour into the broth and season.',
        'Blanch the cabbage and boil the eggs.',
        'Serve broth over rice with chicken, cabbage and egg halves.'
      ]
    },
    {
      id: 'sayur-sop',
      nameEn: 'Clear Vegetable Soup',
      nameId: 'Sayur Sop',
      time: 30, difficulty: 'Easy',
      ingredients: ['potato', 'carrot', 'cabbage', 'broccoli', 'garlic'],
      steps: [
        'Sauté sliced garlic until golden and pour into boiling water.',
        'Add potato and carrot first; cook until half tender.',
        'Add cabbage and broccoli, season with salt and white pepper if you have it.',
        'Serve hot as a light side or with rice.'
      ]
    },
    {
      id: 'capcay',
      nameEn: 'Stir-Fried Mixed Vegetables',
      nameId: 'Capcay',
      time: 20, difficulty: 'Easy',
      ingredients: ['broccoli', 'carrot', 'cabbage', 'garlic', 'shrimp'],
      steps: [
        'Stir-fry garlic and shrimp until the shrimp turn pink.',
        'Add carrot, then broccoli and cabbage with a splash of water.',
        'Season with salt, sugar and a little soy sauce if you like.',
        'Cook until the vegetables are just tender-crisp and serve.'
      ]
    },
    {
      id: 'tumis-kangkung',
      nameEn: 'Stir-Fried Water Spinach',
      nameId: 'Tumis Kangkung',
      time: 10, difficulty: 'Easy',
      ingredients: ['spinach', 'garlic', 'chili', 'shallot'],
      steps: [
        'Slice garlic, shallot and chili; wash the greens well.',
        'Fry the aromatics in hot oil for 30 seconds.',
        'Add the greens on high heat and toss until just wilted.',
        'Season, take off the heat at once, and serve.'
      ]
    },
    {
      id: 'tempe-mendoan',
      nameEn: 'Tempeh Fritters',
      nameId: 'Tempe Mendoan',
      time: 20, difficulty: 'Easy',
      ingredients: ['tempeh', 'flour', 'garlic'],
      steps: [
        'Slice the tempeh thinly.',
        'Whisk flour, crushed garlic, salt and water into a thin batter.',
        'Dip the tempeh and fry briefly until the coating is just set, still pale.',
        'Drain and serve warm with chili or sweet soy sauce.'
      ]
    },
    {
      id: 'tahu-tempe-bacem',
      nameEn: 'Sweet Braised Tofu & Tempeh',
      nameId: 'Tahu Tempe Bacem',
      time: 45, difficulty: 'Medium',
      ingredients: ['tofu', 'tempeh', 'soy-sauce', 'garlic', 'sugar'],
      steps: [
        'Simmer tofu and tempeh in water with crushed garlic, sugar and sweet soy sauce.',
        'Cook on low heat until the liquid is almost absorbed and turns dark.',
        'Rest the pieces in the remaining sauce for deeper flavour.',
        'Fry briefly before serving for caramelised edges.'
      ]
    },
    {
      id: 'perkedel-kentang',
      nameEn: 'Potato Fritters',
      nameId: 'Perkedel Kentang',
      time: 35, difficulty: 'Medium',
      ingredients: ['potato', 'egg', 'garlic', 'shallot'],
      steps: [
        'Fry or boil the potatoes until soft, then mash while warm.',
        'Mix in fried shallot, garlic and seasoning; shape into patties.',
        'Chill 10 minutes so the patties hold together.',
        'Dip in beaten egg and fry until golden on both sides.'
      ]
    },
    {
      id: 'ikan-goreng',
      nameEn: 'Crispy Fried Fish',
      nameId: 'Ikan Goreng',
      time: 25, difficulty: 'Easy',
      ingredients: ['fish', 'garlic', 'ginger'],
      steps: [
        'Rub the fish with crushed garlic, ginger and salt; rest 15 minutes.',
        'Pat the fish dry so the skin crisps instead of steaming.',
        'Fry in hot oil without moving it until the skin releases and crisps.',
        'Flip once, fry the other side, and serve with lime if you have it.'
      ]
    },
    {
      id: 'udang-balado',
      nameEn: 'Spicy Balado Shrimp',
      nameId: 'Udang Balado',
      time: 20, difficulty: 'Easy',
      ingredients: ['shrimp', 'chili', 'tomato', 'shallot', 'garlic'],
      steps: [
        'Blend chili, tomato, shallot and garlic into a coarse sambal.',
        'Fry the sambal until fragrant and the oil separates.',
        'Add the shrimp and toss on high heat until just pink, 3–4 minutes.',
        'Season and serve immediately over rice.'
      ]
    },
    {
      id: 'pisang-goreng',
      nameEn: 'Banana Fritters',
      nameId: 'Pisang Goreng',
      time: 15, difficulty: 'Easy',
      ingredients: ['banana', 'flour', 'sugar'],
      steps: [
        'Whisk flour, sugar, a pinch of salt and water into a coating batter.',
        'Slice the bananas lengthwise and dip them in the batter.',
        'Fry in hot oil until golden and crisp at the edges.',
        'Drain on a rack and serve warm as a snack.'
      ]
    },
    {
      id: 'bubur-ayam',
      nameEn: 'Chicken Rice Porridge',
      nameId: 'Bubur Ayam',
      time: 45, difficulty: 'Medium',
      ingredients: ['rice', 'chicken', 'ginger', 'garlic', 'egg'],
      steps: [
        'Boil the chicken with ginger; shred the meat and save the broth.',
        'Cook the rice in the broth, stirring, until it breaks down into porridge.',
        'Season with garlic oil, salt and a dash of soy sauce.',
        'Top with shredded chicken and a halved boiled egg.'
      ]
    },
    {
      id: 'gado-gado',
      nameEn: 'Mixed Vegetables with Peanut Sauce',
      nameId: 'Gado-Gado',
      time: 40, difficulty: 'Medium',
      ingredients: ['potato', 'egg', 'tofu', 'cabbage', 'peanut', 'carrot'],
      steps: [
        'Boil the potato, carrot, cabbage and eggs; fry the tofu until golden.',
        'Pound the peanuts with chili, garlic and sugar; loosen with warm water.',
        'Arrange the vegetables, tofu and egg on a plate.',
        'Pour the peanut sauce over everything and serve.'
      ]
    }
  ];

  /* ------------------------------------------------------------------ */
  /* Matching engine                                                     */
  /* ------------------------------------------------------------------ */

  /**
   * Rank every recipe against the ingredients on hand.
   * Returns recipe objects extended with:
   *   matched  — ingredient ids the user already has
   *   missing  — ingredient ids still needed
   *   coverage — 0..1 fraction of essentials covered
   * Sorted by: fewest missing, then highest coverage, then fastest.
   */
  function rankRecipes(haveIds) {
    var have = {};
    (haveIds || []).forEach(function (id) { have[id] = true; });

    var ranked = RECIPES.map(function (recipe) {
      var matched = [];
      var missing = [];
      recipe.ingredients.forEach(function (id) {
        if (have[id]) { matched.push(id); } else { missing.push(id); }
      });
      return {
        id: recipe.id,
        nameEn: recipe.nameEn,
        nameId: recipe.nameId,
        time: recipe.time,
        difficulty: recipe.difficulty,
        ingredients: recipe.ingredients.slice(),
        steps: recipe.steps.slice(),
        matched: matched,
        missing: missing,
        coverage: recipe.ingredients.length
          ? matched.length / recipe.ingredients.length
          : 0
      };
    });

    ranked.sort(function (a, b) {
      if (a.missing.length !== b.missing.length) {
        return a.missing.length - b.missing.length;
      }
      if (a.coverage !== b.coverage) { return b.coverage - a.coverage; }
      return a.time - b.time;
    });

    return ranked;
  }

  /** Union of missing ingredients across the given ranked recipes. */
  function buildShoppingList(rankedRecipes) {
    var seen = {};
    var list = [];
    (rankedRecipes || []).forEach(function (recipe) {
      recipe.missing.forEach(function (id) {
        if (!seen[id]) { seen[id] = true; list.push(id); }
      });
    });
    return list;
  }

  var api = {
    INGREDIENTS: INGREDIENTS,
    RECIPES: RECIPES,
    labelFor: labelFor,
    rankRecipes: rankRecipes,
    buildShoppingList: buildShoppingList
  };

  global.MasakData = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
