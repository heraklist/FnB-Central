# 🧭 Ανάλυση Εφαρμογής: FnB Full Cost Calculator

## 📌 Γενική Περιγραφή

Η εφαρμογή **FnB Full Cost Calculator** είναι ένα **desktop** εργαλείο κοστολόγησης για επαγγελματίες εστίασης (εστιατόρια, catering, ιδιωτικοί σεφ). Στόχος της είναι να υπολογίζει με ακρίβεια το κόστος συνταγών, το τελικό κόστος/τιμή ανά μερίδα, να οργανώνει events/προσφορές και να παρέχει αναφορές απόδοσης.

- **Σκοπός**: Ακριβής κοστολόγηση συνταγών και εκδηλώσεων, με προσαρμογή σε διαφορετικά επιχειρηματικά μοντέλα.
- **Πρόβλημα που λύνει**: Συγκεντρώνει υλικά, τιμές, απορρίμματα (waste), μετατροπές μονάδων, σταθερά έξοδα, και παράγει βιώσιμες τιμές πώλησης/προσφορές.
- **Κοινό**: Εστιατόρια, εταιρείες catering, ιδιωτικοί σεφ/σπιτικές υπηρεσίες.
- **Τύπος**: Desktop εφαρμογή (Windows) με **Tauri 2** (frontend React + backend Rust).

---

## 🛠️ Τεχνολογικό Stack

- **Γλώσσες**: TypeScript (Frontend), Rust (Backend)
- **UI Framework**: React 19, με Vite 7 (build)
- **Styling**: Tailwind CSS 4
- **Desktop Runtime**: Tauri 2
- **Database**: SQLite (τοπική, μέσω rusqlite)
- **Testing**: Vitest (unit tests)
- **Tauri Plugins**: Dialog, FS, Opener, Shell
- **Configuration**: [fnb-cost-calculator-v2/src-tauri/tauri.conf.json](fnb-cost-calculator-v2/src-tauri/tauri.conf.json)
- **Package/CLI**: [fnb-cost-calculator-v2/package.json](fnb-cost-calculator-v2/package.json)

Βασικές εκδόσεις (από dependencies): React 19.1, TypeScript ~5.8, Vite ^7, Tauri ^2.

---

## 🗂️ Δομή Project (File Tree)

```
FnB Full Cost Calculator/
└─ fnb-cost-calculator-v2/
   ├─ src/                  # Frontend React
   │  ├─ components/        # UI components & tabs
   │  ├─ hooks/             # Custom hooks (data fetching/CRUD)
   │  ├─ lib/               # Utilities (costing, units, validation)
   │  ├─ types/             # TS types (συμβατά με Rust models)
   │  ├─ App.tsx            # Κύριο UI shell (tabs layout)
   │  └─ main.tsx           # Bootstrap React app
   ├─ public/               # Static assets
   ├─ src-tauri/            # Backend (Rust + Tauri)
   │  ├─ src/               # Rust sources (commands, db, models)
   │  ├─ migrations/        # SQL schema & migrations
   │  └─ tauri.conf.json    # Tauri app/bundle config
   ├─ README.md             # Τεκμηρίωση project
   ├─ INSTALLATION.md       # Οδηγίες εγκατάστασης
   └─ RELEASE_NOTES.md      # Release notes
```

Σημαντικά αρχεία/ρόλοι:
- **UI Shell**: [fnb-cost-calculator-v2/src/App.tsx](fnb-cost-calculator-v2/src/App.tsx) — sidebar, επιλογή tab, `Suspense` για lazy loading.
- **Hooks**: [fnb-cost-calculator-v2/src/hooks/useIngredients.ts](fnb-cost-calculator-v2/src/hooks/useIngredients.ts), αντίστοιχα για recipes/events/settings.
- **Business Logic**: [fnb-cost-calculator-v2/src/lib/costCalculations.ts](fnb-cost-calculator-v2/src/lib/costCalculations.ts) — ενιαίες συναρτήσεις κοστολόγησης.
- **Types**: [fnb-cost-calculator-v2/src/types/index.ts](fnb-cost-calculator-v2/src/types/index.ts) — δομές δεδομένων (TS) ευθυγραμμισμένες με Rust.
- **DB Schema**: [fnb-cost-calculator-v2/src-tauri/migrations/001_init.sql](fnb-cost-calculator-v2/src-tauri/migrations/001_init.sql) — αρχικός πίνακας υλικών/συνταγών/ρυθμίσεων.
- **Rust Entrypoint**: [fnb-cost-calculator-v2/src-tauri/src/main.rs](fnb-cost-calculator-v2/src-tauri/src/main.rs) — εκκίνηση backend μέσω βιβλιοθήκης.

