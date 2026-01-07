# 🗄️ Database Setup Guide

## Current Issue
**Error:** `password authentication failed for user "postgres"`

This means the PostgreSQL password in your `.env` file doesn't match your PostgreSQL server password.

---

## 🔧 Fix Database Connection

### Step 1: Check Your PostgreSQL Password

**Option A: If you know your PostgreSQL password:**
1. Open `.env` file
2. Update `DB_PASSWORD` with your actual PostgreSQL password

**Option B: If you forgot your PostgreSQL password:**
1. Reset PostgreSQL password (see below)

---

### Step 2: Update `.env` File

Make sure your `.env` file has the correct values:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=upliftedu_db
DB_USER=postgres
DB_PASSWORD=your_actual_postgres_password_here  # ⚠️ Update this!
```

---

### Step 3: Verify Database Exists

Run this command in PostgreSQL (psql):

```sql
-- Connect to PostgreSQL
psql -U postgres

-- Check if database exists
\l

-- If database doesn't exist, create it
CREATE DATABASE upliftedu_db;

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE upliftedu_db TO postgres;
```

---

### Step 4: Reset PostgreSQL Password (If Needed)

**Windows:**
```powershell
# Stop PostgreSQL service
net stop postgresql-x64-14  # Replace with your version

# Edit pg_hba.conf file
# Location: C:\Program Files\PostgreSQL\14\data\pg_hba.conf
# Change: md5 to trust for local connections

# Start PostgreSQL service
net start postgresql-x64-14

# Connect and reset password
psql -U postgres
ALTER USER postgres WITH PASSWORD 'new_password';
\q

# Change pg_hba.conf back to md5
# Restart service
```

**Or use pgAdmin:**
1. Open pgAdmin
2. Right-click on "postgres" user → Properties
3. Change password
4. Save

---

### Step 5: Test Connection

Run this test script:

```bash
node test-db-connection.js
```

Or test manually:
```bash
psql -U postgres -d upliftedu_db -h localhost
# Enter password when prompted
```

---

## 📋 Quick Checklist

- [ ] PostgreSQL is installed and running
- [ ] Database `upliftedu_db` exists
- [ ] `.env` file has correct `DB_PASSWORD`
- [ ] PostgreSQL user `postgres` has access to database
- [ ] Can connect using `psql` command

---

## 🚀 After Fixing Connection

1. **Restart the server:**
   ```bash
   npm run dev
   ```

2. **Run migrations:**
   ```bash
   # Connect to database
   psql -U postgres -d upliftedu_db

   # Run each migration file
   \i database/migrations/001_create_refresh_tokens_table.sql
   \i database/migrations/002_add_database_indexes.sql
   \i database/migrations/003_create_course_chapters_table.sql
   \i database/migrations/004_create_notifications_table.sql
   ```

3. **Verify connection:**
   - Check server logs for: `✅ Database connection test successful`
   - No more password authentication errors

---

## 🔍 Common Issues

### Issue 1: "Database does not exist"
**Solution:** Create the database
```sql
CREATE DATABASE upliftedu_db;
```

### Issue 2: "Password authentication failed"
**Solution:** Update `.env` with correct password

### Issue 3: "Connection refused"
**Solution:** 
- Check if PostgreSQL service is running
- Verify `DB_HOST` and `DB_PORT` in `.env`

### Issue 4: "Permission denied"
**Solution:** Grant permissions
```sql
GRANT ALL PRIVILEGES ON DATABASE upliftedu_db TO postgres;
```

---

## 📝 Default PostgreSQL Setup

If you just installed PostgreSQL:
- **Default user:** `postgres`
- **Default port:** `5432`
- **Default host:** `localhost`
- **Password:** Set during installation

---

## ✅ Success Indicators

When connection is fixed, you'll see:
```
✅ Database connection test successful
✅ Connected to PostgreSQL database
```

No more errors in logs! 🎉

