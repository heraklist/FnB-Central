# Release v1.2.0 – FnB Full Cost Calculator

**Release Date:** 2025-12-25

## Highlights
- Πλήρης έλεγχος και audit σε frontend & backend
- 100% επιτυχία σε όλα τα tests (frontend: 171/171, backend: 8/8)
- Ενίσχυση type safety σε hooks, components, cost calculations
- Refactor encryption commands για testability
- Προσθήκη/βελτίωση integration & unit tests
- Διορθώσεις σε signatures, type guards, undo/confirm patterns
- Καθαρισμός warnings και βελτίωση consistency

## Αναλυτικά
### Features & Improvements
- Προσθήκη pure inner functions για encryption commands (testable χωρίς Tauri context)
- Προσθήκη `duplicateRecipe`, `scaleRecipe` στο useRecipes hook
- Ενίσχυση type guards για cost calculations (Restaurant/Catering/PrivateChef)
- Πλήρης κάλυψη CRUD, encryption, undo/redo με tests
- Ενημέρωση όλων των hooks/components για συνεπή signatures

### Bugfixes
- Διορθώθηκαν signature mismatches σε RecipesTab (recordDelete, cost guards)
- Διορθώθηκε η δημιουργία encryption key στα tests
- Καθαρισμός unused imports (προτείνεται περαιτέρω cleanup)

### DevOps
- Ενημέρωση version σε 1.2.0
- Δημιουργία git tag v1.2.0
- Ενημέρωση audit & debug reports

## Migration Notes
- Για ESLint v9+: Μετατροπή .eslintrc.* σε eslint.config.js (δείτε debug_eslint.log)
- Δεν απαιτούνται breaking changes για τους χρήστες

---

_Αναφορά και release notes από GitHub Copilot (GPT-4.1)_