---

## ⚙️ Λειτουργική Ανάλυση (Business Logic)

Κύριες λειτουργίες:
- **Υλικά (Ingredients)**: CRUD, κατηγορίες, τιμές, waste %, προμηθευτής.
- **Συνταγές (Recipes)**: σύνθεση υλικών, μερίδες, χρόνος προετοιμασίας, κόστος ανά μερίδα.
- **Events**: προσφορές/εκδηλώσεις με πελάτη, καλεσμένους, staff, μεταφορές, εξοπλισμό.
- **Αναφορές (Reports)**: KPIs, τάσεις, σύνολα.
- **Ρυθμίσεις (Settings)**: επιλογή **mode** (restaurant/catering/private_chef), ΦΠΑ, σταθερά κόστη, τιμές προσωπικού.

Κεντρικές συναρτήσεις κοστολόγησης (από [lib/costCalculations.ts](fnb-cost-calculator-v2/src/lib/costCalculations.ts)):
- `calculateFoodCost(recipe, ingredients)`: Υπολογισμός ακαθάριστου κόστους τροφίμων με waste και μετατροπές μονάδων.
- `getRecipePricing(recipe, ingredients, settings)`: Γρήγορα `pricePerServing`/`costPerServing` για αναφορές/events.
- `getMonthlyFixedCosts(settings)`: Συνάθροιση σταθερών μηνιαίων εξόδων, μέσω `parseFixedCosts` και `calculateMonthlyFixedCosts`.
- Προσαρμοσμένες δομές ανά mode: `RestaurantCosts`, `CateringCosts`, `PrivateChefCosts` (με labour, disposables, markup κ.λπ.).

Μετατροπές μονάδων:
- `convertQuantity(q, from, to)`: υποστηρίζει `kg↔g`, `L↔ml`, επιστρέφει ίδιο ποσό όταν οι μονάδες συμφωνούν.

Ροή δεδομένων:
- Frontend καλεί Tauri commands (μέσω wrapper [lib/tauri.ts](fnb-cost-calculator-v2/src/lib/tauri.ts)).
- Rust commands διαβάζουν/γράφουν στη SQLite (πίνακες `ingredients`, `recipes`, `recipe_ingredients`, `settings`).
- Το UI ενημερώνει στιγμιαία με hooks (`useIngredients`, `useRecipes`, `useEvents`, `useSettings`).

Είσοδοι/Έξοδοι (ενδεικτικά):
- Input: νέα τιμή υλικού, προσθήκη υλικού σε συνταγή, αλλαγή mode.
- Output: κόστος ανά μερίδα, συνολικό κόστος event, προτεινόμενη τιμή με ΦΠΑ.

---

## 🔄 Ροή Εκτέλεσης (Execution Flow)

1. **Εκκίνηση Backend**: [src-tauri/src/main.rs](fnb-cost-calculator-v2/src-tauri/src/main.rs) καλεί `fnb_cost_calculator::run()`.
2. **Bootstrap Frontend**: [src/main.tsx](fnb-cost-calculator-v2/src/main.tsx) κάνει mount το `AppWithToast` στο DOM.
3. **UI Shell**: [src/App.tsx](fnb-cost-calculator-v2/src/App.tsx)
   - Sidebar με mode indicator, navigation tabs.
   - `Suspense` + `lazy()` για φόρτωση tabs: Ingredients/Recipes/Events/Reports/Settings.
4. **Data Fetching**: Hooks π.χ. [src/hooks/useIngredients.ts](fnb-cost-calculator-v2/src/hooks/useIngredients.ts)
   - Κλήσεις σε Tauri commands (`api.getIngredients()`), set state, error handling.
