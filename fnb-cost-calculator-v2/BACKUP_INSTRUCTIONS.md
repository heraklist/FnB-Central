# 🗄️ Database Backup Instructions

## Database Location

### Windows
```
%APPDATA%\com.herax.fnb-cost-calculator\fnb_cost.db
```

Full path example:
```
C:\Users\[YourUsername]\AppData\Roaming\com.herax.fnb-cost-calculator\fnb_cost.db
```

### Quick Access
1. Press `Win + R`
2. Type: `%APPDATA%\com.herax.fnb-cost-calculator`
3. Press Enter

---

## Manual Backup Steps

1. **Close** the F&B Cost Calculator app completely
2. **Navigate** to the database location above
3. **Copy** `fnb_cost.db` to a safe location
4. **Rename** the copy with a date: `fnb_cost_backup_2025-12-20.db`

### Recommended Backup Locations
- External USB drive
- Cloud storage (OneDrive, Google Drive, Dropbox)
- Network drive
- Another partition on your computer

---

## Restore from Backup

1. **Close** the app completely
2. **Navigate** to database location
3. **Delete or rename** current `fnb_cost.db` (e.g., `fnb_cost_corrupted.db`)
4. **Copy** your backup file to the location
5. **Rename** it to `fnb_cost.db`
6. **Restart** the app

⚠️ **Warning**: Restoring will replace ALL current data with the backup data.

---

## Using Built-in Backup (Recommended)

The app has a built-in backup system that exports all data to JSON format.

### Export Data
1. Open the app
2. Go to **Settings** tab (⚙️)
3. Find **"💾 Backup & Restore"** section
4. Click **"📥 Εξαγωγή"** (Export)
5. Choose a location and filename
6. A `.json` file will be saved with all your data

### Import Data
1. Open the app
2. Go to **Settings** tab (⚙️)
3. Find **"💾 Backup & Restore"** section
4. Click **"📤 Εισαγωγή"** (Import)
5. Select your backup `.json` file
6. Data will be restored

### Benefits of JSON Backup
- ✅ Human-readable format
- ✅ Can be edited manually if needed
- ✅ Cross-platform compatible
- ✅ Can be version-controlled (Git)
- ✅ Smaller file size (text vs binary)

---

## Backup Schedule Recommendation

| Frequency | When |
|-----------|------|
| **Daily** | If you enter data every day |
| **Weekly** | For regular use |
| **Monthly** | For occasional use |
| **Before Updates** | Always backup before updating the app |

---

## Troubleshooting

### Database file not found?
The database is created on first app launch. If you haven't run the app yet, the file won't exist.

### App won't start after restore?
1. Delete the restored file
2. Let the app create a fresh database
3. Use the JSON import feature instead

### Backup file is corrupted?
Try an older backup. Always keep multiple backup versions.

---

**Created**: 2025-12-20  
**Phase**: Pre-refactoring (Phase 0)
