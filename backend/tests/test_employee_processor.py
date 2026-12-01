
import pytest

from app.services.employee_processor import process_employees


MAPPING = {
    "employee_code": "Emp_ID",
    "employee_name": {
        "type": "join",
        "columns": ["First_Name", "Last_Name"],
        "separator": " "
    },
    "email": "Email",
    "department": "Dept",
    "joining_date": "DOJ",
    "basic_salary": "Basic",
    "hra": "HRA",
    "allowances": "Allowance"
}


def make_employee(
    code="E001",
    first="Asha",
    last="Shah",
    email="asha@example.com",
    department="IT",
    joining_date="2025-01-10",
    basic="25000",
    hra="10000",
    allowance="5000"
):
    return {
        "Emp_ID": code,
        "First_Name": first,
        "Last_Name": last,
        "Email": email,
        "Dept": department,
        "DOJ": joining_date,
        "Basic": basic,
        "HRA": hra,
        "Allowance": allowance
    }


def test_valid_employee_and_gross_salary():
    result = process_employees(
        [make_employee()],
        MAPPING
    )

    assert result["valid_count"] == 1
    assert result["invalid_count"] == 0

    employee = result["valid_records"][0]

    assert employee["employee_name"] == "Asha Shah"
    assert employee["gross_salary"] == "40000"


def test_blank_department_and_optional_salary_defaults():
    employee = make_employee(
        department="",
        hra="",
        allowance=""
    )

    result = process_employees([employee], MAPPING)

    assert result["valid_count"] == 1

    processed = result["valid_records"][0]

    assert processed["department"] == "General"
    assert processed["hra"] == "0"
    assert processed["other_allowances"] == "0"
    assert processed["gross_salary"] == "25000"


def test_invalid_email_and_joining_date():
    employee = make_employee(
        email="wrong-email",
        joining_date="invalid-date"
    )

    result = process_employees([employee], MAPPING)

    assert result["invalid_count"] == 1

    errors = result["invalid_records"][0]["errors"]

    assert "Invalid email address" in errors
    assert "Invalid joining date" in errors


def test_duplicate_employee_code_keeps_first_record():
    first = make_employee(code="E001", first="Asha")
    second = make_employee(
        code="E001",
        first="Dev",
        last="Sen"
    )

    result = process_employees([first, second], MAPPING)

    assert result["valid_count"] == 1
    assert result["invalid_count"] == 1

    assert result["valid_records"][0]["employee_name"] == "Asha Shah"

    errors = result["invalid_records"][0]["errors"]

    assert "Duplicate Employee Code" in errors


def test_negative_basic_salary_is_invalid():
    employee = make_employee(basic="-500")

    result = process_employees([employee], MAPPING)

    assert result["valid_count"] == 0
    assert result["invalid_count"] == 1

    errors = result["invalid_records"][0]["errors"]

    assert "Basic Salary cannot be negative" in errors