5. **Business Logic**: [src/lib/costCalculations.ts](fnb-cost-calculator-v2/src/lib/costCalculations.ts)
   - Υπολογισμοί κόστους/τιμών με βάση `settings.mode`.
6. **Αποθήκευση Δεδομένων**: SQLite schema/migrations ([src-tauri/migrations](fnb-cost-calculator-v2/src-tauri/migrations)) με triggers για `updated_at`.

Ψευδοκώδικας:
```
start_app()
  rust_backend = init_tauri()
  react_ui = mount(App)

App.render()
  mode = settings.mode
  tab = activeTab
  data = load_via_hooks(tab)
  ui = render_tab(tab, data)

getRecipePricing(recipe, ingredients, settings)
  food = calculateFoodCost(recipe, ingredients)
  fixed = getMonthlyFixedCosts(settings)
  return pricing_by_mode(food, fixed, settings.mode)
```

---

## 🖥️ Εμφάνιση / UI / UX

- **Sidebar** με λογότυπο, mode indicator (π.χ. `🍽️ Εστιατόριο`), navigation και counters (συνταγές, events, υλικά).
- **Tabs**: Ingredients, Recipes, Events, Reports, Settings.
- **Loader**: `TabLoader` σε `Suspense` για ομαλή εμπειρία φόρτωσης.
- **Στυλ**: Tailwind + custom CSS ([src/App.css](fnb-cost-calculator-v2/src/App.css)).
- **Interactivity**: Άμεση ανανέωση λιστών μετά από CRUD, σηματοδότηση σφαλμάτων μέσω `ToastProvider` ([src/components/Toast.tsx](fnb-cost-calculator-v2/src/components/Toast.tsx)).

---

## ⚙️ Ρυθμίσεις & Παραμετροποίηση

- **App Config**: [src-tauri/tauri.conf.json](fnb-cost-calculator-v2/src-tauri/tauri.conf.json)
  - `productName`, `identifier`, `windows`, `bundle` (icons), `build` (dev/build commands), `frontendDist`.
- **Settings (Business)**: [src/types/index.ts](fnb-cost-calculator-v2/src/types/index.ts) `Settings`
  - `mode`, `vat_rate`, labour/transport/staff/markup, fixed costs JSON.
