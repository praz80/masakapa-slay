/*
 * MasakApa — app wiring (SLAY HACKS 2026 build).
 *
 * Owns all DOM interaction for index.html:
 *   1. fridge photo -> on-device COCO-SSD detection -> ingredient ids
 *   2. ingredient selection state (chips, pantry picker, custom add)
 *   3. recipe results rendered from MasakData.rankRecipes()
 *
 * Detection is best-effort: if the TensorFlow.js / COCO-SSD CDN scripts
 * are unavailable (offline, blocked), the app falls back to the manual
 * picker and sample kitchens with no loss of function.
 */
(function () {
  'use strict';

  var data = window.MasakData;
  if (!data) { return; }

  /* COCO-SSD class names -> MasakApa ingredient ids.
     Only food classes that exist in our vocabulary can be mapped. */
  var COCO_MAP = {
    'banana': 'banana',
    'apple': 'apple',
    'orange': 'orange',
    'broccoli': 'broccoli',
    'carrot': 'carrot'
  };

  /* One-tap starter selections for people without a photo. */
  var SAMPLES = [
    { name: 'Weeknight staples', ids: ['rice', 'egg', 'garlic', 'shallot', 'soy-sauce', 'chili'] },
    { name: 'Veggie basket', ids: ['potato', 'carrot', 'cabbage', 'broccoli', 'garlic'] },
    { name: 'Protein shelf', ids: ['chicken', 'tofu', 'tempeh', 'egg', 'garlic', 'ginger'] },
    { name: 'Snack corner', ids: ['banana', 'flour', 'sugar', 'peanut'] }
  ];

  var MAX_CARDS_PER_GROUP = 8;

  /* ---------------- state ---------------- */

  var selected = {}; // ingredient id -> true

  function selectedIds() {
    return data.INGREDIENTS
      .filter(function (ing) { return selected[ing.id]; })
      .map(function (ing) { return ing.id; });
  }

  function setSelected(ids) {
    selected = {};
    ids.forEach(function (id) {
      if (data.labelFor(id)) { selected[id] = true; }
    });
    render();
  }

  function toggle(id) {
    if (selected[id]) { delete selected[id]; } else { selected[id] = true; }
    render();
  }

  function addMany(ids) {
    ids.forEach(function (id) { selected[id] = true; });
    render();
  }

  /* ---------------- element handles ---------------- */

  function el(id) { return document.getElementById(id); }

  var photoInput = el('photo-input');
  var previewWrap = el('preview-wrap');
  var previewImg = el('preview');
  var detectStatus = el('detect-status');
  var detectedList = el('detected-list');
  var sampleRow = el('sample-row');
  var chipsBox = el('chips');
  var pickerBox = el('picker');
  var customInput = el('custom-input');
  var customAddBtn = el('custom-add-btn');
  var suggestions = el('ingredient-suggestions');
  var cookNowList = el('cook-now-list');
  var cookNowEmpty = el('cook-now-empty');
  var almostList = el('almost-list');
  var almostEmpty = el('almost-empty');
  var shoppingWrap = el('shopping-wrap');
  var shoppingList = el('shopping-list');

  function setStatus(message, kind) {
    detectStatus.textContent = message || '';
    detectStatus.className = 'status' + (kind ? ' ' + kind : '');
  }

  /* ---------------- step 1: samples + photo ---------------- */

  SAMPLES.forEach(function (sample) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sample-btn';
    btn.textContent = sample.name;
    btn.addEventListener('click', function () { setSelected(sample.ids); });
    sampleRow.appendChild(btn);
  });

  var modelPromise = null;
  function loadModel() {
    if (!modelPromise) {
      modelPromise = window.cocoSsd.load();
    }
    return modelPromise;
  }

  photoInput.addEventListener('change', function () {
    var file = photoInput.files && photoInput.files[0];
    photoInput.value = ''; // allow re-picking the same photo later
    if (!file) { return; }

    detectedList.innerHTML = '';
    previewImg.onload = function () { runDetection(previewImg); };
    previewImg.src = URL.createObjectURL(file);
    previewWrap.hidden = false;
    setStatus('Looking at your photo…');
  });

  function runDetection(img) {
    if (typeof window.cocoSsd === 'undefined') {
      setStatus('The on-device vision model could not be loaded (offline?). ' +
        'No problem — just tap your ingredients in step 2.', 'warn');
      return;
    }
    loadModel()
      .then(function (model) { return model.detect(img); })
      .then(function (predictions) { handlePredictions(predictions); })
      .catch(function () {
        setStatus('Detection did not work on that photo. ' +
          'You can still add the ingredients manually in step 2.', 'warn');
      });
  }

  function handlePredictions(predictions) {
    // Keep the most confident prediction per ingredient id.
    var best = {};
    (predictions || []).forEach(function (p) {
      var id = COCO_MAP[p.class];
      if (id && (!best[id] || p.score > best[id])) { best[id] = p.score; }
    });

    var foundIds = Object.keys(best);
    detectedList.innerHTML = '';
    foundIds.forEach(function (id) {
      var li = document.createElement('li');
      li.textContent = data.labelFor(id) + ' — ' +
        Math.round(best[id] * 100) + '% sure';
      detectedList.appendChild(li);
    });

    if (foundIds.length) {
      addMany(foundIds);
      setStatus('Found ' + foundIds.length + ' ingredient' +
        (foundIds.length === 1 ? '' : 's') +
        ' in your photo. They are selected below — adjust anything I got wrong.', 'ok');
    } else {
      setStatus('I could not spot any ingredients I know in that photo. ' +
        'Try a closer, well-lit shot — or add them manually in step 2.', 'warn');
    }
  }

  /* ---------------- step 2: selection UI ---------------- */

  // Pantry picker: one toggle button per known ingredient.
  var pickerButtons = {};
  data.INGREDIENTS.forEach(function (ing) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-btn';
    btn.textContent = ing.label;
    btn.addEventListener('click', function () { toggle(ing.id); });
    pickerBox.appendChild(btn);
    pickerButtons[ing.id] = btn;

    var opt = document.createElement('option');
    opt.value = ing.label;
    suggestions.appendChild(opt);
  });

  function renderChips() {
    chipsBox.innerHTML = '';
    selectedIds().forEach(function (id) {
      var chip = document.createElement('span');
      chip.className = 'chip';
      chip.appendChild(document.createTextNode(data.labelFor(id)));
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', 'Remove ' + data.labelFor(id));
      remove.addEventListener('click', function () { toggle(id); });
      chip.appendChild(remove);
      chipsBox.appendChild(chip);
    });
  }

  function renderPicker() {
    data.INGREDIENTS.forEach(function (ing) {
      pickerButtons[ing.id].classList.toggle('active', !!selected[ing.id]);
    });
  }

  function findIngredient(text) {
    var q = (text || '').trim().toLowerCase();
    if (!q) { return null; }
    var i, ing;
    for (i = 0; i < data.INGREDIENTS.length; i++) {
      ing = data.INGREDIENTS[i];
      if (ing.label.toLowerCase() === q || ing.id === q) { return ing; }
    }
    for (i = 0; i < data.INGREDIENTS.length; i++) {
      ing = data.INGREDIENTS[i];
      if (ing.label.toLowerCase().indexOf(q) === 0 ||
          ing.id === q.replace(/\s+/g, '-')) { return ing; }
    }
    return null;
  }

  function addCustom() {
    var ing = findIngredient(customInput.value);
    if (ing) {
      selected[ing.id] = true;
      customInput.value = '';
      render();
    } else {
      // Unknown ingredient: flash the field instead of failing silently.
      customInput.style.borderColor = '#9a6a08';
      setTimeout(function () { customInput.style.borderColor = ''; }, 900);
      customInput.focus();
    }
  }

  customAddBtn.addEventListener('click', addCustom);
  customInput.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') { ev.preventDefault(); addCustom(); }
  });

  /* ---------------- step 3: results ---------------- */

  function badge(text) {
    var span = document.createElement('span');
    span.className = 'badge';
    span.textContent = text;
    return span;
  }

  function recipeCard(recipe, groupClass) {
    var card = document.createElement('article');
    card.className = 'recipe-card ' + groupClass;

    var head = document.createElement('div');
    head.className = 'recipe-head';
    var titles = document.createElement('div');
    var name = document.createElement('h4');
    name.className = 'recipe-name';
    name.textContent = recipe.nameEn;
    var idName = document.createElement('p');
    idName.className = 'recipe-id-name';
    idName.textContent = recipe.nameId;
    titles.appendChild(name);
    titles.appendChild(idName);
    var coverage = document.createElement('span');
    coverage.className = 'coverage';
    coverage.textContent = Math.round(recipe.coverage * 100) + '% match';
    head.appendChild(titles);
    head.appendChild(coverage);
    card.appendChild(head);

    var badges = document.createElement('div');
    badges.className = 'badges';
    badges.appendChild(badge(recipe.time + ' min'));
    badges.appendChild(badge(recipe.difficulty));
    card.appendChild(badges);

    if (recipe.matched.length) {
      var have = document.createElement('p');
      have.className = 'have-line';
      have.textContent = 'You have: ' + recipe.matched.map(data.labelFor).join(', ');
      card.appendChild(have);
    }

    if (recipe.missing.length) {
      var miss = document.createElement('p');
      miss.className = 'missing-line';
      var strong = document.createElement('strong');
      strong.textContent = 'Missing:';
      miss.appendChild(strong);
      var chips = document.createElement('span');
      chips.className = 'missing-chips';
      recipe.missing.forEach(function (id) {
        var chip = document.createElement('span');
        chip.className = 'missing-chip';
        chip.textContent = data.labelFor(id);
        chips.appendChild(chip);
      });
      miss.appendChild(chips);
      card.appendChild(miss);
    }

    var steps = document.createElement('ol');
    steps.className = 'steps';
    steps.hidden = true;
    recipe.steps.forEach(function (step) {
      var li = document.createElement('li');
      li.textContent = step;
      steps.appendChild(li);
    });
    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'steps-toggle';
    toggleBtn.textContent = 'Show steps';
    toggleBtn.addEventListener('click', function () {
      steps.hidden = !steps.hidden;
      toggleBtn.textContent = steps.hidden ? 'Show steps' : 'Hide steps';
    });
    card.appendChild(toggleBtn);
    card.appendChild(steps);

    return card;
  }

  function renderResults() {
    var ranked = data.rankRecipes(selectedIds());
    var cookNow = ranked
      .filter(function (r) { return r.missing.length === 0; })
      .slice(0, MAX_CARDS_PER_GROUP);
    var almost = ranked
      .filter(function (r) { return r.missing.length >= 1 && r.missing.length <= 2; })
      .slice(0, MAX_CARDS_PER_GROUP);

    cookNowList.innerHTML = '';
    cookNow.forEach(function (r) { cookNowList.appendChild(recipeCard(r, 'cook-now')); });
    cookNowEmpty.hidden = cookNow.length > 0;

    almostList.innerHTML = '';
    almost.forEach(function (r) { almostList.appendChild(recipeCard(r, 'almost')); });
    almostEmpty.hidden = almost.length > 0;

    var shopping = data.buildShoppingList(almost);
    shoppingList.innerHTML = '';
    shopping.forEach(function (id) {
      var li = document.createElement('li');
      li.textContent = data.labelFor(id);
      shoppingList.appendChild(li);
    });
    shoppingWrap.hidden = shopping.length === 0;
  }

  /* ---------------- render ---------------- */

  function render() {
    renderChips();
    renderPicker();
    renderResults();
  }

  render();
})();
