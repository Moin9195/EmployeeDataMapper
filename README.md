# Dynamic Employee Data Mapper

A web application for uploading employee CSV files, configuring
source-to-destination column mappings, validating and transforming
employee records, saving reusable mapping configurations, and exporting
valid employee data.

## Features

-   Upload CSV files up to 5 MB.
-   Validate CSV file type, headers, duplicate column names, and empty
    files.
-   Preview the first 10 uploaded records.
-   Configure source columns for employee fields without hardcoding CSV
    column names.
-   Save and reload named mapping configurations in PostgreSQL.
-   Join first and last name into Employee Name.
-   Default a blank Department to `General`.
-   Treat blank HRA and Other Allowances as zero.
-   Calculate Gross Salary as Basic Salary + HRA + Other Allowances.
-   Validate mandatory employee code and employee name, email format,
    joining date, and non-negative salary values.
-   Keep the first occurrence of an Employee Code and report later
    occurrences as duplicates.
-   Display valid and invalid records separately with row-level errors.
-   Export valid employee records to CSV.
-   Automated tests for core employee processing rules.

## Technology Stack

  Layer             Technology
  ----------------- ---------------------------
  Frontend          React, Vite, JavaScript
  Backend           Python, FastAPI, Pydantic
  Database          PostgreSQL
  Database access   SQLAlchemy, Psycopg
  CSV processing    Python `csv` module
  Testing           Pytest

## Project Structure

``` text
EmployeeDataMapper/
├── .gitignore
├── frontend/
│   ├── package.json
│   └── src/
│       ├── App.jsx
│       ├── pages/
│       │   ├── Upload.jsx
│       │   └── Mapping.jsx
│       └── services/
│           └── api.js
└── backend/
    ├── .env.example
    ├── requirements.txt
    ├── schema.sql
    ├── app/
    │   ├── __init__.py
    │   ├── main.py
    │   ├── database.py
    │   ├── models.py
    │   ├── schemas.py
    │   ├── routes/
    │   │   ├── __init__.py
    │   │   ├── upload.py
    │   │   └── process.py
    │   └── services/
    │       ├── __init__.py
    │       └── employee_processor.py
    └── tests/
        └── test_employee_processor.py
```

## Prerequisites

-   Python 3.10 or later
-   Node.js and npm
-   PostgreSQL
-   Git

The commands below use PowerShell on Windows.

## Backend Setup

### 1. Open the backend directory

``` powershell
cd backend
```

### 2. Create and activate a virtual environment

``` powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

If PowerShell blocks script activation, activate the environment from
Command Prompt with:

``` cmd
venv\Scripts\activate.bat
```

### 3. Install Python dependencies

``` powershell
pip install -r requirements.txt
```

### 4. Create the PostgreSQL database

Create a database named `employee_mapper` using `psql` or a PostgreSQL
administration tool:

``` sql
CREATE DATABASE employee_mapper;
```

### 5. Configure environment variables

Copy `.env.example` to `.env` inside the `backend` directory:

``` powershell
Copy-Item .env.example .env
```

Edit `backend/.env` and set your local PostgreSQL connection string:

``` dotenv
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/employee_mapper
```

Replace `YOUR_PASSWORD` with your local PostgreSQL password. Do not
commit `.env` or share database credentials. Keep placeholders only in
`.env.example`.

### 6. Database table creation

The application creates the SQLAlchemy model tables at startup. The SQL
schema is also documented in `schema.sql`.

### 7. Start the backend

From the `backend` directory, with the virtual environment activated:

``` powershell
uvicorn app.main:app --reload
```

Backend URL: `http://127.0.0.1:8000`

Interactive API documentation: `http://127.0.0.1:8000/docs`

## Frontend Setup

Open a second terminal at the project root:

``` powershell
cd frontend
npm install
npm run dev
```

Vite normally serves the frontend at `http://localhost:5173`.

The frontend API client is configured to call FastAPI at
`http://127.0.0.1:8000`. Keep both development servers running while
using the application.

## Application Workflow

1.  Upload a CSV file.
2.  Review the CSV headers and first 10 records.
3.  Map source columns to Employee Code, First Name, Last Name, Email,
    Department, Date of Joining, Basic Salary, HRA, and Other
    Allowances.
4.  Save the mapping with a configuration name, or load a previously
    saved mapping.
5.  Click **Process Employees**.
6.  Review valid and invalid records and their validation errors.
7.  Download valid employee records as CSV.

## Employee Transformation and Validation Rules

  -----------------------------------------------------------------------
  Field or rule                       Behaviour
  ----------------------------------- -----------------------------------
  Employee Code                       Required; duplicate codes after the
                                      first occurrence are invalid

  Employee Name                       Required; created by joining First
                                      Name and Last Name

  Email                               Optional; if supplied, it must have
                                      a valid email format

  Department                          Blank values default to `General`

  Date of Joining                     Required; accepted dates are
                                      normalized to `YYYY-MM-DD`

  Basic Salary                        Required and must be a valid
                                      non-negative number

  HRA                                 Blank values default to zero;
                                      supplied values must be valid and
                                      non-negative

  Other Allowances                    Blank values default to zero;
                                      supplied values must be valid and
                                      non-negative

  Gross Salary                        Basic Salary + HRA + Other
                                      Allowances
  -----------------------------------------------------------------------

Invalid records include the CSV row number and a list of validation
errors. The first employee record for a given employee code is retained;
later records with that code are reported as duplicates.

## API Endpoints

  --------------------------------------------------------------------------
  Method                  Endpoint                   Purpose
  ----------------------- -------------------------- -----------------------
  GET                     `/`                        API welcome message

  GET                     `/health`                  Check API and
                                                     PostgreSQL connectivity

  POST                    `/upload/csv`              Upload and inspect a
                                                     CSV file

  POST                    `/process/`                Transform and validate
                                                     employee rows

  POST                    `/mappings`                Save a named mapping
                                                     configuration

  GET                     `/mappings`                List saved mapping
                                                     configurations

  GET                     `/mappings/{mapping_id}`   Retrieve a saved
                                                     mapping configuration
  --------------------------------------------------------------------------

Use the Swagger documentation at `/docs` to inspect and try the
endpoints.

## Running Automated Tests

From the `backend` directory, activate the virtual environment and run:

``` powershell
python -m pytest tests/ -v
```

The employee processor tests cover:

-   Valid employee transformation and gross salary calculation.
-   Default department and optional salary values.
-   Invalid email and joining date.
-   Duplicate employee code handling.
-   Negative Basic Salary validation.

## Environment and Security Notes

-   Keep the real `backend/.env` file out of version control.
-   Commit `.env.example` with placeholder values only.
-   Do not commit Python virtual environments or Node.js `node_modules`.
-   Use a strong local PostgreSQL password and rotate any credential
    that has been exposed.
-   Do not put database credentials in frontend code.

## AI Assistance Disclosure

AI tools were used as development assistance for implementation
guidance, code drafting, and troubleshooting. The generated code was
reviewed, run locally, and tested. The automated tests document key
employee transformation and validation behaviours.

## Future Improvements

-   Add database migration management with Alembic.
-   Add automated API integration tests.
-   Improve large-file handling with streaming or chunked processing.
-   Add pagination for large validation results.
-   Add authentication and deployment configuration if required.