- **DB Migrations**: [src-tauri/migrations/*.sql](fnb-cost-calculator-v2/src-tauri/migrations)
- **Data Location (Windows)**: `%APPDATA%/com.herax.fnb-cost-calculator/` (DB, ρυθμίσεις, backups).

Περιβαλλοντικές μεταβλητές: δεν απαιτούνται ιδιαίτερες `.env` για runtime (frontend), βάσει `.gitignore`.

---

## 🧩 API Rust Commands

Οι κλήσεις Tauri (Rust) που εκτίθενται προς το frontend. Τα ονόματα αντιστοιχούν σε `#[tauri::command]` συναρτήσεις.

- **Ingredients** ([src-tauri/src/commands/ingredients.rs](fnb-cost-calculator-v2/src-tauri/src/commands/ingredients.rs))
  - `get_ingredients() → Ingredient[]`: Επιστροφή όλων με ταξινόμηση ονόματος.
  - `get_ingredient(id: i64) → Ingredient`: Ανάκτηση συγκεκριμένου υλικού.
  - `create_ingredient(ingredient: Ingredient) → i64`: Δημιουργία (χειρισμός UNIQUE για name).
  - `update_ingredient(ingredient: Ingredient) → void`: Ενημέρωση και αυτόματη καταγραφή στο `ingredient_price_history` αν αλλάξει τιμή.
  - `delete_ingredient(id: i64) → void`: Διαγραφή (προστασία FKs όταν χρησιμοποιείται σε συνταγές).
  - `search_ingredients(query: String) → Ingredient[]`: Αναζήτηση σε name/category/supplier.

- **Recipes** ([src-tauri/src/commands/recipes.rs](fnb-cost-calculator-v2/src-tauri/src/commands/recipes.rs))
  - `get_recipes() → Recipe[]`: Με φόρτωση `RecipeIngredient[]` ανά συνταγή.
  - `get_recipe(id: i64) → Recipe`: Συνταγή + υλικά.
  - `create_recipe(recipe: Recipe) → i64`: Δημιουργία με transaction και εισαγωγή υλικών.
  - `update_recipe(recipe: Recipe) → void`: Ενημέρωση με transaction, αντικατάσταση υλικών.
  - `delete_recipe(id: i64) → void`: Διαγραφή (CASCADE υλικά).
  - `duplicate_recipe(recipe_id: i64) → i64`: Αντίγραφο με νέο όνομα "(αντίγραφο)".
  - `scale_recipe(recipe_id: i64, new_servings: i32) → void`: Κλιμάκωση ποσοτήτων βάσει μερίδων.

- **Events** ([src-tauri/src/commands/events.rs](fnb-cost-calculator-v2/src-tauri/src/commands/events.rs))
  - `get_events() → Event[]`: Λίστα με συνημμένες `EventRecipe[]` ανά event.
  - `get_event(event_id: i64) → Event`: Λεπτομέρειες event + συνταγές.
  - `create_event(event: Event) → i64`: Δημιουργία με transaction και εισαγωγή menu.
  - `update_event(event: Event) → void`: Ενημέρωση + επανεισαγωγή `event_recipes`.
  - `delete_event(event_id: i64) → void`: Διαγραφή event και recipes.
  - `update_event_status(event_id: i64, status: String) → void`: Αλλαγή κατάστασης (draft/quote_sent/confirmed/completed/cancelled).
  - `duplicate_event(event_id: i64) → i64`: Αντίγραφο σε κατάσταση `draft`.
  - `export_event_pdf(quote_data: QuotePdfData) → String`: Δημιουργία PDF προσφοράς (PrintPDF + embedded fonts).

- **Settings** ([src-tauri/src/commands/settings.rs](fnb-cost-calculator-v2/src-tauri/src/commands/settings.rs))
  - `get_settings() → Settings`: Ανάγνωση μοναδικής εγγραφής `id = 1` με default τιμές.
  - `update_settings(settings: Settings) → void`: Ενημέρωση όλων των πεδίων (mode, VAT, rates, company info).

- **Price History** ([src-tauri/src/commands/price_history.rs](fnb-cost-calculator-v2/src-tauri/src/commands/price_history.rs))
  - `get_price_history(ingredient_id: i64) → PriceHistory[]`: Τελευταίες 50 εγγραφές.
  - `add_price_history(ingredient_id: i64, price: f64, notes?: String) → i64`: Καταγραφή νέας τιμής.
  - `get_price_stats(ingredient_id: i64) → PriceStats`: min/max/avg/τρέχουσα/προηγούμενη τιμή, count.

- **Backup/Import** ([src-tauri/src/commands/backup.rs](fnb-cost-calculator-v2/src-tauri/src/commands/backup.rs))
  - `export_backup() → String(JSON)`: Εξαγωγή ingredients, recipes + σύνθεση, settings.
  - `import_backup(json_data: String) → String`: Εισαγωγή δεδομένων (OR REPLACE), σύνοψη αποτελέσματος.
  - `import_csv_ingredients(csv_content: String) → String`: Μαζική εισαγωγή υλικών από CSV (αυτόματη ανίχνευση `;`/`,`).

Σημείωση: Η πρόσβαση στη DB γίνεται μέσω `State<DbState>` με mutex lock, και οι σύνθετες εγγραφές/ενημερώσεις γίνονται εντός transactions για ατομικότητα.

## 🧰 TypeScript API (Frontend Wrappers)

Στον frontend, το αρχείο [src/lib/tauri.ts](fnb-cost-calculator-v2/src/lib/tauri.ts) παρέχει τυποποιημένα wrappers πάνω από `invoke`, ώστε το React UI να καλεί τα Rust commands με σωστά payloads και επιστροφές.

- **Ingredients**: `getIngredients()`, `getIngredient(id)`, `createIngredient(ingredient)`, `updateIngredient(ingredient)`, `deleteIngredient(id)`, `searchIngredients(query)`
- **Recipes**: `getRecipes()`, `getRecipe(id)`, `createRecipe(recipe)`, `updateRecipe(recipe)`, `deleteRecipe(id)`, `duplicateRecipe(recipeId)`, `scaleRecipe(recipeId, newServings)`
- **Events**: `getEvents()`, `getEvent(id)` (στέλνει `{ eventId }`), `createEvent(event)`, `updateEvent(event)`, `deleteEvent(eventId)`, `updateEventStatus(eventId, status)`, `duplicateEvent(eventId)`, `exportEventPdf(quoteData)`
- **Settings**: `getSettings()`, `updateSettings(settings)`
- **Backup**: `saveBackupToFile()`, `loadBackupFromFile()`
- **Imports**: `loadFnbRecipeManagerJson()`, `loadFnbRecipeManagerCsv()`, `loadSimpleCsv()`
- **Price History**: `getPriceHistory(ingredientId)`, `addPriceHistory(ingredientId, price, notes?)`, `getPriceStats(ingredientId)`

Συμβουλή για AI: Όταν προσθέτεις νέο Rust command, φρόντισε να δημιουργήσεις αντίστοιχο wrapper στο `lib/tauri.ts` και να περάσεις τις παραμέτρους ως αντικείμενο με σωστά κλειδιά (π.χ. `{ eventId }`).
---

## 🤖 AI Assistant Notes

- **Μην υποθέτεις** ύπαρξη server/API — όλα γίνονται τοπικά μέσω Tauri.
- **Σεβασμός Modes**: Οι υπολογισμοί εξαρτώνται δυναμικά από `settings.mode`.
- **DRY Λογική**: Κράτα τους υπολογισμούς κεντρικά στο [lib/costCalculations.ts](fnb-cost-calculator-v2/src/lib/costCalculations.ts).
- **Hooks**: Τυχόν αλλαγές στα δεδομένα να περνούν από τα hooks για refresh και error handling.
- **DB Schema**: Προσθήκες πεδίων να συνοδεύονται από νέα migration.
- **Build/Release**: Χρησιμοποίησε `npm run tauri build`. Για per-user install, μην τρέχεις ως admin.

Ποιες περιοχές είναι ασφαλείς για επεμβάσεις:
- UI components/tabs, styling.
- Επέκταση `Settings` + αντίστοιχα migrations.
- Νέα αναφορές, επιπλέον KPIs.
- Βελτιώσεις validation και unit tests.

Κρίσιμα σημεία:
- Συνέπεια μονάδων (`kg/g`, `L/ml`).
- Υπολογισμός `fixed costs` και συνδυασμός με food/labour/markup.
- ΦΠΑ (VAT) εφαρμογή στο τελικό price.

---

## 🚀 Οδηγίες Εκτέλεσης

- **Development**:
  - `npm install`
  - `npm run tauri dev`
- **Production Build**:
  - `npm run tauri build`
- **Testing**:
  - `npm run test:run`
  - `npm run test:coverage`

---

## 🔧 Προτάσεις Βελτίωσης

- **Code Signing**: OV/EV certificate για άρση SmartScreen.
- **Validation**: Ενισχυμένος έλεγχος εισόδων (τύποι, όρια, business rules).
- **Error Logging**: Κεντρικός χειρισμός σφαλμάτων με αναφορά (log files).
- **Accessibility**: ARIA roles, keyboard navigation, high-contrast themes.
- **Performance**: Memoization σε heavy lists, virtualization σε μεγάλα tables.
- **Testing**: Επέκταση σε integration tests (hooks + Tauri bridge).
- **i18n**: Πλήρης υποστήριξη Ελληνικά/Αγγλικά.
- **Export**: Εξαγωγή σε PDF/CSV/Excel για αναφορές/τιμολογήσεις.

---

## ✅ Σύνοψη

Το FnB Full Cost Calculator είναι μια σύγχρονη desktop εφαρμογή με καθαρή αρχιτεκτονική: React (UI) + Rust/Tauri (backend) + SQLite (τοπικά δεδομένα). Η επιχειρησιακή λογική έχει ενοποιηθεί στο `lib/costCalculations.ts`, ενώ το UI είναι modular με tabs και hooks. Το αρχείο αυτό παρέχει όλες τις αναγκαίες πληροφορίες ώστε ένας AI βοηθός να κατανοήσει δομή/λογική/ροή και να προτείνει ή να υλοποιήσει βελτιώσεις με ασφάλεια.
